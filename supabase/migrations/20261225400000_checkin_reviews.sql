-- Coach reviews (owner request 2026-12-25: coach the whole way, not only until a plan exists): 'weekly_review' once a
-- week and 'monthly_review' every fourth week (rules in _shared/reviews.ts).
-- Schema only: the allowed kinds gain two values; every existing row stays valid. Apply before coach-chat is deployed;
-- a coach-chat that meets a database without this asks only what it asked before.
alter table public.coach_checkins drop constraint if exists coach_checkins_kind_check;
alter table public.coach_checkins add constraint coach_checkins_kind_check check (kind in (
  'level_test', 'week_one', 'food_setup', 'extras_body', 'retest', 'stall', 'too_hard', 'pain', 'low_recovery',
  'food_off', 'fewer_sessions', 'stopped_logging', 'back_after_break', 'health_refresh', 'about_you',
  'weekly_review', 'monthly_review'
));
