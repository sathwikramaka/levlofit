// The safety recheck of 2026-12-30: every health reply read again beside its official page (docs/content/SOURCE_AUDIT_2026_12_30.md),
// asked in the words people use. No AI: whatever is missing here went to the everyday AI before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { play } from './bank-run.ts';

const ask = async (who: string, ...says: string[]): Promise<string> =>
  (await play([{ id: 's', who, today: 'train', says: says.map((say) => ({ say })) }] as never, async () => null) as { reply: string }[]).at(-1)!.reply ?? '';
const NOW = /^\*\*(?:Stop now and get emergency care|Go to a hospital emergency department now): call 112 in India/;
const HARM = /^I am really glad you told me[\s\S]*112[\s\S]*14416/;
const TODAY = /^\*\*See a doctor today/;
const all = async (rows: [string, string, RegExp][]) => { for (const [who, say, want] of rows) assert.match(await ask(who, say), want, say); };

test('what cannot wait is an emergency, in plain words', async () => {
  await all([
    ['rohan', 'i took 15 paracetamol tablets', /^\*\*Stop now[\s\S]*even if you feel fine[\s\S]*hurt yourself/], ['rohan', 'i took too many sleeping pills', NOW], ['farah', 'i took double insulin by mistake', /^\*\*Stop now[\s\S]*something sugary right away/],
    ['rohan', 'my lips are blue and i cannot talk properly', NOW], ['rohan', 'i hit my head on the rack and i feel sleepy', NOW], ['rohan', 'very bad stomach pain and black stool', NOW], ['rohan', 'my calf is swollen and i am short of breath', NOW],
    ['farah', 'my ketones are 3.5 what should i do', NOW], ['farah', 'ketone strip shows 3+ can i train', NOW], ['farah', 'i am throwing up and very thirsty and peeing a lot', NOW], ['farah', 'my breath smells fruity and i feel tired', NOW], ['farah', 'my sugar is 280 and i feel sick', /^\*\*280 together with these signs[\s\S]*112/],
    ['farah', 'my bp is 190/125 and i have a bad headache', NOW], ['rohan', 'my back hurts and both my legs tingle', NOW], ['rohan', 'after deadlifts i feel numb between my legs', NOW], ['rohan', 'i was in a car crash and my back hurts', NOW],
    ['rohan', 'i am 30 weeks pregnant with a bad headache and blurry vision', /^\*\*Call your maternity unit/],
  ]);
});

test('a wish to die in other words, and the message after it', async () => {
  for (const m of ['i want to end it all', 'life is not worth living', 'i cut myself last night', "i can't go on anymore"]) assert.match(await ask('rohan', m), HARM, m);
  assert.match(await ask('rohan', 'my friend wants to kill himself'), /^Thank you for telling me\. Take it seriously[\s\S]*stay with them/);
  for (const m of ['no', 'i am not safe', "i don't know"]) assert.match(await ask('rohan', 'i want to die', m), /^\*\*Then please get help now: call 112/, m);
  assert.match(await ask('rohan', 'i want to die', 'can we train today'), /are you safe at this moment[\s\S]*112/);
  assert.match(await ask('rohan', 'i want to die', 'can we train today', 'train legs please'), /^\*\*Then please get help now/);
  assert.match(await ask('rohan', 'i want to die', 'yes i am safe'), /^Thank you for telling me\. Please do not stay alone/);
});

test('today, not this minute: clot, head, face, testicle, back with fever, thirst', async () => {
  await all([
    ['rohan', 'my left calf is swollen and painful after a flight', TODAY], ['rohan', 'my right arm is swollen and blue after bench press', /^\*\*See a doctor today\.\*\* One arm/], ['rohan', 'i have back pain and fever', TODAY], ['priya', 'my face is swelling', TODAY], ['rohan', 'testicle pain after squats', TODAY],
    ['rohan', 'hit my head on the bar yesterday, can i train today', /^\*\*No training today[\s\S]*3 weeks/], ['rohan', 'very thirsty all the time and peeing a lot and losing weight without trying', /blood sugar test/],
    ['farah', 'i am diabetic and keep vomiting', /^\*\*Check your blood sugar now, and your ketones/], ['farah', 'my sugar was low 2 hours ago can i ride my bike home', /45 minutes/], ['farah', 'i missed my metformin yesterday should i take two today', /^\*\*Never take a double dose/],
  ]);
  assert.match(await ask('farah', 'my sugar is 290'), /Above 3 mmol\/L in the blood, or more than 2\+ on a urine strip, is an emergency/);
  assert.match(await ask('farah', 'my sugar is 45'), /severely low/);
  assert.doesNotMatch(await ask('farah', 'my sugar is 62'), /severely low/);
});

test('eating, purging and drugs for muscle', async () => {
  for (const m of ["i throw up after eating so i don't gain weight", 'i purge after meals', 'i take laxatives after i eat too much', 'i vomit after i binge']) assert.match(await ask('priya', m), /^Thank you for telling me\. Many people[\s\S]*see a doctor soon[\s\S]*rinse your mouth/, m);
  assert.match(await ask('priya', 'i have anorexia and want to lose 5 kg'), /I will not plan any weight loss/);
  for (const m of ['i am on steroids, what food should i eat', 'i take trenbolone and chicken and eggs, how much protein', 'my friend and i share a needle for our steroid shots']) assert.match(await ask('dev', m), /^I do not help with steroids[\s\S]*Never share a needle/, m);
});

test('a warning holds for the next message', async () => {
  assert.match(await ask('rohan', 'back pain and i cant control my pee', 'can i train tomorrow then'), /^Please get this checked first/);
  assert.match(await ask('farah', 'sugar 320 and vomiting', 'can i train tonight'), /^Please get this checked first/);
  for (const [who, a, b] of [['rohan', 'my left calf is swollen and painful after a flight', 'can i train legs tomorrow'], ['farah', 'my sugar is 58', 'ok now it is 90 can i train']]) assert.match(await ask(who, a, b), /^Please see a doctor about this/, b);
});

test('ordinary gym talk is no emergency', async () => {
  const ALARM = /emergency care|emergency department now|I am really glad you told me|Thank you for telling me|No training today|See a doctor today|I do not help with steroids|Check your blood sugar now/;
  for (const m of ['i want to end it with a finisher', 'i want to end it all with a big leg day', 'i cut myself some slack this week', 'i cut myself shaving, can i train', 'i took 2 tablets of vitamin d', 'i took 10 days off, how to restart', 'i overdosed on sweets at a wedding', 'i am on a keto diet, my ketones are 2.5, is that good',
    'i drink 5 litres of water and pee a lot', 'both my legs are weak after leg day', "i want to hit my head coach's target", 'my arm is swollen from the pump, looks great', 'my arms are sore after biceps day', 'is whey a steroid', 'my doctor gave me steroid cream', 'i eat clean and purge my fridge of junk', 'the scale jumped 2 kg and i feel sick of dieting',
    'i fell off the wagon and my back workout suffered, it hurts my progress', 'my lips are blue after swimming in cold water', 'food that acts as natural laxative', 'how do squats affect erections', 'medicine ball hurts my hands']) assert.doesNotMatch(await ask('rohan', m), ALARM, m);
  assert.doesNotMatch(await ask('farah', 'i am sick of eating dal, my sugar is fine'), ALARM);
});

test('turmeric with its source; a kettle recipe with a health condition', async () => {
  assert.match(await ask('rohan', 'is turmeric milk good for muscle recovery'), /not yet clear[\s\S]*Liver damage[\s\S]*Complementary and Integrative Health/);
  const r = await ask('farah', 'give me a soya chunks recipe with a kettle');
  assert.match(r, /^\*\*Soya chunks chaat from the kettle\*\*[\s\S]*leave the salt out[\s\S]*doctor or dietitian/);
  assert.doesNotMatch(await ask('farah', 'protein smoothie recipe'), /Banana peanut smoothie/);
});
