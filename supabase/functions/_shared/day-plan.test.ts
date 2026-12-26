// The broadest questions get the person's own day, in order; anything narrower stays with its own answer or the AI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayPlan, type DayFacts } from './day-plan.ts';

const WEEK = `Week of 21 Dec; 3 training days, 45 min sessions.
MON 21 Dec: Strength, level 1
  Warm-up: Easy cardio 2 minutes
  1. Goblet squat | targets legs | 3 × 8-12 | rest 90 s
TUE 22 Dec: rest day
WED 23 Dec (today): Strength, level 1
  Warm-up: Easy cardio 2 minutes
  1. Goblet squat | targets legs | 3 × 8-12 | rest 90 s
  2. Push-up | targets chest | 3 × 8-12 | rest 90 s
  3. Dumbbell row | targets back | 3 × 8-12 | rest 90 s
  4. Dumbbell Romanian deadlift | targets hamstrings | 3 × 8-12 | rest 90 s
  5. Dead bug | targets core | 3 × 8 | rest 60 s
THU 24 Dec: rest day
FRI 25 Dec: Strength, level 1
  1. Goblet squat | targets legs | 3 × 8-12 | rest 90 s
SAT 26 Dec: rest day
SUN 27 Dec: rest day`;
const MEALS = `WEDNESDAY (today), training day; target 2100 kcal, 110 g protein; planned 2080 kcal, 108 g protein.
Breakfast (8 am): 520 kcal, P 22 C 70 F 14
  1 bowl poha (60 g dry): 230 kcal, P 4.5 C 46 F 1
  cooking oil 5 g: 44 kcal, P 0 C 0 F 5
  150 g curd (150 g): 90 kcal, P 5 C 7 F 5
Lunch (1 pm): 700 kcal, P 35 C 90 F 18
  3 rotis (whole-wheat flatbreads) (90 g flour): 310 kcal, P 11 C 62 F 2`;
const base: DayFacts = { week: WEEK, meals: MEALS, today: '2026-12-23', logged: false, waterMl: 2500, proteinG: 110, conditions: [], health: false, injured: false, review: () => 'REVIEW', planDays: 40 };
const say = (m: string, p: Partial<DayFacts> = {}) => dayPlan(m, { ...base, ...p });

test('the day in order: training with its first moves, the planned meals, water, sleep, and a question', () => {
  for (const q of ['What should I do today?', 'Tell me everything I should do today, step by step', 'plan my day', 'give me a full plan for today', 'aaj kya karna hai', 'Hi coach, what should I do today?']) {
    const r = say(q);
    assert.ok(r, q);
    assert.match(r, /1\. \*\*Train:\*\* Strength, level 1\. Start with goblet squat, then push-up, dumbbell row, dumbbell Romanian deadlift and 1 more\./, q);
    assert.match(r, /Breakfast \(8 am\): 1 bowl poha and 150 g curd\n {3}- Lunch \(1 pm\): 3 rotis\n/, q);
    assert.doesNotMatch(r, /\boil\b|kcal/);
    assert.match(r, /about 2\.5 litres/);
    assert.match(r, /What could get in the way today\?$/);
  }
});

test('tomorrow, a rest day, a finished session and no week from the app', () => {
  assert.match(say('What should I do tomorrow?')!, /rest day in your plan[^\n]*next session is on Friday/);
  assert.doesNotMatch(say('What should I do tomorrow?')!, /Breakfast/, 'only today\'s meals are known');
  assert.match(say('What should I do today?', { logged: true })!, /\*\*Train:\*\* done, well done\. Nothing is added/);
  assert.equal(say('What should I do tomorrow?', { today: '2026-12-27' }), null, 'next week is not sent');
  assert.match(say('What should I do today?', { week: null, meals: null })!, /open the \*\*Workout\*\* tab.*\n2\. \*\*Eat:\*\*.*about 110 g over the day/);
});

test('a condition, a hold or an old injury is never pushed; kidney disease gets no meals and no protein figure', () => {
  const held = say('What should I do today?', { health: true, conditions: ['kidney'] })!;
  assert.match(held, /only what your doctor has agreed to/);
  assert.match(held, /kidney doctor/);
  assert.doesNotMatch(held, /Goblet|litres|\d+ g|Breakfast/i);
  assert.match(say('Any suggestions for me?', { health: true })!, /only what your doctor has agreed to/);
  assert.doesNotMatch(say('What should I do today?', { injured: true })!, /goblet squat/);
});

test('suggestions come from the logs after the first week, and before it from the day', () => {
  for (const q of ['Any suggestions for me?', 'give me some tips', 'What am I doing wrong?', 'how can I improve', 'What is the one thing I should focus on this week?', 'what do you suggest']) {
    assert.match(say(q) ?? '', /^REVIEW\n\n\*\*Today:\*\* Strength, level 1/, q);
    assert.match(say(q, { planDays: 3 }) ?? '', /^Here is your day, in order/, q);
  }
});

test('a narrower question is left alone', () => {
  for (const q of ['What should I do today for my knee pain?', 'What should I do in my workout today?', 'What is my workout today?', 'What should I eat today?', 'any suggestions for dinner', 'tips for better sleep', 'how can I improve my squat',
    'what should I do if I miss a day', 'what am I doing wrong in my push-ups', 'what should I do today instead of the gym', 'I feel sick, what should I do today?', 'any advice for my back pain', 'plan my week', 'what should I do to lose weight',
    'what should I do tomorrow if I am sore', 'change my plan', 'what is my plan', 'give me a plan', 'what do you suggest for breakfast']) assert.equal(say(q), null, q);
});

test('water is part of the day without a target too, and left to the doctor with a condition', () => {
  assert.match(dayPlan('What should I do today?', { ...base, waterMl: null })!, /\*\*Drink:\*\* a glass of water with each meal/);
  assert.doesNotMatch(dayPlan('What should I do today?', { ...base, waterMl: null, health: true })!, /Drink/);
});
