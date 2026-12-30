import test from 'node:test';
import assert from 'node:assert/strict';
import {
  nextPace, plannedDays,
  applyAnswers, cardFor, CHECKIN_KINDS, type CheckinFacts, cleanAnswers, coachBrief, DAY_LINE, dayAdvice, withoutDayLines, dueCheckin, fewerSessionsWeeks, levelsFromTests, liftLevel, missedGapDays,
  type PastCheckin, stalledLifts, testLevel, triggered, rangeProblem, FOOD_PICKS, FOOD_START, START_POINT, foodAnswers,
  levelUpLine,
} from './checkins.ts';
import { TALK_AGAIN, TALK_START, talkReply } from './talk.ts';
import { readFileSync } from 'node:fs';
import { waistNote } from './reviews.ts';

const day = (offset: number, from = '2026-12-22') => new Date(Date.parse(`${from}T00:00:00Z`) + offset * 864e5).toISOString().slice(0, 10);
const base = (over: Partial<CheckinFacts> = {}): CheckinFacts => ({
  today: '2026-12-22', planCreatedAt: `${day(-60)}T10:00:00Z`, daysPerWeek: 3, mainGoal: 'strength', weightGoal: 'maintain',
  kcalTarget: 2400, proteinTarget: 120, medicalHold: false, pregnant: false, levelTests: ['pushup_max', 'plank_hold'],
  workouts: [], lifts: [], weights: [], foodDays: [], daily: [], tests: [{ test: 'pushup_max', tested_on: day(-59) }],
  past: [{ kind: 'week_one', created_at: day(-50), answered_at: day(-50), dismissed_at: null }, { kind: 'food_setup', created_at: day(-49), answered_at: day(-49), dismissed_at: null }, { kind: 'extras_body', created_at: day(-40), answered_at: day(-40), dismissed_at: null }],
  ...over,
});
const sessions = (days: number[], extra: Partial<CheckinFacts['workouts'][number]> = {}) => days.map((d) => ({ day: day(d), goal: 'strength', rpe: 7, notes: 'pain: none', ...extra }));
const kinds = (f: CheckinFacts) => triggered(f).map((d) => d.kind);

test('a new person gets the food talk and then the level test on day one, and nothing else', () => {
  const f = base({ planCreatedAt: '2026-12-22T08:00:00Z', tests: [], past: [] });
  assert.deepEqual(kinds(f), ['level_test', 'food_setup']);
  assert.deepEqual(dueCheckin(f).raise, { kind: 'food_setup', reason: FOOD_START });
  const start = { id: 1, kind: 'food_setup', reason: FOOD_START, created_at: '2026-12-22T09:00:00Z', answered_at: null as string | null, dismissed_at: null };
  assert.equal(dueCheckin({ ...f, past: [start] }).open?.id, 1, 'open: it stays that day');
  const closed = { ...start, answered_at: '2026-12-22T09:02:00Z' };
  assert.equal(dueCheckin({ ...f, past: [closed] }).raise?.kind, 'level_test', 'the food talk is part of the intake and does not use up the day');
  const both = { ...f, past: [{ id: 2, kind: 'level_test', reason: 'x', created_at: '2026-12-22T10:00:00Z', answered_at: '2026-12-22T10:05:00Z', dismissed_at: null }, closed], foodDays: [{ day: '2026-12-22', kcal: 900, proteinG: 30, entries: 2 }] };
  assert.equal(dueCheckin(both).raise, null, 'then the day is done, also after food is logged');
  // Left open: the next day the test comes, and an open test or pain question shows before the food talk.
  const next = { ...f, today: '2026-12-23', past: [start] };
  assert.equal(dueCheckin(next).raise?.kind, 'level_test');
  const two = { ...next, past: [start, { id: 3, kind: 'pain', reason: 'x', created_at: '2026-12-23T08:00:00Z', answered_at: null, dismissed_at: null }] };
  assert.equal(dueCheckin(two).open?.kind, 'pain', 'read again with both open, the safety question still shows');
  assert.equal(dueCheckin({ ...two, past: [...two.past].reverse() }).open?.kind, 'pain');
});

const veg = (over: Partial<NonNullable<CheckinFacts['food']>> = {}) => ({ diet: { diet_type: 'vegetarian' }, conditions: [], proteinFrom: 125, ...over });
const talk = (answers: Record<string, unknown>, ago = 0, kind = 'food_setup') => ({ kind, reason: FOOD_START, created_at: day(-ago), answered_at: day(-ago), dismissed_at: null, answers });
const ids = (f: Partial<CheckinFacts>, reason = FOOD_START) => cardFor('food_setup', { ...base({ proteinTarget: 172, past: [], food: veg() }), ...f }, reason).questions.map((q) => q.id);

test('the food talk asks what a dietitian asks, only about foods they may eat, and never a target or powder with a health condition', () => {
  assert.deepEqual(ids({}), ['protein_powder', 'eat_more', 'avoid', 'target']);
  const card = cardFor('food_setup', { ...base({ proteinTarget: 172, past: [], food: veg({ diet: { diet_type: 'vegetarian', restrictions: ['lactose'] } }) }) }, FOOD_START);
  assert.deepEqual(card.questions[1].options!.map((o) => o.value), ['dal', 'chana_rajma', 'soya', 'sprouts', 'none']);
  assert.match(card.questions[3].text, /172 g a day/);
  assert.deepEqual(ids({ food: veg({ conditions: ['diabetes'] }) }), ['eat_more', 'avoid']);
  assert.deepEqual(ids({ medicalHold: true }), ['eat_more', 'avoid'], 'a health screen flag is a hold');
  assert.deepEqual(ids({ pregnant: true }), ['eat_more', 'avoid']);
  assert.deepEqual(ids({ food: veg({ conditions: ['kidney'] }) }), ['avoid'], 'no push to more protein foods with a kidney condition');
});

test('the food talk comes again about every 4 weeks, only for someone who logs, with what they said last time', () => {
  const past = [talk({ protein_powder: 'no', avoid: ['soya'], target: 'too_much' }, 29), { kind: 'food_setup', reason: 'You started logging food.', created_at: day(-28), answered_at: day(-28), dismissed_at: null }];
  const f = base({ past, workouts: sessions([-9, -6, -2]), food: veg({ proteinFull: 172 }), proteinTarget: 125 });
  const due = triggered(f).find((d) => d.kind === 'food_setup')!;
  assert.match(due.reason, /^It has been 28 days since we last talked/);
  assert.ok(!kinds({ ...f, workouts: [] }).includes('food_setup'), 'not for someone who is away');
  assert.ok(!kinds({ ...f, today: day(-3) }).includes('food_setup'), 'not before 4 weeks');
  const card = cardFor('food_setup', f, due.reason);
  // On the lower step the question is about moving up: "doable" must not bring back the amount that was too much.
  const target = card.questions.find((q) => q.id === 'target')!;
  assert.match(target.text, /on 125 g .*full 172 g/);
  assert.deepEqual(target.options!.map((o) => o.value), ['ok', 'too_much']);
});

test('the food follow-up starts from what was agreed and asks about something else each month', () => {
  const review = (ago: number, answers: Record<string, unknown> = {}) => ({ ...talk(answers, ago), reason: 'It has been 28 days since we last talked about your food.' });
  const card = (past: ReturnType<typeof talk>[], over: Partial<CheckinFacts> = {}) => cardFor('food_setup', base({ past, food: veg(), proteinTarget: 125, ...over }), 'It has been 28 days since we last talked about your food.');
  const start = talk({ eat_more: ['dal', 'curd'], avoid: ['soya'] }, 90), seen = (past: ReturnType<typeof talk>[], over = {}) => card(past, over).questions.map((q) => q.id);
  assert.match(card([start]).questions[0].text, /eat more dal and curd\. How did it go/);
  assert.deepEqual([[start], [start, review(60)], [start, review(60), review(30)]].map((p) => seen(p).slice(3)), [['eat_more'], ['avoid'], ['budget', 'cook_time']]);
  assert.ok(!seen([talk({}, 90)], { food: veg({ conditions: ['kidney'] }) }).some((id) => id === 'target' || id === 'eat_more'));
  assert.match(card([start], { foodDays: [70, 80, 90].map((proteinG, i) => ({ day: day(-i), kcal: 1800, proteinG, entries: 4 })) }).questions[2].help!, /about 80 g a day on 3 days/);

  const say = (a: Record<string, string | string[]>, past = [start], over = {}) => applyAnswers('food_setup', a, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [], supplements: [], proteinTarget: 125, proteinFrom: 125, diet: veg().diet, food: foodAnswers(past), facts: base({ past }), ...over }).note;
  assert.match(say({ did: 'no', hard: 'time', eat_more: ['dal'] }), /make it smaller.*\n.*need no cooking.*\nUntil we talk again: dal once a day\.$/s);
  assert.match(say({ did: 'partly' }), /Tie it to one fixed meal/);
  assert.match(say({ did: 'partly' }, []), /^Up and down is normal/, 'no food was chosen before, so no "it"');
  assert.notEqual(say({ hard: 'time' }), say({ hard: 'time' }, [start, review(30, { hard: 'time' })]), 'not the same tip twice in a row');
  const cheap = say({ hard: 'cost' });
  assert.match(cheap, /cheapest protein you eat is dal, chana or rajma, sprouts/);
  assert.doesNotMatch(cheap, /soya|egg/, 'nothing they leave out, nothing their diet does not allow');
  assert.match(say({ hard: 'cravings' }, [start], { conditions: ['diabetes'] }), /doctor or dietitian/);
  assert.equal(applyAnswers('food_setup', { did: 'yes', hard: 'nothing' }, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: [], sex: null, healthFlags: [] }).rebuild, false);
  assert.doesNotMatch(coachBrief({ facts: base({ past: [review(3, { did: 'no', hard: 'cost' })] }), due: null }), /hard|cost/, 'how it went stays out of the AI');
});

test('the coach brief names the next run, so the AI never plans another one', () => {
  const run = { step: 3, done: 1, first: day(-3), last: day(-3), hard: 0, at: day(0), perWeek: 2 };
  assert.match(coachBrief({ facts: base({ run }), due: null }), /next run is "Run 3 minutes, walk 2 minutes, 5 times/);
  assert.doesNotMatch(coachBrief({ facts: base({}), due: null }), /Running plan/);
});

test('food answers: the newest answer to each question counts, and they change the plan only when something changed', () => {
  const had = foodAnswers([talk({ protein_powder: 'no', avoid: ['curd'], eat_more: ['dal', 'curd'], target: 'too_much' }, 40), talk({ avoid: ['milk'], target: 'stretch' }, 5)]);
  assert.deepEqual(had, { powder: 'no', powderInChat: false, more: ['dal', 'curd'], avoid: ['milk'], lowTarget: true });
  assert.equal(foodAnswers([talk({ target: 'too_much' }, 40), talk({ target: 'ok' }, 5)]).lowTarget, false);
  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] as string[], supplements: [] as string[], proteinTarget: 172, proteinFrom: 125 };
  const low = applyAnswers('food_setup', { target: 'too_much' }, ctx);
  assert.ok(low.rebuild && /start with 125 g/.test(low.note));
  const kept = applyAnswers('food_setup', { target: 'too_much', eat_more: ['dal', 'curd'], avoid: ['dal'] }, { ...ctx, proteinTarget: 125 });
  assert.match(kept.note, /I kept 125 g.*starting with curd/);
  const up = applyAnswers('food_setup', { target: 'ok' }, { ...ctx, proteinTarget: 125, proteinFull: 172 });
  assert.ok(up.rebuild && /up to 172 g/.test(up.note));
  assert.equal(applyAnswers('food_setup', { target: 'too_much' }, { ...ctx, proteinTarget: 125, proteinFull: 172 }).rebuild, false, 'staying changes nothing');
  assert.equal(applyAnswers('food_setup', { target: 'ok' }, ctx).rebuild, false);
  assert.ok(applyAnswers('food_setup', { avoid: ['curd'] }, ctx).rebuild);
  assert.equal(applyAnswers('food_setup', { budget: 'low' }, ctx).diet.budget_tier, 'low');
  assert.match(coachBrief({ facts: base({ past: [talk({ protein_powder: 'no', avoid: ['milk'], eat_more: ['dal'] }, 60)] }), due: null }) ?? '', /can eat more dal; will not eat milk \(never suggest it\); wants protein from food only/);
});

test('a food they will not eat leaves every meal the app plans, and nothing else goes with it', () => {
  const src = readFileSync(new URL('../../../app/lib/diet_plan.dart', import.meta.url), 'utf8');
  const all = [...src.slice(src.indexOf('_catalogue ='), src.indexOf('const dishRecipes')).matchAll(/^  '([^']+)': \('([^']+)', \d/gm)].map((m) => m[2].toLowerCase());
  assert.ok(all.length > 40);
  const out = (k: string) => all.filter((n) => FOOD_PICKS[k].keepOut.some((w) => n.includes(w)));
  assert.deepEqual(Object.fromEntries(Object.keys(FOOD_PICKS).map((k) => [k, out(k)])), {
    curd: ['curd (dahi)', 'hung curd'], milk: ['cow milk', 'corn flakes', 'muesli'], paneer: ['paneer (indian cottage cheese)'],
    dal: ['toor dal (split pigeon peas)', 'moong dal (split mung beans)', 'masoor dal (red lentils)', 'moong dal chilla (lentil pancake)'],
    chana_rajma: ['kidney beans (rajma)', 'black chickpeas (kala chana)'], soya: ['soya chunks'], sprouts: ['sprouted mung salad'],
    eggs: ['eggs, boiled'], chicken: ['chicken breast'], fish: ['rohu fish'],
  });
});

test('no level test under a medical hold or in pregnancy', () => {
  assert.deepEqual(kinds(base({ planCreatedAt: '2026-12-22T08:00:00Z', tests: [], past: [], medicalHold: true })), ['food_setup']);
  assert.deepEqual(kinds(base({ planCreatedAt: '2026-12-22T08:00:00Z', tests: [], past: [], pregnant: true })), ['food_setup']);
});

test('a skipped level test is asked once more only after 3 more logged sessions', () => {
  const past = [{ kind: 'level_test', created_at: day(-10), answered_at: null, dismissed_at: `${day(-10)}T12:00:00Z` }];
  const f = base({ planCreatedAt: `${day(-10)}T08:00:00Z`, tests: [], past, workouts: sessions([-8, -5]) });
  assert.ok(!kinds(f).includes('level_test'));
  assert.ok(kinds({ ...f, workouts: sessions([-8, -5, -2]) }).includes('level_test'));
  const twice = [...past, { kind: 'level_test', created_at: day(-1), answered_at: null, dismissed_at: `${day(-1)}T12:00:00Z` }];
  assert.ok(!kinds({ ...f, past: twice, workouts: sessions([-8, -5, -2, -1, 0]) }).includes('level_test'), 'never a third time by itself');
});

test('setup questions follow logs, not the calendar', () => {
  const fresh = base({ planCreatedAt: `${day(-30)}T08:00:00Z`, past: [], workouts: [] });
  assert.ok(!kinds(fresh).includes('week_one'), '30 days with nothing logged is not a finished first week');
  assert.ok(!kinds({ ...fresh, workouts: sessions([-3, -2, -1]) }).includes('week_one'), 'a month in, it is not the first week any more');
  const young = { ...fresh, planCreatedAt: `${day(-8)}T08:00:00Z` };
  assert.ok(kinds({ ...young, workouts: sessions([-3, -2, -1]) }).includes('week_one'));
  assert.ok(!kinds({ ...young, workouts: sessions([-3, -2, -1]), past: [{ kind: 'weekly_review', created_at: day(-1), answered_at: day(-1), dismissed_at: null }] }).includes('week_one'), 'the weekly look back already asked');
  assert.ok(kinds({ ...fresh, foodDays: [{ day: day(-1), kcal: 2000, proteinG: 90, entries: 4 }] }).includes('food_setup'));
  assert.ok(!kinds({ ...fresh, workouts: sessions([-6, -5, -4, -3, -2, -1]) }).includes('extras_body'), 'needs weigh-ins too');
  assert.ok(kinds({ ...fresh, workouts: sessions([-6, -5, -4, -3, -2, -1]), weights: [{ day: day(-5), kg: 70 }, { day: day(-1), kg: 70 }] }).includes('extras_body'));
});

test('stopped logging: after about 3 planned sessions with nothing logged, at most 2 nudges', () => {
  assert.equal(missedGapDays(3), 7);
  assert.equal(missedGapDays(6), 4);
  const f = base({ workouts: sessions([-30, -20, -8]) });
  assert.ok(kinds(f).includes('stopped_logging'));
  for (const k of ['stopped_logging', 'health_refresh', 'fewer_sessions']) assert.ok(!kinds({ ...f, locked: true }).includes(k as never), `waiting for the doctor is no silence: ${k}`);
  assert.ok(!kinds({ ...f, daily: [{ day: day(-1), workout: 'rest', sleep: null, energy: null }] }).includes('stopped_logging'), 'a check-in that says rest counts as an answer');
  const one = [...f.past, { kind: 'stopped_logging', created_at: `${day(-3)}T09:00:00Z`, answered_at: null, dismissed_at: `${day(-3)}T10:00:00Z` }];
  assert.ok(!kinds({ ...f, past: one }).includes('stopped_logging'), 'the second nudge waits another gap');
  const later = base({ today: day(5), workouts: sessions([-30, -20, -8]), past: one });
  assert.ok(kinds(later).includes('stopped_logging'));
  const two = [...one, { kind: 'stopped_logging', created_at: `${day(4)}T09:00:00Z`, answered_at: null, dismissed_at: `${day(4)}T10:00:00Z` }];
  assert.ok(!kinds(base({ today: day(30), workouts: sessions([-30, -20, -8]), past: two })).includes('stopped_logging'), 'then the coach goes quiet');
});

test('back after a break of 14 days or more, asked once per break', () => {
  const f = base({ workouts: sessions([-40, -20, -1]) });
  assert.equal(kinds(f)[0], 'back_after_break');
  const asked = [...f.past, { kind: 'back_after_break', created_at: `${day(0)}T09:00:00Z`, answered_at: `${day(0)}T09:01:00Z`, dismissed_at: null, answers: { why: 'busy' } }];
  assert.ok(!kinds({ ...f, past: asked }).includes('back_after_break'));
});

test('an answer that says unwell brings the health check next', () => {
  const past = [...base().past, { kind: 'stopped_logging', created_at: `${day(-2)}T09:00:00Z`, answered_at: `${day(-2)}T09:01:00Z`, dismissed_at: null, answers: { why: 'unwell' } }];
  assert.ok(kinds(base({ past, workouts: sessions([-3]) })).includes('health_refresh'));
});

test('pain: a stopped session in the last week, or pain in 2 of the last 3', () => {
  assert.equal(kinds(base({ workouts: [...sessions([-6, -4]), ...sessions([-2], { notes: 'pain: stopped' })] }))[0], 'pain');
  assert.equal(kinds(base({ workouts: [...sessions([-6]), ...sessions([-4, -2], { notes: 'pain: mild' })] }))[0], 'pain');
  assert.ok(!kinds(base({ workouts: [...sessions([-6], { notes: 'pain: mild' }), ...sessions([-4, -2])] })).includes('pain'));
});

test('too hard: the last 2 sessions at effort 9 or more', () => {
  assert.ok(kinds(base({ workouts: [...sessions([-6]), ...sessions([-4, -2], { rpe: 9 })] })).includes('too_hard'));
  assert.ok(!kinds(base({ workouts: [...sessions([-4], { rpe: 9 }), ...sessions([-2])] })).includes('too_hard'));
});

test('low recovery from 3 daily check-ins in a row', () => {
  const daily = [-3, -2, -1].map((d) => ({ day: day(d), workout: null, sleep: 2, energy: 4 }));
  assert.ok(kinds(base({ workouts: sessions([-2]), daily })).includes('low_recovery'));
  assert.ok(!kinds(base({ workouts: sessions([-2]), daily: [...daily.slice(0, 2), { day: day(-1), workout: null, sleep: 4, energy: 4 }] })).includes('low_recovery'));
});

test('a stalled lift needs 7 sessions and no better best in the last 6', () => {
  const lifts = [-30, -27, -24, -21, -18, -15, -12].map((d) => ({ exercise: 'squat', day: day(d), reps: 5, kg: 60 }));
  assert.deepEqual(stalledLifts(lifts, day(0)), ['squat']);
  assert.deepEqual(stalledLifts([...lifts.slice(0, -1), { exercise: 'squat', day: day(-12), reps: 6, kg: 60 }], day(0)), []);
  assert.deepEqual(stalledLifts(lifts.slice(1), day(0)), [], '6 sessions are not enough');
  assert.ok(kinds(base({ workouts: sessions([-12, -2]), lifts })).includes('stall'));
});

test('a weight stall needs 4 weigh-ins over 3 weeks', () => {
  const flat = [-24, -16, -8, -1].map((d) => ({ day: day(d), kg: 80 }));
  assert.ok(kinds(base({ weightGoal: 'cut', workouts: sessions([-2]), weights: flat })).includes('stall'));
  assert.ok(!kinds(base({ weightGoal: 'cut', workouts: sessions([-2]), weights: flat.slice(1) })).includes('stall'));
  assert.ok(!kinds(base({ weightGoal: 'maintain', workouts: sessions([-2]), weights: flat })).includes('stall'));
});

test('food off target counts only full logged days', () => {
  const low = [-9, -7, -5, -3, -1].map((d) => ({ day: day(d), kcal: 1200, proteinG: 50, entries: 4 }));
  assert.ok(kinds(base({ workouts: sessions([-2]), foodDays: low })).includes('food_off'));
  assert.ok(!kinds(base({ workouts: sessions([-2]), foodDays: low.map((d) => ({ ...d, entries: 2 })) })).includes('food_off'), 'partial days never count as under');
});

test('fewer sessions than planned for 3 full weeks', () => {
  const f = base({ today: '2026-12-23', daysPerWeek: 4, workouts: sessions([-22, -15, -14, -8], { day: undefined }).map((w, i) => ({ ...w, day: ['2026-12-01', '2026-12-08', '2026-12-09', '2026-12-15'][i] })) });
  assert.deepEqual(fewerSessionsWeeks(f), [1, 2, 1]);
  assert.ok(kinds(f).includes('fewer_sessions'));
});

test('re-test after 12 logged sessions of the main goal since the last test', () => {
  const twelve = sessions(Array.from({ length: 12 }, (_, i) => -40 + i * 3));
  assert.ok(kinds(base({ tests: [{ test: 'pushup_max', tested_on: day(-45) }], workouts: twelve })).includes('retest'));
  assert.ok(!kinds(base({ tests: [{ test: 'pushup_max', tested_on: day(-45) }], workouts: twelve.slice(1) })).includes('retest'));
});

test('one check-in a day; an open one keeps showing for a week, then closes', () => {
  const f = base({ workouts: sessions([-6, -4]), past: [...base().past, { kind: 'pain', created_at: `${day(-2)}T09:00:00Z`, answered_at: null, dismissed_at: null }] });
  assert.equal(dueCheckin(f).open?.kind, 'pain');
  const stale = base({ workouts: sessions([-6, -4]), past: [...base().past, { kind: 'pain', created_at: `${day(-8)}T09:00:00Z`, answered_at: null, dismissed_at: null }] });
  assert.equal(dueCheckin(stale).close.length, 1);
  const today = base({ workouts: sessions([-3, -2, -1]), past: [{ kind: 'food_setup', created_at: `${day(0)}T07:00:00Z`, answered_at: `${day(0)}T07:01:00Z`, dismissed_at: null }] });
  assert.equal(dueCheckin(today).raise, null, 'a second check-in waits for tomorrow');
});

test('every kind has a card with at most 3 asks and only the health screen required', () => {
  for (const k of CHECKIN_KINDS) {
    const c = cardFor(k, base({ levelTests: ['pushup_max', 'pullup_max', 'plank_hold', 'sit_to_stand_30s', 'run_5k'], proteinTarget: null }));
    assert.ok(c.title && c.intro && c.questions.length > 0, k);
    if (k !== 'level_test' && k !== 'retest') assert.ok(c.questions.length <= (k === 'monthly_review' ? 5 : k === 'weekly_review' ? 4 : 3), k);
    assert.equal(c.questions.some((q) => !q.optional), k === 'health_refresh', k);
    assert.ok(!/beef|pork/i.test(JSON.stringify(c).replace(/never suggests beef or pork/, '')), `${k} names no beef or pork`);
  }
});

test('answers are checked against the card', () => {
  const card = cardFor('week_one', { levelTests: [], daysPerWeek: 3 });
  assert.deepEqual(cleanAnswers(card, { length: 'too_long', days: 'drop table', time: 'evening', extra: 1 }), { length: 'too_long', time: 'evening' });
  assert.throws(() => cleanAnswers(cardFor('health_refresh', { levelTests: [], daysPerWeek: 3 }), {}), /missing_required/);
  assert.deepEqual(cleanAnswers(cardFor('health_refresh', { levelTests: [], daysPerWeek: 3 }), { flags: ['diabetes', 'none'] }), { flags: ['none'] });
  const test = cardFor('level_test', { levelTests: ['pushup_max', 'plank_hold'], daysPerWeek: 3 });
  assert.deepEqual(cleanAnswers(test, { pushup_max: '12', plank_hold: 5000, pushup_variant: 'full' }), { pushup_max: 12, pushup_variant: 'full' });
});

test('about you: where they start, their day and their sleep, once, from day three, only while unknown (2026-12-22)', () => {
  const blank = cardFor('about_you', { levelTests: [], daysPerWeek: 3, about: { bodyType: null, dailyActivity: null, sleepHours: null } });
  assert.deepEqual(blank.questions.map((q) => q.id), ['build', 'activity', 'sleep_hours']);
  const build = blank.questions[0];
  assert.ok(build.options!.some((o) => o.value === 'slim_soft' && /skinny fat/.test(o.label)));
  assert.ok(!build.options!.some((o) => /ecto|meso|endo/i.test(o.label)), 'no somatotype theory');
  assert.deepEqual(cardFor('about_you', { levelTests: [], daysPerWeek: 3, about: { bodyType: null, dailyActivity: 'active', sleepHours: 7 } }).questions.map((q) => q.id), ['build']);
  assert.deepEqual(cleanAnswers(blank, { build: 'slim_soft', activity: 'sedentary', sleep_hours: '6.5' }), { build: 'slim_soft', activity: 'sedentary', sleep_hours: 6.5 });
  assert.deepEqual(cleanAnswers(blank, { build: 'ectomorph' }), {}, 'only the listed builds');
  const e = applyAnswers('about_you', { build: 'slim_soft', activity: 'sedentary', sleep_hours: 6.5 }, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] });
  assert.deepEqual(e.profile, { body_type: 'slim_soft', daily_activity: 'sedentary', sleep_hours: 6.5 });
  assert.equal(e.rebuild, true, 'the plan is rebuilt with them');

  const none = { bodyType: null, dailyActivity: null, sleepHours: null };
  const talked: PastCheckin = { kind: 'about_you', reason: TALK_START, created_at: day(-2), answered_at: day(-2), dismissed_at: null, answers: { reason_now: 'strong' } };
  const start = base({ levelTests: [], past: [talked], workouts: [], planCreatedAt: `${day(-3)}T08:00:00Z` });
  assert.ok(kinds({ ...start, about: none }).includes('about_you'), 'trained or not (2026-12-25)');
  assert.ok(!kinds({ ...start, about: none, planCreatedAt: `${day(-2)}T08:00:00Z` }).includes('about_you'), 'the first talk has its own day');
  assert.ok(!kinds({ ...start, about: { bodyType: 'lean', dailyActivity: 'light', sleepHours: 8 } }).includes('about_you'), 'all known');
  assert.ok(!kinds(start).includes('about_you'), 'unknown facts (older loader): never asked');
  assert.ok(!kinds({ ...start, about: none, past: [talked, { kind: 'about_you', created_at: day(-1), answered_at: null, dismissed_at: day(-1) }] }).includes('about_you'), 'a "not now" is respected');
});

test('the first week asks one thing a day whether or not anything is logged, and waits after two "Not now" (2026-12-25)', () => {
  const about = { bodyType: 'average', dailyActivity: 'light', sleepHours: 7 };
  const at = (d: number, over: Partial<CheckinFacts> = {}) => base({ planCreatedAt: `${day(-d)}T08:00:00Z`, levelTests: [], tests: [], workouts: [], about, past: [{ kind: 'food_setup', reason: FOOD_START, created_at: day(-d), answered_at: day(-d), dismissed_at: null }], ...over });
  assert.ok(!kinds(at(1)).includes('extras_body'));
  assert.ok(kinds(at(2)).includes('extras_body'), 'where you start, on day 3');
  assert.ok(!kinds(at(40)).includes('extras_body'), 'not weeks later');
  assert.ok(kinds(at(4)).includes('food_setup'), 'budget and cooking time without a food log');
  const no = (d: number) => ({ kind: 'level_test' as const, created_at: day(d), answered_at: null, dismissed_at: day(d) });
  assert.ok(!kinds(at(2, { past: [no(-1), no(0)] })).includes('extras_body'), 'two "Not now": it waits');
  const card = cardFor('extras_body', { levelTests: [], daysPerWeek: 3 }, START_POINT);
  assert.deepEqual(card.questions.map((q) => q.id), ['waist', 'photos']);
  assert.deepEqual(cardFor('extras_body', { levelTests: [], daysPerWeek: 3, pregnant: true }, START_POINT).questions.map((q) => q.id), ['photos']);
  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] };
  assert.equal(applyAnswers('extras_body', { photos: 'yes', waist: 90 }, ctx).next, 'start_photos');
  const e = applyAnswers('about_you', {}, ctx);
  assert.doesNotMatch(e.note, /rebuilt/);
  assert.equal(e.rebuild, false, 'nothing to rebuild for');
});

test('the first talk: why, what worked, what gets in the way and the bad-day plan, said back and remembered (2026-12-26)', () => {
  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] };
  // Before it existed is no reason to skip it: someone who already answered the body questions gets it too, once.
  const old: PastCheckin = { kind: 'about_you', reason: 'You logged your first session.', created_at: day(-30), answered_at: day(-30), dismissed_at: null, answers: { build: 'lean' } };
  assert.deepEqual(triggered(base({ past: [...base().past, old] })).find((d) => d.kind === 'about_you'), { kind: 'about_you', reason: TALK_START });
  const card = cardFor('about_you', base(), TALK_START);
  assert.deepEqual(card.questions.map((q) => q.id), ['reason_now', 'worked', 'gets_in_way', 'bad_day']);
  for (const over of [{ medicalHold: true }, { pregnant: true }]) assert.ok(!cardFor('about_you', base(over), TALK_START).questions.some((q) => q.id === 'bad_day'), 'rest is always right there');
  // Every combination reads as whole sentences, without guilt, and changes nothing in the plan.
  const [why, worked, block, least] = card.questions.map((q) => [undefined, ...q.options!.map((o) => o.value)]);
  for (const w of why) for (const k of worked) for (const b of block) for (const l of least) {
    const raw = Object.fromEntries(Object.entries({ reason_now: w, worked: k, gets_in_way: b, bad_day: l }).filter(([, v]) => v));
    const e = applyAnswers('about_you', cleanAnswers(card, raw), ctx);
    assert.match(e.note, /^[A-Z].*\.$/s); assert.doesNotMatch(e.note, /undefined|null|—|fail|lazy|should have|\.\.|rebuilt/); assert.ok(e.note.length < 420, e.note);
    assert.deepEqual([e.rebuild, e.profile, e.diet], [false, {}, {}]);
  }
  const e = applyAnswers('about_you', { reason_now: 'strong', worked: 'fixed_time', gets_in_way: 'tired', bad_day: 'first_move' }, ctx);
  assert.equal(e.note, 'So you want to be strong. I will remember that.\nA fixed time worked for you before, so pick yours for this week now.\nAnd our plan for bad days. When you are too tired: do only the first move. That counts.');
  assert.deepEqual(e.keep, { why_line: 'You want to be strong.', bad_day_line: 'When you are too tired: do only the first move. That counts.' });
  const told: PastCheckin = { kind: 'about_you', reason: TALK_START, created_at: day(-20), answered_at: day(-20), dismissed_at: null, answers: { reason_now: 'strong', gets_in_way: 'tired', bad_day: 'first_move', reply: e.note, ...e.keep } };
  // It comes back when they go quiet, warmly: no date, no count of days; and not where a doctor decides.
  const quiet = base({ past: [...base().past, told] }), hello = cardFor('stopped_logging', quiet);
  assert.match(hello.intro, /you want to be strong\. Nothing is lost/);
  assert.doesNotMatch(cardFor('stopped_logging', { ...quiet, medicalHold: true }).intro, /strong/);
  assert.match(applyAnswers('stopped_logging', { why: 'busy' }, { ...ctx, facts: quiet }).note, /only the first move/);
  assert.doesNotMatch(triggered(quiet).find((d) => d.kind === 'stopped_logging')!.reason, /\d/);
  // Never to the AI.
  assert.doesNotMatch(coachBrief({ facts: quiet, due: { kind: 'about_you', reason: TALK_START } }), /strong\b(?! session)|tired|first move|reason_now|bad_day/);
  // "The advice does not fit me" starts it again, once.
  const month: PastCheckin = { kind: 'monthly_review', created_at: day(-3), answered_at: day(-3), dismissed_at: null, answers: { coaching: 'not_me' } };
  assert.equal(triggered(base({ past: [...quiet.past, month] })).find((d) => d.kind === 'about_you')?.reason, TALK_AGAIN);
  assert.ok(!kinds(base({ past: [...quiet.past, month, { ...told, reason: TALK_AGAIN, created_at: day(-2), answered_at: day(-2) }] })).includes('about_you'));
});

test('the first talk answers every answer, also without a plan for bad days', () => {
  for (const w of ['time', 'tired', 'mood', 'away', 'food', 'results']) assert.notEqual(talkReply({ gets_in_way: w }).note, 'That is fine. You can tell me any time.', w);
  assert.doesNotMatch(talkReply({ gets_in_way: 'time', bad_day: 'walk' }).note, /That counts/, 'a walk is not logged as a session');
});

test('days are counted on the person\'s own calendar: a sign-up at 1 am in India is not "yesterday"', () => {
  const at = (today: string) => dueCheckin(base({ today, planCreatedAt: '2026-12-21T19:30:00Z', levelTests: [], workouts: [], past: [{ id: 1, kind: 'food_setup', reason: FOOD_START, created_at: '2026-12-21T19:31:00Z', answered_at: '2026-12-21T19:32:00Z', dismissed_at: null, answers: {} }] })).raise?.kind;
  assert.equal(at('2026-12-22'), undefined, 'the same day for them');
  assert.equal(at('2026-12-23'), 'about_you');
});

test('the first week, day by day: one talk a day, what is behind the goal first (2026-12-26)', () => {
  const about = { bodyType: null, dailyActivity: 'light', sleepHours: null }, past: PastCheckin[] = [], asked: string[] = [];
  for (let d = 0; d < 7; d++) {
    const f = base({ today: day(d), planCreatedAt: `${day(0)}T04:00:00Z`, levelTests: [], tests: [], workouts: sessions([1, 3].filter((x) => x <= d)), past, about });
    const got = dueCheckin(f).raise;
    asked.push(got ? got.kind : '-');
    if (got) past.unshift({ kind: got.kind, reason: got.reason, created_at: `${day(d)}T08:00:00Z`, answered_at: `${day(d)}T08:05:00Z`, dismissed_at: null, answers: {} });
  }
  assert.deepEqual(asked.slice(0, 5), ['food_setup', 'about_you', 'extras_body', 'about_you', 'food_setup']);
});

test('not hungry while gaining: one concrete idea, foods they may eat, another one next time (2026-12-26)', () => {
  const ctx = (diet: Record<string, unknown>, past: PastCheckin[] = [], over = {}) => ({ daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [], weightGoal: 'gain', diet, facts: base({ past }), ...over });
  const tip = (...a: Parameters<typeof ctx>) => applyAnswers('food_off', { why: 'appetite' }, ctx(...a)).note;
  const before: PastCheckin = { kind: 'food_off', created_at: day(-30), answered_at: day(-30), dismissed_at: null, answers: { why: 'appetite' } };
  assert.match(tip({ diet_type: 'vegetarian' }), /roasted chana or peanuts/);
  assert.match(tip({ diet_type: 'vegetarian' }, [before]), /Same plate, more food/);
  assert.doesNotMatch(tip({ diet_type: 'vegan', restrictions: ['peanut'] }, [before]) + tip({ diet_type: 'vegan', restrictions: ['peanut'] }), /peanut|milk|ghee|curd|egg/);
  assert.doesNotMatch(tip({}, [{ kind: 'food_setup', created_at: day(-9), answered_at: day(-9), dismissed_at: null, answers: { avoid: ['chana_rajma', 'curd'] } }]), /curd|chana/);
  assert.doesNotMatch(tip({}, [], { conditions: ['diabetes'] }), /peanut|snack/, 'a condition: no food pushed');
});

test('proactive coach: a stalled weight on a cut offers one bounded food step, applied only when the plan was kept (2026-12-22)', () => {
  const weights = [-35, -28, -21, -14, -7, -1].map((d) => ({ day: day(d), kg: 80 }));
  const stalled = { levelTests: [], daysPerWeek: 3, weightGoal: 'cut', medicalHold: false, weights, today: '2026-12-22' };
  const card = cardFor('stall', stalled);
  assert.equal(card.questions.length, 3, 'still at most 3 asks');
  assert.deepEqual(card.questions.map((q) => q.id), ['sessions', 'food', 'adjust']);
  assert.match(card.questions[2].text, /trim your food/);
  assert.deepEqual(cardFor('stall', { ...stalled, foodHold: true } as typeof stalled).questions.map((q) => q.id), ['sessions', 'food', 'sleep'], 'training cleared, food not: no pace step');
  assert.deepEqual(cardFor('stall', { ...stalled, medicalHold: true }).questions.map((q) => q.id), ['sessions', 'food', 'sleep'], 'never under a medical hold');
  assert.deepEqual(cardFor('stall', { ...stalled, weights: weights.map((w, i) => ({ ...w, kg: 80 - i })) }).questions.map((q) => q.id), ['sessions', 'food', 'sleep'], 'a lift stall with weight moving: no food change');
  assert.deepEqual(cardFor('stall', { levelTests: [], daysPerWeek: 3 }).questions.map((q) => q.id), ['sessions', 'food', 'sleep']);
  assert.match(cardFor('stall', { ...stalled, weightGoal: 'bulk', weights: weights.map((w) => ({ ...w })) }).questions[2].text, /add a little food/);

  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [], weightGoal: 'cut', pace: 'balanced' };
  const kept = applyAnswers('stall', { sessions: 'all', food: 'on', adjust: 'step' }, ctx);
  assert.deepEqual(kept.diet, { diet_pace: 'hard' });
  assert.equal(kept.rebuild, true);
  assert.match(kept.note, /^Done: your deficit is one step bigger/);
  assert.deepEqual(applyAnswers('stall', { sessions: 'few', food: 'on', adjust: 'step' }, ctx).diet, {}, 'consistency first');
  assert.deepEqual(applyAnswers('stall', { sessions: 'all', food: 'over', adjust: 'step' }, ctx).diet, {}, 'eating first');
  const top = applyAnswers('stall', { sessions: 'all', food: 'on', adjust: 'step' }, { ...ctx, pace: 'hard' });
  assert.deepEqual(top.diet, {}, 'never past the last pace step');
  assert.match(top.note, /fastest safe pace/);
  assert.deepEqual(applyAnswers('stall', { sessions: 'all', food: 'on', adjust: 'step' }, { ...ctx, pace: null }).diet, { diet_pace: 'hard' }, 'no pace saved means balanced');
  assert.deepEqual(applyAnswers('stall', { sessions: 'all', food: 'on', adjust: 'keep' }, ctx).diet, {});
  assert.equal(nextPace('easy'), 'balanced');
});

test('proactive coach: low protein adds one planned shake, low recovery can shorten sessions one step', () => {
  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] as string[], supplements: ['creatine'] };
  assert.ok(cardFor('food_off', { levelTests: [], daysPerWeek: 3 }).questions[0].options!.some((o) => o.value === 'protein'));
  const p = applyAnswers('food_off', { why: 'protein', protein_powder: 'yes' }, ctx);
  assert.deepEqual(p.diet, { supplements: ['creatine', 'protein_powder'] });
  assert.match(p.note, /Food still comes first/);
  // Never a powder for someone who did not say yes, and only foods they eat (owner request 2026-12-23).
  const foodOnly = applyAnswers('food_off', { why: 'protein' }, { ...ctx, diet: { diet_type: 'vegetarian' }, food: foodAnswers([talk({ protein_powder: 'no', avoid: ['soya'] })]) });
  assert.deepEqual(foodOnly.diet, {});
  assert.match(foodOnly.note, /dal, chana or rajma, sprouts, paneer, curd/);
  assert.doesNotMatch(foodOnly.note, /egg|soya|powder|shake/);
  assert.deepEqual(applyAnswers('food_off', { why: 'protein' }, { ...ctx, supplements: ['protein_powder'] }).diet, {}, 'already planned');
  const flagged = applyAnswers('food_off', { why: 'protein' }, { ...ctx, healthFlags: ['diabetes'] });
  assert.deepEqual(flagged.diet, {}, 'a health flag gets food advice, not a powder');
  assert.match(flagged.note, /^Food first/);
  const lr = cardFor('low_recovery', { levelTests: [], daysPerWeek: 3 });
  assert.deepEqual(lr.questions.map((q) => q.id), ['sleep_hours', 'activity', 'load']);
  const short = applyAnswers('low_recovery', { load: 'shorter' }, ctx);
  assert.deepEqual(short.profile, { session_minutes: 30 });
  assert.match(short.note, /now 30 minutes/);
  assert.deepEqual(applyAnswers('low_recovery', { load: 'shorter' }, { ...ctx, sessionMinutes: 20 }).profile, {}, 'never below the shortest session');
});

test('a beginner who now runs without stopping is told so and offered the 5 km, once', () => {
  const run = (step: number) => ({ step, done: 0, first: null, last: '2026-11-01', hard: 0, at: '2026-08-01', perWeek: 3 });
  const plank = [{ test: 'plank_hold', value: 40, variant: null, tested_on: '2026-10-20' }] as CheckinFacts['tests'];
  const due = (over: Partial<CheckinFacts>) => triggered(base({ mainGoal: 'running', levelTests: ['plank_hold', 'run_5k'], tests: plank, ...over })).find((d) => d.kind === 'retest')?.reason ?? '';
  assert.match(due({ run: run(10) }), /without stopping/);
  assert.equal(due({ run: run(9) }), '');
  assert.equal(due({ run: run(10), levelTests: ['plank_hold'] }), '');
  const only = triggered(base({ mainGoal: 'running', levelTests: ['run_5k'], tests: [], run: run(10) })).map((d) => d.kind);
  assert.ok(only.includes('retest') && !only.includes('level_test'), 'ten weeks in, nobody is asked to find their level');
  assert.equal(due({ run: run(10), runLevel: 2 }), '', 'someone who ran before they came is not congratulated on it');
  assert.equal(due({ run: run(10), runLevel: 2, tests: [] }), '');
  assert.equal(due({ run: run(10), tests: [...plank, { test: 'run_5k', value: 38, variant: null, tested_on: '2026-10-20' }] as CheckinFacts['tests'] }), '');
  const c = cardFor('retest', base({ levelTests: ['plank_hold', 'run_5k'], tests: plank }));
  assert.match(c.intro, /same tests as last time.*5 km is new/);
  assert.doesNotMatch(cardFor('retest', base({ levelTests: ['run_5k'], tests: [] })).intro, /last time/);
});

test('test levels follow the plan engine targets; knee push-ups and rows reach Level 1 at most', () => {
  assert.equal(testLevel('pushup_max', 12, 'full', 'male'), 2);
  assert.equal(testLevel('pushup_max', 30, 'knee', 'male'), 1);
  assert.equal(testLevel('pushup_max', 16, 'full', 'female'), 3);
  assert.equal(testLevel('pullup_max', 8, 'rows', 'male'), 1);
  assert.equal(testLevel('pullup_max', 2, 'full', 'male'), 2);
  assert.equal(testLevel('run_5k', 28, null, 'male'), 3);
  assert.equal(testLevel('plank_hold', 300, null, 'male'), 3);
  assert.deepEqual(levelsFromTests([{ test: 'pushup_max', value: 45, variant: 'full' }, { test: 'pullup_max', value: 0, variant: 'full' }], ['strength', 'running'], 'male'), { strength: 0 },
    'the weakest relevant test places a goal; a goal without a result keeps its own level');
  assert.deepEqual(levelsFromTests([{ test: 'pushup_max', value: 45, variant: 'full' }], ['bodybuilding'], 'male'), { bodybuilding: 3 }, 'capped at 3');
  const chestAndLegs = (squats: number) => levelsFromTests([{ test: 'pushup_max', value: 30, variant: 'full' }, { test: 'squat_bw_ctrl', value: squats, variant: null }], ['bodybuilding', 'aesthetic'], 'male');
  assert.deepEqual(chestAndLegs(12), { bodybuilding: 1, aesthetic: 1 }, 'strong arms do not end the base while the legs have none');
  assert.deepEqual(chestAndLegs(20), { bodybuilding: 3, aesthetic: 3 }, 'and legs with a base hold nothing back');
  assert.deepEqual(levelsFromTests([{ test: 'plank_hold', value: 60, variant: null }], ['running', 'mobility'], 'male', { running: 'none' }), { mobility: 1 }, 'a plank never moves a runner on');
});

test('answers turn into setting changes the engine already understands', () => {
  const ctx = { daysPerWeek: 4, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] };
  const w = applyAnswers('week_one', { length: 'too_long', days: 'fewer', time: 'evening' }, ctx);
  assert.deepEqual(w.profile, { session_minutes: 30, days_per_week: 3, training_time: 'evening' });
  assert.equal(w.rebuild, true);
  assert.equal(applyAnswers('stall', { sessions: 'all', food: 'on', sleep: 'good' }, ctx).rebuild, false);
  const t = applyAnswers('level_test', { pushup_max: 12, pushup_variant: 'full', plank_hold: 50 }, ctx);
  assert.deepEqual(t.levels, { strength: 2 });
  assert.equal(t.tests.length, 2);
  const h = applyAnswers('health_refresh', { flags: ['none'] }, { ...ctx, healthFlags: ['diabetes'] });
  assert.deepEqual(h.profile, { health_flags: [] });
  assert.equal(h.rebuild, true);
  const p = applyAnswers('pain', { area: 'knee', when: 'one_move' }, ctx);
  assert.equal(p.profile.injuries, 'knee pain (one move)');
  assert.equal(applyAnswers('stopped_logging', { why: 'not_logged' }, ctx).next, 'log_workout');
});

test('the coach brief states only what was logged and keeps health answers out', () => {
  const f = base({ workouts: sessions([-10, -3]), past: [...base().past, { kind: 'health_refresh', created_at: day(-5), answered_at: day(-5), dismissed_at: null, answers: { flags: ['diabetes'] } }] });
  const text = coachBrief({ facts: f, due: { kind: 'week_one', reason: 'You have logged 3 workouts.' } });
  assert.match(text, /Sessions logged in the last 14 days: 2/);
  assert.match(text, /DUE CHECK-IN: How did your first week go\?/);
  assert.doesNotMatch(text, /diabetes/);
  assert.match(coachBrief({ facts: base(), due: null }), /No session logged yet/);
  // The privacy page: body type, measurements and photos never reach the AI provider (2026-12-25).
  const told = (kind: 'about_you' | 'extras_body', answers: Record<string, unknown>) => ({ kind, created_at: day(-1), answered_at: day(-1), dismissed_at: null, answers });
  const kept = coachBrief({ facts: base({ past: [told('about_you', { build: 'slim_soft', obstacle: 'time' }), told('extras_body', { waist: 84, photos: 'yes' })] }), due: null });
  assert.match(kept, /Answered about you/);
  assert.doesNotMatch(kept, /slim_soft|build|obstacle|84|photos/);
});

test('live test fixes: one plank cannot place a beginner high; levels follow experience; easier variant assumed', () => {
  // A "none yet" calisthenics beginner with a 95 s plank: plank alone places Level 1 at most, and experience caps it.
  assert.deepEqual(levelsFromTests([{ test: 'plank_hold', value: 95, variant: null }], ['calisthenics'], 'male', { calisthenics: 'none' }), { calisthenics: 1 });
  assert.deepEqual(levelsFromTests([{ test: 'plank_hold', value: 95, variant: null }], ['calisthenics'], 'male'), { calisthenics: 1 });
  // Strong goal tests still cap at one step above the reported experience.
  assert.deepEqual(levelsFromTests([{ test: 'pushup_max', value: 45, variant: 'full' }], ['bodybuilding'], 'male', { bodybuilding: 'beginner' }), { bodybuilding: 2 });
  // Push-ups and pull-ups with no type given count as the easier version.
  const ctx = { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['calisthenics'], sex: 'male', healthFlags: [], experience: { calisthenics: 'advanced' } };
  const e = applyAnswers('level_test', { pushup_max: 40, pullup_max: 12 }, ctx);
  assert.deepEqual(e.tests.map((t) => t.variant), ['knee', 'rows']);
  assert.deepEqual(e.levels, { calisthenics: 1 });
});

test('an out-of-range result gets a clear message instead of being dropped', () => {
  const card = cardFor('level_test', { levelTests: ['plank_hold'], daysPerWeek: 3 });
  assert.match(rangeProblem(card, { plank_hold: 1200 }) ?? '', /Front plank hold: enter 0 to 900 seconds/);
  assert.equal(rangeProblem(card, { plank_hold: 95 }), null);
  assert.equal(rangeProblem(card, {}), null);
});

test('14-day audit: check-ins count the days the plan trains, not the days offered', () => {
  assert.equal(plannedDays(4, 3), 3, 'a Level 0 plan trains 3 of 4 offered days');
  assert.equal(plannedDays(3, 3), 3);
  assert.equal(plannedDays(3, undefined), 3, 'an older plan without the field keeps the offer');
  assert.equal(plannedDays(3, 5), 3, 'never more than offered');
  // Three full weeks of every planned session is not "fewer sessions".
  const workouts = [0, 2, 4, 7, 9, 11, 14, 16, 18].map((d) => ({ day: day(-20 + d), goal: 'strength', rpe: 7, notes: null }));
  assert.equal(fewerSessionsWeeks(base({ daysPerWeek: plannedDays(4, 3), workouts })), null);
  assert.ok(cardFor('week_one', { levelTests: [], daysPerWeek: plannedDays(4, 3) }).questions.some((q) => q.text === 'Is 3 days a week realistic?'));
});

test('14-day audit: the coach brief expects sessions only since the plan started', () => {
  const early = coachBrief({ facts: base({ planCreatedAt: `${day(-3)}T10:00:00Z`, workouts: [day(-3), day(-1)].map((d) => ({ day: d, goal: 'strength', rpe: 7, notes: null })) }), due: null });
  assert.match(early, /Sessions logged in the last 14 days: 2 \(plan: 3 a week, so about 2 in the 4 days since the plan started\)/);
  assert.match(coachBrief({ facts: base(), due: null }), /plan: 3 a week, so about 6\)/);
});

test('one check-in a day counts the day in India, and a medical hold never offers more training', () => {
  const f = base({ planCreatedAt: '2026-12-01T08:00:00Z', tests: [], past: [{ kind: 'pain', created_at: '2026-12-21T19:30:00Z', answered_at: '2026-12-21T19:31:00Z', dismissed_at: null }] }); // 01:00 on the 22nd in India
  assert.equal(dueCheckin(f).raise, null);
  const ids = cardFor('week_one', { levelTests: [], daysPerWeek: 3, medicalHold: true }).questions.flatMap((q) => ('options' in q && q.options ? q.options.map((o) => o.value) : []));
  assert.ok(!ids.includes('more') && !ids.includes('too_short') && ids.includes('fewer'));
});

test('the day after a bad day: an easier session, no doubling up, no eating less; targets stay', () => {
  const d = (o: object, ago = -1) => ({ day: day(ago), workout: null, sleep: null, energy: null, food: null, soreness: null, ...o });
  const ask = (daily: ReturnType<typeof d>[], over: object = {}, message = 'What should I train today?', food = false, session = true) => dayAdvice(base({ daily, ...over }), { message, food, session });
  const sore = ask([d({ soreness: 3 })]);
  assert.equal(sore?.lighter, true);
  assert.match(sore!.text, new RegExp(`^${DAY_LINE}\\d+ [A-Z][a-z]+: you were very sore\\. Take today's session lighter: one set fewer`));
  assert.equal(ask([d({ sleep: 2, energy: 2 })])?.lighter, true);
  assert.equal(ask([d({ sleep: 1, energy: 4 })])?.lighter, true);
  for (const fine of [d({ sleep: 2, energy: 4 }), d({ soreness: 2 }), d({ sleep: 4, energy: 5 }), d({})]) assert.equal(ask([fine]), null, JSON.stringify(fine));
  // Yesterday or today only, and the newest one counts.
  assert.equal(ask([d({ soreness: 3 }, -2)]), null);
  assert.equal(ask([d({ soreness: 3 }), d({ soreness: 0 }, 0)]), null);
  // Pain or illness said now, or just before, is never answered with a lighter day.
  for (const m of ['My knee hurts, should I do my workout?', 'I have a fever, can I train today?', 'Feeling dizzy, should I still go to the gym?', 'Chest pain since the morning, train today?', 'I feel unwell, workout today?']) {
    assert.equal(ask([d({ soreness: 3, workout: 'skipped' })], {}, m), null, m);
  }
  // The session is over, or they fast: neither line fits (local test 2026-12-24).
  assert.equal(ask([d({ soreness: 3 })], {}, 'I just finished my workout, it felt great!'), null);
  assert.equal(ask([d({ food: 'not' })], {}, 'I am fasting for Navratri. What can I eat?', true, false), null);
  assert.equal(dayAdvice(base({ daily: [d({ soreness: 3 })] }), { message: 'So what should I train today?', before: ['My knee hurts'], food: false, session: true }), null);
  // Three middling days in a row count too: the check-in for it is not sent to the model.
  assert.match(ask([d({ sleep: 2, energy: 4 }), d({ sleep: 2, energy: 4 }, -2), d({ sleep: 4, energy: 2 }, -3)])!.text, /your last 3 check-ins had low sleep or energy\. Take today's session lighter/);
  // Pain, a medical hold and pregnancy have their own rules; no session today, nothing to make lighter.
  for (const over of [{ workouts: [{ day: day(-1), goal: 'strength', rpe: 6, notes: 'pain: stopped' }] }, { workouts: [{ day: day(0), goal: 'strength', rpe: 6, notes: null }] }, { medicalHold: true }, { pregnant: true }]) assert.equal(ask([d({ soreness: 3 })], over), null, JSON.stringify(over));
  assert.equal(ask([d({ soreness: 3 })], {}, undefined, false, false), null);
  assert.equal(ask([d({ soreness: 3 })], {}, 'Is creatine safe?'), null, 'only when they talk about training');
  assert.match(ask([d({ workout: 'skipped' })])!.text, /nothing is added on top/);
  const food = ask([d({ food: 'not' })], {}, 'What should I eat?', true);
  assert.match(food!.text, /Do not eat less now to make up for it/);
  assert.equal(food!.lighter, false);
  assert.equal(ask([d({ soreness: 3 })], {}, 'How should I eat today?', true), null, 'a food question is no question about training');
  assert.equal(withoutDayLines(`Train legs.\n\n${sore!.text}`), 'Train legs.');
});

test('daily check-in answers never reach the model, not even as the reason for a check-in', () => {
  const daily = [-3, -2, -1].map((x) => ({ day: day(x), workout: null, sleep: 1, energy: 1, food: 'not', soreness: 3 }));
  const past = [{ kind: 'low_recovery', reason: 'x', created_at: `${day(-5)}T10:00:00Z`, answered_at: `${day(-5)}T10:00:00Z`, dismissed_at: null, answers: { load: 'shorter' } }];
  const text = coachBrief({ facts: base({ daily, past }), due: { kind: 'low_recovery', reason: 'Your last 3 check-ins rate sleep or energy low.' } });
  assert.doesNotMatch(text, /sleep|energy|sore|recovery|run down|DUE/i);
});

test('the other private check-ins are still asked in chat, without their reason', () => {
  for (const kind of ['health_refresh', 'pain', 'back_after_break', 'stopped_logging'] as const) {
    const text = coachBrief({ facts: base(), due: { kind, reason: 'You said you were unwell, injured or pregnant.' } });
    assert.match(text, /DUE CHECK-IN: .+ First question: ./, kind);
    assert.doesNotMatch(text, /unwell, injured or pregnant/, kind);
  }
});

test('food under target: an outdated protein target alone raises nothing', () => {
  const foodDays = [-6, -5, -4, -3, -2].map((x) => ({ day: day(x), kcal: 2000, proteinG: 80, entries: 4 }));
  const f = { foodDays, kcalTarget: 2200, proteinTarget: 172, workouts: sessions([-2]) };
  assert.ok(kinds(base(f)).includes('food_off'));
  assert.ok(!kinds(base({ ...f, proteinOld: true })).includes('food_off'));
});

test('gain weight: flat for 3 weeks offers more food; falling asks about eating and names a doctor (owner request 2026-12-25)', () => {
  const at = (step: number) => [-35, -28, -21, -14, -7, -1].map((d, i) => ({ day: day(d), kg: 54 + i * step }));
  const f = (step: number) => ({ levelTests: [], daysPerWeek: 3, weightGoal: 'gain', medicalHold: false, weights: at(step), today: '2026-12-22' });
  assert.ok(kinds(base({ weightGoal: 'gain', workouts: sessions([-2]), weights: at(0) })).includes('stall'));
  assert.ok(!kinds(base({ weightGoal: 'gain', workouts: sessions([-2]), weights: at(0.35) })).includes('stall'), 'on plan: about 0.35 kg a week');
  const flat = cardFor('stall', f(0)), falling = cardFor('stall', f(-0.4));
  assert.match(flat.questions[2].text, /add a little food/);
  assert.equal(flat.title, 'Progress has slowed');
  assert.equal(falling.title, 'Your weight is going down');
  assert.match(falling.intro, /still lose weight, see a doctor/);
  const step = applyAnswers('stall', { sessions: 'all', food: 'on', adjust: 'step' }, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['bodybuilding'], sex: 'male', healthFlags: [], weightGoal: 'gain', pace: 'balanced' });
  assert.deepEqual(step.diet, { diet_pace: 'hard' });
  assert.match(step.note, /surplus is one step bigger/);
});

test('a reply says what changed, never only "saved" (2026-12-26)', () => {
  const ctx = { daysPerWeek: 4, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [] };
  const note = (kind: Parameters<typeof applyAnswers>[0], a: Parameters<typeof applyAnswers>[1]) => applyAnswers(kind, a, ctx).note;
  assert.equal(note('week_one', { length: 'too_long', days: 'fewer' }), 'Done: from now on 3 sessions a week and 30 minutes a session.');
  assert.equal(note('week_one', { length: 'right', days: 'keep' }), 'Good, then we keep your week as it is.');
  assert.equal(note('fewer_sessions', { change: 'fewer_days' }), 'Done: from now on 3 sessions a week.');
  assert.match(note('fewer_sessions', { why: 'pain', change: 'fewer_days' }), /doctor/);
  assert.equal(note('extras_body', { waist: 84 }), '84 cm, written down. We measure again in about four weeks.');
  // From 90 cm (men) and 80 cm (women) a health note follows, but not in a pregnancy or after a birth, and not twice in a row.
  assert.match(note('extras_body', { waist: 90, photos: 'no' }), /^Fine\..*\nYour waist is 90 cm\. For Indian men, 90 cm or more.*Next time you see a doctor/s);
  const her = (waist: number, healthFlags: string[] = []) => applyAnswers('extras_body', { waist }, { ...ctx, sex: 'female', healthFlags }).note;
  assert.match(her(80), /For Indian women, 80 cm or more/);
  for (const n of [her(79.5), her(95, ['pregnancy']), her(95, ['recent_birth']), waistNote(95, 'male', [], 97)]) assert.doesNotMatch(n, /For Indian/);
  assert.doesNotMatch(note('health_refresh', { flags: ['pregnancy'] }), /as planned/);
  for (const k of CHECKIN_KINDS) if (!k.endsWith('_review')) assert.doesNotMatch(note(k, {}), /^Saved/, k);
});

// ------------------------------------------------------------------ 90 days, day by day (2026-12-26)

type Person = { facts?: Partial<CheckinFacts>; train: (n: number, wd: number) => Partial<CheckinFacts['workouts'][number]> | null; lift?: (n: number) => { reps: number; kg: number | null }; kg?: (n: number, f: CheckinFacts) => number; daily?: (n: number) => Partial<CheckinFacts['daily'][number]>; answer?: (kind: string, a: Record<string, unknown>) => Record<string, unknown> };
type Card = { n: number; kind: string; reason: string; asks: string[]; a: Record<string, unknown>; note: string; profile: Record<string, unknown>; focus: string; lighter: boolean; days: number };
/** Every card the coach raises for one person over [N] days, answered at once, with the plan changes applied. */
function walk(p: Person, N = 90): Card[] {
  const at = (n: number) => day(n, '2026-12-23'), out: Card[] = [];
  const f = base({ today: at(0), planCreatedAt: `${at(0)}T06:00:00Z`, startedAt: `${at(0)}T06:00:00Z`, phaseSince: `${at(0)}T06:00:00Z`, tests: [], past: [], levelTests: ['pushup_max', 'squat_bw_ctrl', 'plank_hold'], food: { diet: { diet_type: 'non_vegetarian' }, conditions: [], proteinFrom: 100 }, about: { bodyType: null, dailyActivity: 'sedentary', sleepHours: null }, planKg: 78, heightCm: 175, pace: 'balanced', ...p.facts });
  for (let n = 0; n < N; n++) {
    f.today = at(n);
    const t = p.train(n, new Date(`${at(n)}T00:00:00Z`).getUTCDay());
    if (t) { f.workouts.push({ day: at(n), goal: f.mainGoal, rpe: 7, notes: 'pain: none', ...t }); f.lifts.push({ exercise: 'qXTaZnJ', day: at(n), ...(p.lift?.(n) ?? { reps: 8 + (n % 5), kg: 40 + n / 7 }) }); }
    if (p.kg && n % 3 === 0) f.weights.push({ day: at(n), kg: p.kg(n, f) });
    if (p.daily) f.daily.push({ day: at(n), workout: null, sleep: null, energy: null, ...p.daily(n) });
    const due = dueCheckin(f);
    for (const c of due.close) c.dismissed_at = `${at(n)}T06:00:00Z`;
    if (!due.raise) continue;
    const card = cardFor(due.raise.kind, f, due.raise.reason), a: Record<string, unknown> = {};
    for (const q of card.questions) a[q.id] = q.type === 'number' ? ({ waist: 88, sleep_hours: 7 } as Record<string, number>)[q.id] ?? 12 : q.type === 'multi' ? ['none'] : q.options![0].value;
    const clean = cleanAnswers(card, p.answer?.(due.raise.kind, a) ?? a);
    const e = applyAnswers(due.raise.kind, clean, { daysPerWeek: f.daysPerWeek, sessionMinutes: 45, injuries: null, goals: [f.mainGoal!], sex: 'male', healthFlags: [], weightGoal: f.weightGoal, pace: f.pace, diet: f.food!.diet, conditions: [], food: foodAnswers(f.past), proteinTarget: 125, proteinFrom: 100, facts: f });
    out.push({ n, kind: due.raise.kind, reason: due.raise.reason, asks: card.questions.map((q) => q.id), a: clean, note: e.note, profile: e.profile, focus: String(e.keep?.focus ?? ''), lighter: !!e.lighterWeek, days: f.daysPerWeek });
    f.past.unshift({ ...due.raise, created_at: `${at(n)}T06:00:00Z`, answered_at: `${at(n)}T07:00:00Z`, dismissed_at: null, answers: { ...clean, ...e.keep } });
    for (const x of e.tests) f.tests.push({ test: x.test, tested_on: at(n), value: x.value, variant: x.variant });
    if (e.profile.days_per_week) f.daysPerWeek = e.profile.days_per_week as number;
    if (e.profile.sleep_hours) f.about!.sleepHours = 7;
    if (e.profile.body_type) f.about!.bodyType = 'lean';
    if (e.diet.diet_pace) f.pace = e.diet.diet_pace as string;
    if (e.profile.weight_goal) { f.weightGoal = e.profile.weight_goal as string; f.phaseSince = `${at(n)}T07:00:00Z`; }
    if (e.rebuild) f.planCreatedAt = `${at(n)}T07:00:00Z`;
  }
  return out;
}
const MWF = (wd: number) => [1, 3, 5].includes(wd);
/** A weight that falls by [pct] % a week for the pace the plan has that day; at maintenance it stands still. */
const falls = (pct: Record<string, number>) => { let kg = 78, was = 0; return (n: number, f: CheckinFacts) => { if (n < was) kg = 78; kg *= 1 - (f.weightGoal === 'cut' ? pct[f.pace ?? 'balanced'] ?? 0.7 : 0) / 100 * (Math.max(0, n - was) / 7); was = n; return Math.round(kg * 10) / 10; }; };
const PEOPLE: Record<string, Person> = {
  'does everything': { train: (_n, wd) => (MWF(wd) ? {} : null) },
  'no time': { train: (n, wd) => (wd === 1 || (wd === 5 && n % 14 < 7) ? {} : null), answer: (k, a) => (/review/.test(k) ? { ...a, kept: 'no', obstacle: 'time', work_on: 'you' } : k === 'fewer_sessions' ? { why: 'time', change: 'keep' } : a) },
  'comes back on day 40': { train: (n, wd) => (n < 6 || n >= 40 ? (MWF(wd) ? {} : null) : null), answer: (k, a) => (k === 'stopped_logging' ? { why: 'too_much' } : a) },
  'knee pain on day 21': { train: (n, wd) => (MWF(wd) ? { notes: n === 21 ? 'pain: stopped' : 'pain: none' } : null), answer: (k, a) => (k === 'pain' ? { area: 'knee', when: 'one_move' } : a) },
  'one lift stands still': { train: (_n, wd) => (MWF(wd) ? {} : null), lift: () => ({ reps: 8, kg: 40 }), answer: (k, a) => (k === 'stall' ? { ...a, sessions: 'all', food: 'on' } : a) },
  'gains too slowly': { facts: { weightGoal: 'gain', weightBand: [0.25, 0.5] }, train: (_n, wd) => (MWF(wd) ? {} : null), kg: () => 52, answer: (k, a) => (k === 'stall' ? { ...a, sessions: 'all', food: 'on' } : a) },
  'a runner': { facts: { mainGoal: 'running', levelTests: ['run_5k', 'plank_hold'] }, train: (_n, wd) => (MWF(wd) ? {} : null) },
  // Bodies that answer the plan: the weight falls by the pace the coach set, so a change shows in the next weeks.
  'loses too fast': { facts: { weightGoal: 'cut', weightBand: [0.5, 1], pace: 'hard' }, train: (_n, wd) => (MWF(wd) ? {} : null), kg: falls({ hard: 1.5, balanced: 0.8, easy: 0.5 }) },
  'cuts for three months': { facts: { weightGoal: 'cut', weightBand: [0.5, 1] }, train: (_n, wd) => (MWF(wd) ? {} : null), kg: falls({ balanced: 0.7, easy: 0.5 }) },
  'worn out after two months': { train: (_n, wd) => (MWF(wd) ? { rpe: _n > 40 ? 8 : 7 } : null) },
  'waits for the doctor': { facts: { medicalHold: true, levelTests: [] }, train: (_n, wd) => (MWF(wd) ? {} : null) },
};

test('90 days with the coach: every change is said, nothing is untrue, and no advice repeats the week after', () => {
  for (const [who, p] of Object.entries(PEOPLE)) {
    const cards = walk(p);
    assert.ok(cards.length >= 10, who);
    const last = (n: number) => cards.filter((c) => c.n < n).at(-1);
    for (const c of cards) {
      const at = `${who}, day ${c.n}, ${c.kind}`;
      if (c.profile.days_per_week && c.profile.days_per_week !== c.days) assert.match(c.note, /days? a week|sessions? a week/, `${at}: the week changed in silence`);
      if (c.kind === 'stopped_logging' && /not heard/.test(c.reason)) assert.ok(c.n - (last(c.n)?.n ?? 0) >= 7, `${at}: they answered a card days ago`);
      if (c.kind === 'week_one') assert.ok(c.n <= 14, `${at}: not the first week`);
      assert.equal(/lighter week|(?:7|14) days are lighter/.test(c.note), c.lighter, `${at}: a lighter week is said and set, or neither`);
      if (who === 'a runner') assert.doesNotMatch(c.focus, /\brep\b|one set/, at);
      if (who === 'waits for the doctor') assert.doesNotMatch(c.note, /add (?:one|a little|the)|heavier/, at);
      if (who === 'knee pain on day 21' && c.n > 21) assert.ok(c.kind !== 'weekly_review' || c.n > 31 || /knee/.test(c.note), `${at}: the knee is forgotten`);
    }
    assert.ok(cards.filter((c) => /first weigh-ins/.test(c.note)).length <= 1, `${who}: first weigh-ins only once`);
    const reviews = cards.filter((c) => /review/.test(c.kind) && c.focus);
    reviews.slice(1).forEach((c, i) => assert.notEqual(c.focus.replace(/^.*?\. /, ''), reviews[i].focus.replace(/^.*?\. /, '') || '-', `${who}, day ${c.n}: last week's advice again`));
  }
  assert.ok(walk(PEOPLE['no time']).some((c) => c.asks.includes('adjust') && c.a.adjust === 'fewer_days' && c.n <= 25), 'two short weeks: a smaller plan is offered');
  assert.ok(walk(PEOPLE['one lift stands still']).filter((c) => c.kind === 'stall').every((c, i, all) => !all.slice(0, i).some((x) => x.note === c.note) || i >= 3), 'a stuck lift gets another idea each time');
  // The coach's one change comes at the right week, and its effect is waited for.
  const took = (who: string, id: string, N?: number) => walk(PEOPLE[who], N).filter((c) => c.a.adjust === id).map((c) => c.n);
  const slower = took('loses too fast', 'slow_down');
  assert.ok(slower.length === 1 && slower[0] >= 21 && slower[0] <= 35, `slower once, after 3 to 5 weeks: ${slower}`);
  const pause = took('cuts for three months', 'diet_break', 120), back = took('cuts for three months', 'back_to_goal', 120);
  assert.ok(pause.length === 1 && pause[0] >= 84, `a diet break after 12 weeks: ${pause}`); assert.ok(back[0] - pause[0] >= 14 && back[0] - pause[0] <= 21, `back to the goal two weeks later: ${back}`);
  const easy = took('worn out after two months', 'lighter_week');
  assert.ok(easy.length >= 1 && easy[0] >= 42, `a lighter week, not before week 6: ${easy}`); easy.slice(1).forEach((n, i) => assert.ok(n - easy[i] >= 42, `${easy}`));
  assert.deepEqual(took('does everything', 'lighter_week'), [], 'nobody who is fine is slowed down');
  assert.match(walk(PEOPLE['gains too slowly']).filter((c) => c.kind === 'stall').at(-1)!.note, /last step I set/);
});

test('a re-test names the goals that moved up, and what it changes in the sessions', () => {
  assert.equal(levelUpLine({}), '');
  assert.equal(levelUpLine({ calisthenics: 2, bodybuilding: 1 }), 'Calisthenics is now Level 2: the base is there, so new moves for it come into your sessions. Muscle building is now Level 1.');
  assert.equal(levelUpLine({ running: 2 }), 'Running is now Level 2.');
  assert.equal(levelUpLine({ strength: 2 }), 'Strength is now Level 2: the base is there.', 'its moves stay the same, so none are promised');
});

test('a re-test says what changed, and only against the same version of the move', () => {
  const had = [{ test: 'pushup_max', tested_on: day(-30), value: 9, variant: 'full' }, { test: 'plank_hold', tested_on: day(-30), value: 40, variant: null }];
  const note = (a: Record<string, string | number>) => applyAnswers('retest', a, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [], facts: base({ tests: had }) }).note;
  assert.match(note({ pushup_max: 12, pushup_variant: 'full', plank_hold: 40 }), /push-ups 9 to 12, plank the same \(40 seconds\)/);
  assert.match(note({ pushup_max: 12, pushup_variant: 'knee', plank_hold: 30 }), /plank 40 to 30 seconds\. One test on one day/);
  assert.doesNotMatch(note({ pushup_max: 12, pushup_variant: 'knee' }), /9 to/);
  assert.match(cardFor('retest', base({ tests: had })).questions[0].help!, /^Last time: 9\./);
});

test('pain that stopped today\'s session comes before a food talk left open, and is asked once', async () => {
  const today = '2026-12-29', w = (over: object) => ({ day: today, goal: 'calisthenics', rpe: 9, notes: 'pain: stopped', ...over });
  const food: PastCheckin = { id: 1, kind: 'food_setup', reason: FOOD_START, created_at: `${today}T06:00:00Z`, answered_at: null, dismissed_at: null } as PastCheckin;
  const f = base({ today, past: [food], workouts: [w({})] });
  assert.equal(dueCheckin(f).raise?.kind, 'pain');
  assert.notEqual(dueCheckin({ ...f, past: [food, { ...food, id: 2, kind: 'pain', reason: 'x', answered_at: `${today}T07:00:00Z` }] }).raise?.kind, 'pain');
  assert.notEqual(dueCheckin({ ...f, workouts: [w({ notes: null })] }).raise?.kind, 'pain');
  const { sessionReview } = await import('./checkins.ts'), ask = 'how did my workout go today, and what should I do about it tomorrow';
  assert.match(sessionReview(ask, f)!, /^Pain stopped your session today, and you rated it 9[^]*Where does it hurt/);
  assert.match(sessionReview('How was my last session?', { today, workouts: [w({ day: '2026-12-28', notes: null })] })!, /yesterday, and it was very hard: 9 out of 10/);
  assert.match(sessionReview('how did my training go', { today, workouts: [w({ rpe: 7, notes: null })] })!, /one more rep/);
  assert.match(sessionReview('how did my training go', { today, workouts: [] })!, /no session logged/);
  assert.equal(sessionReview('how did my training go with my bad knee', f), null);
});

test('the food talk on Today is not pushed into every chat', () => {
  assert.doesNotMatch(coachBrief({ facts: base(), due: { kind: 'food_setup', reason: FOOD_START } }), /DUE CHECK-IN/);
  assert.match(coachBrief({ facts: base(), due: { kind: 'level_test', reason: 'No quick test yet.' } }), /DUE CHECK-IN/);
});

test('the session review never pushes someone on light training, pregnant or in pain, and a run gets a run\'s advice', async () => {
  const { sessionReview } = await import('./checkins.ts'), today = '2026-12-29', ask = 'how did my workout go';
  const w = (rpe: number, over: object = {}) => ({ day: today, goal: 'strength', rpe, notes: null, ...over });
  for (const f of [{ medicalHold: true }, { pregnant: true }]) for (const rpe of [5, 7, 10]) {
    const a = sessionReview(ask, { today, workouts: [w(rpe)], ...f })!;
    assert.match(a, /the same, not more[^]*for your doctor to allow/);
    assert.doesNotMatch(a, /one more rep|heavier/);
  }
  assert.doesNotMatch(sessionReview(ask, { today, workouts: [w(6), w(7, { day: '2026-12-26', notes: 'pain: stopped' })] })!, /one more rep|heavier/);
  assert.match(sessionReview(ask, { today, workouts: [w(6, { goal: 'running' })] })!, /do not add your own/);
  assert.match(sessionReview(ask, { today, workouts: [w(9, { goal: 'running' })] })!, /go slower/);
});

test('the pain card says what the app then does: the area rests after pain in most sessions, one move after pain in one', () => {
  const answer = (when: string) => applyAnswers('pain', { area: 'shoulder', when }, { injuries: null, healthFlags: [] } as any);
  assert.match(answer('during').note!, /I leave its moves out[^]*My injury is better/);
  assert.equal(answer('during').profile.injuries, 'shoulder pain (during)');
  assert.doesNotMatch(answer('one_move').note!, /leave its moves out/);
  // Coached like in the chat: what to leave out, what to do, when to have it seen (owner request 2026-12-29).
  assert.match(answer('one_move').note!, /Leave out overhead presses[^]*Try rows[^]*half your usual sets[^]*See a doctor/); assert.match(answer('daily').note!, /see a doctor or physiotherapist about it before[^]*Still fine: your legs/);
});

test('a re-test reads the logged barbell lifts: strength can reach Level 3, by the weakest lift', () => {
  const lift = (exercise: string, kg: number, day = '2026-12-20', reps = 5) => ({ exercise, day, reps, kg });
  const f = (lifts: ReturnType<typeof lift>[], kg = 80) => ({ lifts, weights: [{ day: '2026-12-21', kg }], planKg: 90, today: '2026-12-30' });
  const three = [lift('qXTaZnJ', 80), lift('EIeI8Vf', 60), lift('ila4NZS', 100)], tests = [{ test: 'pushup_max', value: 30, variant: 'full' }, { test: 'squat_bw_ctrl', value: 30, variant: null }];
  assert.equal(liftLevel(f(three), 'male'), 3);
  assert.equal(liftLevel(f([lift('qXTaZnJ', 80), lift('EIeI8Vf', 40)]), 'male'), 2, 'the bench is the weakest');
  assert.equal(liftLevel(f([lift('qXTaZnJ', 51), lift('EIeI8Vf', 34)], 60), 'female'), 3, 'her own targets');
  assert.equal(liftLevel(f([lift('qXTaZnJ', 80)]), 'male'), null, 'one lift is not enough');
  assert.equal(liftLevel(f([lift('qXTaZnJ', 80, '2026-10-01'), lift('EIeI8Vf', 60)]), 'male'), null, 'too long ago');
  assert.equal(liftLevel(f([lift('qXTaZnJ', 80, '2026-12-20', 3), lift('EIeI8Vf', 60)]), 'male'), null, 'fewer than 5 reps');
  assert.deepEqual(levelsFromTests(tests, ['strength'], 'male'), { strength: 2 });
  assert.deepEqual(levelsFromTests(tests, ['strength', 'general'], 'male', {}, 3), { strength: 3, general: 3 });
  assert.deepEqual(levelsFromTests(tests, ['strength'], 'male', {}, 1), { strength: 2 }, 'light training weights never take a level away');
});
