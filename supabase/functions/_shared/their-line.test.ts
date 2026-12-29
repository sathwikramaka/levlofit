import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckinFacts } from './checkins.ts';
import { theirLine } from './their-line.ts';

const today = '2026-12-28', ago = (n: number) => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10);
const facts = (over: Partial<CheckinFacts> = {}): CheckinFacts => ({
  today, planCreatedAt: ago(90), startedAt: ago(90), daysPerWeek: 3, mainGoal: null, weightGoal: 'cut', kcalTarget: 2000, proteinTarget: 120, medicalHold: false, pregnant: false, levelTests: [],
  workouts: [], lifts: [], weights: [], foodDays: [], daily: [], tests: [], past: [], phaseSince: ago(90), weightBand: [0.5, 1], ...over,
} as CheckinFacts);
const BENCH = 'EIeI8Vf', sets = (day: string, kg: number, reps: number[]) => reps.map((r) => ({ exercise: BENCH, day, reps: r, kg }));
const work = (days: number[], rpe = 7) => days.map((d) => ({ day: ago(d), goal: null, rpe, notes: null }));
const says = (id: string, f: CheckinFacts, m = 'when should I add weight on bench', food = true) => theirLine(id, m, f, null, food) ?? '';

test('the log decides: next weight, restart after a break, lighter week, pace of a cut', () => {
  assert.match(says('add-weight', facts({ workouts: work([2]), lifts: sets(ago(2), 40, [12, 12, 12]) })), /Every set reached 12, so go up next time/);
  assert.match(says('add-weight', facts({ workouts: work([2]), lifts: sets(ago(2), 40, [12, 11, 9]) })), /Stay there until every set reaches 12/);
  const easy = sets(ago(2), 40, [12, 11, 9]).map((s, i) => ({ ...s, left: i === 2 ? 4 : null })); // the same step as the session screen (progression.dart)
  assert.match(says('add-weight', facts({ workouts: work([2]), lifts: easy })), /4 or more were left[^]*take 42.5 kg/);
  assert.match(says('add-weight', facts({ workouts: work([2], 9), lifts: easy })), /Stay there/);
  assert.match(says('add-weight', facts({ workouts: work([2], 9), lifts: sets(ago(2), 40, [12, 12, 12]) })), /felt very hard/);
  assert.match(says('add-weight', facts({ workouts: [{ day: ago(2), goal: null, rpe: 6, notes: 'pain: stopped' }], lifts: sets(ago(2), 40, [12, 12, 12]) })), /nothing goes up now/);
  assert.match(says('add-weight', facts({ workouts: work([20]), lifts: sets(ago(20), 40, [12, 12, 12]) })), /Start lighter this time/);
  for (const [away, now] of [[21, '35 kg now'], [60, '27.5 kg now'], [200, '20 kg now']] as const)
    assert.ok(says('comeback', facts({ workouts: work([away]), lifts: sets(ago(away), 40, [10, 10]) })).includes(now), `${away}`);
  // The numbers in the message come before the log (live test 2026-12-29).
  const said = (m: string) => theirLine('add-weight', m, facts({ workouts: work([2]) }), null, true) ?? '';
  assert.match(said('squats, 3 sets of 15 at 40kg, keep it or 45?'), /15 reps at 40 kg[^]*go up to 42.5 kg/);
  assert.match(said('bench 60 kg 9 reps, more weight?'), /Stay there until every set reaches 12, then take 62.5 kg/);
  assert.match(says('missed-week', facts({ workouts: work([9]) })), /9 days ago[^]*usual weights/);
  const weeks = Array.from({ length: 24 }, (_, i) => [1 + i * 7, 3 + i * 7, 5 + i * 7]).flat().filter((d) => d < 60);
  assert.match(says('overtraining', facts({ workouts: work(weeks, 9) })), /Take the lighter week now/);
  assert.match(says('overtraining', facts({ workouts: work(weeks, 6) })), /no sign in it yet/);
  const weights = (perDay: number) => Array.from({ length: 6 }, (_, i) => ({ day: ago(35 - i * 7), kg: 80 - perDay * i * 7 }));
  assert.match(says('keep-it-off', facts({ weights: weights(0.2) })), /faster than the 1%[^]*a little more/);
  assert.match(says('keep-it-off', facts({ weights: weights(0.08) })), /on plan, so change nothing/);
  assert.match(says('diet-break', facts()), /for 12 weeks\. Two weeks at normal food fit now/);
});

test('a hold, a pregnancy, a food hold or a hard time with food keeps the log out', () => {
  const f = { workouts: work([21]), lifts: sets(ago(21), 40, [10]) };
  assert.equal(says('comeback', facts({ ...f, medicalHold: true })), ''); assert.equal(says('comeback', facts({ ...f, pregnant: true })), '');
  assert.equal(says('diet-break', facts(), 'x', false), ''); assert.equal(says('diet-break', facts({ foodHold: true })), '');
});
