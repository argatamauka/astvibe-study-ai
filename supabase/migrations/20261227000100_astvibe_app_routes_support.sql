
begin;

create or replace function public.get_my_missions()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  with mission_bundles as (
    select
      m.id,
      m.updated_at,
      public.get_mission_bundle(m.id) as payload
    from private.missions m
    where m.user_id = v_user_id
  )
  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'mission',bundle.payload -> 'mission',
        'lessons',coalesce((
          select pg_catalog.jsonb_agg(
            lesson.value || pg_catalog.jsonb_build_object(
              'last_attempt',coalesce((
                select pg_catalog.jsonb_build_object(
                  'correct_answers',attempt.correct_answers,
                  'total_questions',attempt.total_questions,
                  'score',attempt.score,
                  'passed',attempt.passed,
                  'answers',attempt.answers,
                  'attempted_at',attempt.attempted_at
                )
                from private.lesson_quiz_attempts attempt
                where attempt.lesson_id = (lesson.value ->> 'id')::uuid
                  and attempt.user_id = v_user_id
                order by attempt.attempted_at desc
                limit 1
              ),'null'::jsonb)
            )
            order by (lesson.value ->> 'order_index')::integer
          )
          from pg_catalog.jsonb_array_elements(bundle.payload -> 'lessons') as lesson(value)
        ),'[]'::jsonb)
      )
      order by bundle.updated_at desc
    ),
    '[]'::jsonb
  )
  into v_result
  from mission_bundles bundle;

  return v_result;
end;
$function$;

create or replace function public.set_mission_group(
  p_mission_id uuid,
  p_group_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_mission_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_mission_id is null then
    raise exception 'mission_id is required' using errcode = '22023';
  end if;

  if p_group_id is not null and not exists (
    select 1 from private.mission_groups g
    where g.id = p_group_id and g.user_id = v_user_id
  ) then
    raise exception 'Mission group not found or not owned by current user'
      using errcode = '42501';
  end if;

  update private.missions
  set group_id = p_group_id,
      updated_at = pg_catalog.clock_timestamp()
  where id = p_mission_id and user_id = v_user_id
  returning id into v_mission_id;

  if v_mission_id is null then
    raise exception 'Mission not found or not owned by current user'
      using errcode = '42501';
  end if;

  return pg_catalog.jsonb_build_object(
    'mission_id',v_mission_id,
    'group_id',p_group_id
  );
end;
$function$;

create or replace function public.delete_mission(p_mission_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_deleted_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_mission_id is null then
    raise exception 'mission_id is required' using errcode = '22023';
  end if;

  delete from private.missions
  where id = p_mission_id and user_id = v_user_id
  returning id into v_deleted_id;

  if v_deleted_id is null then
    raise exception 'Mission not found or not owned by current user'
      using errcode = '42501';
  end if;

  return pg_catalog.jsonb_build_object('deleted',true,'mission_id',v_deleted_id);
end;
$function$;

create or replace function public.reserve_ai_quota(
  p_user_id uuid,p_operation text,p_request_id uuid
)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_actor_role text := coalesce(auth.jwt() ->> 'role','');
  v_now timestamptz;
  v_existing private.ai_usage_logs%rowtype;
  v_usage_id uuid;
  v_daily_count integer;
  v_pending_count integer;
  v_limit constant integer := 18;
begin
  if v_actor_role <> 'service_role' then
    raise exception 'Service role is required for AI quota reservation' using errcode = '42501';
  end if;
  if p_user_id is null or p_operation is null
     or p_operation not in ('create_mission','append_lessons','other')
     or p_request_id is null then
    raise exception 'Invalid AI quota request' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('astvibe:ai_quota:v2:' || p_user_id::text,0)
  );
  v_now := pg_catalog.clock_timestamp();

  select * into v_existing from private.ai_usage_logs
  where user_id=p_user_id and request_id=p_request_id;
  if found then
    return pg_catalog.jsonb_build_object(
      'usage_id',v_existing.id,'status',v_existing.status,'idempotent',true
    );
  end if;

  update private.ai_usage_logs
  set status='expired',finalized_at=v_now
  where user_id=p_user_id
    and status in ('reserved','dispatched')
    and expires_at<=v_now;

  insert into private.ai_rate_limit_events(user_id,usage_id,event_type,event_at,details)
  select user_id,id,'expired',v_now,
    pg_catalog.jsonb_build_object(
      'reason','reservation_ttl',
      'provider_was_dispatched',provider_dispatched_at is not null
    )
  from private.ai_usage_logs
  where user_id=p_user_id and status='expired' and finalized_at=v_now;

  select pg_catalog.count(*) into v_daily_count
  from private.ai_usage_logs
  where user_id=p_user_id
    and reserved_at>=v_now-interval '24 hours'
    and status<>'admin_confirmed_unused'
    and (
      provider_dispatched_at is not null
      or status in ('reserved','dispatched','admin_confirmed_used')
    );

  if v_daily_count>=v_limit then
    raise exception 'Daily AI request quota exceeded (18 per rolling 24 hours)'
      using errcode='54000';
  end if;

  select pg_catalog.count(*) into v_pending_count
  from private.ai_usage_logs
  where user_id=p_user_id and status in ('reserved','dispatched') and expires_at>v_now;
  if v_pending_count>=1 then
    raise exception 'An AI request is already pending for this user' using errcode='55P03';
  end if;

  insert into private.ai_usage_logs(
    user_id,request_id,operation,status,reserved_at,expires_at
  ) values (
    p_user_id,p_request_id,p_operation,'reserved',v_now,v_now+interval '10 minutes'
  ) returning id into v_usage_id;

  insert into private.ai_rate_limit_events(user_id,usage_id,event_type,event_at)
  values(p_user_id,v_usage_id,'reserved',v_now);

  return pg_catalog.jsonb_build_object(
    'usage_id',v_usage_id,'status','reserved',
    'remaining_today',v_limit-v_daily_count-1,
    'expires_at',v_now+interval '10 minutes'
  );
end;
$function$;

create or replace function public.finalize_ai_usage(
  p_usage_id uuid,p_user_id uuid,p_status text,p_model text default null,
  p_input_tokens integer default null,p_output_tokens integer default null,
  p_error_message text default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_actor_role text := coalesce(auth.jwt() ->> 'role','');
  v_usage private.ai_usage_logs%rowtype;
  v_now timestamptz;
begin
  if v_actor_role<>'service_role' then
    raise exception 'Service role is required to finalize AI usage' using errcode='42501';
  end if;
  if p_usage_id is null or p_user_id is null
     or p_status is null or p_status not in ('succeeded','failed')
     or (p_input_tokens is not null and p_input_tokens<0)
     or (p_output_tokens is not null and p_output_tokens<0) then
    raise exception 'Invalid AI usage finalization payload' using errcode='22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('astvibe:ai_quota:v2:' || p_user_id::text,0)
  );

  select * into v_usage from private.ai_usage_logs
  where id=p_usage_id and user_id=p_user_id for update;
  if not found then
    raise exception 'AI usage reservation not found' using errcode='42501';
  end if;

  v_now := pg_catalog.clock_timestamp();

  if v_usage.status in (
    'succeeded','failed','admin_confirmed_used','admin_confirmed_unused'
  ) then
    return pg_catalog.jsonb_build_object(
      'usage_id',p_usage_id,'status',v_usage.status,'idempotent',true
    );
  end if;

  if v_usage.status not in ('reserved','dispatched')
     and not (v_usage.status='expired' and v_usage.provider_dispatched_at is not null) then
    raise exception 'AI usage is not finalizable from its current state' using errcode='55000';
  end if;

  if p_status='succeeded' and v_usage.provider_dispatched_at is null then
    raise exception 'Cannot mark an undispatched provider request as succeeded'
      using errcode='55000';
  end if;

  update private.ai_usage_logs
  set status=p_status,
      model=coalesce(p_model,model),
      input_tokens=p_input_tokens,
      output_tokens=p_output_tokens,
      error_message=nullif(p_error_message,''),
      finalized_at=v_now
  where id=p_usage_id and user_id=p_user_id;

  insert into private.ai_rate_limit_events(user_id,usage_id,event_type,event_at,details)
  values (
    p_user_id,p_usage_id,p_status,v_now,
    pg_catalog.jsonb_build_object(
      'input_tokens',p_input_tokens,
      'output_tokens',p_output_tokens,
      'finalized_after_expiry',v_usage.status='expired'
    )
  );

  return pg_catalog.jsonb_build_object(
    'usage_id',p_usage_id,'status',p_status,'finalized_at',v_now
  );
end;
$function$;

revoke all on function public.get_my_missions() from public,anon,authenticated,service_role;
revoke all on function public.set_mission_group(uuid,uuid) from public,anon,authenticated,service_role;
revoke all on function public.delete_mission(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_my_missions() to authenticated;
grant execute on function public.set_mission_group(uuid,uuid) to authenticated;
grant execute on function public.delete_mission(uuid) to authenticated;

revoke all on function public.reserve_ai_quota(uuid,text,uuid)
  from public,anon,authenticated,service_role;
revoke all on function public.finalize_ai_usage(uuid,uuid,text,text,integer,integer,text)
  from public,anon,authenticated,service_role;
grant execute on function public.reserve_ai_quota(uuid,text,uuid) to service_role;
grant execute on function public.finalize_ai_usage(uuid,uuid,text,text,integer,integer,text)
  to service_role;

commit;

