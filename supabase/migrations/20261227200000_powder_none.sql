-- Sign-up now asks which protein powder someone uses (owner request 2026-12-27). 'none' is their answer "No, food only"; null
-- stays "not asked yet" (an account from before), so only those are still asked by the coach.
alter table public.dietary_profiles drop constraint if exists dietary_profiles_protein_powder_check;
alter table public.dietary_profiles add constraint dietary_profiles_protein_powder_check
  check (protein_powder in ('none', 'whey', 'plant', 'yeast', 'soy', 'pea', 'egg'));
