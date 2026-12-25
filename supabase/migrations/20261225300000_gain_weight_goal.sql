-- Owner request 2026-12-25: "Gain weight" as a goal of its own at sign-up, for people who are thin and want to weigh more.
-- 1. profiles.weight_goal and plan_changes.value take 'gain' beside 'bulk' (gain muscle). Plan engine 3.12 gives it 300 to
--    500 extra kcal a day (NHS); a bulk stays at 5 to 15%.
-- 2. profiles.health_flags takes 'unplanned_loss' (weight lost without trying): a medical hold like the other flags, since a
--    doctor should find the cause first.
-- Only checks get wider: no row is read, changed or refused that was allowed before. Apply before generate-plan and
-- coach-chat; the app that offers the goal comes last.
-- Rollback: put the older lists back, after moving any 'gain' to 'bulk' and removing 'unplanned_loss' from health_flags.

alter table public.profiles drop constraint if exists profiles_weight_goal_check;
alter table public.profiles add constraint profiles_weight_goal_check
  check (weight_goal in ('cut', 'bulk', 'gain', 'recomp', 'maintain', 'general'));

alter table public.profiles drop constraint if exists profiles_health_flags_check;
alter table public.profiles add constraint profiles_health_flags_check check (health_flags <@ array[
  'heart_condition', 'chest_pain', 'dizziness', 'other_medical', 'chronic_medicine', 'bone_joint', 'supervised_only',
  'diabetes', 'thyroid', 'breathless', 'pregnancy', 'recent_birth', 'unplanned_loss'
]::text[]);

-- The plan_changes check was made without a name (20261029200000), so it is found by what it says.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.plan_changes'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%recomp%'
  loop
    execute format('alter table public.plan_changes drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.plan_changes add constraint plan_changes_weight_goal_check
  check (field <> 'weight_goal' or value in ('cut', 'bulk', 'gain', 'recomp', 'maintain', 'general'));
