// The website shows four coach answers (website/src/lib/coach_answers.json). They are the coach's own words, written by
// code, never by an AI: this test makes them again and fails when the site shows anything else.
// After changing an answer, run: WRITE=1 node --test supabase/functions/_shared/site-answers.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { busyAnswer, eventAnswer, fastTrainAnswer, restrictedTerms } from './coach-context.ts';

test('the website shows the answers the coach gives', () => {
  const terms = restrictedTerms({ diet_type: 'vegetarian' });
  const ask = [
    ['A wedding', 'I am going to a wedding tonight. How do I manage the food?', (q: string) => eventAnswer(q, false, terms, false)],
    ['Two days on a train', 'I am on a train for two days. What should I eat?', (q: string) => busyAnswer(q, terms, false, false)],
    ['Exams', 'I have exams for three weeks. What is the least I can do?', (q: string) => busyAnswer(q, terms, false, false)],
    ['Navratri fast', 'I am keeping a Navratri fast. Should I still train?', (q: string) => fastTrainAnswer(q, [], false)],
  ] as const;
  const text = `${JSON.stringify(ask.map(([topic, question, answer]) => {
    const a = answer(question);
    assert.ok(a, `${topic}: the coach leaves this one to the AI`);
    return { topic, question, answer: a.replaceAll('**Workout** tab', '**Train** tab') }; // the new app shows its own tab names (app/lib/tab_names.dart)
  }), null, 2)}\n`;
  const file = new URL('../../../website/src/lib/coach_answers.json', import.meta.url);
  if (process.env.WRITE) writeFileSync(file, text);
  assert.equal(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), text);
});

test('the questions the website quotes are the ones the app asks', () => {
  const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
  const app = ['app/lib/onboarding.dart', 'supabase/functions/_shared/talk.ts', 'supabase/functions/_shared/reviews.ts'].map(read).join('\n');
  const quoted = [...read('website/src/components/agree.tsx').matchAll(/“([^”]+)”/g)].map((m) => m[1]);
  assert.equal(quoted.length, 4);
  for (const q of quoted) assert.ok(app.includes(`'${q}'`), q);
});
