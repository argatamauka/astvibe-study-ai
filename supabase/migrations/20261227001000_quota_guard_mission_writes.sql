create or replace function public.create_mission_atomic(
  p_usage_id uuid,
  p_title text,
  p_description text,
  p_goal text,
  p_group_id uuid,
  p_outline_titles jsonb,
  p_lessons jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_mission_id uuid;
  v_lesson_id uuid;
  v_lesson jsonb;
  v_quiz jsonb;
  v_index integer := 0;
  v_quiz_position integer;
  v_group_id uuid;
  v_hash text;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not exists (
    select 1 from private.ai_usage_logs u
    where u.id=p_usage_id and u.user_id=v_user_id
      and u.operation='create_mission'
      and u.provider_dispatched_at is not null
      and u.status='dispatched'
  ) then
    raise exception 'Mission creation requires a dispatched AI quota reservation' using errcode = '42501';
  end if;
  if nullif(pg_catalog.btrim(p_title),'') is null
     or pg_catalog.char_length(p_title) > 160
     or pg_catalog.char_length(coalesce(p_description,'')) > 2000
     or pg_catalog.char_length(coalesce(p_goal,'')) > 2000 then
    raise exception 'Invalid mission metadata' using errcode = '22023';
  end if;
  if p_outline_titles is null
     or pg_catalog.jsonb_typeof(p_outline_titles) is distinct from 'array' then
    raise exception 'outline_titles must be a JSON array' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_array_length(p_outline_titles) < 12
     or pg_catalog.jsonb_array_length(p_outline_titles) > 15 then
    raise exception 'A mission outline must contain 12 to 15 lesson titles' using errcode = '22023';
  end if;
  if exists (
    select 1 from pg_catalog.jsonb_array_elements(p_outline_titles) as item(value)
    where pg_catalog.jsonb_typeof(item.value) is distinct from 'string'
       or nullif(pg_catalog.btrim(item.value #>> '{}'),'') is null
       or pg_catalog.char_length(item.value #>> '{}') > 160
  ) then
    raise exception 'Every outline title must be a non-empty string up to 160 characters' using errcode = '22023';
  end if;
  if (
    select pg_catalog.count(distinct item.value #>> '{}')
    from pg_catalog.jsonb_array_elements(p_outline_titles) as item(value)
  ) <> pg_catalog.jsonb_array_length(p_outline_titles) then
    raise exception 'Outline titles must be unique' using errcode = '22023';
  end if;
  if p_lessons is null or pg_catalog.jsonb_typeof(p_lessons) is distinct from 'array'
     or pg_catalog.jsonb_array_length(p_lessons) <> 3 then
    raise exception 'p_lessons must contain exactly three lessons' using errcode = '22023';
  end if;
  if p_group_id is not null then
    select id into v_group_id from private.mission_groups
    where id=p_group_id and user_id=v_user_id;
    if not found then raise exception 'Mission group not found or not owned by current user' using errcode = '42501'; end if;
  end if;

  v_hash := pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
    pg_catalog.jsonb_build_object('title',p_title,'description',coalesce(p_description,''),
      'goal',coalesce(p_goal,''),'outline_titles',p_outline_titles,'lessons',p_lessons)::text,'UTF8'
  )),'hex');

  insert into private.missions(user_id,group_id,title,description,goal,outline_titles,bundle_payload_hash)
  values (v_user_id,v_group_id,pg_catalog.btrim(p_title),coalesce(p_description,''),
    coalesce(p_goal,''),p_outline_titles,v_hash)
  returning id into v_mission_id;

  for v_lesson in select value from pg_catalog.jsonb_array_elements(p_lessons)
  loop
    v_index := v_index + 1;
    perform public._validate_lesson_content_payload(v_lesson,v_index);
    if pg_catalog.btrim(v_lesson ->> 'title')
       is distinct from pg_catalog.btrim(p_outline_titles ->> (v_index - 1)) then
      raise exception 'Lesson title does not match outline position %',v_index using errcode = '22023';
    end if;

    insert into private.lessons(
      mission_id,user_id,order_index,title,read_time,key_terms,content_markdown,practical_example,status
    ) values (
      v_mission_id,v_user_id,v_index,pg_catalog.btrim(v_lesson ->> 'title'),
      v_lesson ->> 'read_time',v_lesson -> 'key_terms',v_lesson ->> 'content_markdown',
      v_lesson -> 'practical_example',case when v_index=1 then 'unlocked' else 'locked' end
    ) returning id into v_lesson_id;

    v_quiz_position := 0;
    for v_quiz in select value from pg_catalog.jsonb_array_elements(v_lesson -> 'quizzes')
    loop
      v_quiz_position := v_quiz_position + 1;
      insert into private.lesson_quizzes(
        lesson_id,user_id,position,question,options,correct_index,explanation
      ) values (
        v_lesson_id,v_user_id,v_quiz_position,v_quiz ->> 'question',v_quiz -> 'options',
        (v_quiz ->> 'correct_index')::integer,v_quiz ->> 'explanation'
      );
    end loop;
  end loop;

  return pg_catalog.jsonb_build_object('mission_id',v_mission_id,'status','created',
    'outline_count',pg_catalog.jsonb_array_length(p_outline_titles),
    'generated_lessons',3,'unlocked_lesson_order',1);
end;
$function$;

create or replace function public.append_lessons_atomic(
  p_mission_id uuid,
  p_usage_id uuid,
  p_lessons jsonb
)
returns table(lesson_id uuid, order_index integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_mission private.missions%rowtype;
  v_lesson jsonb;
  v_quiz jsonb;
  v_lesson_id uuid;
  v_order_index integer;
  v_quiz_position integer;
  v_existing_count integer;
  v_can_unlock boolean := false;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_mission_id is null or p_usage_id is null then
    raise exception 'mission_id and usage_id are required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from private.ai_usage_logs u
    where u.id=p_usage_id and u.user_id=v_user_id
      and u.operation='append_lessons'
      and u.provider_dispatched_at is not null
      and u.status='dispatched'
  ) then
    raise exception 'Lesson append requires a dispatched AI quota reservation' using errcode = '42501';
  end if;
  if p_lessons is null or pg_catalog.jsonb_typeof(p_lessons) is distinct from 'array' then
    raise exception 'p_lessons must be a JSON array' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_array_length(p_lessons) < 1 or pg_catalog.jsonb_array_length(p_lessons) > 2 then
    raise exception 'Append operation must contain one or two lessons' using errcode = '22023';
  end if;

  select * into v_mission from private.missions
  where id=p_mission_id and user_id=v_user_id for update;
  if not found then raise exception 'Mission not found or not owned by current user' using errcode = '42501'; end if;

  select pg_catalog.count(*) into v_existing_count
  from private.lessons where mission_id=p_mission_id and user_id=v_user_id;
  v_order_index := v_existing_count + 1;

  if v_order_index + pg_catalog.jsonb_array_length(p_lessons) - 1
     > pg_catalog.jsonb_array_length(v_mission.outline_titles) then
    raise exception 'Append exceeds the mission outline length' using errcode = '22023';
  end if;

  select (l.status='completed') into v_can_unlock
  from private.lessons l
  where l.mission_id=p_mission_id and l.user_id=v_user_id
    and l.order_index=v_existing_count for update;
  v_can_unlock := coalesce(v_can_unlock,false);

  for v_lesson in select value from pg_catalog.jsonb_array_elements(p_lessons)
  loop
    perform public._validate_lesson_content_payload(v_lesson,v_order_index);
    if pg_catalog.btrim(v_lesson ->> 'title')
       is distinct from pg_catalog.btrim(v_mission.outline_titles ->> (v_order_index - 1)) then
      raise exception 'Lesson title does not match outline position %',v_order_index using errcode = '22023';
    end if;

    insert into private.lessons(
      mission_id,user_id,order_index,title,read_time,key_terms,content_markdown,practical_example,status
    ) values (
      p_mission_id,v_user_id,v_order_index,pg_catalog.btrim(v_lesson ->> 'title'),
      v_lesson ->> 'read_time',v_lesson -> 'key_terms',v_lesson ->> 'content_markdown',
      v_lesson -> 'practical_example',
      case when v_order_index=v_existing_count+1 and v_can_unlock then 'unlocked' else 'locked' end
    ) returning id into v_lesson_id;

    v_quiz_position := 0;
    for v_quiz in select value from pg_catalog.jsonb_array_elements(v_lesson -> 'quizzes')
    loop
      v_quiz_position := v_quiz_position + 1;
      insert into private.lesson_quizzes(
        lesson_id,user_id,position,question,options,correct_index,explanation
      ) values (
        v_lesson_id,v_user_id,v_quiz_position,v_quiz ->> 'question',v_quiz -> 'options',
        (v_quiz ->> 'correct_index')::integer,v_quiz ->> 'explanation'
      );
    end loop;

    lesson_id := v_lesson_id;
    order_index := v_order_index;
    return next;
    v_order_index := v_order_index + 1;
  end loop;
  return;
end;
$function$;

revoke all on function public.create_mission_atomic(text,text,text,uuid,jsonb,jsonb) from public, anon, authenticated;
drop function if exists public.create_mission_atomic(text,text,text,uuid,jsonb,jsonb);
revoke all on function public.create_mission_atomic(uuid,text,text,text,uuid,jsonb,jsonb) from public, anon;
grant execute on function public.create_mission_atomic(uuid,text,text,text,uuid,jsonb,jsonb) to authenticated;

revoke all on function public.append_lessons_atomic(uuid,jsonb) from public, anon, authenticated;
drop function if exists public.append_lessons_atomic(uuid,jsonb);
revoke all on function public.append_lessons_atomic(uuid,uuid,jsonb) from public, anon;
grant execute on function public.append_lessons_atomic(uuid,uuid,jsonb) to authenticated;
