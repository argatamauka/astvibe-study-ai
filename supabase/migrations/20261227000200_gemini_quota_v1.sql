alter table private.ai_usage_logs
  drop constraint if exists ai_usage_logs_operation_check;

alter table private.ai_usage_logs
  add constraint ai_usage_logs_operation_check
  check (operation = any (array[
    'create_mission'::text,
    'append_lessons'::text,
    'generate_hard_quiz'::text,
    'other'::text
  ]));

create or replace function public.reserve_ai_quota(
  p_user_id uuid,
  p_operation text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_role text := coalesce(auth.jwt() ->> 'role', '');
  v_now timestamptz;
  v_day_start timestamptz;
  v_reset_at timestamptz;
  v_existing private.ai_usage_logs%rowtype;
  v_usage_id uuid;
  v_daily_count integer;
  v_operation_count integer;
  v_pending_count integer;
  v_total_limit constant integer := 20;
  v_operation_limit integer;
begin
  if v_actor_role <> 'service_role' then
    raise exception 'Service role is required for AI quota reservation' using errcode = '42501';
  end if;

  if p_user_id is null or p_operation is null
     or p_operation not in ('create_mission','append_lessons','generate_hard_quiz','other')
     or p_request_id is null then
    raise exception 'Invalid AI quota request' using errcode = '22023';
  end if;

  v_operation_limit := case p_operation
    when 'create_mission' then 3
    when 'append_lessons' then 8
    when 'generate_hard_quiz' then 9
    else v_total_limit
  end;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('astvibe:ai_quota:v3:' || p_user_id::text, 0)
  );
  v_now := pg_catalog.clock_timestamp();
  v_day_start := pg_catalog.date_trunc('day', v_now at time zone 'Asia/Makassar')
    at time zone 'Asia/Makassar';
  v_reset_at := v_day_start + interval '1 day';

  select * into v_existing
  from private.ai_usage_logs
  where user_id = p_user_id and request_id = p_request_id;

  if found then
    return pg_catalog.jsonb_build_object(
      'usage_id', v_existing.id,
      'status', v_existing.status,
      'idempotent', true
    );
  end if;

  update private.ai_usage_logs
  set status = 'expired', finalized_at = v_now
  where user_id = p_user_id
    and status in ('reserved','dispatched')
    and expires_at <= v_now;

  insert into private.ai_rate_limit_events(user_id, usage_id, event_type, event_at, details)
  select user_id, id, 'expired', v_now,
    pg_catalog.jsonb_build_object(
      'reason', 'reservation_ttl',
      'provider_was_dispatched', provider_dispatched_at is not null
    )
  from private.ai_usage_logs
  where user_id = p_user_id and status = 'expired' and finalized_at = v_now;

  select pg_catalog.count(*) into v_daily_count
  from private.ai_usage_logs
  where user_id = p_user_id
    and reserved_at >= v_day_start
    and reserved_at < v_reset_at
    and status <> 'admin_confirmed_unused'
    and (
      provider_dispatched_at is not null
      or status in ('reserved','dispatched','admin_confirmed_used')
    );

  select pg_catalog.count(*) into v_operation_count
  from private.ai_usage_logs
  where user_id = p_user_id
    and operation = p_operation
    and reserved_at >= v_day_start
    and reserved_at < v_reset_at
    and status <> 'admin_confirmed_unused'
    and (
      provider_dispatched_at is not null
      or status in ('reserved','dispatched','admin_confirmed_used')
    );

  if v_operation_count >= v_operation_limit then
    raise exception 'Daily AI feature quota exceeded'
      using errcode = '54000';
  end if;

  if v_daily_count >= v_total_limit then
    raise exception 'Daily AI request quota exceeded (20 per Asia/Makassar day)'
      using errcode = '54000';
  end if;

  select pg_catalog.count(*) into v_pending_count
  from private.ai_usage_logs
  where user_id = p_user_id
    and status in ('reserved','dispatched')
    and expires_at > v_now;

  if v_pending_count >= 1 then
    raise exception 'An AI request is already pending for this user'
      using errcode = '55P03';
  end if;

  insert into private.ai_usage_logs(
    user_id, request_id, operation, status, reserved_at, expires_at
  )
  values (
    p_user_id, p_request_id, p_operation, 'reserved', v_now, v_now + interval '10 minutes'
  )
  returning id into v_usage_id;

  insert into private.ai_rate_limit_events(user_id, usage_id, event_type, event_at)
  values (p_user_id, v_usage_id, 'reserved', v_now);

  return pg_catalog.jsonb_build_object(
    'usage_id', v_usage_id,
    'status', 'reserved',
    'used_today', v_daily_count + 1,
    'remaining_today', v_total_limit - v_daily_count - 1,
    'operation_used', v_operation_count + 1,
    'operation_limit', v_operation_limit,
    'operation_remaining', v_operation_limit - v_operation_count - 1,
    'reset_at', v_reset_at,
    'expires_at', v_now + interval '10 minutes'
  );
end;
$function$;

create or replace function public.get_ai_quota_summary(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_role text := coalesce(auth.jwt() ->> 'role', '');
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_day_start timestamptz;
  v_reset_at timestamptz;
  v_total_used integer;
  v_mission_used integer;
  v_lesson_used integer;
  v_quiz_used integer;
  v_logs jsonb;
begin
  if v_actor_role <> 'service_role' then
    raise exception 'Service role is required for AI quota summary' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'user_id is required' using errcode = '22023';
  end if;

  v_day_start := pg_catalog.date_trunc('day', v_now at time zone 'Asia/Makassar')
    at time zone 'Asia/Makassar';
  v_reset_at := v_day_start + interval '1 day';

  select
    pg_catalog.count(*),
    pg_catalog.count(*) filter (where operation = 'create_mission'),
    pg_catalog.count(*) filter (where operation = 'append_lessons'),
    pg_catalog.count(*) filter (where operation = 'generate_hard_quiz')
  into v_total_used, v_mission_used, v_lesson_used, v_quiz_used
  from private.ai_usage_logs
  where user_id = p_user_id
    and reserved_at >= v_day_start
    and reserved_at < v_reset_at
    and status <> 'admin_confirmed_unused'
    and (
      provider_dispatched_at is not null
      or status in ('reserved','dispatched','admin_confirmed_used')
    );

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'operation', log.operation,
        'detail', case log.operation
          when 'create_mission' then 'Generate Mission Baru'
          when 'append_lessons' then 'Generate +2 Lesson'
          when 'generate_hard_quiz' then 'Generate Quiz Sulit (+3 Soal)'
          else 'Permintaan AI'
        end,
        'model', log.model,
        'created_at', log.reserved_at,
        'status', log.status
      )
      order by log.reserved_at desc
    ),
    '[]'::jsonb
  )
  into v_logs
  from (
    select operation, model, reserved_at, status
    from private.ai_usage_logs
    where user_id = p_user_id
      and reserved_at >= v_day_start
      and reserved_at < v_reset_at
      and status <> 'admin_confirmed_unused'
    order by reserved_at desc
    limit 50
  ) as log;

  return pg_catalog.jsonb_build_object(
    'timezone', 'Asia/Makassar',
    'total_limit', 20,
    'total_used', v_total_used,
    'total_remaining', greatest(0, 20 - v_total_used),
    'reset_at', v_reset_at,
    'categories', pg_catalog.jsonb_build_object(
      'mission', pg_catalog.jsonb_build_object('limit', 3, 'used', v_mission_used, 'remaining', greatest(0, 3 - v_mission_used)),
      'lesson', pg_catalog.jsonb_build_object('limit', 8, 'used', v_lesson_used, 'remaining', greatest(0, 8 - v_lesson_used)),
      'quiz', pg_catalog.jsonb_build_object('limit', 9, 'used', v_quiz_used, 'remaining', greatest(0, 9 - v_quiz_used))
    ),
    'logs', v_logs
  );
end;
$function$;

revoke all on function public.reserve_ai_quota(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.reserve_ai_quota(uuid,text,uuid) to service_role;

revoke all on function public.get_ai_quota_summary(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_ai_quota_summary(uuid) to service_role;
