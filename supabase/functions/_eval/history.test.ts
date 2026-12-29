// A follow-up reaches the AI with the question and answer before it, inside the token limit of the free plan. In v89 a long
// prompt pushed them out in 17 of 46 follow-ups of the bank ("How much and when?" was answered with "about what?").
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGLISH, play } from './bank-run.ts';
import { english } from '../_shared/session-table.ts';
import { TALKS } from './bank.ts';

test('every follow-up of the bank carries the last question and answer, within 7,600 tokens', async () => {
  const answer = `Here is your answer. ${'150 g curd and 2 rotis with dal at lunch. '.repeat(120)}`;
  const asked = new Map<string, { messages: { role: string; content: string }[]; max_tokens?: number }>();
  // A follow-up no saved answer knows, so that it reaches the AI (nearly all of the bank's own are answered by the app).
  await play(TALKS.filter((t) => t.says.length > 1).map((t) => ({ ...t, says: [...t.says.slice(0, -1), { say: 'And how would you explain that to my cousin?' }] })), async (a) => { if (a.key.endsWith('/0')) asked.set(a.key, a.body); return { raw: answer }; });
  let followUps = 0;
  for (const [key, body] of asked) {
    const [id, turn] = key.split('/'), size = body.messages.reduce((n, m) => n + Math.ceil(m.content.length / 3.5) + 4, 0);
    assert.ok(size <= 7344, `${key}: ${size} tokens are over the limit`);
    if (turn === '0') continue;
    followUps++;
    const before = TALKS.find((t) => t.id === id)!.says[Number(turn) - 1].say;
    assert.deepEqual(body.messages.slice(-3).map((m) => m.role), ['user', 'assistant', 'user'], key);
    assert.equal(body.messages.at(-3)!.content, ENGLISH[english(before)] ?? english(before), key);
  }
  assert.ok(followUps > 20, `${followUps} follow-ups`);
});
