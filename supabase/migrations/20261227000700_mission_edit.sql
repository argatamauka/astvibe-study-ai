create or replace function public.update_mission_details(
  p_mission_id uuid,
  p_title text,
  p_description text,
  p_goal text,
  p_group_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_group_id uuid;
  v_mission private.missions%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_mission_id is null
     or nullif(pg_catalog.btrim(p_title), '') is null
     or pg_catalog.char_length(p_title) > 160
     or pg_catalog.char_length(coalesce(p_description,'')) > 2000
     or pg_catalog.char_length(coalesce(p_goal,'')) > 2000 then
    raise exception 'Invalid mission details' using errcode = '22023';
  end if;

  select * into v_mission
  from private.missions
  where id=p_mission_id and user_id=v_user_id
  for update;
  if not found then raise exception 'Mission not found or not owned by current user' using errcode = '42501'; end if;

  if p_group_id is not null then
    select id into v_group_id
    from private.mission_groups
    where id=p_group_id and user_id=v_user_id;
    if not found then raise exception 'Mission group not found or not owned by current user' using errcode = '42501'; end if;
  end if;

  update private.missions
  set title=pg_catalog.btrim(p_title),
      description=coalesce(p_description,''),
      goal=coalesce(p_goal,''),
      group_id=v_group_id,
      updated_at=pg_catalog.clock_timestamp()
  where id=p_mission_id and user_id=v_user_id;

  return pg_catalog.jsonb_build_object(
    'mission_id',p_mission_id,
    'title',pg_catalog.btrim(p_title),
    'description',coalesce(p_description,''),
    'goal',coalesce(p_goal,''),
    'group_id',v_group_id,
    'updated_at',pg_catalog.clock_timestamp()
  );
end;
$function$;

revoke all on function public.update_mission_details(uuid,text,text,text,uuid) from public, anon;
grant execute on function public.update_mission_details(uuid,text,text,text,uuid) to authenticated;
