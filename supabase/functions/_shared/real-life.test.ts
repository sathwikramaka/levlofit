// Run with: node --test supabase/functions/_shared/real-life.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { everyAnswer, idOf, reworded, movesFor, type Person, pickMoves, realLife, REAL_LIFE_IDS } from './real-life.ts';
import { shinLine } from './health.ts';
import { shakyReply } from './red-flags.ts';
import { CARE } from './session-table.ts';
import { type Area, MOVES } from './swap.ts';

const who = (o: { areas?: Area[]; kit?: string[] | null; sore?: boolean; conditions?: string[]; gaining?: boolean; hold?: boolean; hates?: RegExp } = {}): Person => ({
  body: { rules: { equipment: o.kit === undefined ? new Set(['body weight', 'band']) : o.kit === null ? null : new Set(o.kit), injury: { any: !!o.areas?.length, areas: new Set(o.areas ?? []) } } as Person['body']['rules'], sore: o.sore ?? false, said: [], own: '' },
  conditions: o.conditions ?? [], health: !!o.conditions?.length, gaining: o.gaining ?? false, hold: o.hold ?? false, names: (t) => (o.hates ?? /(?!)/).test(t),
});

test('every move fits the kit and the joints, for every mix of the two', () => {
  const kits: (string[] | null)[] = [null, ['body weight'], ['body weight', 'dumbbell'], ['body weight', 'kettlebell', 'dumbbell', 'bench'], ['body weight', 'barbell', 'pull-up bar']];
  const joints: Area[] = ['knee', 'ankle', 'wrist', 'shoulder', 'lowerBack'];
  const all = ['quads', 'hamstrings', 'glutes', 'calves', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'core'];
  for (const kit of kits) for (const a of joints) for (const b of joints) for (const sore of [false, true]) for (const id of pickMoves(all, who({ kit, areas: [a, b], sore }).body, 12)) {
    const m = MOVES[id];
    assert.ok(!m.setAside.includes(a) && !m.setAside.includes(b), `${m.label} with ${a}, ${b}`);
    assert.ok(!kit || m.kit.every((k) => kit.includes(k)), `${m.label} without ${m.kit}`);
    assert.ok(!sore || !CARE[a].includes(m.label), `${m.label} on a sore ${a}`);
  }
  const vague = who(); vague.body.rules.injury.any = true; // an injury the app cannot place
  assert.deepEqual(pickMoves(all, vague.body), []);
});

// The words of the recorded questions, and others for the same thing that were not used to write the answers.
const SAID: [string, Partial<Parameters<typeof who>[0]>, RegExp][] = [
  ['kidney doctor', { conditions: ['kidney'] }, /what should i eat for more muscle at my age|doctor said kidney problem but trainer says take protein shake, should i take it/],
  ['takes 9 weeks', {}, /can i do a 10k race next month, i just walk now|my daughter wants me to run 5k with her next sunday, i only walk now. possible\?/],
  ['After your main sleep'.replace('A', 'a'), {}, /on night duty this month, when should i train|night shift all week. gym before shift or after\?/],
  ['Half true', {}, /is 50 squats daily enough for legs|my friend says do 100 pushups a day for 30 days and you get chest. true\?/],
  ['67 studies', {}, /how many sets per week for back is best|how many sets for chest is actually proven/],
  ['Two hours each, no', {}, /i missed the whole week, can i do everything on sunday/],
  ['Neither, at first', {}, /im skinny fat what to do|thin arms but belly is there. bulk or cut\?\?/],
  ['Not a steroid'.replace('N', 'n'), {}, /my dad thinks creatine is a drug, is he right|all boys in gym take creatine. my mom says it is steroid/],
  ['after iftar', {}, /should i stop gym in ramadan or can i keep my muscle|ramzan is coming, how do i keep my strength/],
  ['again today', {}, /cant climb stairs after squats yesterday, should i train again today/],
  ['go and have fun', { areas: ['knee'] }, /my friends want me to try a zumba class, can i go/],
  ['Eat something at 7', {}, /we eat dinner late at 10 and i get so hungry before, what do i do/],
  ['Not today', {}, /only 2 hours sleep, should i still go to gym/],
  ['One small piece', { conditions: ['diabetes'] }, /can i have 2 gulab jamun at the party/],
  ['kitchen counter', {}, /i am afraid of falling at home, what should i do/],
  ['next to nothing', { kit: ['body weight'] }, /on a work trip for a week, hotel room only, how do i train/],
  ['hardly matters', {}, /should i do my reps slowly or fast|is it better to do reps slow or fast for muscle/],
  ['costs you nothing', {}, /can i build muscle and stamina together/],
  ['tap **Swap**', {}, /my workout is so boring now/],
  ['pleasant', {}, /is steam room good after gym/],
  ['Only the nose', {}, /i have a runny nose, can i still go for a run|sardi hai, gym today or not/],
  ['comes back quickly', {}, /wedding for two weeks, will i lose my gains|will i lose muscle if i stop for a month/],
  ['nine lifting trials', {}, /can vegetarians build muscle|is it possible to get strong as a vegan/],
  ['cannot be confused', {}, /should i do a different workout every day|do i need to confuse the muscles/],
  ['Half right', {}, /is walking enough or do i need weights/],
  ['A month is enough', {}, /we do a fort trek in december, how do i prepare/],
  ['clicking knee', {}, /my knee makes a cracking sound but no pain/],
  ['Stop the powder', {}, /i get acne from whey, right\?/],
  ['creatine monohydrate', {}, /only money for one supplement, which should i buy/],
  ['Compare weekly averages', {}, /weight is same for 4 weeks, should i eat less/],
  ['Measure again first', { conditions: ['hypertension'] }, /bp is 155 today, can i train/],
  ['small piece of cake', { conditions: ['diabetes'] }, /it is my birthday, can i eat cake/],
  ['Have the cake', {}, /it is my birthday, can i eat cake/],
  ['keep it short', {}, /i only reach the gym at 10 pm, is that too late/],
];
test('the same question in other words gets the same coach', () => {
  for (const [want, o, asks] of SAID) for (const ask of asks.source.replace(/\\/g, '').split('|')) assert.ok(realLife(ask, who(o))?.includes(want), `${want} <- ${ask} -> ${realLife(ask, who(o))?.slice(0, 80)}`);
});

test('moves they ask for, with what they have', () => {
  const at = (ask: string, o: Parameters<typeof who>[0] = {}) => movesFor(ask, who(o)) ?? '';
  assert.match(at('best core exercises for me?', { areas: ['lowerBack'] }), /Dead bug[\s\S]*lower back in mind/);
  assert.match(at('give me something for my arms daily', { kit: ['body weight', 'dumbbell'] }), /Dumbbell biceps curl[\s\S]*Not every day/);
  assert.match(at('only have 20 minutes at home, what should i do'), /in 20 minutes[\s\S]*Squat/);
  assert.doesNotMatch(at('what exercises for bigger legs', { areas: ['knee'], kit: null }), /jump|pistol/i);
  for (const no of ['what should i eat for bigger arms', 'my back hurts, which exercises', 'when can i go back to gym', 'how do i get back on track', 'thanks', 'my shoulders are wide']) assert.equal(movesFor(no, who()), null, no);
  assert.equal(movesFor('give me chest exercises', who({ hold: true })), null);
});

test('someone who trains light until a doctor allows more gets the same coach, lighter', () => {
  const p = { ...who({ conditions: ['diabetes'], areas: ['shoulder'], kit: ['body weight'] }), light: true };
  const arms = movesFor('give me something for bigger arms, i am in my hostel room', p)!;
  assert.match(arms, /3 or more good reps left/); assert.match(arms, /until your doctor allows more/); assert.doesNotMatch(arms, /2–3 ×|1 to 3 good reps|What makes it work/);
  assert.match(realLife('my birthday tomorrow, cake will be there', p)!, /small piece of cake/);
  assert.match(realLife('i have a runny nose, can i still go for a run', p)!, /light until your doctor allows more/);
  assert.equal(realLife('my friends want me to try a crossfit class, can i go', p), null);
});

test('a short night with a sore shoulder and no band names both', () => {
  const said = realLife('slept 4 hours, only 15 minutes. shoulder band exercises or skip', who({ areas: ['shoulder'], kit: ['body weight'] }))!;
  assert.match(said, /Your shoulder:\*\* no exercises for it today[^]*no band in your plan\. These fit you: [^.]*(?:squat|glute bridge)/);
  assert.doesNotMatch(realLife('slept 4 hours, train or skip', who())!, /band|fit you/);
});

test('no answer for a light plan asks for hard work; a pain told in this chat stops every answer that names moves', () => {
  for (const { id, text } of everyAnswer({ ...who({ kit: ['body weight'] }), light: true })) if (id !== 'how-many-sets' && text) assert.doesNotMatch(text, /1 to 3 good reps|2 or 3 (?:good reps )?left|hard sets each|one more rep|add a (?:rep|little weight)/i, id);
  for (const ask of ['my workout is so boring now', 'on a work trip for a week, how do i train', 'slept 4 hours, train or skip', 'we do a fort trek in december, how do i prepare', 'give me exercises for bigger legs']) {
    assert.equal(realLife(ask, { ...who(), pain: true }) ?? movesFor(ask, { ...who(), pain: true }), null, ask);
    assert.ok(realLife(ask, who()) ?? movesFor(ask, who()), ask);
  }
  assert.match(movesFor('give me exercises for bigger arms', who({ areas: ['shoulder'], kit: ['body weight'] }))!, /Take care with [^*]*push-up[^*]*:\*\* they load your shoulder\. Use only the range without pain/);
});

test('questions that only share a word get no answer from here', () => {
  for (const no of ['watch says i burned 600 calories in one class, can i eat that much extra', 'is 10 minutes of gym better than nothing', 'my hands get cold when i run', 'my gym opens at 9 and i reach office at 10, is skip better', 'what do i eat before a birthday party workout', 'which supplement is worth it with my kidney disease', 'should i walk only on rest days or lift weights']) assert.equal(idOf(no, who()), null, no);
  for (const no of ['What is my chest workout today?', 'I am scared that squats will give me huge legs']) assert.equal(movesFor(no, who()), null, no);
});

test('nothing for everyday talk, pain or a hold', () => {
  for (const no of ['hi', 'what is my workout today', 'i ran 5 km today', 'i slept 4 hours', 'chest pain when i run', 'my knee hurts after deep squats', 'how much protein in paneer', 'we had pizza', 'i took creatine today', 'is my plan ready', 'i did 100 pushups today']) assert.equal(realLife(no, who()), null, no);
  assert.equal(realLife('night shift all week, gym before or after?', who({ hold: true })), null);
  assert.equal(new Set(REAL_LIFE_IDS).size, REAL_LIFE_IDS.length);
});

test('no answer names a food they do not eat, or uses a mark we ban', () => {
  const t = realLife('husband comes home at 10.30 so we eat late, and i am so hungry by 7. what to do', who({ hates: /curd|milk|egg/ })) ?? '';
  assert.doesNotMatch(t, /curd|milk|egg/);
  assert.match(t, /roasted chana/);
  for (const [, o, asks] of SAID) assert.doesNotMatch(realLife(asks.source.replace(/\\/g, '').split('|')[0], who(o)) ?? '', /—|undefined|\bnull\b/);
});

test('a food question never gets a table of moves, and chatty words reach the checked answer', () => {
  assert.equal(movesFor('hostel mess gives only rice and watery dal at night, what do i add from the shop', who()), null);
  assert.equal(realLife('only money for one supplement, which should i buy', who({ conditions: ['kidney'] })), null);
  for (const [say, topic] of [['i never warm up, no time, is it really needed', 'warm up'], ['i dont want to get big, only toned', 'bulky'], ['i feel hungry all the time now', 'hungry'], ['i get tired after one floor', 'stairs']]) assert.match(reworded(say) ?? '', new RegExp(topic), say);
  assert.equal(reworded('my chest pain comes when i am tired on the stairs'), null);
});

test('sore shins and a past low sugar get what to do next, not only "see a doctor"', () => {
  assert.match(shinLine('my shins ache after every run this week'), /Stop running for now/);
  assert.equal(shinLine('my shin is swollen after a run'), ''); assert.equal(shinLine('my knee aches after a run'), '');
  assert.match(shakyReply('felt shaky and sweaty in my workout yesterday, ate a banana and was ok. do i go today?', ['diabetes'], 'IN')!, /Not before you have spoken to your doctor/);
  assert.match(shakyReply('i feel shaky in my workout, what now', ['diabetes'], 'IN')!, /Stop training now/);
});
