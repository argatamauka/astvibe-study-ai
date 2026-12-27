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
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_source_id is null then
    raise exception 'XP source_id is required' using errcode = '22023';
  end if;

  v_points := case p_event_type
    when 'mission_generated' then 25
    when 'lesson_generated' then 15
    when 'note_written' then 10
    when 'flashcard_mastered' then 5
    else null
  end;
  if v_points is null then
    raise exception 'XP event type is not allowed' using errcode = '22023';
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

revoke all on function public.award_astvibe_xp(text,uuid) from public, anon;
grant execute on function public.award_astvibe_xp(text,uuid) to authenticated;

create or replace function public.submit_lesson_quiz_atomic(
  p_mission_id uuid,
  p_lesson_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lesson private.lessons%rowtype;
  v_quiz record;
  v_position integer := 0;
  v_answer_raw text;
  v_answer_index integer;
  v_correct integer := 0;
  v_selected jsonb := '[]'::jsonb;
  v_feedback jsonb := '[]'::jsonb;
  v_passed boolean;
  v_next_unlocked boolean := false;
  v_attempt_id uuid;
  v_total integer;
  v_xp_awarded integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select l.* into v_lesson
  from private.lessons l
  where l.id=p_lesson_id and l.mission_id=p_mission_id and l.user_id=v_user_id
  for update;

  if not found then
    raise exception 'Lesson not found or not owned by current user' using errcode = '42501';
  end if;
  if v_lesson.status='locked' then
    raise exception 'Lesson is locked' using errcode = '42501';
  end if;

  if p_answers is null or pg_catalog.jsonb_typeof(p_answers) is distinct from 'array'
     or pg_catalog.jsonb_array_length(p_answers) <> 3 then
    raise exception 'Exactly three answers are required' using errcode = '22023';
  end if;

  select pg_catalog.count(*) into v_total
  from private.lesson_quizzes
  where lesson_id=p_lesson_id and user_id=v_user_id;
  if v_total <> 3 then
    raise exception 'Lesson quiz is incomplete' using errcode = '55000';
  end if;

  for v_quiz in
    select q.* from private.lesson_quizzes q
    where q.lesson_id=p_lesson_id and q.user_id=v_user_id
    order by q.position
  loop
    v_position := v_position + 1;
    v_answer_raw := p_answers ->> (v_position - 1);
    if v_answer_raw is null or v_answer_raw !~ '^(0|1|2|3)$' then
      raise exception 'Each answer must be an option index from 0 through 3'
        using errcode = '22023';
    end if;
    v_answer_index := v_answer_raw::integer;
    if v_answer_index=v_quiz.correct_index then
      v_correct := v_correct + 1;
    end if;
    v_selected := v_selected || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'position',v_position,
        'selected_index',v_answer_index
      )
    );
  end loop;

  v_passed := v_correct >= 2;

  if v_passed then
    select coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'position',q.position,
          'selected_index',(selected.value ->> 'selected_index')::integer,
          'correct_index',q.correct_index,
          'is_correct',(selected.value ->> 'selected_index')::integer=q.correct_index,
          'explanation',q.explanation
        ) order by q.position
      ),
      '[]'::jsonb
    )
    into v_feedback
    from private.lesson_quizzes q
    join pg_catalog.jsonb_array_elements(v_selected)
      with ordinality as selected(value,ordinality)
      on q.position=selected.ordinality
    where q.lesson_id=p_lesson_id and q.user_id=v_user_id;
  end if;

  insert into private.lesson_quiz_attempts(
    mission_id,lesson_id,user_id,answers,correct_answers,score,passed
  ) values (
    p_mission_id,p_lesson_id,v_user_id,p_answers,v_correct,
    (v_correct::numeric/3::numeric)*100,v_passed
  ) returning id into v_attempt_id;

  if v_passed then
    v_xp_awarded := case when v_correct = 3 then 60 else 40 end;
    insert into public.ast_study_ai_xp_events(user_id, event_type, source_id, points)
    values (v_user_id, 'quiz_passed', p_lesson_id, v_xp_awarded)
    on conflict (user_id, event_type, source_id) do nothing;

    update private.lessons
    set status='completed',updated_at=pg_catalog.clock_timestamp()
    where id=p_lesson_id and user_id=v_user_id;

    update private.lessons
    set status='unlocked',updated_at=pg_catalog.clock_timestamp()
    where mission_id=p_mission_id and user_id=v_user_id
      and order_index=v_lesson.order_index+1 and status='locked';
    get diagnostics v_total=row_count;
    v_next_unlocked := v_total>0;

    if not exists (
      select 1 from private.lessons
      where mission_id=p_mission_id and user_id=v_user_id and status<>'completed'
    ) and (
      select pg_catalog.count(*) from private.lessons
      where mission_id=p_mission_id and user_id=v_user_id
    ) = pg_catalog.jsonb_array_length((
      select m.outline_titles from private.missions m
      where m.id=p_mission_id and m.user_id=v_user_id
    )) then
      update private.missions
      set status='completed',updated_at=pg_catalog.clock_timestamp()
      where id=p_mission_id and user_id=v_user_id;
    end if;
  end if;

  perform public.record_daily_streak();

  return pg_catalog.jsonb_build_object(
    'attempt_id',v_attempt_id,
    'correct_answers',v_correct,
    'total_questions',3,
    'score',round((v_correct::numeric/3::numeric)*100,2),
    'passed',v_passed,
    'xp_awarded',case when v_passed then v_xp_awarded else 0 end,
    'unlimited_retries',true,
    'next_lesson_unlocked',v_next_unlocked,
    'feedback',v_feedback,
    'answer_key_revealed',v_passed
  );
end;
$function$;

drop trigger if exists ast_study_ai_lesson_completed_xp on public.ast_study_ai_lessons;
drop trigger if exists ast_study_ai_study_session_xp on public.ast_study_ai_study_sessions;
drop trigger if exists ast_study_ai_quiz_passed_xp_insert on public.ast_study_ai_quiz_attempts;
drop trigger if exists ast_study_ai_quiz_passed_xp_update on public.ast_study_ai_quiz_attempts;
