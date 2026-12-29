import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAST_RUNS, fastRun, keepRun, type LoggedRun, LONGEST, NONSTOP, planRun, RUN_PLAN_FROM, RUN_STEPS, runFor, runStart, runState, runWords, testsForRunner } from './run-plan.ts';

type Case = { name: string; level: number; perWeek: number; minutes: number; held?: boolean; quick?: boolean; today: string; runs: [string, number, boolean?, boolean?, boolean?][]; // day, effort, stopped by pain, cut short, fast parts
  step: number; done: number; fast?: number; words: string };
const place = (runs: LoggedRun[], today: string, o: { level: number; perWeek: number; sessionMinutes: number; held?: boolean }) => {
  const { step, done, fast, returned, at } = runState(runStart(o.level, RUN_PLAN_FROM), runs, today, o);
  return { step, done, fast: fast!, returned, at };
};
const shared = JSON.parse(readFileSync(new URL('./run-plan.cases.json', import.meta.url), 'utf8')) as { from: string; steps: number[][]; longest: number[]; fast: number[][]; cases: Case[] };
test('running plan: the ladder both sides are checked against', () => {
  assert.deepEqual([shared.from, shared.steps, shared.longest, shared.fast], [RUN_PLAN_FROM, RUN_STEPS.map((s) => [s.run, s.walk, s.times]), LONGEST, FAST_RUNS.map((s) => [s.run, s.walk, s.times, s.easy])]);
});
for (const c of shared.cases) {
  test(`running plan: ${c.name}`, () => {
    const p = place(c.runs.map(([day, rpe, stopped, short, fast]) => ({ day, rpe, stopped: stopped ?? false, short, fast })), c.today, { level: c.level, perWeek: c.perWeek, sessionMinutes: c.minutes, held: c.held });
    assert.deepEqual([p.step, p.done, p.fast], [c.step, c.done, c.fast ?? 0]);
    assert.equal(runWords(runFor(p, c.perWeek, c.quick ? p.fast : null)), c.words);
  });
}

test('running plan: no step adds more than about a third of running time, and none takes longer than 30 minutes', () => {
  RUN_STEPS.forEach((s, i) => {
    assert.ok((s.run * s.times + s.walk * (s.times - 1)) / 60 <= 30, `step ${i}`);
    if (i) assert.ok((s.run * s.times) / (RUN_STEPS[i - 1].run * RUN_STEPS[i - 1].times) <= 1.34, `step ${i}`);
  });
  LONGEST.forEach((m, i) => assert.ok(!i || m / LONGEST[i - 1] <= 1.1 + 1e-9, `${m} min`));
});

test('running plan: back after two weeks, the first week has at most half the running and the second at most 70% (CSCCa and NSCA 2019)', () => {
  const week = (p: Parameters<typeof runFor>[0]) => [0, 1, 2].reduce((n, done) => { const r = runFor({ ...p, done }, 3); return n + r.run * r.times; }, 0);
  for (let step = 0; step < NONSTOP + LONGEST.length; step++) {
    const back = Math.max(0, step - 2), was = week({ step, done: 0 });
    assert.ok(week({ step: back, done: 0, returned: '2027-01-18', at: '2027-01-20' }) <= was * 0.5, `step ${step}, week 1`);
    assert.ok(week({ step: Math.min(step, back + 1), done: 0, returned: '2027-01-18', at: '2027-01-26' }) <= was * 0.7 + 1, `step ${step}, week 2`);
    assert.equal(week({ step, done: 0, returned: '2027-01-18', at: '2027-02-01' }), was);
  }
});

test('running plan: a run with fast parts is 30 minutes in all, at most 18 of them fast, and the last two take turns', () => {
  FAST_RUNS.forEach((s, i) => {
    assert.ok(s.easy >= 600 && s.easy + s.run * s.times + s.walk * (s.times - 1) < 1800, `run ${i}`);
    assert.ok(s.run * s.times <= 1080, `run ${i}`);
  });
  assert.deepEqual([8, 9, 10].map((n) => fastRun(n).times), [4, 1, 4]);
  assert.equal(planRun({ goals: [{ goal: 'running', kind: 'endurance', startLevel: 2, sessionsPerWeek: 2 }] }, [], '2027-01-04', { sessionMinutes: 45, easyOnly: true })!.quick, null);
});

test('running plan: a new runner with three easy runs a week reaches 30 minutes in 10 weeks and an hour in 18', () => {
  const runs: { day: string; rpe: number; stopped: boolean }[] = [], at = (n: number) => new Date(Date.UTC(2027, 0, 4 + n)).toISOString().slice(0, 10);
  const steps: number[] = [];
  for (let w = 0; w < 20; w++) {
    steps.push(place(runs, at(w * 7), { level: 0, perWeek: 3, sessionMinutes: 60 }).step);
    for (const d of [0, 2, 4]) runs.push({ day: at(w * 7 + d), rpe: 5, stopped: false });
  }
  assert.equal(steps.indexOf(NONSTOP), 10);
  assert.equal(steps.indexOf(NONSTOP + 8), 18);
  assert.equal(Math.max(...steps), NONSTOP + 8);
});

test('running plan: a rebuilt plan carries on where the runner is, and a new level never counts old runs twice', () => {
  const runs = ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-11'].map((day) => ({ day, goal: 'running', rpe: 5, notes: null }));
  const plan = (g: object) => ({ goals: [{ goal: 'strength', kind: 'strength', sessionsPerWeek: 2 }, { goal: 'running', kind: 'endurance', status: 'active', startLevel: 0, sessionsPerWeek: 3, ...g }] });
  const at = (p: Record<string, unknown>, today: string, more: typeof runs = []) => planRun(p, [...runs, ...more], today, { sessionMinutes: 45 })!;
  const now = at(plan({}), '2027-01-12');
  assert.deepEqual([now.step, now.done], [1, 1]);
  const { perWeek: _, quick: _q, ...kept } = now;
  const later = [{ day: '2027-01-13', goal: 'running', rpe: 5, notes: null }];
  assert.deepEqual([at(plan({ run: kept }), '2027-01-14', later).step, at(plan({ run: kept }), '2027-01-14', later).done], [1, 2]);
  assert.deepEqual(at(plan({ run: kept }), '2027-01-14', later), at(plan({}), '2027-01-14', later));
  assert.equal(planRun({ goals: [{ goal: 'strength', kind: 'strength', sessionsPerWeek: 3 }] }, runs, '2027-01-12', { sessionMinutes: 45 }), null);
  // Rebuilt in the middle of a three week break: three steps back in all, not once for each rebuild.
  const high = plan({ startLevel: 2 }), mid = at(high, '2027-01-26'), { perWeek: __, quick: _r, ...paused } = mid;
  assert.equal(mid.step, NONSTOP - 1);
  assert.equal(at(plan({ startLevel: 2, run: paused }), '2027-02-01').step, NONSTOP - 1);
});

test('running plan: a rebuild counts every run once, whatever the clock says', () => {
  const o = { perWeek: 3, sessionMinutes: 45 }, run = (day: string): LoggedRun => ({ day, rpe: 5, stopped: false }), a = run('2027-01-04'), b = run('2027-01-06');
  const built = (day: string, runs: LoggedRun[]) => runState(runStart(0, '2027-01-04'), runs, day, o);
  assert.equal(runState(built('2027-01-06', [a, b]), [a, b], '2027-01-06', o).done, 2, 'run, then rebuilt on the same day');
  assert.equal(runState(built('2027-01-06', [a]), [a, b], '2027-01-06', o).done, 2, 'rebuilt, then run on the same day');
  assert.equal(runState(built('2027-01-05', [a, b]), [a, b], '2027-01-06', o).done, 2, 'after midnight in India the server still has the day before');
  assert.equal(runState(built('2027-01-07', [a]), [a, b], '2027-01-07', o).done, 2, 'west of Greenwich the server is a day ahead');
});

test('running plan: the timed 5 km waits until they run without stopping', () => {
  const ask = (step: number, over = {}) => testsForRunner(['pushup_max', 'plank_hold', ...(step === 3 ? ['run_5k'] : [])], step, { hurt: false, age: 22, ...over }).includes('run_5k');
  assert.deepEqual([0, 2, 3, NONSTOP - 1, NONSTOP].map((s) => ask(s)), [false, false, true, false, true]);
  assert.deepEqual(testsForRunner(['plank_hold', 'run_5k'], 1, { hurt: false, age: 22 }), [], 'an older plan that still lists it: a plank alone promises no level');
  assert.deepEqual(testsForRunner(['plank_hold', 'sit_to_stand_30s'], 5, { hurt: true, age: 70 }), []);
  assert.deepEqual(testsForRunner(['plank_hold'], NONSTOP, { hurt: false, age: 22 }), ['plank_hold', 'run_5k']);
  assert.ok(!ask(NONSTOP, { hurt: true }) && !ask(NONSTOP, { age: 70 }));
});

test('running plan: a checked level moves the place, a hold and its end do not', () => {
  const was = (step: number) => ({ step, done: 1, first: '2027-01-04', last: '2027-01-04', hard: 0, at: '2027-01-05', perWeek: 3 });
  const keep = (step: number, level: number, before: number, held = false) => { const k = keepRun(was(step), level, before, '2027-01-06', held); return [k.step, k.done, k.last]; };
  assert.deepEqual(keep(1, 1, 0), [3, 0, '2027-01-04'], 'up');
  assert.deepEqual(keep(6, 1, 0), [6, 1, '2027-01-04'], 'already further on');
  assert.deepEqual(keep(NONSTOP + 2, 1, 3), [3, 0, '2027-01-04'], 'down');
  assert.deepEqual(keep(2, 0, 1), [0, 0, '2027-01-04'], 'down to the start');
  assert.deepEqual(keep(3, 3, 1, true), [3, 1, '2027-01-04'], 'a hold that ends');
  assert.deepEqual(keep(NONSTOP, 1, 3, true), [NONSTOP, 1, '2027-01-04'], 'a hold that begins');
  assert.equal(keepRun(null, 2, 0, '2027-01-06', false).step, NONSTOP, 'the first plan');
  assert.ok(!('perWeek' in keepRun(was(1), 0, 0, '2027-01-06', false)));
});
