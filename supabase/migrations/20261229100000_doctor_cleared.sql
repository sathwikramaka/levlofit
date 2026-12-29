-- Owner request 2026-12-29 (work like a real coach): people on light training had no way back to normal training, although every
-- text says "until a doctor clears you". This column holds what they say a doctor has allowed: normal training beside a long-term
-- condition (the health answer it is for) or a BMI of 40 and over ('high_bmi'), and apart from that a slow weight change
-- ('weight_change'). A health answer given later is not in the list, so training is light again. Warning signs and weight lost
-- without trying cannot be in it. Plan engine 3.16 reads it (heldFlags).
-- Only a column with an empty default is added; no row is changed. Apply before generate-plan, coach-chat and the app.
-- Rollback: alter table public.profiles drop column doctor_cleared;

alter table public.profiles
  add column if not exists doctor_cleared text[] not null default '{}'
    constraint profiles_doctor_cleared_check check (doctor_cleared <@ array[
      'heart_condition', 'other_medical', 'chronic_medicine', 'bone_joint', 'diabetes', 'thyroid', 'recent_birth', 'high_bmi', 'weight_change'
    ]::text[]);

grant update (doctor_cleared) on public.profiles to authenticated;
