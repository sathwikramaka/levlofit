-- Powerlifting gets a level ladder (Levlofit Encyclopedia 17, section 4; owner request 2026-12-22). Until now it had no
-- curriculum rows, so the level check showed nothing for it and generate-plan's roadmap fell back to a generic step.
-- Levels 0 to 4 only: Level 5 stays without a row, as the doc proposes none. Thresholds are Levlofit coaching rules,
-- not research findings. The doc's rows for cycling, swimming and walking are not added: those goals were removed
-- from goal_catalog on 2026-09-29 (20260929140000_trim_goal_catalog), so their rows would have no goal to belong to.
-- Order at release: any time; generate-plan reads these rows when it builds a plan and needs no redeploy for them.
insert into public.curriculum_levels (goal, level, title, practice, advance_when, coach_recommended, source) values
('powerlifting', 0, 'Learn the lifts', array['Box squat, 3×10 controlled','Hip hinge drill, 3×10 controlled','Push-up, 3×10 controlled','Row, 3×10 controlled'], 'All four patterns pass with control.', false, 'Levlofit Encyclopedia 03 (coaching rule)'),
('powerlifting', 1, 'Linear start', array['3 full-body days a week','Squat, bench press and deadlift, 3×5, stopping 2–3 reps short of failure (RIR 2–3)','Add 2.5–5 kg when every rep is done'], 'Progress stalls twice on 2 of the 3 lifts.', false, 'ACSM 2009 progression models; Levlofit Encyclopedia 03'),
('powerlifting', 2, 'Weekly progression', array['Heavy, medium and light days in the week','3–5 sets of 3–6 reps on the main lifts at about 75–85% of your best single'], 'Squat your best 5 reps at 1.25× body weight (men) or 1.0× (women).', false, 'Williams 2017 (periodised training); Levlofit coaching rule'),
('powerlifting', 3, 'Training blocks', array['4–6 week blocks: volume first, then strength','A lighter week at the end of each block'], 'A repeatable best-single test after a block.', false, 'Bell 2023 (deloading consensus); Levlofit coaching rule'),
('powerlifting', 4, 'Peaking', array['Taper before a test day or meet','Practise singles and competition commands'], 'A meet or test-day result.', true, 'Levlofit coaching rule');

update public.goal_catalog set curriculum = true where id = 'powerlifting';
