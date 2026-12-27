create or replace function public.set_ai_usage_detail(
  p_user_id uuid,
  p_usage_id uuid,
  p_detail text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_role text := coalesce(auth.jwt() ->> 'role', '');
  v_updated integer;
begin
  if v_actor_role <> 'service_role' then
    raise exception 'Service role is required to update AI usage detail' using errcode = '42501';
  end if;
  if p_user_id is null or p_usage_id is null or nullif(pg_catalog.btrim(p_detail),'') is null then
    raise exception 'Invalid AI usage detail' using errcode = '22023';
  end if;

  update private.ai_usage_logs
  set request_metadata = pg_catalog.jsonb_set(
        coalesce(request_metadata, '{}'::jsonb),
        '{detail}',
        pg_catalog.to_jsonb(left(pg_catalog.btrim(p_detail), 180)),
        true
      )
  where id=p_usage_id and user_id=p_user_id and status in ('reserved','dispatched');
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$function$;

revoke all on function public.set_ai_usage_detail(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.set_ai_usage_detail(uuid,uuid,text) to service_role;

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
        'detail', coalesce(nullif(log.request_metadata->>'detail',''), case log.operation
          when 'create_mission' then 'Generate Mission Baru'
          when 'append_lessons' then 'Generate +2 Lesson'
          when 'generate_hard_quiz' then 'Generate Quiz Sulit (+3 Soal)'
          else 'Permintaan AI'
        end),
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
    select operation, model, reserved_at, status, request_metadata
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
