// A swap has less (or more) of what they asked for, fits diet, allergies and budget, and never brings many more calories
// (owner request 2026-12-29: oats came as the answer to "less carbs").
import assert from 'node:assert/strict';
import test from 'node:test';
import { allergyNamed, allergySaid, dietSaid, restrictedTerms } from '../_shared/coach-context.ts';
import { tidyLists } from '../_shared/red-flags.ts';
import { readRoute } from '../_shared/route.ts';
import { mealAnswer, buildFood, closeSwap, dayDraft, dishPart, foodFacts, insteadAnswer, moneySaid, needSwap, oilFor, type Person, swapNeed, swapsFat } from '../_shared/food-facts.ts';
import { FOOD_ROWS } from '../_eval/live-replies.ts';

const facts = foodFacts(FOOD_ROWS);
const person = (o: Partial<Person> & { restrictions?: string[] } = {}): Person => ({ diet: 'vegetarian', terms: restrictedTerms({ diet_type: o.diet ?? 'vegetarian', restrictions: o.restrictions ?? [] }), saved: '', savedCodes: [], said: [], kitchen: null, kidney: false, ...o });
const ask = (message: string, o: Parameters<typeof person>[0] = {}, more: object = {}) => needSwap(message, facts, { soyaCap: 50, proteinG: 120, kcal: 2000, message, person: person(o), ...more });
const read = (line: string) => ({ kcal: Number(/about ([\d,]+) kcal/.exec(line)![1]), carbs: Number(/([\d.]+) g of carbs/.exec(line)![1]), protein: Number(/([\d.]+) g of protein/.exec(line)![1]) });

test('every swap really has less of it, for every diet and food', () => {
  const diets = [{}, { diet: 'vegan' }, { diet: 'eggitarian' }, { diet: 'non_vegetarian' }, { restrictions: ['soy'] }, { restrictions: ['lactose'] }, { restrictions: ['gluten'] }, { diet: 'vegan', restrictions: ['soy'] }, { lowBudget: true }, { diet: 'non_vegetarian', lowBudget: true }];
  let n = 0;
  for (const o of diets) for (const food of ['rice', 'roti', 'oats', 'poha', 'idli', 'upma', 'paratha', 'bread', 'corn flakes', 'potato', 'masala dosa']) for (const need of ['fewer carbs', 'fewer calories', 'more protein']) {
    const a = ask(`I eat ${food} every day. What can I eat instead with ${need}?`, o), at = `${JSON.stringify(o)} ${food} ${need}\n${a}`;
    assert.ok(a, at);
    assert.ok(!/^\*\*Nothing that fits/.test(a) || need === 'more protein', at);
    const was = /^Before: .*$/m.exec(a), options = a.split('\n').filter((x) => x.startsWith('- '));
    assert.ok(options.length, at);
    if (was) for (const x of options) {
      const b = read(was[0]), s = read(x);
      if (need === 'fewer carbs') assert.ok(s.carbs < b.carbs * 0.85, at);
      if (need === 'fewer calories') assert.ok(s.kcal < b.kcal * 0.85, at);
      if (need === 'more protein') assert.ok(s.protein > b.protein, at);
      assert.ok(s.kcal <= b.kcal * 1.12, at); // never a hidden price
      n++;
    }
    const body = options.join('\n');
    assert.doesNotMatch(body, /beef|pork|mutton|bacon|ham\b/i, at);
    if (o.diet !== 'non_vegetarian') assert.doesNotMatch(body, /chicken|fish/, at);
    if (!/non_veg|egg/.test(o.diet ?? '')) assert.doesNotMatch(body, /egg/, at);
    if (o.diet === 'vegan' || o.restrictions?.includes('lactose')) assert.doesNotMatch(body.replace(/soya milk/g, ''), /milk|curd|paneer/, at);
    if (o.restrictions?.includes('soy')) assert.doesNotMatch(body, /soya|tofu/, at);
    if (o.lowBudget) assert.doesNotMatch(body, /paneer|tofu|chicken|fish|almonds|quinoa/, at);
  }
  assert.ok(n > 500, String(n));
});
test('what the swap is for is read right', () => {
  const need = (m: string) => { const s = swapNeed(m); return s && [s.needs.join('+'), s.from, s.to, s.slot].join('|'); };
  assert.equal(need('i usually eat idli with sambar at 8am, but now i want less carbs, what should i try?'), 'carbs|idli||breakfast');
  assert.match(need('can i replace rice with oats for less carbs?')!, /^carbs\|cooked rice\|dry oats\|/);
  assert.match(need('give me a cheap swap for almonds')!, /^cheap\|almonds\|\|nuts/);
  assert.match(need('rice me bahut carbs hai, uski jagah kya khau dinner me')!, /^carbs\|cooked rice\|\|dinner/);
  for (const m of ['should i cut carbs to lose weight?', 'my gym is too expensive, what should i change?', 'which is better roti or rice', 'is low carb diet good', 'how many calories in 2 rotis', 'what weights should i lift for more protein synthesis']) assert.equal(need(m), null, m);
});
test('health comes first in a swap', () => {
  const m = 'I eat rice every day. What can I eat instead with fewer carbs?';
  assert.match(ask(m, {}, { conditions: true })!, /^\*\*Ask your doctor before you cut carbs/);
  assert.match(ask(m, { kidney: true })!, /ask your doctor or dietitian before you change this/);
  assert.match(ask(m, {}, { weightGoal: 'bulk' })!, /You want to gain weight/);
  assert.notEqual(ask(m), ask(m, {}, { last: ask(m) }), 'asked again: other foods');
});
test('the named food goes, and only that one (first run 2026-12-29)', () => {
  const from = (m: string) => swapNeed(m)?.from ?? null;
  assert.equal(from('i am 29 software engineer, lactose allergy, i usually eat paneer tikka with roti but want cut carbs. swap roti for what?'), 'roti (30 g flour)');
  assert.equal(from('i eat mostly rice+dal. want something high protein, low cost, can replace chickpeas with something better?'), 'boiled chickpeas (chana)');
  assert.notEqual(from('eating mostly oats, i want to replace whey with something plant based cheaper'), 'dry oats');
  const one = ask('i normally have 3 chapatis a day, but i want to cut calories, replace one chapati with something lighter?')!;
  assert.match(one, /^Before: 1 roti/m);
  assert.doesNotMatch(one, /or keep it and eat half/i);
  assert.match(ask('kya main rice ko cauliflower rice se replace kar sakta hu? carbs bahut hote hain')!, /^\*\*Yes, that works:\*\* 150 g cauliflower/);
  assert.match(ask('want to replace whey with something plant based cheaper')!, /soya chunks/);
  assert.ok(swapsFat('can i swap butter for something low fat?') && !swapsFat('can i swap rice for something low fat?'));
  const oil = 'Take sunflower, soybean, or olive oil, in place of butter and ghee.\n- **Ghee, butter:** in small amounts.';
  assert.doesNotMatch(oilFor(oil, () => true)!, /soy|butter|ghee/i);
  assert.equal(oilFor(oil, () => false), oil);
});
test('a swap with the new food named compares both (fresh questions 2026-12-29)', () => {
  assert.match(ask('can i replace rice with cauliflower rice?')!, /^\*\*Yes, you can\. It brings fewer calories and fewer carbs[^]*Before:\*\* 150 g cooked rice[^]*After:\*\* 150 g cauliflower/);
  assert.match(ask('could i swap rice for quinoa?')!, /After:\*\* 150 g cooked quinoa/);
  assert.equal(ask('swap the rice for quinoa'), null, 'an order about a table in the chat stays with the table');
  assert.match(ask('can i swap roti for low carb millet wraps')!, /only the label can tell[^]*No, that has more carbs:\*\* jowar flatbread from 60 g of flour/);
  assert.doesNotMatch(ask('can i replace the oats with almonds to reduce carbs?')!, /that works/i, 'a handful of nuts is no breakfast');
  assert.match(ask('can i swap curd for something', {}) ?? '', /^(?!.*NaN)/);
  assert.match(ask("can't afford whey, looking for a cheaper veg protein shake alternative")!, /^\*\*Yes, food can do the job of a scoop of whey/);
});
test('a dish without figures gets a list, never a wrong comparison (fresh questions 2026-12-29)', () => {
  for (const m of ['can i swap mac and cheese for a lower carb veg option?', 'i wanna swap banana bread for something with less carbs']) { const a = ask(m)!; assert.match(a, /^I have no checked figures for that dish/, m); assert.doesNotMatch(a, /^Before:/m, m); }
  assert.match(ask('i wanna swap fried samosa for low carb, maybe chicken pakora', { restrictions: ['lactose'] })!, /in place of the samosa/);
});
test('soya milk is swapped for foods with its protein, also with a typo', () => assert.match(ask('no time for cooking, looking for a cheper plant protein to replace soy milk?')!, /unsweetened soya milk[^]*of protein/));
test('a part of a dish is replaced by what does the same job, never by a meal (live AI test 2026-12-29)', () => {
  const part = (m: string, o: Parameters<typeof person>[0] = {}) => dishPart(m, facts, { soyaCap: 50, proteinG: 120, kcal: 2000, message: m, person: person(o) });
  assert.match(part('how can i swap the cheese on my mac and cheese with something lower in calories?')!, /change only the cheese[^]*cauliflower, boiled and blended/);
  assert.doesNotMatch(part('swap the cheese on my pizza for less fat', { restrictions: ['lactose'] })!, /curd|paneer/);
  assert.match(part('can we replace the regular pizza crust with cauliflower crust to cut calories?')!, /^\*\*Yes, that works\.\*\*[^]*200 g cauliflower/);
  assert.match(part('replace the potato in my paratha, fewer carbs')!, /Before: 100 g boiled potato/);
  assert.equal(part('swap rice for something with fewer carbs'), null);
});
test('a diet, an allergy or both said in the message counts', () => {
  assert.equal(dietSaid('i am vegetarian, swap rice', 'non_vegetarian'), 'vegetarian');
  assert.equal(dietSaid('swap rice', 'vegan'), 'vegan');
  assert.equal(dietSaid('i am vegetarian, swap rice', 'vegan'), 'vegan', 'the stricter one stays');
  assert.ok(allergySaid('i have a lactose allergy').length);
});

test('dish swaps: both wishes, their own idea judged, what is at home first, two foods for 30 g', () => {
  const close = (message: string, o: Parameters<typeof person>[0] = {}) => closeSwap(message, facts, { soyaCap: 50, proteinG: 120, kcal: 2000, message, person: person(o) }) ?? '';
  const first = (a: string) => a.split('\n').find((x) => x.startsWith('- ')) ?? '';
  const tikka = close('i love chicken tikka masala but want to swap it for something lower calories and more protein, like paneer tikka masala', { diet: 'non_vegetarian' });
  assert.match(first(tikka), /chicken breast/);
  assert.match(tikka, /\*\*Your own idea\*\*, 100 g paneer/);
  assert.doesNotMatch(tikka, /Yes, that works/);
  assert.match(first(close('my kitchen only has chickpeas but i want a cheap, protein-rich swap for a typical chicken curry', { diet: 'vegan' })), /chickpeas|chana/);
  const chole = close('replace chole bhature with something with fewer carbs');
  assert.doesNotMatch(chole, /roti/);
  assert.match(chole, /chickpeas/);
  const thirty = insteadAnswer('paneer', 'allergic to soy, need a protein swap for paneer, 30+ grams protein', facts, { soyaCap: 0, proteinG: 120, kcal: 2000, message: '', person: person({ diet: 'eggitarian', restrictions: ['soy'], lowBudget: true }) }) ?? '';
  assert.match(thirty, /take two foods together: .+ \+ .+\.\*\* That is about (?:2[89]|3\d)/);
});

test('money: "no budget constraint" and a high amount for a day are not a small budget', () => {
  for (const x of ['no budget constraint, give me a day menu', 'day menu, budget is not an issue', 'full day menu, budget ₹800']) assert.equal(moneySaid(x), 'free', x);
  for (const x of ['budget 200 rupees a day', 'something cheaper please', 'on a tight budget']) assert.equal(moneySaid(x), 'tight', x);
  assert.equal(moneySaid('a high protein lunch'), null);
});

test('only the food is read as the allergy', () => {
  assert.deepEqual(allergyNamed('allergic to peanuts, no gym, living in a hostel'), ['peanuts', 'tree nuts'].filter((x) => allergyNamed('allergic to peanuts').includes(x)));
  assert.deepEqual(allergyNamed('allergic to soy, need a protein swap'), ['soy']);
  assert.deepEqual(allergyNamed('allergic to milk, want a low carb swap'), ['dairy']);
  assert.deepEqual(allergyNamed('allergic to kiwi and sesame'), ['kiwi', 'sesame']);
});

test('new set 2026-12-30: refused food ends at the question, a named swap leads, rajma is weighed as rajma, energy is filled', () => {
  const lim = (message: string, o: Parameters<typeof person>[0] = {}) => ({ soyaCap: 50, proteinG: 110, kcal: 1700, message, person: person({ said: [message], ...o }) });
  const say = (message: string, o: Parameters<typeof person>[0] = {}) => closeSwap(message, facts, lim(message, o)) ?? needSwap(message, facts, lim(message, o)) ?? '';
  assert.match(say("low on budget, can't have beef, can i replace bhindi masala with a protein-rich dal option that's cheaper?", { diet: 'non_vegetarian', lowBudget: true }), /cooked dal/);
  assert.match(say('i am vegan, my usual poha is pricey. any cheap dal-based breakfast that is high protein?', { diet: 'vegan', lowBudget: true }), /in place of the poha[^]*(?:gram flour|chickpeas|chana)/);
  assert.match(say('i usually eat rajma, any cheaper swap with more protein?'), /Before: 150 g boiled rajma/);
  assert.match(say('can i swap paneer tikka for tofu tikka, lower carbs, same protein'), /Yes, that works[^]*- \*\*200 g firm tofu/);
  assert.match(say('swap chicken tikka masala for something lower carbs, maybe paneer curry', { diet: 'non_vegetarian', restrictions: ['lactose'] }), /outside your food settings, so I left it out[^]*gravy/);
  const m = 'full day menu, 2000 kcal, 90 g protein', l = { ...lim(m, { lowBudget: false }), kcal: 2000, proteinG: 90, fill: true };
  const day = buildFood(dayDraft(m, facts, l as never)!, facts, l as never);
  assert.ok(Number(/This day has about ([\d,]+) kcal/.exec(day)![1].replace(',', '')) >= 1880, day);
});

test('every food counted in a day stands in its table, for every diet, kitchen and budget', () => {
  const kitchens = [null, { have: new Set(['none']), mess: [] }, { have: new Set(['kettle']), mess: [] }, { have: new Set(['none']), mess: ['lunch', 'dinner'] }];
  let n = 0;
  for (const diet of ['vegetarian', 'vegan', 'eggitarian', 'non_vegetarian']) for (const restrictions of [[], ['soy'], ['lactose'], ['gluten'], ['nuts'], ['soy', 'lactose', 'gluten']]) for (const lowBudget of [true, false]) for (const quick of [true, false]) for (const kitchen of kitchens) for (const [kcal, proteinG] of [[1500, 90], [2000, 100], [2600, 150]]) {
    const message = 'Give me a full day of eating.', l = { soyaCap: 50, kcal, proteinG, message, fill: true, person: person({ diet, restrictions, lowBudget, quick, kitchen } as never) } as never;
    const draft = dayDraft(message, facts, l), day = draft && buildFood(draft, facts, l);
    if (!day) continue;
    for (const row of day.split('\n').filter((x) => /^\| (?:Breakfast|Mid-morning snack|Lunch|Evening snack|Dinner)/.test(x))) {
      const [, , foods, kcalCell] = row.split('|').map((x) => x.trim());
      const again = buildFood(`| Food |\n| --- |\n${foods.split(' + ').map((x) => `| ${x} |`).join('\n')}`, facts, { soyaCap: null, proteinG: null, kcal: null, message: '' } as never);
      const sum = [...again.matchAll(/^\| (?!\*\*Total)(?:[^|]*\d[^|]*)\| ([\d,]+) \|/gm)].reduce((k, m) => k + Number(m[1].replace(',', '')), 0);
      assert.ok(Math.abs(sum - Number(kcalCell.replace(/[,*]/g, ''))) <= 8, `${diet} ${restrictions} ${lowBudget} ${quick} ${kcal}\n${row}\n${again}`);
      n++;
    }
  }
  assert.ok(n > 1000, String(n));
});

test('a table without rows goes, one with rows stays; a dinner for 2 is a dinner', () => {
  assert.equal(tidyLists('Hi.\n\n**Quick swap**\n| A | B |\n|---|---|\n\nEnjoy!'), 'Hi.\n\n\nEnjoy!');
  assert.equal(tidyLists('**T**\n| A | B |\n|---|---|\n| 1 | 2 |'), '**T**\n| A | B |\n|---|---|\n| 1 | 2 |');
  const m = 'need 1500 cal, 90g protein, can you plan a simple dinner for 2 people';
  assert.deepEqual(readRoute('D', m), { meal: 'dinner' });
  assert.deepEqual(readRoute('D', 'give me a full day menu with a light dinner'), { day: true });
  assert.match(mealAnswer(m, 'dinner', facts, { soyaCap: 50, proteinG: 90, kcal: 1700, message: m, person: person() }) ?? '', /For 2 people, cook 2 times/);
});

test('three snacks and their total are three snacks and a right total', () => {
  const m = 'give me 3 snacks with their protein and the total', a = mealAnswer(m, 'snack', facts, { soyaCap: 50, proteinG: 120, kcal: 2000, message: m, person: person() })!;
  const own = [...a.matchAll(/about ([\d,]+) kcal and (\d+) g of protein$/gm)].map((x) => [Number(x[1].replace(',', '')), Number(x[2])]);
  assert.match(a, /^Three snack ideas/); assert.equal(own.length, 3);
  const all = /All three together have about ([\d,]+) kcal and (\d+) g/.exec(a)!;
  assert.ok(Math.abs(Number(all[1].replace(',', '')) - own.reduce((n, x) => n + x[0], 0)) <= 2); assert.ok(Math.abs(Number(all[2]) - own.reduce((n, x) => n + x[1], 0)) <= 2);
});
