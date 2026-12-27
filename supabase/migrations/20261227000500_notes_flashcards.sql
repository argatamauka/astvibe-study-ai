create unique index if not exists ast_study_ai_notes_user_lesson_unique
  on public.ast_study_ai_notes(user_id, lesson_id)
  where lesson_id is not null;

create table if not exists public.astvibe_flashcard_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_id uuid not null,
  lesson_id uuid not null,
  term_index integer not null check (term_index between 0 and 2),
  is_mastered boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint astvibe_flashcard_progress_user_lesson_term_key
    unique (user_id, lesson_id, term_index)
);

alter table public.astvibe_flashcard_progress enable row level security;
revoke all on public.astvibe_flashcard_progress from public, anon;
grant select, insert, update on public.astvibe_flashcard_progress to authenticated;

drop policy if exists astvibe_flashcard_progress_select_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_select_own
  on public.astvibe_flashcard_progress for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists astvibe_flashcard_progress_insert_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_insert_own
  on public.astvibe_flashcard_progress for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists astvibe_flashcard_progress_update_own on public.astvibe_flashcard_progress;
create policy astvibe_flashcard_progress_update_own
  on public.astvibe_flashcard_progress for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.get_astvibe_lesson_notes(p_mission_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_notes jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not exists (select 1 from private.missions where id=p_mission_id and user_id=v_user_id) then
    raise exception 'Mission not found' using errcode = '42501';
  end if;
  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'lesson_id', lesson_id,
        'content', content,
        'updated_at', updated_at
      ) order by updated_at desc
    ),
    '[]'::jsonb
  )
  into v_notes
  from public.ast_study_ai_notes
  where user_id=v_user_id and mission_id=p_mission_id and lesson_id is not null;
  return v_notes;
end;
$function$;

create or replace function public.save_astvibe_lesson_note(
  p_mission_id uuid,
  p_lesson_id uuid,
  p_content text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lesson_title text;
  v_content text := coalesce(p_content, '');
  v_note_id uuid;
  v_xp_awarded boolean := false;
  v_updated_at timestamptz;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_mission_id is null or p_lesson_id is null or pg_catalog.char_length(v_content) > 10000 then
    raise exception 'Invalid lesson note input' using errcode = '22023';
  end if;

  select title into v_lesson_title
  from private.lessons
  where id=p_lesson_id and mission_id=p_mission_id and user_id=v_user_id
    and status <> 'locked';
  if not found then raise exception 'Lesson not found or locked' using errcode = '42501'; end if;

  insert into public.ast_study_ai_notes(user_id, mission_id, lesson_id, title, content)
  values (v_user_id, p_mission_id, p_lesson_id, 'Catatan · ' || v_lesson_title, v_content)
  on conflict (user_id, lesson_id) where lesson_id is not null
  do update set
    title=excluded.title,
    content=excluded.content,
    updated_at=pg_catalog.now()
  returning id, updated_at into v_note_id, v_updated_at;

  if pg_catalog.char_length(pg_catalog.btrim(v_content)) >= 12 then
    v_xp_awarded := public.award_astvibe_xp('note_written', p_lesson_id);
  end if;
  if pg_catalog.char_length(pg_catalog.btrim(v_content)) > 0 then
    perform public.record_daily_streak();
  end if;

  return pg_catalog.jsonb_build_object(
    'note_id', v_note_id,
    'lesson_id', p_lesson_id,
    'content', v_content,
    'updated_at', v_updated_at,
    'xp_awarded', v_xp_awarded
  );
end;
$function$;

create or replace function public.get_astvibe_flashcard_progress(p_mission_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_progress jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not exists (select 1 from private.missions where id=p_mission_id and user_id=v_user_id) then
    raise exception 'Mission not found' using errcode = '42501';
  end if;
  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'lesson_id', lesson_id,
        'term_index', term_index,
        'is_mastered', is_mastered
      )
    ),
    '[]'::jsonb
  )
  into v_progress
  from public.astvibe_flashcard_progress
  where user_id=v_user_id and mission_id=p_mission_id;
  return v_progress;
end;
$function$;

create or replace function public.set_astvibe_flashcard_mastered(
  p_mission_id uuid,
  p_lesson_id uuid,
  p_term_index integer,
  p_is_mastered boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_progress_id uuid;
  v_was_mastered boolean := false;
  v_xp_awarded boolean := false;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_mission_id is null or p_lesson_id is null or p_term_index not between 0 and 2 then
    raise exception 'Invalid flashcard progress input' using errcode = '22023';
  end if;
  if not exists (
    select 1 from private.lessons
    where id=p_lesson_id and mission_id=p_mission_id and user_id=v_user_id and status <> 'locked'
  ) then
    raise exception 'Lesson not found or locked' using errcode = '42501';
  end if;

  select id, is_mastered into v_progress_id, v_was_mastered
  from public.astvibe_flashcard_progress
  where user_id=v_user_id and lesson_id=p_lesson_id and term_index=p_term_index
  for update;

  if not found then
    insert into public.astvibe_flashcard_progress(user_id, mission_id, lesson_id, term_index, is_mastered)
    values (v_user_id, p_mission_id, p_lesson_id, p_term_index, coalesce(p_is_mastered,false))
    returning id into v_progress_id;
  else
    update public.astvibe_flashcard_progress
    set is_mastered=coalesce(p_is_mastered,false), updated_at=pg_catalog.now()
    where id=v_progress_id;
  end if;

  if coalesce(p_is_mastered,false) then
    v_xp_awarded := public.award_astvibe_xp('flashcard_mastered', v_progress_id);
    perform public.record_daily_streak();
  end if;

  return pg_catalog.jsonb_build_object(
    'progress_id', v_progress_id,
    'is_mastered', coalesce(p_is_mastered,false),
    'xp_awarded', v_xp_awarded
  );
end;
$function$;

revoke all on function public.get_astvibe_lesson_notes(uuid) from public, anon;
revoke all on function public.save_astvibe_lesson_note(uuid,uuid,text) from public, anon;
revoke all on function public.get_astvibe_flashcard_progress(uuid) from public, anon;
revoke all on function public.set_astvibe_flashcard_mastered(uuid,uuid,integer,boolean) from public, anon;
grant execute on function public.get_astvibe_lesson_notes(uuid) to authenticated;
grant execute on function public.save_astvibe_lesson_note(uuid,uuid,text) to authenticated;
grant execute on function public.get_astvibe_flashcard_progress(uuid) to authenticated;
grant execute on function public.set_astvibe_flashcard_mastered(uuid,uuid,integer,boolean) to authenticated;
