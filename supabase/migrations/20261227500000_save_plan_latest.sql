-- A settings change and back within two minutes kept the plan of the first change: save_generated_plan reused any equal plan of
-- the last two minutes, while the app shows the newest. It now reuses only the newest plan, so a retry still stores nothing
-- twice and going back stores the plan again. Function only: no table and no row changes. Same grants as before.
create or replace function public.save_generated_plan(p_user uuid, p_engine text, p_input jsonb, p_plan jsonb)
returns table (id uuid, reused boolean)
language plpgsql security invoker set search_path = ''
as $$
declare
  existing uuid;
begin
  perform 1 from public.profiles p where p.id = p_user for update;
  if not found then
    raise exception 'no profile' using errcode = 'P0002';
  end if;
  select g.id into existing
    from (select l.id, l.engine_version, l.input, l.created_at from public.generated_plans l
            where l.user_id = p_user order by l.created_at desc limit 1) g
    where g.engine_version = p_engine and g.input = p_input and g.created_at > now() - interval '2 minutes';
  if existing is null then
    insert into public.generated_plans (user_id, engine_version, input, plan)
      values (p_user, p_engine, p_input, p_plan) returning generated_plans.id into existing;
    reused := false;
  else
    reused := true;
  end if;
  update public.profiles set onboarding_complete = true where profiles.id = p_user;
  id := existing;
  return next;
end;
$$;
revoke execute on function public.save_generated_plan(uuid, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_generated_plan(uuid, text, jsonb, jsonb) to service_role;

-- Rollback: run the function of 20261103200000_save_generated_plan.sql again.
