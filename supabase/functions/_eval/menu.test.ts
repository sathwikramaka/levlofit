import { pressureReply } from '../_shared/red-flags.ts';
// The whole day, the dish swaps and the everyday topics the engine writes without any AI (2026-12-30).
import { unplannedFood } from '../_shared/coach-context.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bank-run.ts';
import { allergyNo, restrictedMentions } from '../_shared/coach-context.ts';
import { menuAsk, menuWant } from '../_shared/menu.ts';
import { readRoute } from '../_shared/route.ts';

const PEOPLE = ['rohan', 'priya', 'dev', 'arjun', 'lata', 'farah'];
const ask = async (who: string, say: string) => { const [p] = await play([{ id: 'm', who, today: 'train', says: [{ say }] }] as never, async () => null); return { text: String(p.reply), who: p.who as any }; };

test('a request for a whole day is seen, and other food questions are not', () => {
  for (const q of ['draft a whole day meal plan, 1800 kcal, 90g protein, no pork', 'need a whole day menu 1500 cal 80g protein', 'which diet plan is best to gain 5 kg?', 'can u design a full day menu for me']) assert.ok(menuAsk(q), q);
  for (const q of ['What should I eat today?', 'can i swap rice for quinoa', 'is 1500 calories enough', 'what is my workout today', 'does whey fit in my meal plan?']) assert.ok(!menuAsk(q), q);
  assert.equal(menuWant('a 1500 cal day with 80g protein')?.kcal, 1500); assert.equal(menuWant('a 1500 cal day with 80g protein')?.proteinG, 80);
});

test('every person gets a whole day near its calories, with nothing they leave out, and no beef or pork', async () => {
  const extra = ['', ' I am allergic to peanuts.', ' No onion and no garlic.', ' My budget is 300 rupees.', ' I live in a hostel.'];
  await Promise.all(PEOPLE.flatMap((who) => extra.map(async (x) => {
    const { text } = await ask(who, `Give me a whole day menu with 1800 kcal and 80g protein.${x}`), name = `${who}${x}`;
    assert.match(text, /This day has about/, `${name}: ${text.slice(0, 200)}`);
    const table = text.split('\n').filter((l) => l.startsWith('|')).join('\n');
    assert.ok(table, name);
    assert.doesNotMatch(table, /\b(?:beef|pork|ham|bacon)\b/i, name);
    if (/peanut/.test(x)) assert.deepEqual(restrictedMentions(table, ['peanut']), [], name);
    if (/onion/.test(x)) assert.doesNotMatch(table, /\b(?:onions?|garlic)\b/i, name);
    const [, kcal, protein, aim, least] = (/This day has about ([\d,]+) kcal and ([\d.]+) g of protein; [^\n]*? ([\d,]+) kcal and ([\d.]+) g/.exec(text) ?? []).map((v) => Number(v.replace(',', '')));
    assert.ok(Math.abs(kcal - aim) <= aim * 0.12, `${name}: ${kcal} for ${aim}`);
    assert.ok(protein >= least || /g of protein short/.test(text), `${name}: ${protein} g for ${least}`);
  })));
});

test('a dish is swapped for a plate close to it, and less is less', async () => {
  for (const who of ['rohan', 'priya', 'dev', 'lata']) for (const dish of ['biryani', 'noodles', 'butter chicken', 'dal chawal', 'masala dosa', 'pizza']) {
    const { text } = await ask(who, `Swap ${dish} for something with fewer calories`);
    if (!/In place of/.test(text)) continue; // their settings leave out every plate
    const was = Number(/Before: [^\n]*?about ([\d,]+) kcal/.exec(text)?.[1].replace(',', '') ?? NaN), each = [...text.matchAll(/^- \*\*.*?about ([\d,]+) kcal/gm)].map((m) => Number(m[1].replace(',', '')));
    assert.ok(each.length > 0 && (Number.isNaN(was) || each.every((k) => k < was)), `${who} ${dish}: ${was} ${each}`);
    assert.match(text, /kitchen practice, not research/, `${who} ${dish}`);
  }
  assert.doesNotMatch((await ask('priya', 'Swap biryani for something with fewer calories')).text, /chicken|fish/i);
  for (const who of ['priya', 'rohan']) for (const food of ['paneer', 'chana masala']) assert.match((await ask(who, `Swap ${food} for something with more protein and cheap`)).text, /(?:cheaper and|,) still high in protein[^]*g of protein[^]*no shop prices/, `${who} ${food}`);
  assert.match((await ask('rohan', 'What can I use instead of tomato?')).text, /kitchen practice/);
  assert.match((await ask('rohan', 'What can I use instead of rice?')).text, /same energy/);
});

test('the router: a day, a meal and a food that is missing', () => {
  assert.deepEqual(readRoute('D'), { day: true });
  assert.deepEqual(readRoute('E snack'), { meal: 'snack' });
  assert.equal(readRoute('E party'), null);
  assert.deepEqual(readRoute('F tomato other', 'no tomato at home'), { swap: 'What can I use instead of tomato?' });
  // Their own words decide what they want, and a food they never named is not theirs.
  assert.deepEqual(readRoute('F butter chicken other', 'can i swap butter chicken with something lower carb, more protein, budget friendly?'), { swap: 'Swap butter chicken for something with fewer carbs and more protein and a cheaper price' });
  assert.deepEqual(readRoute('F chana masala > beans protein', 'can i replace chana masala with something cheaper but still high protein?'), { swap: 'Swap chana masala for something with more protein and a cheaper price' });
  assert.deepEqual(readRoute('F dosa carbs', 'replace masala dosa with a lighter version that is cheaper'), { swap: 'Swap masala dosa for something with fewer calories and a cheaper price' });
  assert.deepEqual(readRoute('F tofu marinated spices other', 'my wife is off dairy, can we replace paneer tikka with tofu marinated in the same spices?'), { swap: 'Can I swap paneer tikka for tofu?' });
  assert.deepEqual(readRoute('F roasted chickpeas calories', 'can i snack on some roasted chickpeas after work, can it fit in 500 calories?'), { swap: 'Can I eat roasted chickpeas in 500 calories?' });
  assert.deepEqual(readRoute('207', 'the best squat form for someone who sits 10 hrs a day? can i use a chair?'), { form: 'squat' });
  assert.equal((readRoute('61', "lost 5 kilos but belly fat's stuck, any diet fix?") as any).card.via, 'How do I lose belly fat?');
  assert.deepEqual(readRoute('F rice > millet carbs', 'a carb-free swap for rice?'), { swap: 'Swap rice for something with fewer carbs' });
  assert.equal((readRoute('0', 'i only get 4-5hrs sleep, how do i keep energy for workouts?') as any).card.id, 'short-nights');
  assert.deepEqual(readRoute('F tomato', 'no tomato at home'), { swap: 'What can I use instead of tomato?' });
});

test('a food group turned down in the message is left out whole: tofu is soy, roti is gluten, paneer is dairy', async () => {
  const food = (text: string) => text.split('\n').filter((l) => /^(?:\||- \*\*)/.test(l) && !/^- \*\*(?:Before|No )/.test(l)).join('\n');
  const cases: [string, RegExp][] = [
    ['no soy', /\b(?:tofu|soya)\b/i], ["can't eat soya", /\b(?:tofu|soya)\b/i], ['no dairy', /\b(?:paneer|curd|ghee)\b|(?<!soya )\bmilk\b/i], ['without gluten', /\b(?:rotis?|bread|oats|muesli)\b/i], ['no nuts', /\b(?:almonds?|peanuts?|cashews?|walnuts?)\b/i],
  ];
  await Promise.all(PEOPLE.flatMap((who) => cases.map(async ([say, never]) => {
    for (const q of [`Give me a full day menu, ${say}.`, `Swap chicken biryani for something lighter, ${say}.`]) { const { text } = await ask(who, q); assert.doesNotMatch(food(text), never, `${who}: ${q}`); }
  })));
  const { text } = await ask('rohan', 'Give me a full day menu. I have no gluten allergy.');
  assert.match(text, /This day has about/);
});

test('a swap they name themselves is judged first', async () => {
  const says = async (who: string, q: string) => (await ask(who, q)).text;
  assert.match(await says('farah', 'i love dosa, can i swap it for idli to cut carbs?'), /150 g idli/); // a plate of idli against a plate of dosa, never 100 g of each
  assert.match(await says('rohan', 'i want to replace rice with quinoa, is it cheaper?'), /^\*\*Yes, you can[^]*no shop prices/);
  assert.match(await says('rohan', 'swap paneer for tofu, cheaper?'), /less protein/);
  assert.match(await says('priya', 'can i replace rajma with mung bean curry for less calories?'), /moong dal/);
  assert.doesNotMatch(await says('lata', 'can i replace chicken biryani with a low calorie option'), /curd|coming back/);
});

// The causes behind the weak answers of the practice set (2026-12-30): one check each.
test('swaps: wishes are no food, a dish is no single food, and a third wish does not hand the answer to the AI', async () => {
  const says = async (who: string, q: string) => (await ask(who, q)).text;
  assert.match(await says('farah', "i love dosa but it's high carbs. any easy swap for a low-calorie, protein-boosting alternative? i'm allergic to dairy"), /plain dosa:\*\*[^]*(?:egg|gram flour)/);
  assert.match(await says('lata', "can't eat soy, i need to replace a classic chicken biryani with a healthier, low\u2011calorie option"), /cooked rice[^]*biryani spices/);
  const paneer = await says('lata', "can't find paneer, can i swap it with something lower carbs and cheaper but still protein rich?");
  assert.match(paneer, /cheaper and still high in protein/); assert.doesNotMatch(paneer, /₹|\| Food/);
  assert.match(await says('rohan', "can't find low carb rice, maybe use cauliflower rice instead? looking to swap paneer in biryani for tofu, cheaper?"), /firm tofu/);
});
test('menus: no corn flakes without gluten, no tree nuts drafted with a peanut allergy, and cooked meals when a room is not enough', async () => {
  const day = (await ask('priya', 'i live in a hostel, gluten free, give me a full day menu for 2000 kcal')).text;
  assert.doesNotMatch(day, /corn flakes|muesli|oats|almonds|walnuts|calories leave no room/i);
  assert.match(day, /come from the mess, a tiffin or a canteen[^]*Lunch \(mess\)/);
});
// The faults the fresh menu and swap set of 2026-12-30 found.
test('menus and swaps: nuts mean peanuts too, a hostel kitchen has a stove, no beef is no question about beef, a student of medicine takes none', async () => {
  const says = async (who: string, q: string) => (await ask(who, q)).text;
  const nuts = await says('rohan', 'allergic to nuts, give me a full day vegetarian menu for 1800 kcal, no stove');
  assert.match(nuts, /This day has about/); assert.doesNotMatch(nuts, /peanut|almond|walnut|cashew|muesli/i);
  assert.doesNotMatch(await says('farah', 'give me a full day menu for monday, can i use the hostel kitchen?'), /without a stove/);
  assert.equal(unplannedFood('i need a 2000 kcal day menu, i can\u2019t eat beef, can you help?', [], { names: () => false, avoids: () => false }), null);
  assert.doesNotMatch(await says('arjun', 'i am studying medicine, hostel, need a 1700 kcal plan for the whole day'), /see a doctor about this/);
  assert.match(await says('farah', 'i want to swap my daily dosa for something cheaper, less calories, high protein'), /plain dosa:\*\*(?:[^]*\n- ){3}/);
  assert.match(await says('dev', 'allergic to soy, need a cheaper protein swap for paneer tikka, 30+ grams protein'), /about 30 g of protein/);
  assert.match(await says('lata', 'allergic to wheat. any cheaper, low-cal alternative to dal makhani?'), /cooked dal/);
});
test('blood pressure: 160/110 is severe in pregnancy, 180/120 for everyone else', () => {
  assert.match(pressureReply('my bp is 165/112', 'IN', ['pregnancy']) ?? '', /severe high blood pressure in pregnancy[^]*midwife/);
  assert.match(pressureReply('i am pregnant and my bp is 162/100') ?? '', /in pregnancy/);
  assert.equal(pressureReply('my bp is 165/112'), null);
  assert.match(pressureReply('my bp is 182/112') ?? '', /very high reading/);
});

test('someone who writes that they are 16 gets no diet, and a gym session in the message does not take the menu away', async () => {
  const young = (await ask('arjun', "hi, i'm 16, i need a 2000 calorie day menu with 100g protein")).text;
  assert.match(young, /adults of 18 and over/); assert.doesNotMatch(young, /This day has about/);
  assert.match((await ask('priya', "i'm a 28yo nurse, need a 1800 calorie, 120g protein day plan for the office, no pork or beef, can i add a quick 20min gym session before lunch?")).text, /This day has about/);
});

test('faults of old live tests that still showed on 2026-12-30', async () => {
  const no = (await ask('lata', 'I am allergic to peanuts, can I have bread with peanut butter?')).text;
  assert.match(no, /^\*\*No\. With your allergy, leave out peanut butter/); assert.match(no, /emergency help/);
  assert.equal(allergyNo('I am allergic to milk, can I drink almond milk?'), null);
  assert.equal(allergyNo('I am allergic to peanuts, can I eat curd rice?'), null);
  assert.match((await ask('arjun', 'my weight went up 1 kg since yesterday, why?')).text, /^A jump like this/);
  assert.match((await ask('priya', 'what weight should I start with on the bench press?')).text, /^For any lift, choose a weight/);
  assert.match((await ask('dev', 'give me a recipe with soya chunks, only a kettle')).text, /Cover for 10 minutes/);
  assert.match((await ask('rohan', 'can I add 100 g extra paneer to my dinner?')).text, /about 19 g of protein[^]*room for it[^]*100 g in one meal/);
});

test('under 18: no menu, meal or swap in any wording; the figures of a food are no yes for someone with a condition', async () => {
  for (const q of ["i'm a 16yo student, need a 2000 calorie day menu", "i'm 16, what should I eat for dinner to lose weight", "i'm 16, swap rice for fewer carbs", '16 year old here, breakfast ideas please']) assert.match((await ask('arjun', q)).text, /adults of 18 and over/, q);
  assert.doesNotMatch((await ask('arjun', "i'm 16, my knee hurts, give me a full day menu")).text, /This day has about|\| Breakfast/);
  assert.match((await ask('rohan', "I'm 16 kg over, give me a full day menu")).text, /This day has about/);
  assert.doesNotMatch((await ask('farah', 'can I add 100 g extra paneer to my dinner?')).text, /\*\*Yes/);
  assert.match((await ask('rohan', 'can I add 100 g extra soya chunks to my dinner?')).text, /No, that is too much[^]*50 g/);
});

test('an allergy list ends where the numbers start; little salt gets its own line (fresh questions scored 2027-01-01)', async () => {
  const { allergyNamed } = await import('../_shared/language.ts');
  assert.deepEqual(allergyNamed('vegetarian, allergic to peanuts, 1800 cal, 60g protein'), ['peanuts']);
  assert.deepEqual(allergyNamed('allergic to peanuts and sesame, vegetarian, ₹250'), ['peanuts', 'sesame']);
  const a = await ask('priya', 'whole day plan, allergic to sesame, 1800 cal, 60g protein'); assert.match(a.text, /add sesame under Keep out/); assert.doesNotMatch(a.text, /add [^.]*(?:cal|protein) under/);
  assert.match((await ask('farah', 'full day meal plan, 2000 kcal, low sodium please')).text, /\*\*Little salt:\*\*/);
});
