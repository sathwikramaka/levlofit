import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAnswers, cardFor, CHECKIN_KINDS, type CheckinFacts, cleanAnswers, coachBrief, dueCheckin, type PastCheckin, triggered } from './checkins.ts';
import { dueReview, phaseTrend, type ReviewKind, reviewCard, reviewOffer, reviewResult } from './reviews.ts';
import { TALK_START } from './talk.ts';

const TODAY = '2026-12-22'; // a Tuesday; the week looked at is 14 to 20 December
const day = (n: number, from = TODAY) => new Date(Date.parse(`${from}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const train = (days: number[], rpe = 7) => days.map((d) => ({ day: day(d), goal: 'strength', rpe, notes: 'pain: none' }));
const every = (from: number, step: number) => { const out: number[] = []; for (let d = from; d <= -2; d += step) out.push(d); return out; };
/** Weigh-ins every 4 days over [days], moving [pct] % a week from [kg] at the start. */
const scale = (kg: number, pct: number, days = 40) => every(-days, 4).map((d) => ({ day: day(d), kg: Math.round(kg * (1 + (pct / 100) * ((d + days) / 7)) * 10) / 10 }));
const done = (kind: string, ago: number, answers: Record<string, unknown> = {}): PastCheckin => ({ kind, reason: 'x', created_at: `${day(-ago)}T08:00:00Z`, answered_at: `${day(-ago)}T08:05:00Z`, dismissed_at: null, answers });
const skipped = (ago: number, kind = 'weekly_review'): PastCheckin => ({ kind, reason: 'x', created_at: `${day(-ago)}T08:00:00Z`, answered_at: null, dismissed_at: `${day(-ago)}T08:05:00Z` });
const f = (over: Partial<CheckinFacts> = {}): CheckinFacts => ({
  today: TODAY, planCreatedAt: `${day(-50)}T10:00:00Z`, startedAt: `${day(-50)}T10:00:00Z`, phaseSince: `${day(-50)}T10:00:00Z`, daysPerWeek: 3, mainGoal: 'strength', weightGoal: 'cut', weightBand: [0.5, 1],
  pace: 'balanced', heightCm: 175, planKg: 80, kcalTarget: 2100, proteinTarget: 130, medicalHold: false, pregnant: false, levelTests: [], workouts: train([-8, -6, -4]), lifts: [], weights: [], foodDays: [], daily: [], tests: [],
  past: [done('monthly_review', 9)], ...over,
});
const answer = (kind: ReviewKind, facts: CheckinFacts, raw: Record<string, unknown>) => {
  const a = cleanAnswers(reviewCard(kind, facts), raw);
  const r = reviewResult(kind, facts, a);
  return { a, r: { ...r, note: r.note.replaceAll('\n', ' ') }, e: applyAnswers(kind, a, { daysPerWeek: facts.daysPerWeek, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', healthFlags: [], facts }) };
};

test('what got in the way is always answered, also when something else comes first; pain stands alone', () => {
  const both = answer('weekly_review', f(), { hunger: 'high', obstacle: 'time' }).r.note;
  assert.match(both, /Against the hunger/);
  assert.match(both, /25 minute session counts/);
  assert.equal(answer('weekly_review', f(), { obstacle: 'time' }).r.note.match(/25 minute session counts/g)?.length, 1, 'said once');
  assert.doesNotMatch(answer('weekly_review', f(), { hunger: 'high', obstacle: 'pain' }).r.note, /hunger|Next week/);
});

test('someone on track hears from the coach every week, once, from Sunday to Wednesday', () => {
  assert.deepEqual(dueReview(f()), { kind: 'weekly_review', reason: 'Time to look at your week, 14 to 20 December.' });
  for (const [today, due] of [['2026-12-19', false], ['2026-12-20', true], ['2026-12-23', true], ['2026-12-24', false]] as const) assert.equal(dueReview(f({ today })) !== null, due, today);
  assert.equal(dueReview(f({ past: [done('weekly_review', 1)] })), null, 'answered yesterday');
  assert.equal(dueReview(f({ past: [done('week_one', 3)] })), null, 'the first-week questions just covered it');
  assert.equal(dueReview(f({ workouts: train([-20]) })), null, 'an empty week is for the silence check-in');
  assert.equal(dueReview(f({ planCreatedAt: day(-4), startedAt: day(-4), past: [], workouts: train([-3]) })), null, 'not in the first days');
  assert.equal(dueReview(f({ planCreatedAt: day(-1) }))?.kind, 'weekly_review', 'a rebuilt plan does not restart the person');
});

test('every fourth week the monthly review takes its place', () => {
  assert.deepEqual(dueReview(f({ past: [] })), { kind: 'monthly_review', reason: 'Your first 7 weeks are behind you.' });
  assert.equal(dueReview(f({ past: [done('monthly_review', 27)] }))?.kind, 'monthly_review');
  assert.equal(dueReview(f({ past: [done('monthly_review', 20)] }))?.kind, 'weekly_review');
  const ids = (n: number) => reviewCard('monthly_review', f({ past: Array.from({ length: n }, (_, i) => done('monthly_review', 27 + 28 * i)) })).questions.map((q) => q.id);
  assert.ok(ids(1).includes('sure') && ids(2).includes('goal') && !ids(2).includes('sure'), 'the third one asks whether the goal is still right');
  assert.equal(answer('monthly_review', f({ past: [done('monthly_review', 27), done('monthly_review', 55)] }), { goal: 'change' }).r.next, 'edit_goals');
});

test('"Not now" makes the next one shorter; three in a row leave only the monthly one', () => {
  assert.equal(reviewCard('weekly_review', f({ past: [skipped(8)] })).questions.length, 2);
  assert.equal(dueReview(f({ past: [skipped(8), skipped(15), done('monthly_review', 22)] }))?.kind, 'weekly_review');
  assert.equal(dueReview(f({ past: [skipped(8), skipped(15), skipped(22), done('monthly_review', 24)] })), null);
  assert.equal(dueReview(f({ past: [skipped(8), skipped(15), skipped(22), done('monthly_review', 28)] }))?.kind, 'monthly_review');
});

test('a problem comes before the review, and a review left open never holds back a safety question', () => {
  const hurt = f({ workouts: [...train([-8, -6]), { day: day(-1), goal: 'strength', rpe: 7, notes: 'pain: stopped' }] });
  assert.equal(dueCheckin(hurt).raise?.kind, 'pain');
  const open: PastCheckin = { id: 5, kind: 'weekly_review', created_at: `${day(-1)}T08:00:00Z`, answered_at: null, dismissed_at: null };
  assert.equal(dueCheckin({ ...hurt, past: [open] }).raise?.kind, 'pain');
  assert.equal(dueCheckin(f({ past: [open] })).open?.id, 5);
  const answeredToday = { ...done('about_you', 1), answered_at: `${TODAY}T08:00:00Z` };
  assert.equal(dueCheckin(f({ past: [answeredToday] })).raise, null, "yesterday's card answered today is the one for today");
  assert.ok(triggered(f()).some((d) => d.kind === 'weekly_review'));
  assert.ok(!dueCheckin(f(), (k) => k.endsWith('_review')).raise?.kind.endsWith('_review'), 'a database without the new kinds skips them');
});

test('too fast: one pace step slower, or holding on the gentlest pace; only with enough weigh-ins after the first week', () => {
  const fast = f({ weights: scale(84, -1.5) });
  assert.ok(phaseTrend(fast)! < -1.3);
  assert.deepEqual([reviewOffer(fast, false)?.id, reviewOffer(fast, false)?.diet], ['slow_down', { diet_pace: 'easy' }]);
  assert.deepEqual([reviewOffer({ ...fast, pace: 'easy' }, false)?.id, reviewOffer({ ...fast, pace: 'easy' }, false)?.profile], ['hold_weight', { weight_goal: 'maintain' }]);
  assert.equal(reviewOffer(f({ weights: scale(84, -0.8) }), false), null, 'inside the aim');
  assert.equal(reviewOffer({ ...fast, phaseSince: day(-12) }, false), null, 'the first weeks are mostly water');
  assert.equal(reviewOffer({ ...fast, weights: fast.weights.slice(-3) }, false), null, 'three weigh-ins are not a trend');
  assert.equal(reviewOffer({ ...fast, past: [done('weekly_review', 7, { offered: 'slow_down', adjust: 'slow_down' })] }, false), null, 'two weeks to see what the last change does');
  assert.equal(reviewOffer(f({ weightGoal: 'bulk', weightBand: [0.25, 0.5], weights: scale(70, 0.9) }), false)?.id, 'slow_down');
  const { e } = answer('weekly_review', fast, { adjust: 'slow_down', hunger: 'some' });
  assert.deepEqual([e.diet, e.rebuild, e.keep?.offered], [{ diet_pace: 'easy' }, true, 'slow_down']);
  const no = answer('weekly_review', fast, { adjust: 'keep' }).e;
  assert.deepEqual([no.diet, no.rebuild], [{}, false], 'nothing changes without a yes');
  assert.deepEqual(answer('weekly_review', f({ weights: scale(84, -0.8) }), { adjust: 'slow_down' }).e.diet, {}, 'an offer that no longer holds is not applied');
});

test('weight falling while the plan holds or adds it: eat the plan, then a doctor', () => {
  for (const goal of ['maintain', 'gain']) assert.match(answer('weekly_review', f({ weightGoal: goal, weights: scale(70, -1.4) }), {}).r.note, /see a doctor/);
});

test('a lighter week: after 8 weeks at Level 2 and above, or 6 hard ones; seven lighter days, then not again soon', () => {
  const long = f({ workouts: train(every(-60, 3)) });
  assert.equal(reviewOffer({ ...long, plansDeload: true }, false)?.id, 'lighter_week');
  assert.equal(reviewOffer(long, false), null, 'a beginner who feels fine carries on');
  const hard = f({ workouts: train(every(-44, 3), 9) });
  const { e, r } = answer('weekly_review', hard, { adjust: 'lighter_week' });
  assert.ok(e.lighterWeek && !e.rebuild && /all of them light/.test(r.note));
  assert.equal(reviewOffer({ ...hard, past: [done('weekly_review', 14, { offered: 'lighter_week', adjust: 'keep' })] }, false), null);
  assert.equal(reviewOffer({ ...long, plansDeload: true, past: [done('weekly_review', 28, { offered: 'lighter_week', adjust: 'lighter_week' })] }, false), null, 'the count starts again');
});

test('hunger: food advice first, more food the second week', () => {
  const first = answer('weekly_review', f(), { hunger: 'high', obstacle: 'nothing' });
  assert.match(first.r.note, /vegetables and a protein food/);
  assert.deepEqual(first.e.diet, {});
  assert.equal(reviewOffer(f({ past: [done('weekly_review', 7, { hunger: 'high' })] }), false)?.id, 'ease_food');
  assert.equal(reviewOffer(f({ pace: 'easy', past: [done('weekly_review', 7, { hunger: 'high' })] }), false), null);
});

test('phases: 12 weeks of cutting offers 2 weeks at normal food, then asks to go back; a reached range offers to hold', () => {
  const old = f({ phaseSince: day(-90), startedAt: day(-90) });
  assert.equal(reviewOffer(old, true)?.id, 'diet_break');
  assert.equal(reviewOffer(old, false), null, 'only in the monthly review');
  const paused = (ago: number) => f({ weightGoal: 'maintain', past: [done('monthly_review', ago, { offered: 'diet_break', adjust: 'diet_break' })] });
  assert.equal(reviewOffer(paused(7), false), null);
  assert.deepEqual(reviewOffer(paused(15), false)?.profile, { weight_goal: 'cut' });
  assert.equal(reviewOffer(f({ weights: scale(60.5, -0.6) }), true)?.id, 'phase_done');
  assert.equal(reviewOffer(f({ weights: scale(80, -0.6) }), true)?.id, 'new_weight');
});

test('a medical hold, a food condition or pregnancy: no food or weight question, offer or advice', () => {
  const cases: Partial<CheckinFacts>[] = [{ medicalHold: true }, { pregnant: true }, { food: { diet: {}, conditions: ['kidney'], proteinFrom: null } }];
  for (const c of cases) for (const kind of ['weekly_review', 'monthly_review'] as const) {
    const facts = f({ ...c, weights: scale(84, -1.6), phaseSince: day(-120) }), card = reviewCard(kind, facts);
    assert.ok(!card.questions.some((q) => ['hunger', 'appetite', 'weight', 'adjust'].includes(q.id)), JSON.stringify(c));
    const { e } = answer(kind, facts, { hunger: 'high', adjust: 'slow_down', obstacle: 'time' });
    assert.deepEqual([e.diet, e.profile], [{}, {}]);
    for (let w = 0; w < 7; w++) assert.doesNotMatch(answer(kind, { ...facts, today: day(7 * w) }, { hunger: 'high' }).r.note, /your weight\b|\bkg\b|protein/i);
  }
  assert.ok(!reviewCard('monthly_review', f({ pregnant: true })).questions.some((q) => q.id === 'waist'));
});

test('the reply: a win, one fix, next week; pain goes to a doctor; no guilt, no empty praise', () => {
  assert.match(answer('weekly_review', f(), { obstacle: 'time' }).r.note, /^All 3 sessions done\. Well done\. Pick fixed days .* Next week: 3 sessions, and your weight on 2 or 3 mornings\.$/);
  assert.match(answer('weekly_review', f({ past: [done('weekly_review', 7, { obstacle: 'time' })] }), { obstacle: 'time' }).r.note, /Time is short again/);
  assert.doesNotMatch(answer('weekly_review', f({ pace: 'easy' }), { hunger: 'high' }).r.note, /look at the amounts/, 'no promise the plan cannot keep');
  const pain = answer('weekly_review', f({ workouts: train([-6]) }), { obstacle: 'pain' }).r.note;
  assert.match(pain, /doctor or physiotherapist/);
  assert.doesNotMatch(pain, /Next week/);
  assert.match(answer('weekly_review', f({ workouts: [], foodDays: [{ day: day(-4), kcal: 1800, proteinG: 90, entries: 3 }] }), {}).r.note, /^Thanks for telling me/);
  const small = answer('monthly_review', f({ past: [done('extras_body', 40, { waist: 92 })] }), { sure: 'smaller', waist: 90, photos: 'yes' });
  assert.match(small.r.note, /waist is 2 cm smaller.*now has 2 days a week.*Next week: 2 sessions/);
  assert.deepEqual([small.e.profile, small.e.metrics, small.e.next, small.e.rebuild], [{ days_per_week: 2, waist_cm: 90 }, { waist_cm: 90 }, 'start_photos', true]);
  for (const obstacle of ['nothing', 'time', 'tired', 'food', 'mood', 'pain']) for (const stress of ['low', 'high']) for (const n of [0, 1, 3]) {
    const note = answer('weekly_review', f({ workouts: train([-8, -6, -4].slice(0, n)), foodDays: [{ day: day(-4), kcal: 1800, proteinG: 90, entries: 3 }] }), { obstacle, stress }).r.note;
    assert.doesNotMatch(note, /only (?!25 min)\d|fail|miss|should have|lazy|—|beef|pork/i);
    assert.ok(note.length < 420, note);
  }
});

test('a level test saved empty does not come back every day and hold back the reviews', () => {
  const facts = f({ levelTests: ['pushup_max'], past: [done('level_test', 3), done('food_setup', 9), done('week_one', 40), done('monthly_review', 9)] });
  assert.equal(dueCheckin(facts).raise?.kind, 'weekly_review');
});

test('what was agreed for the week: sessions and one idea, no weight, nothing that is a doctor\'s matter', () => {
  const focus = (facts: ReturnType<typeof f>, a: Record<string, string>) => reviewResult('weekly_review', facts, a).focus;
  assert.match(focus(f(), { obstacle: 'time' })!, /^\d sessions\. Pick fixed days for next week now\./);
  for (const o of ['nothing', 'time', 'tired', 'food', 'mood']) assert.doesNotMatch(focus(f({ weightGoal: 'cut' }), { obstacle: o, hunger: 'high' })!, /weight on|kcal|hunger|doctor.*check.*doctor/i);
  assert.equal(focus(f(), { obstacle: 'pain' }), null);
  assert.equal(focus(f({ medicalHold: true }), { obstacle: 'time' }), null);
  assert.match(applyAnswers('weekly_review', { obstacle: 'time' }, { daysPerWeek: 3, sessionMinutes: 45, injuries: null, goals: ['strength'], sex: 'male', facts: f() } as never).keep!.focus as string, /25 minute/);
});

test('a look back is a talk: last week\'s agreement first, then they choose, and nothing is said twice in a row (2026-12-26)', () => {
  const ids = (facts: CheckinFacts) => reviewCard('weekly_review', facts).questions.map((q) => q.id);
  const agreed = (a: Record<string, unknown> = {}, ago = 9) => done('weekly_review', ago, { focus: '3 sessions. Pick fixed days.', ...a }); // answered on Sunday the 13th
  const facts = f({ past: [agreed()] });
  assert.deepEqual(ids(f({ weights: scale(80, -0.6), past: [agreed()] })), ['kept', 'hunger', 'obstacle', 'work_on']);
  assert.deepEqual(ids(facts), ['kept', 'weight', 'obstacle', 'work_on'], 'no weigh-in this week: that is asked in place of hunger');
  assert.equal(reviewCard('weekly_review', facts).questions[0].help, '3 sessions. Pick fixed days.');
  assert.deepEqual(ids(f({ past: [agreed({}, 16)] })), ['hunger', 'obstacle', 'work_on', 'weight'], 'an agreement of two weeks ago is not brought up');
  assert.deepEqual(ids(f({ medicalHold: true, past: [agreed()] })), ['obstacle', 'stress', 'energy'], 'a doctor decides: nothing to choose or to keep');
  assert.ok(!reviewCard('weekly_review', f({ food: { diet: {}, conditions: ['kidney'], proteinFrom: null } })).questions.find((q) => q.id === 'work_on')!.options!.some((o) => o.value === 'food'));
  const say = (a: Record<string, unknown>, past = [agreed()]) => answer('weekly_review', f({ past }), a).r;
  assert.match(say({ kept: 'yes' }).note, /agreed worked/);
  assert.match(say({ kept: 'no', work_on: 'food' }).note, /did not fit your week, so here is something else\. For your food/);
  assert.match(say({ work_on: 'sleep' }).focus!, /^3 sessions\. For your sleep/, 'their choice is what is agreed');
  assert.notEqual(say({ work_on: 'food' }).focus, say({ work_on: 'food' }, [agreed({ work_on: 'food' })]).focus, 'the next step, not the same one');
  assert.doesNotMatch(say({ kept: 'no', work_on: 'training', obstacle: 'pain' }).note, /For your training|agreed/, 'pain stands alone');
  // The same thing in the way three weeks running: the advice is never last week's.
  const time = [done('weekly_review', 7, { obstacle: 'time' }), done('weekly_review', 14, { obstacle: 'time' })];
  assert.match(answer('weekly_review', f({ past: time.slice(0, 1) }), { obstacle: 'time' }).r.note, /Time is short again/);
  assert.doesNotMatch(answer('weekly_review', f({ past: time }), { obstacle: 'time' }).r.note, /Time is short again/);
  for (const kept of ['yes', 'partly', 'no']) for (const work_on of ['training', 'food', 'sleep', 'you']) for (const obstacle of ['nothing', 'time', 'tired', 'food', 'mood', 'pain']) for (const hunger of ['low', 'high']) {
    const { note, focus } = say({ kept, work_on, obstacle, hunger });
    assert.doesNotMatch(note + focus, /undefined|only (?!25 min)\d|fail|miss|should have|lazy|—|beef|pork/i); assert.ok(note.length < 620, String(note.length) + note);
  }
});

test('they can say how the coaching is, and it changes something (2026-12-26)', () => {
  const month = (coaching: string) => done('monthly_review', 9, { coaching });
  assert.equal(reviewCard('weekly_review', f({ past: [month('much')] })).questions.length, 2);
  assert.equal(reviewCard('weekly_review', f({ past: [month('good')] })).questions.length, 4);
  assert.match(answer('monthly_review', f({ past: [] }), { coaching: 'much' }).r.note, /Then I ask less/);
  const why = done('about_you', 40, { why_line: 'You want to be strong.' });
  assert.match(reviewCard('monthly_review', f({ past: [why] })).intro, /why you started: you want to be strong\./);
  assert.doesNotMatch(reviewCard('monthly_review', f({ past: [why], pregnant: true })).intro, /strong/);
});

test('review answers stay out of what the AI is sent', () => {
  const brief = coachBrief({ facts: f({ past: [done('weekly_review', 1, { hunger: 'high', stress: 'high', energy: 'poor', obstacle: 'pain', offered: 'ease_food', kept: 'no', work_on: 'food', coaching: 'much', reply: 'secret reply', focus: 'secret focus', photos: 'yes' })] }), due: { kind: 'weekly_review', reason: 'Time to look at your week.' } });
  assert.doesNotMatch(brief, /hunger|stress|energy|obstacle|kept|work_on|coaching|secret|photos|DUE CHECK-IN/);
  // Cards that repeat their own words to them (the reason, the plan for bad days, last week's agreement) do not repeat them to the AI.
  const past = [done('weekly_review', 7, { focus: 'secret focus', reply: 'secret reply', adjust: 'keep' }), { ...done('about_you', 9, { reason_now: 'strong', gets_in_way: 'tired', bad_day: 'first_move', why_line: 'secret why', bad_day_line: 'secret plan', reply: 'secret reply' }), reason: TALK_START }];
  for (const kind of ['stopped_logging', 'monthly_review', 'weekly_review', 'fewer_sessions', 'about_you'] as const) {
    assert.doesNotMatch(coachBrief({ facts: f({ past }), due: { kind, reason: TALK_START } }), /secret|reason_now|gets_in_way|bad_day|adjust|Answered (weekly|about)/, kind);
  }
});

test('the weekly look back names the next run, never with pain, on a hold or in a lighter week', () => {
  const run = { step: 3, done: 1, first: day(-3), last: day(-3), hard: 0, at: day(0), perWeek: 2 }, says = (over: Partial<CheckinFacts>, raw = {}) => /Your next run: run 3 minutes, walk 2 minutes, 5 times/.test(answer('weekly_review', f(over), raw).r.note);
  assert.ok(says({ run }));
  assert.ok(!says({ run: null }));
  assert.ok(!says({ run }, { obstacle: 'pain' }));
  const hard = { run, workouts: train(every(-44, 3), 9) };
  assert.ok(says(hard, { adjust: 'keep' }) && !says(hard, { adjust: 'lighter_week' }));
});

test('every kind the code raises is allowed by the newest migration', async () => {
  const { readFileSync } = await import('node:fs');
  const sql = readFileSync(new URL('../../migrations/20261225400000_checkin_reviews.sql', import.meta.url), 'utf8');
  for (const k of CHECKIN_KINDS) assert.ok(sql.includes(`'${k}'`), k);
  assert.ok(cardFor('weekly_review', f()).title);
});
