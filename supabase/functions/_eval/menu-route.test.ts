// A day the topic model picked is finished: weighed again as if an AI wrote it, it lost the calories they asked for (2026-12-30).
import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.LLM_ROUTE_MODEL = 'openai/gpt-oss-20b'; // read when bank-run loads, so this test has its own file
const { play } = await import('./bank-run.ts');

test('a day the topic model picked keeps the calories they asked for', async () => {
  let n = 0;
  const [p] = await play([{ id: 'm', who: 'dev', today: 'train', says: [{ say: 'vegetarian, no onion, 2000 calories a day, can you write a full menu?' }] }] as never, (async (b: { body: { model: string } }) => (b.body.model.endsWith('-20b') && !n++ ? { raw: 'D', finish: 'stop' } : null)) as never);
  assert.match(String(p.reply), /built for about 2,000 kcal/);
  assert.match(String(p.reply), /the aim for this day is 2,000 kcal/);
});
