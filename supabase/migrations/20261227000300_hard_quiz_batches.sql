create table if not exists private.hard_quiz_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_id uuid not null,
  session_id uuid not null,
  batch_number smallint not null check (batch_number between 1 and 4),
  model text,
  created_at timestamptz not null default clock_timestamp(),
  constraint hard_quiz_batches_mission_user_fkey
    foreign key (mission_id, user_id)
    references private.missions(id, user_id) on delete cascade,
  constraint hard_quiz_batches_id_user_key unique (id, user_id),
  constraint hard_quiz_batches_session_number_key
    unique (user_id, mission_id, session_id, batch_number)
);

create table if not exists private.hard_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  question text not null check (char_length(btrim(question)) between 1 and 2000),
  options jsonb not null check (
    jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4
  ),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null check (char_length(btrim(explanation)) between 1 and 4000),
  created_at timestamptz not null default clock_timestamp(),
  constraint hard_quiz_questions_batch_user_fkey
    foreign key (batch_id, user_id)
    references private.hard_quiz_batches(id, user_id) on delete cascade,
  constraint hard_quiz_questions_batch_position_key unique (batch_id, position)
);

create table if not exists private.hard_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null,
  correct_answers smallint not null check (correct_answers between 0 and 3),
  score numeric(5,2) not null check (score between 0 and 100),
  xp_awarded integer not null default 0 check (xp_awarded between 0 and 95),
  created_at timestamptz not null default clock_timestamp(),
  constraint hard_quiz_attempts_batch_user_fkey
    foreign key (batch_id, user_id)
    references private.hard_quiz_batches(id, user_id) on delete cascade,
  constraint hard_quiz_attempts_batch_user_key unique (batch_id, user_id)
);

alter table private.hard_quiz_batches enable row level security;
alter table private.hard_quiz_questions enable row level security;
alter table private.hard_quiz_attempts enable row level security;
revoke all on private.hard_quiz_batches, private.hard_quiz_questions, private.hard_quiz_attempts
  from public, anon, authenticated;

alter table public.ast_study_ai_xp_events
  drop constraint if exists ast_study_ai_xp_events_event_type_check;
alter table public.ast_study_ai_xp_events
  add constraint ast_study_ai_xp_events_event_type_check
  check (event_type = any (array[
    'quiz_passed'::text,
    'study_session'::text,
    'lesson_completed'::text,
    'hard_quiz_correct'::text,
    'hard_quiz_perfect'::text,
    'mission_generated'::text,
    'lesson_generated'::text,
    'note_written'::text,
    'flashcard_mastered'::text
  ]));

create or replace function public.create_hard_quiz_batch(
  p_mission_id uuid,
  p_session_id uuid,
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
  if p_mission_id is null or p_session_id is null
     or p_batch_number is null or p_batch_number < 1 or p_batch_number > 4
     or p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) <> 3 then
    raise exception 'Invalid hard quiz batch payload' using errcode = '22023';
  end if;
  if not exists (
    select 1 from private.missions m
    where m.id = p_mission_id and m.user_id = v_user_id
  ) then
    raise exception 'Mission tidak ditemukan' using errcode = '42501';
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
  where user_id = v_user_id
    and mission_id = p_mission_id
    and session_id = p_session_id;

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
      v_batch_id,
      v_user_id,
      v_position,
      v_item->>'question',
      v_item->'options',
      (v_item->>'correct_index')::smallint,
      v_item->>'explanation'
    )
    returning id into v_question_id;

    v_safe_questions := v_safe_questions || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'id', v_question_id,
        'position', v_position,
        'question', v_item->>'question',
        'options', v_item->'options'
      )
    );
  end loop;

  return pg_catalog.jsonb_build_object(
    'batch_id', v_batch_id,
    'batch_number', p_batch_number,
    'questions', v_safe_questions
  );
end;
$function$;

create or replace function public.get_hard_quiz_batch(p_batch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_batch private.hard_quiz_batches%rowtype;
  v_questions jsonb;
  v_attempt jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_batch
  from private.hard_quiz_batches
  where id = p_batch_id and user_id = v_user_id;
  if not found then
    raise exception 'Batch Quiz Sulit tidak ditemukan' using errcode = '42501';
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', q.id,
        'position', q.position,
        'question', q.question,
        'options', q.options
      ) order by q.position
    ),
    '[]'::jsonb
  )
  into v_questions
  from private.hard_quiz_questions q
  where q.batch_id = v_batch.id and q.user_id = v_user_id;

  select pg_catalog.jsonb_build_object(
    'correct_answers', a.correct_answers,
    'score', a.score,
    'xp_awarded', a.xp_awarded,
    'created_at', a.created_at
  )
  into v_attempt
  from private.hard_quiz_attempts a
  where a.batch_id = v_batch.id and a.user_id = v_user_id;

  return pg_catalog.jsonb_build_object(
    'batch_id', v_batch.id,
    'batch_number', v_batch.batch_number,
    'session_id', v_batch.session_id,
    'questions', v_questions,
    'attempt', v_attempt
  );
end;
$function$;

create or replace function public.grade_hard_quiz_batch(
  p_batch_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_batch private.hard_quiz_batches%rowtype;
  v_question private.hard_quiz_questions%rowtype;
  v_answer jsonb;
  v_selected integer;
  v_is_correct boolean;
  v_correct integer := 0;
  v_xp integer := 0;
  v_feedback jsonb := '[]'::jsonb;
  v_attempt_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array'
     or jsonb_array_length(p_answers) <> 3 then
    raise exception 'Jawaban harus mencakup tepat 3 soal' using errcode = '22023';
  end if;

  select * into v_batch
  from private.hard_quiz_batches
  where id = p_batch_id and user_id = v_user_id
  for update;
  if not found then
    raise exception 'Batch Quiz Sulit tidak ditemukan' using errcode = '42501';
  end if;

  if exists (
    select 1 from private.hard_quiz_attempts
    where batch_id = p_batch_id and user_id = v_user_id
  ) then
    raise exception 'Batch ini sudah diperiksa' using errcode = '23505';
  end if;

  for v_question in
    select * from private.hard_quiz_questions
    where batch_id = p_batch_id and user_id = v_user_id
    order by position
  loop
    select value into v_answer
    from jsonb_array_elements(p_answers)
    where value->>'question_id' = v_question.id::text;

    if v_answer is null then
      raise exception 'Jawaban untuk setiap soal wajib diisi' using errcode = '22023';
    end if;
    v_selected := (v_answer->>'selected_index')::integer;
    if v_selected not between 0 and 3 then
      raise exception 'Pilihan jawaban tidak valid' using errcode = '22023';
    end if;

    v_is_correct := v_selected = v_question.correct_index;
    if v_is_correct then v_correct := v_correct + 1; end if;

    v_feedback := v_feedback || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'question_id', v_question.id,
        'selected_index', v_selected,
        'correct_index', v_question.correct_index,
        'is_correct', v_is_correct,
        'correct_answer', v_question.options->>v_question.correct_index,
        'explanation', v_question.explanation
      )
    );
  end loop;

  v_xp := v_correct * 25 + case when v_correct = 3 then 20 else 0 end;

  insert into private.hard_quiz_attempts(
    batch_id, user_id, answers, correct_answers, score, xp_awarded
  )
  values (
    p_batch_id,
    v_user_id,
    p_answers,
    v_correct,
    (v_correct::numeric / 3) * 100,
    v_xp
  )
  returning id into v_attempt_id;

  insert into public.ast_study_ai_xp_events(user_id, event_type, source_id, points)
  select v_user_id, 'hard_quiz_correct', q.id, 25
  from private.hard_quiz_questions q
  join lateral (
    select (value->>'selected_index')::integer as selected_index
    from jsonb_array_elements(p_answers)
    where value->>'question_id' = q.id::text
  ) answer on true
  where q.batch_id = p_batch_id
    and answer.selected_index = q.correct_index
  on conflict (user_id, event_type, source_id) do nothing;

  if v_correct = 3 then
    insert into public.ast_study_ai_xp_events(user_id, event_type, source_id, points)
    values (v_user_id, 'hard_quiz_perfect', p_batch_id, 20)
    on conflict (user_id, event_type, source_id) do nothing;
  end if;

  perform public.record_daily_streak();

  return pg_catalog.jsonb_build_object(
    'attempt_id', v_attempt_id,
    'correct_answers', v_correct,
    'total_questions', 3,
    'score', (v_correct::numeric / 3) * 100,
    'xp_awarded', v_xp,
    'feedback', v_feedback
  );
end;
$function$;

revoke all on function public.create_hard_quiz_batch(uuid,uuid,integer,text,jsonb) from public, anon;
revoke all on function public.get_hard_quiz_batch(uuid) from public, anon;
revoke all on function public.grade_hard_quiz_batch(uuid,jsonb) from public, anon;
grant execute on function public.create_hard_quiz_batch(uuid,uuid,integer,text,jsonb) to authenticated;
grant execute on function public.get_hard_quiz_batch(uuid) to authenticated;
grant execute on function public.grade_hard_quiz_batch(uuid,jsonb) to authenticated;
