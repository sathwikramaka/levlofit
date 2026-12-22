-- Coach check-in 'about_you' (owner request 2026-12-22: the coach should ask what his own coach prompt asked first,
-- "skinny fat" included, without making day one longer). After the first logged session, one card asks only what is
-- still unknown: build (profiles.body_type), the day outside training (daily_activity) and sleep (sleep_hours).
-- Schema only: the allowed kinds gain one value; every existing row stays valid. Deploy coach-chat after this.
alter table public.coach_checkins drop constraint if exists coach_checkins_kind_check;
alter table public.coach_checkins add constraint coach_checkins_kind_check check (kind in (
  'level_test', 'week_one', 'food_setup', 'extras_body', 'retest', 'stall', 'too_hard', 'pain', 'low_recovery',
  'food_off', 'fewer_sessions', 'stopped_logging', 'back_after_break', 'health_refresh', 'about_you'
));
