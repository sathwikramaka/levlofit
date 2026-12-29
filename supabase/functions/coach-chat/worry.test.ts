// A worry about a joint is not pain (owner decision 2026-12-29), and pain is never taken for a worry.
import assert from 'node:assert/strict';
import test from 'node:test';
import { healthTopic, PAIN_MARK, painNow, stiffCoach, worryCoach, worryOf } from '../_shared/health.ts';
import { saidPain } from '../_shared/real-life.ts';

const none = { conditions: [], injuries: [] };
const WORRY: [string, string][] = [
  ['i’m 45, have kids, i want to do shoulder presses, but i’m worried about shoulder pain, any safe set rep suggestion?', 'shoulder'],
  ['will squats hurt my knees?', 'knee'], ['i am scared of hurting my back with deadlifts', 'back'], ["i don't want to injure my wrist, how should i do push ups", 'wrist'],
  ['how do i avoid knee pain when running', 'knee'], ['my friend says running will ruin my knees, is it true? does running damage knees', 'knee'],
  ['afraid i will hurt my lower back if i lift heavy', 'back'], ['worried my knees will hurt with lunges', 'knee'], ['kya squat karne se ghutne kharab ho jate hai?', 'knee'],
  ['ghutne me dard ka dar lagta hai squat se', 'knee'], ['nervous about getting elbow pain from curls', 'elbow'], ['is deadlift going to hurt my back', 'back'],
];
const PAIN = [
  'I am worried about my shoulder pain', 'worried about this knee pain, can i squat', 'scared because my knee hurts', 'i am scared, my knee hurts when i squat', "i'm worried, i hurt my back yesterday",
  'worried about shoulder pain for 2 weeks', 'worried about knee pain when i squat', 'scared of hurting my knee again', 'my back still hurts and i am afraid of deadlifts', 'worried i might have hurt my knee',
  'can i run if squats hurt my knee', 'worried about shoulder pain, it started last week', 'worried about knee pain, it clicks and swells', 'afraid of deadlifts because my lower back hurts', 'does it get better? my knee hurts',
  'squat karne se ghutne me dard hota hai', 'i dont want to stop but my knee hurts', 'worried about knee injury i have', 'my shoulder hurts, will push ups hurt my wrists?', 'scared of squats, knee pain since monday',
  'nervous about my knee pain', 'knees hurt, scared of running', 'worried cause lunges hurt my knee', 'lunges hurt my knee', 'do i rest? squats hurt my knee',
];
test('stiff without pain gets a warm-up, pain never does; a cramping back is pain', () => {
  for (const [m, part] of [['my right shoulder feels stiff after vinyasa, any gentle warm-up for that?', 'shoulder'], ['my wrist feels a bit stiff even though no pain', 'wrist'], ['tight hips before squats, no pain', 'hip']]) assert.match(stiffCoach(m, part)!, new RegExp(`^\\*\\*Warm your ${part} up`), m);
  for (const m of ['my shoulder is stiff and hurts', 'stiff shoulder for weeks', 'shoulder stiff since my injury', 'my stiff shoulder has sharp pain', 'shoulder locks and feels stiff', 'my shoulder is sore']) assert.equal(stiffCoach(m, 'shoulder'), null, m);
  for (const m of ['my back cramps during my jog', 'back spasms when i run']) assert.equal(healthTopic(m, none)?.ask, 'doctor', m);
});
test('a worry about a joint is no pain', () => {
  for (const [m, part] of WORRY) {
    assert.equal(worryOf(m)?.part, part, m);
    assert.equal(healthTopic(m, none), null, m);
    assert.equal(saidPain([m]), false, m);
    const a = worryCoach(part, m);
    assert.ok(!a.includes(PAIN_MARK) && !/leave out|do not train/i.test(a), m);
    assert.equal(painNow('how many sets then?', [{ role: 'assistant', content: a }, { role: 'user', content: m }], none), null);
  }
});
test('nothing hurts now, or it only might: a worry (first run 2026-12-29 gave these the steps for pain)', () => {
  for (const [m, part] of [
    ["hey, i'm 32, software dev, i start cycling, thinking my hip joint will get hurt, but i feel nothing yet.", 'hip'], ['my knee feels weird, nthing hurts now but i fear it will break one day', 'knee'], ["i want to start yoga but my wrist is shaky, i'm scared it'll hurt.", 'wrist'], ['i worry about back extension hurting my lower back even tho i feel fine right now, what do you think?', 'back'], ['scared that down dog might hurt my knee though it’s fine right now', 'knee'], ['no pain now but could deadlifts hurt my back?', 'back'], ['my knee is fine, i am just scared lunges will hurt it', 'knee'],
  ] as const) { assert.equal(worryOf(m)?.part, part, m); assert.equal(healthTopic(m, none), null, m); }
  for (const m of ['my knee hurt yesterday, no pain now, scared to squat', 'my shoulder is achy and i am scared of presses', 'no pain in my back but my knee hurts, scared to run', 'my ankle hurts, scared it will hurt more', 'back me kaafi dard ho raha hai after plank', 'my ankle feels unstable on stairs', 'i feel fine right now but my knee hurts when i run, scared', 'my back hurt this morning, it is fine now, scared of deadlifts', 'i feel a cramp in my lumbar while jogging']) assert.equal(healthTopic(m, none)?.ask, 'doctor', m);
  assert.match(worryCoach('hip', 'i start cycling, will my hip get hurt'), /\*\*Start with short, easy rides/);
});
test('pain is never taken for a worry', () => {
  for (const m of PAIN) { assert.equal(healthTopic(m, none)?.ask, 'doctor', m); }
  // A joint they saved an injury of, and what is no joint, stay as they were.
  assert.notEqual(healthTopic('worried about knee pain, can i squat', { conditions: [], injuries: ['left knee injury'] }), null);
  for (const m of ['worried about chest pain when training', 'scared of getting chest pain', 'afraid my heart will hurt', 'worried about numb fingers']) assert.equal(worryOf(m), null, m);
});

// Weak answers of the first live run (2026-12-29): a comeback, an illness that is over, a walk with a sore knee, a stiff back at the desk.
test('live run: comeback to jogging, flu last week, walking with a sore knee, stiff back from sitting', async () => {
  const { afterFever, painCoach, soreAt } = await import('../_shared/health.ts'), { ownSession } = await import('../_shared/session-table.ts'), { readRoute } = await import('../_shared/route.ts');
  assert.equal(worryOf('sat in a car for 3 months, want to start jogging again, any guide to preveen knee pain?')?.part, 'knee');
  assert.equal(worryOf('my knee pain started hurting again, how to prevent knee pain?'), null);
  assert.match(afterFever('i had a mild flu last week, can i start resistance training again tomorrow?', []) ?? '', /First session/);
  assert.equal(afterFever('i had a flu last week and still feel weak, can i train?', []), null);
  assert.match(painCoach(soreAt('knee'), 'i have knee pain when i run, can i start with walking?'), /^\*\*Yes, walk/);
  assert.doesNotMatch(painCoach(soreAt('knee'), 'my knee hurts'), /Yes, walk/);
  assert.match(stiffCoach('my back feels stiff after 2 hours of sitting', 'back') ?? '', /At the desk/);
  const back = ownSession('x', 'stayed off running 4 months, now i want to run 5k again', null, '2026-12-29', false, undefined, false, new Set(['knee']) as never);
  assert.match(back, /Welcome back[^]*Your knee/);
  assert.equal((readRoute('S knee', 'after squats my quads feel stiff') as { card: { id: string } }).card.id, 'soreness-relief');
});
