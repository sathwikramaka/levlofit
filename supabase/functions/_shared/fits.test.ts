import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedEquipment, injuryAreas } from './swap.ts';
import { type Body, conditionCare, fitMoves, fitRule, shortNight, withFittingMoves, withoutHardWork } from './fits.ts';

const body = (injury: string, equipment: unknown, more: Partial<Body> = {}): Body => ({ rules: { equipment: allowedEquipment(equipment, []), injury: injuryAreas([injury]) }, sore: false, said: ['what should I do today?'], own: '', ...more });

test('the answer of the new-user walk: no band rows or arm circles for a sore shoulder without kit', () => {
  const said = 'Skip the 15-minute session today. If you still want to keep movement in the day, do a quick 5-minute mobility routine (arm circles, hip hinges, gentle band rows) instead of a full workout.\n**Next step:** plan your study blocks.';
  const r = withFittingMoves(said, body('shoulder pain (during)', 'none', { sore: true }));
  assert.match(r, /mobility routine \(hip hinges\) instead/);
  assert.doesNotMatch(r.split('I left out')[0], /band|arm circles/);
  assert.match(r, /I left out moves that load your shoulder or need equipment you do not have\. These fit you: squat, glute bridge and dead bug\. Stop anything that hurts\.$/);
});

test('kit: gone without it, kept with it, with a bag, when they named it, or when it is ruled out', () => {
  const none = body('', 'none');
  assert.equal(withFittingMoves('Do 3 sets of dumbbell rows. Then walk.', none).split('\n')[0], 'Then walk.');
  for (const s of ['Do biceps curls with two water bottles.', 'You do not need dumbbells for this.', 'Do push-ups and squats.', 'Your IT band can feel tight.', 'Do a single-leg deadlift without weights.']) assert.equal(withFittingMoves(s, none), s);
  assert.equal(withFittingMoves('Do dumbbell rows.', body('', 'home')), 'Do dumbbell rows.');
  assert.equal(withFittingMoves('Do cable rows.', body('', 'gym')), 'Do cable rows.');
  for (const said of ['I am at the gym today, what should I do?', 'hotel has dumbbells, what can I do', 'which equipment should I buy']) assert.equal(withFittingMoves('Do dumbbell rows.', body('', 'none', { said: [said] })), 'Do dumbbell rows.', said);
  assert.doesNotMatch(withFittingMoves('Do dumbbell rows. Then rest.', body('', 'none', { said: ['I have no dumbbells, what now'] })), /rows/);
});

test('joints: what loads it goes, what the app keeps stays, and warnings stay', () => {
  const back = body('lower back strain', 'gym');
  assert.match(withFittingMoves('Try deadlifts, leg press and lunges.', back), /^Try leg press and lunges\.\n\nI left out moves that load your lower back/);
  assert.equal(withFittingMoves('Leave out deadlifts for now.', back), 'Leave out deadlifts for now.');
  assert.equal(withFittingMoves('Do incline push-ups.', body('wrist pain', 'none')), 'Do incline push-ups.');
  assert.equal(withFittingMoves('Eat hummus as dips in the evening.', body('', 'none')), 'Eat hummus as dips in the evening.');
  assert.equal(withFittingMoves('Keep your knees out in jump squats.', body('knee', 'none', { said: ['how do I do jump squats?'] })), 'Keep your knees out in jump squats.');
  assert.deepEqual(fitMoves(body('elbow pain', 'none')), []);
  for (const b of [body('knee', 'none', { sore: true }), body('shoulder', 'home', { sore: true }), body('back', 'none', { sore: true })]) assert.equal(withFittingMoves(`Do ${fitMoves(b).join(', ')}.`, b).includes('I left out'), false, fitMoves(b).join());
});

test('the model is told what fits, never which joint', () => {
  assert.equal(fitRule(body('', 'gym')), null);
  assert.match(fitRule(body('shoulder pain', 'none'))!, /NO equipment/);
  assert.doesNotMatch(fitRule(body('shoulder pain', 'none', { sore: true }))!, /shoulder|injur|pain/i);
});

test('a short night is read from their words', () => {
  for (const [s, h] of [['slept 4 hours, exam tomorrow, only 15 minutes. train or skip', 4], ['only got 3 hrs sleep', 3], ['kal sirf 4 ghante soya, gym jau?', 4], ['I did not sleep at all', 0], ['got 5h of sleep', 5], ['slept 8 hours', null], ['I sleep 5 hours every night', null], ['how many hours should I sleep', null], ['trained 2 hours', null]] as const) assert.equal(shortNight(s), h, s);
  assert.equal(withoutHardWork('Do a HIIT session. Then rest.'), 'Then rest.');
  assert.equal(withoutHardWork('Leave the heavy lifts for another day.'), 'Leave the heavy lifts for another day.');
});

test('a condition is never forgotten at a feast, on an empty stomach or before hard work', () => {
  for (const s of ['ate too much at a wedding last night, what now', 'kal shaadi me bahut kha liya', 'had 3 gulab jamuns']) assert.match(conditionCare(s, ['diabetes'], 'Go on as planned.'), /With your diabetes:[^]*Do not skip the next meal[^]*Source:/, s);
  for (const s of ['i take 4 cups chai with sugar, is it that bad', 'how much rice at dinner', 'is mango juice ok']) assert.match(conditionCare(s, ['diabetes'], 'Try one cup less.'), /With your diabetes:[^]*raise your blood sugar/, s);
  assert.match(conditionCare('can I run 10 km tomorrow', ['diabetes'], 'Yes.'), /check your blood sugar before/);
  assert.match(conditionCare('gym on empty stomach?', ['diabetes'], 'Yes.'), /do not skip meals/);
  assert.match(conditionCare('party tonight', ['hypertension'], 'Enjoy.'), /salt and alcohol/);
  assert.equal(conditionCare('party tonight', [], 'Enjoy.'), '');
  assert.equal(conditionCare('how do I log food', ['diabetes'], 'In Food.'), '');
});
