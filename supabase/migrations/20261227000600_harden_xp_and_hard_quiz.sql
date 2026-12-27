create or replace function public.award_astvibe_xp(
  p_event_type text,
  p_source_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_points integer;
  v_event_id uuid;
  v_valid_source boolean := false;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_source_id is null then
    raise exception 'XP source_id is required' using errcode = '22023';
  end if;

  case p_event_type
    when 'mission_generated' then
      select exists (
        select 1 from private.ai_usage_logs u
        where u.id=p_source_id and u.user_id=v_user_id
          and u.operation='create_mission'
          and u.provider_dispatched_at is not null
          and u.status in ('dispatched','succeeded')
      ) into v_valid_source;
      v_points := 25;
    when 'lesson_generated' then
      select exists (
        select 1 from private.ai_usage_logs u
        where u.id=p_source_id and u.user_id=v_user_id
          and u.operation='append_lessons'
          and u.provider_dispatched_at is not null
          and u.status in ('dispatched','succeeded')
      ) into v_valid_source;
      v_points := 15;
    when 'note_written' then
      select exists (
        select 1
        from public.ast_study_ai_notes n
        join private.lessons l on l.id=n.lesson_id and l.mission_id=n.mission_id
        where n.lesson_id=p_source_id and n.user_id=v_user_id
          and l.user_id=v_user_id and l.status <> 'locked'
          and pg_catalog.char_length(pg_catalog.btrim(n.content)) >= 12
      ) into v_valid_source;
      v_points := 10;
    when 'flashcard_mastered' then
      select exists (
        select 1 from public.astvibe_flashcard_progress p
        where p.id=p_source_id and p.user_id=v_user_id and p.is_mastered=true
      ) into v_valid_source;
      v_points := 5;
    else
      raise exception 'XP event type is not allowed' using errcode = '22023';
  end case;

  if not v_valid_source then
    raise exception 'XP source does not match a verified user activity' using errcode = '42501';
  end if;

  insert into public.ast_study_ai_xp_events(user_id, event_type, source_id, points)
  values (v_user_id, p_event_type, p_source_id, v_points)
  on conflict (user_id, event_type, source_id) do nothing
  returning id into v_event_id;

  if v_event_id is not null then
    perform public.record_daily_streak();
    return true;
  end if;
  return false;
end;
$function$;

create or replace function public.create_hard_quiz_batch(
  p_mission_id uuid,
  p_session_id uuid,
  p_usage_id uuid,
  p_batch_number integer,
  p_model text,
  p_questions jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_batch_id uuid;
  v_last_batch integer;
  v_item jsonb;
  v_question_id uuid;
  v_position integer := 0;
  v_safe_questions jsonb := '[]'::jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_mission_id is null or p_session_id is null or p_usage_id is null
     or p_batch_number is null or p_batch_number < 1 or p_batch_number > 4
     or p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) <> 3 then
    raise exception 'Invalid hard quiz batch payload' using errcode = '22023';
  end if;
  if not exists (
    select 1 from private.missions m
    where m.id=p_mission_id and m.user_id=v_user_id
  ) then
    raise exception 'Mission tidak ditemukan' using errcode = '42501';
  end if;
  if not exists (
    select 1 from private.ai_usage_logs u
    where u.id=p_usage_id and u.user_id=v_user_id
      and u.operation='generate_hard_quiz'
      and u.provider_dispatched_at is not null
      and u.status='dispatched'
  ) then
    raise exception 'Quiz batch requires a dispatched AI quota reservation' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'astvibe:hard_quiz:' || v_user_id::text || ':' ||
      p_mission_id::text || ':' || p_session_id::text,
      0
    )
  );

  select coalesce(max(batch_number), 0)
  into v_last_batch
  from private.hard_quiz_batches
  where user_id=v_user_id and mission_id=p_mission_id and session_id=p_session_id;

  if p_batch_number <> v_last_batch + 1 then
    raise exception 'Batch Quiz Sulit harus dibuat berurutan' using errcode = '22023';
  end if;
  if v_last_batch >= 4 then
    raise exception 'Maksimal 4 batch per sesi Quiz Sulit' using errcode = '54000';
  end if;

  insert into private.hard_quiz_batches(user_id, mission_id, session_id, batch_number, model)
  values (v_user_id, p_mission_id, p_session_id, p_batch_number, left(coalesce(p_model, ''), 120))
  returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_questions)
  loop
    v_position := v_position + 1;
    if jsonb_typeof(v_item) <> 'object'
       or jsonb_typeof(v_item->'options') <> 'array'
       or jsonb_array_length(v_item->'options') <> 4
       or coalesce(v_item->>'question', '') = ''
       or coalesce(v_item->>'explanation', '') = ''
       or coalesce((v_item->>'correct_index')::integer, -1) not between 0 and 3 then
      raise exception 'Soal Quiz Sulit tidak valid' using errcode = '22023';
    end if;

    insert into private.hard_quiz_questions(
      batch_id, user_id, position, question, options, correct_index, explanation
    )
    values (
      v_batch_id, v_user_id, v_position, v_item->>'question',
      v_item->'options', (v_item->>'correct_index')::smallint, v_item->>'explanation'
    )
    returning id into v_question_id;

    v_safe_questions := v_safe_questions || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'id', v_question_id, 'position', v_position,
        'question', v_item->>'question', 'options', v_item->'options'
      )
    );
  end loop;

  return pg_catalog.jsonb_build_object(
    'batch_id', v_batch_id, 'batch_number', p_batch_number, 'questions', v_safe_questions
  );
end;
$function$;

revoke all on function public.create_hard_quiz_batch(uuid,uuid,integer,text,jsonb) from public, anon, authenticated;
drop function if exists public.create_hard_quiz_batch(uuid,uuid,integer,text,jsonb);
revoke all on function public.create_hard_quiz_batch(uuid,uuid,uuid,integer,text,jsonb) from public, anon;
grant execute on function public.create_hard_quiz_batch(uuid,uuid,uuid,integer,text,jsonb) to authenticated;

drop policy if exists astvibe_flashcard_progress_select_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_select_own
  on public.astvibe_flashcard_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists astvibe_flashcard_progress_insert_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_insert_own
  on public.astvibe_flashcard_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists astvibe_flashcard_progress_update_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_update_own
  on public.astvibe_flashcard_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
