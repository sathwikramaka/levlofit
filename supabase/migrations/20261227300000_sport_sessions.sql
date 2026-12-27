-- Sessions of their own for calisthenics, powerlifting and kettlebell (owner request 2026-12-27).
-- 1. The 16 catalogue rows these sessions use. set_logs.exercise_id points at public.exercises, so a missing row would lose a
--    set. They are part of the 2026-09-29 import; a database without that import gets them here, any other keeps its own rows.
insert into public.exercises (id, name, gif_url, body_parts, equipment, target_muscles, secondary_muscles) values
('ZA8b5hc', 'kettlebell goblet squat', 'https://static.exercisedb.dev/media/ZA8b5hc.gif', array['upper legs']::text[], array['kettlebell']::text[], array['glutes']::text[], array['quadriceps', 'hamstrings', 'calves']::text[]),
('rg59QCH', 'Kettlebell Single-Arm Floor Press', 'https://static.exercisedb.dev/media/rg59QCH.gif', array['chest']::text[], array['kettlebell']::text[], array['pectorals']::text[], array['triceps', 'deltoids']::text[]),
('g9AsZ8P', 'Kettlebell Single-Arm Row', 'https://static.exercisedb.dev/media/g9AsZ8P.gif', array['back']::text[], array['kettlebell']::text[], array['upper back']::text[], array['biceps', 'forearms']::text[]),
('yCvYdi7', 'Kettlebell Single-Arm Military Press To The Side', 'https://static.exercisedb.dev/media/yCvYdi7.gif', array['shoulders']::text[], array['kettlebell']::text[], array['deltoids']::text[], array['triceps', 'core']::text[]),
('LHWF7us', 'kettlebell hang clean', 'https://static.exercisedb.dev/media/LHWF7us.gif', array['upper legs']::text[], array['kettlebell']::text[], array['hamstrings']::text[], array['glutes', 'quadriceps', 'calves']::text[]),
('uTBt1HV', 'scapular pull-up', 'https://static.exercisedb.dev/media/uTBt1HV.gif', array['back']::text[], array['bodyweight']::text[], array['trapezius']::text[], array['biceps', 'rhomboids', 'rear deltoids']::text[]),
('rmEukuS', 'single leg bridge with outstretched leg', 'https://static.exercisedb.dev/media/rmEukuS.gif', array['upper legs']::text[], array['bodyweight']::text[], array['glutes']::text[], array['hamstrings', 'quadriceps']::text[]),
('HMzLjXx', 'weighted pull-up', 'https://static.exercisedb.dev/media/HMzLjXx.gif', array['back']::text[], array['weighted']::text[], array['latissimus dorsi']::text[], array['biceps', 'forearms']::text[]),
('i5cEhka', 'decline push-up', 'https://static.exercisedb.dev/media/i5cEhka.gif', array['chest']::text[], array['bodyweight']::text[], array['pectorals']::text[], array['triceps', 'deltoids']::text[]),
('A9qxk2F', 'archer push up', 'https://static.exercisedb.dev/media/A9qxk2F.gif', array['chest']::text[], array['bodyweight']::text[], array['pectorals']::text[], array['triceps', 'deltoids', 'core']::text[]),
('nqs5HGV', 'Single Leg Squat (Pistol)', 'https://static.exercisedb.dev/media/nqs5HGV.gif', array['upper legs']::text[], array['bodyweight']::text[], array['glutes']::text[], array['quadriceps', 'hamstrings', 'calves']::text[]),
('UpWmA5E', 'l-sit on floor', 'https://static.exercisedb.dev/media/UpWmA5E.gif', array['waist']::text[], array['bodyweight']::text[], array['abdominals']::text[], array['hip flexors']::text[]),
('K1vlode', 'weighted triceps dip on high parallel bars', 'https://static.exercisedb.dev/media/K1vlode.gif', array['upper arms']::text[], array['weighted']::text[], array['triceps']::text[], array['pectorals', 'deltoids']::text[]),
('zG0zs85', 'barbell front squat', 'https://static.exercisedb.dev/media/zG0zs85.gif', array['upper legs']::text[], array['barbell']::text[], array['glutes']::text[], array['quadriceps', 'hamstrings', 'calves', 'core']::text[]),
('J6Dx1Mu', 'barbell close-grip bench press', 'https://static.exercisedb.dev/media/J6Dx1Mu.gif', array['upper arms']::text[], array['barbell']::text[], array['triceps']::text[], array['pectorals', 'deltoids']::text[]),
('eZyBC3j', 'barbell bent over row', 'https://static.exercisedb.dev/media/eZyBC3j.gif', array['back']::text[], array['barbell']::text[], array['upper back']::text[], array['biceps', 'forearms']::text[])
on conflict (id) do nothing;

-- 2. Kettlebell gets a level ladder like the other sports, so its level check and roadmap have steps. Levlofit coaching rules.
insert into public.curriculum_levels (goal, level, title, practice, advance_when, coach_recommended, source) values
('kettlebell', 0, 'Learn the patterns', array['Goblet squat, 2×8 controlled','Hip hinge with one bell, 2×10 controlled','One-arm row and floor press, 2×8 each side','Loaded carry, 2 walks each side'], 'All patterns pass with control, back flat in the hinge.', false, 'Levlofit coaching rule'),
('kettlebell', 1, 'Grind strength', array['Goblet squat, floor press, row and overhead press, 2×8–12 each side','Romanian deadlift, 2×8–12','A heavier bell when every set reaches 12'], '10 overhead presses each side with the same bell, and 20 clean hip hinges.', false, 'Levlofit coaching rule'),
('kettlebell', 2, 'Swings and cleans', array['Two-hand swing, 3×10–15 from the hips','One-arm clean, 3×8 each side, landing softly','Presses, rows and squats, 3×8–12'], '3 sets of 15 swings with every rep reaching chest height by the hips, not the arms.', false, 'Otto 2012; Lake 2012; Levlofit coaching rule'),
('kettlebell', 3, 'Heavier bells', array['Swings, cleans and presses with a heavier bell, 3×8–12','Lunges and carries with load','A lighter week when the sessions stop feeling better'], 'An overhead press with about a third of your body weight, 5 each side (men), or a quarter (women).', false, 'Levlofit coaching rule'),
('kettlebell', 4, 'Snatch, get-up and sport', array['One-arm snatch and Turkish get-up','Timed sets','Competition technique'], 'Technique checked by a coach.', true, 'Levlofit coaching rule')
on conflict do nothing;

update public.goal_catalog set curriculum = true where id = 'kettlebell';
