// "Is 50 g of soya a true maximum? And other foods?" (owner, 2026-12-27): how much of a food a day, from
// docs/content/NUTRITION_AND_COACHING_EVIDENCE.md, and never called proven where it is Levlofit's own limit.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commonAnswer } from './common-answers.ts';

const well = { health: false, conditions: [], names: () => false };
const asked: [string, RegExp][] = [
  ['Is 50 g of soya a day the maximum for a man?', /not a proven maximum/],
  ['How much soya can I eat in a day?', /50 g of dry chunks/],
  ['How many almonds a day?', /15 to 30 g a day/],
  ['How much curd a day?', /About 300 ml/],
  ['How much paneer can I eat in a day?', /My own rule is one helping/],
  ['How much oil per day?', /About 27 g a day in all/],
  ['How much ghee can I eat in a day?', /About 27 g a day in all/],
  ['Is there a limit for eggs per day?', /at most 2 whole eggs on a day/],
  ['How much salt a day?', /Less than 5 g/],
  ['Do I need vitamin D?', /only after a blood test/],
  ['How do I get omega 3 as a vegetarian?', /Flaxseed/],
  ['When should I drink tea after a meal?', /about an hour/],
  ['Does soya reduce testosterone in men?', /do not change testosterone/],
];

test('how much of a food a day: each question gets its own answer', () => {
  for (const [q, says] of asked) assert.match(commonAnswer(q, well) ?? 'none', says, q);
});

test('building up a run has an answer of its own, and pain never gets it', () => {
  for (const q of ['How fast can I increase my running?', 'Is the 10% rule true for running?']) assert.match(commonAnswer(q, well) ?? 'none', /One small step a week/, q);
  assert.doesNotMatch(commonAnswer('My knee hurts when I run more', well) ?? 'none', /One small step a week/);
});

test('the people who ask most get an answer: no fish or eggs for a vegetarian, no dairy for a vegan', () => {
  const veg = { ...well, names: (t: string) => /\b(?:fish|eggs?|meat|chicken)\b/i.test(t) }, vegan = { ...well, names: (t: string) => /\b(?:fish|eggs?|meat|chicken|milk|curd|dahi|paneer|ghee|butter|whey)\b/i.test(t) };
  assert.match(commonAnswer('How do I get omega 3 as a vegetarian?', veg) ?? 'none', /algal oil capsules are an option/);
  assert.match(commonAnswer('Do I need vitamin D?', veg) ?? 'none', /only after a blood test/);
  for (const q of ['How do I get omega 3?', 'How much oil per day?', 'How much soya can I eat in a day?', 'How many almonds a day?', 'When should I drink tea after a meal?', 'Do I need vitamin D?']) assert.ok(commonAnswer(q, vegan), q);
});

test('a health condition or an avoided food: the general limit is not given', () => {
  const answers = asked.map(([q]) => commonAnswer(q, { ...well, health: true, conditions: ['kidney'] }) ?? '');
  assert.ok(!answers.some((a) => /not a proven maximum|About 300 ml|My own rule/.test(a)));
  assert.equal(commonAnswer('How many almonds a day?', { ...well, names: (t) => /almond/i.test(t) }), null);
  assert.equal(commonAnswer('How much curd a day?', { ...well, names: (t) => /milk|curd/i.test(t) }), null);
});

test('a slow metabolism and keto get a checked answer; illness and medicine do not', () => {
  for (const [q, want] of [['Do I have a slow metabolism?', /47%/], ['How can I boost my metabolism?', /13 kcal/], ['Is keto good for fat loss?', /same fat/], ['Should I try a low carb diet?', /same fat/]] as [string, RegExp][]) assert.match(commonAnswer(q, well) ?? '', want, q);
  for (const q of ['Is keto safe with diabetes?', 'Is my metabolism slow because of thyroid medicine?']) assert.equal(commonAnswer(q, well), null, q);
});

test('training with diabetes gets the checked answer; food, medicine and someone else do not', () => {
  const p = { ...well, health: true, conditions: ['diabetes'] };
  for (const q of ['Can I exercise with diabetes?', 'How often should I train with diabetes?']) assert.match(commonAnswer(q, p) ?? '', /2 days in a row[\s\S]*Ask your doctor first/, q);
  for (const q of ['What should I eat before gym with diabetes?', 'Can I stop my diabetes tablets if I train?', 'Can my mother with diabetes go to the gym?', 'Can exercise cure diabetes?']) assert.equal(commonAnswer(q, p), null, q);
});

// Kanaley 2022 is about type 2 only, and a heart condition or a pregnancy comes first (paper reading, 2026-12-28).
test('training with diabetes: type 2 only, and the doctor leads where the statement does not reach', () => {
  const say = (q: string, ...conditions: string[]) => commonAnswer(q, { ...well, health: true, conditions }) ?? 'none';
  for (const q of ['Which exercise is best for diabetes?', 'Is exercise safe with diabetes?']) {
    assert.match(say(q, 'diabetes'), /^With type 2 diabetes, yes[^]*Type 1, or not sure[^]*waits for their OK/, q);
    for (const other of ['heart_condition', 'pregnancy']) for (const both of [['diabetes', other], [other, 'diabetes']]) {
      assert.match(say(q, ...both), /^Ask your doctor first/, `${q} ${other}`);
      assert.doesNotMatch(say(q, ...both), /150 minutes/, `${q} ${other}`);
    }
  }
  assert.doesNotMatch(say('Is exercise safe with type 1 diabetes?', 'diabetes'), /With type 2 diabetes, yes/);
});

test('what the whole papers add to the short answers', () => {
  for (const [q, says] of [
    ['Is there a limit for eggs per day?', /one large US study/], ['Are supersets good?', /Only three small studies/],
    ['Which running shoes should I buy?', /army recruits/], ['Is pea protein as good as whey?', /neither clearly beat a drink without protein/],
    ['Can I start weight training at 65?', /Strength work alone was not shown/],
  ] as [string, RegExp][]) assert.match(commonAnswer(q, well) ?? 'none', says, q);
});

test('bad air: the headline follows the age, from the profile or the message, and matches the table', () => {
  const at = (q: string, age: number | null, health = false) => commonAnswer(q, { ...well, health, age }) ?? 'none';
  const q = 'AQI is 180 today, should I run outside?';
  assert.match(at(q, 62), /\*\*At 180, train indoors today\.\*\* From about 60/);
  assert.match(at(q, 30), /\*\*At 180, only a shorter and easier session outside/);
  assert.match(at(q, null), /only a shorter and easier session outside/);
  assert.match(at("I'm 62, AQI is 180 today, should I run outside?", null), /train indoors today/);
  assert.match(at(q, 62, true), /With a health condition/);
  assert.doesNotMatch(at(q, 62, true), /From about 60/);
});
