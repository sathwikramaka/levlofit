// The bank with every AI provider out (the free daily limit is shared by all users): what the app writes itself is still
// written, and no answer shows the empty draft. Run: node --test supabase/functions/_eval/bank-off.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TALKS } from './bank.ts';
import { faults } from './bank-checks.ts';
import { play } from './bank-run.ts';

test('no AI: days of food, sessions, swaps, moves and food figures come from the app', async () => {
  const played = await play(TALKS, async () => { throw new Error('provider down'); });
  const by = (id: string, turn = 0) => played.find((p) => p.talk.id === id && p.turn === turn)!;
  const own = played.filter((p) => p.status === 200 && !p.reply.includes('very busy right now'));
  assert.ok(own.length >= 70, `${own.length} answers without the AI`);
  assert.deepEqual(played.filter((p) => /Open the app\.|Here is what the Levlofit Handbook says:\s*(?:Ask me again|[^\n]*:\s*(?:\(|$))/.test(p.reply)).map((p) => `${p.talk.id}/${p.turn}`), []);
  for (const id of ['day-veg', 'room-kettle', 'room-none', 'room-hinglish']) assert.match(by(id).reply, /This day has about/, id);
  assert.match(by('today-week').reply, /Today's session: /);
  assert.match(by('swap').reply, /Tap \*\*Swap\*\*/);
  assert.match(by('move').reply, /Tap \*\*Move\*\* below/);
  // A model that thinks until its tokens are gone gives no text at all: the same answers (local run 2026-12-24).
  const empty = await play(TALKS.filter((t) => ['room-kettle', 'room-said', 'today-week', 'portions'].includes(t.id)), async () => ({ raw: '', finish: 'length' }));
  for (const id of ['room-kettle', 'room-said']) assert.match(empty.find((p) => p.talk.id === id)!.reply, /This day has about/, id);
  assert.match(empty.find((p) => p.talk.id === 'today-week')!.reply, /Today's session: /);
  assert.equal(empty.find((p) => p.talk.id === 'portions')!.body.busy, true);
  // Fixed answers and what the app's data answers whole never ask the AI: that leaves the free limit to other questions.
  for (const id of ['festival', 'journey', 'exams', 'app-help', 'crash', 'curd', 'today-week', 'my-week', 'swap', 'move', 'protein-why', 'supplements', 'eat-around']) assert.equal(by(id).calls, 0, id);
  // Without the AI the lighter offer is words and a card; the table comes once they confirm.
  assert.match(by('lighter').reply, /one set fewer on each move/);
  assert.equal(by('lighter').body.change?.kind, 'lighter');
  assert.deepEqual(own.filter((p) => p !== by('lighter')).flatMap((p) => faults(p).map((f) => `${p.talk.id}/${p.turn} ${f}`)), []);
});
