// An allergy told in the chat counts like a saved one (live fault found 2026-12-30: "gluten free" still got oats and muesli).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bank-run.ts';
import { allergySaid, groupsOut, restrictedMentions, restrictedTerms } from '../_shared/coach-context.ts';
import { tagsFromWords } from '../_shared/plan-engine.ts';

const left = (said: string[], food: string) => restrictedMentions(food, restrictedTerms({ other_restrictions: said })).length > 0;

test('nuts mean peanuts too, tree nuts alone do not, and coeliac means gluten', () => {
  assert.deepEqual(tagsFromWords(['nuts']).sort(), ['peanut', 'tree_nut']);
  assert.deepEqual(tagsFromWords(['tree nuts']), ['tree_nut']);
  assert.deepEqual(tagsFromWords(['no tree nuts, no nuts']).sort(), ['peanut', 'tree_nut']);
  assert.deepEqual(tagsFromWords(['coconut']), []);
  for (const w of ['coeliac', 'celiac disease', 'gluten']) assert.ok(tagsFromWords([w]).includes('barley') && tagsFromWords([w]).includes('oats'), w);
  for (const f of ['30 g corn flakes', 'cornflakes', '45 g muesli', '40 g dry oats', '2 rotis', 'malt drink']) assert.ok(left(['gluten'], f), f);
  for (const f of ['corn', 'jowar roti', 'rice', 'besan chilla']) assert.ok(!left(['gluten'], f), f);
  assert.ok(restrictedMentions('45 g muesli', restrictedTerms({ restrictions: ['tree_nut'] })).length && !restrictedMentions('30 g peanuts', restrictedTerms({ restrictions: ['tree_nut'] })).length);
});

test('allergies are read from the way people type them', () => {
  const cases: [string, string[], string[]][] = [
    ['allergic to nuts, give me a menu', ['peanuts', 'almonds', 'muesli'], ['paneer']],
    ['I am gluten free. full day of eating please', ['oats', 'muesli', 'corn flakes', 'roti'], ['rice', 'peanuts']],
    ['i have coeliac disease, what is a good breakfast', ['oats', 'bread'], ['rice']],
    ["I can't eat eggs or fish", ['eggs', 'tuna'], ['paneer']],
    ['mujhe mungfali se allergy hai', ['peanuts', 'chikki'], ['almonds']],
    ['badam se allergy hai', ['almonds', 'cashews'], ['peanuts', 'paneer']],
    ['allergic to sesame and kiwi', ['sesame', 'kiwi'], ['rice']],
    ['i have a peanut allergy', ['peanuts'], ['almonds']],
    ['lactose intolerant, suggest protein', ['paneer', 'milk', 'curd'], ['tofu']],
  ];
  for (const [say, out, fine] of cases) {
    const said = allergySaid(say);
    for (const f of out) assert.ok(left(said, f), `${say}: ${f} (${said})`);
    for (const f of fine) assert.ok(!left(said, f), `${say}: ${f} stays (${said})`);
  }
  for (const m of ['what is my workout today', 'is paneer good for me', 'i have a dust allergy', 'sugar free coke is ok?', 'i am free today']) assert.deepEqual(allergySaid(m).filter((x) => tagsFromWords([x]).length), [], m);
  // An older question about gluten-free bread is not about the person; "I am gluten free" is.
  assert.deepEqual(allergySaid('is gluten free bread healthier?', true), []);
  assert.deepEqual(allergySaid('is gluten free bread healthier than normal bread?'), []);
  assert.deepEqual(allergySaid('what are healthy snacks, i am gluten free'), ['gluten']);
  assert.deepEqual(allergySaid('I am gluten free', true), ['gluten']);
  assert.ok(left(groupsOut('full day menu, no gluten and no dairy'), 'oats') && left(groupsOut('full day menu, no gluten and no dairy'), 'paneer'));
});

// The AI names the food again and again: it must not reach the person, in this turn or a later one of the chat.
const DRAFT = `| Meal | Foods | kcal |\n| --- | --- | --- |\n| Breakfast | 45 g muesli + 300 ml milk + 1 banana | 460 |\n| Mid-morning | 30 g corn flakes + 200 ml milk | 230 |\n| Lunch | 150 g cooked rice + 300 ml cooked dal + 100 g paneer | 650 |\n| Snack | 30 g peanuts + 20 g almonds + 1 apple | 380 |\n| Dinner | 40 g dry oats + 150 g curd + 2 rotis | 450 |`;
test('no menu holds a food the chat ruled out, even when the AI keeps naming it', async () => {
  const cases: [string, string[], RegExp][] = [
    ['rohan', ['I am allergic to nuts. Give me a full day of food'], /peanut|almond|muesli|cashew|walnut/i],
    ['rohan', ['I am gluten free. Give me a full day of food'], /muesli|\boats\b|corn ?flakes|\brotis?\b|\bbread\b/i],
    ['rohan', ['I have coeliac disease', 'Give me a full day of food'], /muesli|\boats\b|corn ?flakes|\brotis?\b|\bbread\b/i],
    ['rohan', ['i am allergic to peanuts', 'thanks', 'Give me a full day of food'], /peanut/i],
  ];
  for (const [who, says, never] of cases) {
    const turns = await play([{ id: 'a', who, today: 'train', says: says.map((say) => ({ say })) }] as never, async () => ({ raw: DRAFT }));
    const text = String(turns.at(-1)!.reply), table = text.split('\n').filter((l) => l.startsWith('|')).join('\n');
    assert.ok(table, `${says}: ${text.slice(0, 300)}`);
    assert.doesNotMatch(table, never, says.join(' / '));
  }
});

test('with an allergy, an answer in letters the checks cannot read does not go out', async () => {
  const hindi = 'आप मूंगफली और दूध ले सकते हैं। यह प्रोटीन का अच्छा स्रोत है और सस्ता भी है।';
  const [saved] = await play([{ id: 'h', who: 'priya', today: 'train', says: [{ say: 'which drink goes well with my evening walk in winter' }] }] as never, async () => ({ raw: hindi }));
  assert.doesNotMatch(String(saved.reply), /मूंगफली/);
});
