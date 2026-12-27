create or replace function public.get_hard_quiz_session(
  p_mission_id uuid,
  p_session_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_batches jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_mission_id is null or p_session_id is null then
    raise exception 'mission_id and session_id are required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from private.missions
    where id=p_mission_id and user_id=v_user_id
  ) then
    raise exception 'Mission not found or not owned by current user' using errcode = '42501';
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'batch_id', b.id,
        'batch_number', b.batch_number,
        'submitted', a.id is not null,
        'result', case when a.id is null then null else
          pg_catalog.jsonb_build_object(
            'correct_answers', a.correct_answers,
            'score', a.score,
            'xp_awarded', a.xp_awarded,
            'created_at', a.created_at
          )
        end,
        'questions', coalesce((
          select pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'id', q.id,
              'position', q.position,
              'question', q.question,
              'options', q.options,
              'selected_index', answer.selected_index,
              'correct_index', case when a.id is not null then q.correct_index else null end,
              'is_correct', case when a.id is not null then answer.selected_index=q.correct_index else null end,
              'correct_answer', case when a.id is not null then q.options->>q.correct_index else null end,
              'explanation', case when a.id is not null then q.explanation else null end
            ) order by q.position
          )
          from private.hard_quiz_questions q
          left join lateral (
            select (answer_item.value->>'selected_index')::integer as selected_index
            from pg_catalog.jsonb_array_elements(coalesce(a.answers,'[]'::jsonb)) as answer_item(value)
            where answer_item.value->>'question_id'=q.id::text
            limit 1
          ) answer on true
          where q.batch_id=b.id and q.user_id=v_user_id
        ), '[]'::jsonb)
      )
      order by b.batch_number
    ),
    '[]'::jsonb
  )
  into v_batches
  from private.hard_quiz_batches b
  left join private.hard_quiz_attempts a
    on a.batch_id=b.id and a.user_id=v_user_id
  where b.user_id=v_user_id
    and b.mission_id=p_mission_id
    and b.session_id=p_session_id;

  return pg_catalog.jsonb_build_object(
    'mission_id', p_mission_id,
    'session_id', p_session_id,
    'batches', v_batches
  );
end;
$function$;

revoke all on function public.get_hard_quiz_session(uuid,uuid) from public, anon;
grant execute on function public.get_hard_quiz_session(uuid,uuid) to authenticated;
