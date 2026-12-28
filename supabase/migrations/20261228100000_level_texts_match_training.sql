-- The level texts say what the app trains (owner request 2026-12-28: evidence only, and nothing promised that is not there). Before,
-- they promised heavy, medium and light days, training blocks, specialisation and 3 to 5 sets; the sessions give 3 sets and progress by
-- weight, reps and harder versions. Goes live together with the app release that has engine 3.15.0.
update public.curriculum_levels c
set practice = v.practice, advance_when = coalesce(v.advance_when, c.advance_when), title = coalesce(v.title, c.title), source = v.source
from (values
  ('strength', 1, array['2–3 full-body sessions a week','2 sets of 8–12 per exercise','Stop about 2–4 reps short of failure (RIR 2–4)','Master squat, hinge, push, pull and brace'], null, null, 'Curriculum ch. 8; ACSM 2026'),
  ('strength', 2, array['The same moves with more weight, or a harder version','3 sets of 8–12 per exercise','Log every set, so the next one can go up'], null, null, 'Curriculum ch. 8; ACSM 2026'),
  ('strength', 3, array['With a barbell: main lifts, 3 sets of 3–6 heavy reps','The other exercises, 3 sets of 8–12','2 minutes of rest or more on the main lifts'], null, null, 'ACSM 2026; Schoenfeld 2017'),
  ('strength', 4, array['The same lifts with more weight','Test your best 5 reps again','A lighter week only when you are worn out'], null, null, 'ACSM 2026; Coleman 2024; Levlofit coaching rule'),
  ('powerlifting', 1, array['3 full-body days a week','Squat, bench press and deadlift, 2 sets of 8–12, stopping 2–3 reps short of failure (RIR 2–3)','Add the smallest weight step when every set reaches 12'], '10 clean reps on all three lifts, with more weight than in your first week.', null, 'ACSM 2026; Levlofit coaching rule'),
  ('powerlifting', 2, array['Squat, bench press and deadlift, 3 sets of 3–6 at about 80% of your best single or more','Their variations, 3 sets of 5–8','The other exercises, 3 sets of 8–12'], null, 'Heavy sets', 'ACSM 2026; Amdi 2026; Levlofit coaching rule'),
  ('powerlifting', 3, array['The same lifts with more weight','The bench press or a variation in every session','A lighter week only when you are worn out'], 'Squat your best 5 reps at 1.5× body weight (men) or 1.3× (women).', 'More weight', 'ACSM 2026; Coleman 2024; Levlofit coaching rule'),
  ('running', 4, array['One long run a week, up to 90 minutes','One run a week with fast parts','The other runs easy'], null, null, 'Milanović 2015; Rosenblat 2025; Levlofit coaching rule')
) as v(goal, level, practice, advance_when, title, source)
where c.goal = v.goal and c.level = v.level;

-- Muscle building and Aesthetic physique: the same steps, each with its own extra exercises.
update public.curriculum_levels c
set practice = v.practice, advance_when = coalesce(v.advance_when, c.advance_when), title = coalesce(v.title, c.title), source = v.source
from (values
  (2, array['3 sets of 8–12 per exercise','With weights: two extra exercises a session, for arms and shoulders, or shoulders, chest and back for Aesthetic physique','Without equipment: one extra exercise a session','With weights: 10 or more sets a week for each big muscle, if your days and minutes allow'], null, null, 'ACSM 2026; Pelland 2026'),
  (3, array['With weights: one more small exercise a session, if your minutes allow','Without equipment: harder versions of the same moves','A fifth session, if you have five days and do not run','Track body weight, waist and performance'], null, 'More weekly sets', 'Pelland 2026'),
  (4, array['The training of Level 3 with more weight, more reps and harder versions','Swap an exercise that stops working for you','A lighter week only when you are worn out'], 'Your numbers still go up on most exercises.', 'Keep adding', 'Pelland 2026; Coleman 2024; Levlofit coaching rule')
) as v(level, practice, advance_when, title, source)
where c.goal in ('bodybuilding', 'aesthetic') and c.level = v.level;
