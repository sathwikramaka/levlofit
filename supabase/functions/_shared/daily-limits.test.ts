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
