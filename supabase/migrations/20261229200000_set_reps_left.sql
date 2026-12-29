-- Owner request 2026-12-29 (work like a real coach): after the last set of a lift the coach asks how many more repetitions they
-- could have done, and next time's weight follows the answer. 0: none, 2: one to three, 4: four or more. Empty: not asked.
-- Only an empty column is added; no row is changed. Apply before the app: it reads and writes this column.
-- Rollback: alter table public.set_logs drop column reps_left;

alter table public.set_logs add column if not exists reps_left smallint constraint set_logs_reps_left_check check (reps_left between 0 and 10);
grant insert (reps_left) on public.set_logs to authenticated;
