import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASKS } from './cards-asks.ts';
import { CARDS } from './cards-data.ts';
import { stepsLine } from './health.ts';
import { healthTopic } from './health.ts';
import { birthAnswer, teenAnswer, unfit, decide, didYouMean, MARGIN, nearCards, questionOf, routed, savedFor, SURE, VIA_ASKS } from './cards.ts';
import { LABELS, readRoute, ROUTE_RULES, TOPIC_CARDS } from './route.ts';
import { HANDBOOK } from './handbook.ts';

const book = new Map(HANDBOOK.passages.map((p) => [p.id, p]));
const WORD: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, half: 0.5, once: 1, twice: 2 };
/** The figures of a text: digits and small number words, thousands without the comma. */
const figures = (t: string) => new Set([...t.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\d+(?:\.\d+)?|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|once|twice)\b/g)].map((m) => WORD[m[0]] ?? Number(m[0])));

test('a topic that does not suit someone gets the reason and the next step from the engine, never the AI', () => {
  const card = (id: string) => CARDS.find((c) => c.id === id)!;
  const p = (o: Record<string, unknown> = {}): any => ({ body: { rules: { equipment: null, injury: { any: false, areas: new Set() } }, sore: false }, conditions: [], health: false, gaining: false, hold: false, names: () => false, ...o });
  assert.equal(unfit(card('intervals'), p()), null);
  assert.match(unfit(card('intervals'), p({ light: true, health: true }))!, /^\*\*Easy work first/);
  assert.match(unfit(card('race-plan'), p({ body: { rules: { equipment: null, injury: { any: true, areas: new Set(['knee']) } }, sore: false } }))!, /^\*\*Your knee comes first/);
  assert.match(unfit(card('creatine-how'), p({ health: true, conditions: ['kidney'] }))!, /^\*\*Ask your doctor[^]*kidney/);
  assert.equal(unfit(card('intervals'), p({ light: true, hold: true })), null);
  for (const m of ["i'm 17, which supplements to bulk", 'I am 15 and want abs', "i'm a 16yo student", '16 year old here, breakfast ideas', 'age 16, need a menu', 'im 14 years old']) assert.match(teenAnswer(m)!, /18 and over/);
  for (const m of ["i'm 17 kg over", "I'm 10 weeks in", "i'm 27", "i'm a 28yo nurse", 'my son is 16 years old', "i've lifted since age 16", "i'm 16 years into training", "i'm 15.5 % body fat", "i'm 160 cm"]) assert.equal(teenAnswer(m), null, m);
  assert.match(routed(card('veg-protein'), 'protein without meat', p({ names: (t: string) => /soya/.test(t) }))!.text, /Pulses(?![^]*soya)/);
  assert.deepEqual(readRoute(String(TOPIC_CARDS.findIndex((c) => c.id === 'week-plan') + 1), 'a simple home routine?'), { moves: 'full body' });
  assert.deepEqual(readRoute(String(TOPIC_CARDS.findIndex((c) => c.id === 'home-progress') + 1), 'only a band, can i do abs?'), { moves: 'abs' });
  assert.deepEqual(readRoute(String(TOPIC_CARDS.findIndex((c) => c.id === 'home-progress') + 1), 'no gym, what exercisys i shud do?'), { moves: 'full body' });
  assert.deepEqual(readRoute('0', 'only 15 mins, koi routine batao?'), { moves: 'full body' });
  assert.equal(readRoute('0', 'how do i fix my sleep routine?'), null);
  for (const q of ['i want to start again after maternity break but worried about pelvic floor', 'gym after delivery kab start karu', 'I had a baby 4 months ago, can I run?', 'core exercises after c-section', 'build back muscle after pregnancy, simple home workouts?'])
    assert.match(birthAnswer(q) ?? '', /doctor or midwife/, q);
  for (const q of ['back to the gym after my delivery shift', 'what to eat after delivery', 'safe exercises in pregnancy', 'i am pregnant again after my baby, can i train?', 'back after 3 months away from the gym']) assert.equal(birthAnswer(q), null, q);
  for (const q of ['my heart rate goes up when i run, is that normal?', 'doctor said my heart is fine, how do i start running?']) assert.equal(healthTopic(q, { conditions: [], injuries: [] }), null, q);
  assert.equal((readRoute('S calf') as any).card.id, 'soreness-relief');
  const all = new Set(TOPIC_CARDS.map((c) => c.via ?? c.id));
  for (const k of Object.keys(LABELS)) assert.ok(all.has(k), k);
  assert.ok(routed(card('race-plan'), "i'm 20, college kid, 5 km plan?", p()));
});

test('every coaching card stands on Handbook passages that exist and hold its figures', () => {
  const bad: string[] = [];
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const c of CARDS) {
    if (!ASKS[c.id]) bad.push(`${c.id}: no phrasings`);
    if (!/^\*\*/.test(c.say)) bad.push(`${c.id}: no verdict first`);
    const from = c.src.map((id) => book.get(id));
    c.src.forEach((id, i) => { if (!from[i]) bad.push(`${c.id}: no passage ${id}`); });
    const known = figures(from.map((p) => p?.text ?? '').join('\n'));
    // List numbers and quoted examples are not claims. Digits only: "one" and "two" in a sentence are words, not claims.
    const missing = [...c.say.replace(/^\d+\. /gm, '').replace(/"[^"]*"/g, '').replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])).filter((n) => ![...known].some((k) => k === n || Math.round(k) === n));
    if (missing.length) bad.push(`${c.id}: ${[...new Set(missing)].join(', ')} not in ${c.src.join(' ')}`);
  }
  assert.deepEqual(bad, []);
});

const body = { rules: { equipment: new Set(['body weight', 'dumbbell', 'barbell']), injury: { any: false, areas: new Set() } }, sore: false, said: [], own: '' };
const who = (over = {}) => ({ body, conditions: [], health: false, gaining: false, hold: false, light: false, pain: null, names: () => false, ...over }) as never;

test('a phrasing the matcher has not seen finds its card, and a sure match is rarely the wrong one', () => {
  let i = 0, right = 0, top3 = 0, sure = 0, wrong = 0;
  for (const c of CARDS) for (const a of `${c.ask}|${ASKS[c.id]}`.split('|')) {
    const [x, y] = nearCards(a, i++), ok = x?.card.id === c.id, isSure = !!x && x.card.id !== 'none' && x.score >= SURE && x.score - (y?.score ?? 0) >= MARGIN;
    if (ok) right++;
    if (nearCards(a, i - 1).slice(0, 3).some((n) => n.card.id === c.id)) top3++;
    if (isSure) ok ? sure++ : wrong++;
  }
  // Lower than before the saved answers came in: "black coffee before gym" now finds either of two right answers.
  // Since the AI picks the topic (route.ts), the matcher answers only short questions and offers three when there is no AI.
  assert.ok(top3 / i > 0.78 && right / i > 0.6, `${right} of ${i} found, ${top3} among the first three`);
  assert.ok(wrong / (sure + wrong) < 0.11, `${wrong} of ${sure + wrong} sure answers are the wrong card`);
});

test('questions of other parts of the app, and health words, take no card', () => {
  for (const m of ['What should I eat today?', 'What is my workout today?', 'What is a good dinner?', 'My shoulder hurts, can I train every day?', 'I have a fever, when can I train again?', 'I am pregnant, which split is best?', 'sugar 58 what do i do', 'Good night', 'My legs are swollen after the wedding food', 'Where do I log my food in the app?'])
    assert.ok(!decide(m, who())?.sure, m);
});

test('a card fits the person: joints, a light plan, foods they do not eat', () => {
  const ask = 'which split is best ppl or full body';
  assert.equal(decide(ask, who())?.id, 'which-split');
  assert.equal(decide(ask, who({ hold: true })), null);
  const meat = /\b(?:chicken|fish|eggs?)\b/i;
  for (const c of CARDS) { const d = decide(c.ask.split('|')[0], who({ names: (t: string) => meat.test(t) })); if (d) for (const t of d.near) assert.doesNotMatch(t.text, meat, c.id); }
});

test('blood pressure and walking: the steps come with the doctor line, never with a reading, a tablet or a warning sign', () => {
  assert.match(stepsLine('walking helps my blood pressure, what daily steps should i aim for?'), /8,000 to 10,000[^]*Ask your doctor/);
  for (const m of ['my bp is 160/100, how much can i walk', 'high bp and dizzy when i walk', 'can i walk after my bp tablets']) assert.equal(stepsLine(m), '', m);
});
test('the AI names a topic, the engine answers: only a number of the list counts, and the message still decides what fits', () => {
  assert.ok(ROUTE_RULES.length < 10800, `the topic list has to fit the free limit: ${ROUTE_RULES.length}`);
  const at = (id: string) => TOPIC_CARDS.findIndex((c) => c.id === id) + 1, pick = (id: string) => TOPIC_CARDS[at(id) - 1];
  assert.deepEqual(readRoute(` **${at('comeback')}** `), { card: pick('comeback') }); assert.deepEqual(readRoute('S knee'), { sore: 'knee' }); assert.deepEqual(readRoute('X'), { urgent: true }); assert.deepEqual(readRoute('W knee'), { fear: 'knee' }); assert.equal(readRoute('W heart'), null); assert.equal(readRoute('F rice carbs', 'swap my fried samosa for low carb'), null, 'the food has to be one they wrote');
  assert.deepEqual(readRoute('F rice > quinoa calories', 'rice ko quinoa से replace'), { swap: 'Swap rice for quinoa with fewer calories' }); assert.deepEqual(readRoute('F cheese lower calories', 'my cheese'), { swap: 'Swap cheese for something with fewer calories' }); assert.deepEqual(readRoute('F rice carbs'), { swap: 'Swap rice for something with fewer carbs' }); assert.deepEqual(readRoute('M full body'), { moves: 'full body' });
  for (const no of ['0', '999', 'S heart', 'Eat less and train more.', '12 or 14', '', 'S']) assert.equal(readRoute(no), null, no);
  assert.ok(routed(pick('comeback'), 'yoga till 2020, now a part time job, how do i start back', who())?.sure);
  for (const no of ['my son is 9, how do i lose weight for him', "i'm 17 and thin, how do i lose weight", 'how do i lose weight with thyroid']) assert.equal(routed(pick('lose-weight'), no, who()), null, no);
  // With no AI they get the questions back, and each one sent back finds its own answer.
  const near = decide('sir, kya 6am workout karne se weight loss mein fayda hota hai? log aise bohot hurry karte hai', who())!;
  assert.ok(!near.sure); assert.match(didYouMean(near.near), /^I cannot reach the AI[^]*\n- [A-Z]/);
  const lost = TOPIC_CARDS.filter((c) => !/fever|kidney|steroid/.test(questionOf(c)) && decide(questionOf(c), who())?.id !== c.id).map(questionOf); assert.deepEqual(lost, []);
});
test('every saved question is still answered by the app itself, and is found past a life story and a typo', () => {
  assert.deepEqual(VIA_ASKS.filter((q) => !savedFor(q, who())), []);
  for (const [say, want] of [['hey, i am 28, office worker, how to cutt belly fat fast', /ab exercises/], ['i am 40, work from home, i just started running but stop after five minutes', /1 minute of jogging/]] as const) assert.match(decide(say, who())?.text ?? '', want, say);
  // One more word makes it another question.
  for (const no of ['Is honey safe for my baby?', 'Is whey ok with my thyroid tablets?', 'Can I lose belly fat with a hernia?', 'I have an eating disorder, can I eat paneer?', 'Is it ok to eat curd at night?']) assert.ok(!decide(no, who())?.sure, no);
});

test('creatine side effects: the app answers, and no reply says it causes cramps', async () => {
  const { withoutUnsourced } = await import('./red-flags.ts'), { newTabNames } = await import('./coach-context.ts');
  for (const q of ['what are the side effects of creatine', 'creatine side effects', 'does creatine cause cramps', 'can creatine cause muscle cramps?']) assert.equal(nearCards(q)[0]?.card.id, 'creatine-effects', q);
  assert.equal(nearCards('is creatine safe')[0]?.card.id, 'creatine-how');
  const q = 'what are the side effects of creatine';
  for (const bad of ['Creatine may cause muscle cramps. Take 3 to 5 g a day.', '- **Side effects:** bloating and cramps [R1]\n- Take 3 to 5 g a day.', '| Side effect | How often |\n|---|---|\n| Muscle cramps | some |\n| Weight gain | common |\n\nTake 3 to 5 g a day.']) {
    const out = withoutUnsourced(bad, q);
    assert.doesNotMatch(out, /cramp/i, bad); assert.match(out, /3 to 5 g a day/, bad);
  }
  for (const fine of ['There is no good evidence that creatine causes cramps.', 'Creatine does not cause muscle cramps.', 'It is a myth that creatine gives you cramps.']) assert.match(withoutUnsourced(fine, q), /cramps/, fine);
  assert.match(withoutUnsourced('Period cramps can make training harder. Go easy.', 'can I train on my period'), /cramps/);
  assert.equal(newTabNames('Look at your **Workout** and **Diet** tabs, then the diet tab.'), 'Look at your **Train** and **Food** tabs, then the Food tab.');
  assert.equal(newTabNames('A diet plan and Workout 1'), 'A diet plan and Workout 1');
});

test('emergency replies give the first step that fits the sign, and dark urine is not called a heart problem', async () => {
  const { urgentReply } = await import('./red-flags.ts');
  const cases: [string, RegExp][] = [['I am having an asthma attack in the gym', /reliever inhaler/], ['I stopped sweating while running in the heat', /cool place/], ['my shoulder popped out of its socket', /Do not push it back/], ['my pee is brown after leg day', /muscle is breaking down/], ['my lips are swelling after eating nuts', /second injector/]];
  for (const [q, want] of cases) { const r = urgentReply(q) ?? 'none'; assert.match(r, /^\*\*Stop now and get emergency care/, q); assert.match(r, want, q); assert.doesNotMatch(r, /heart, lung or brain/, q); }
  assert.match(urgentReply('I have chest pain')!, /heart, lung or brain/);
});
