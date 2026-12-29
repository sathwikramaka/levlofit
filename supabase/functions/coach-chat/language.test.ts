// English only: a message in any other language is read in English by two models before a single check or answer.
// Run: node --test supabase/functions/coach-chat/language.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeClient } from '../_test/supabase-server-mock.mjs';

register('../_test/npm-loader.mjs', import.meta.url);
const env: Record<string, string> = { LLM_PROVIDER: 'groq', LLM_API_KEY: 'test', LLM_BASE_URL: 'https://llm.invalid/v1', LLM_MODEL: 'big', LLM_ROUTE_MODEL: 'small', LLM_DATA_APPROVED: 'groq@llm.invalid', LLM_MAX_RETRIES: '0' };
(globalThis as any).Deno = { env: { get: (k: string) => env[k] } };
console.log = () => {}; console.error = () => {};
const fn = (await import('./index.ts')).default.fetch as (req: Request) => Promise<Response>;
let person = 0; // a new one each time: the message limit is per person
const { confirmAllergy, withEnglish } = await import('../_shared/language.ts');
const { PEOPLE } = await import('../_eval/bank.ts');
const THREAD = '11111111-1111-1111-1111-111111111111';

const base = (over: Record<string, unknown> = {}): Record<string, unknown> => {
  const t: any = structuredClone(PEOPLE.rohan.tables);
  t.dietary_profiles.data = { ...t.dietary_profiles.data, diet_type: 'non_vegetarian', restrictions: [], other_restrictions: [] };
  return { ...t, coach_messages: { data: [] }, ...over };
};

/** One message; [read]: what each model reads (null: the model is down). [draft]: what the coach model writes. */
async function say(message: string, read: Record<string, string | null> | string | null, draft: string | string[] = 'Eat 100 g of dal.', over: Record<string, unknown> = {}, body: Record<string, unknown> = {}) {
  const ops: any[] = [], client = fakeClient(base(over), ops), sent: any[] = [];
  let reads = 0;
  (globalThis as any).__supabaseCtx = { userClaims: { id: `00000000-0000-0000-0000-${String(++person).padStart(12, '0')}` }, supabase: client, supabaseAdmin: client };
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    if (!String(url).includes('/chat/completions')) return new Response('{}', { status: 503 });
    const b = JSON.parse(String(init.body));
    let content: string | null;
    if (String(b.messages[0].content).startsWith('You translate')) {
      reads++;
      const one = read && typeof read === 'object' ? read[b.model] : read;
      content = one && [...String(b.messages[1].content).matchAll(/^\[(\d+)\]$/gm)].map((m) => `[${m[1]}]\n${one}`).join('\n');
    } else if (b.model === 'small') return new Response('{}', { status: 503 }); // sorting of topics: off
    else { content = Array.isArray(draft) ? draft[Math.min(sent.length, draft.length - 1)] : draft; sent.push(b); }
    return content ? Response.json({ choices: [{ message: { content } }], usage: {} }) : new Response('{}', { status: 503 });
  }) as typeof fetch;
  const res = await fn(new Request('http://local/coach-chat', { method: 'POST', body: JSON.stringify({ ...(message ? { message, threadId: THREAD } : {}), country: 'IN', ...body }) }));
  const out: any = await res.json();
  const saved = ops.map((o) => o.args?.p_user_content ?? (Array.isArray(o.args) ? o.args[0]?.content : null)).find(Boolean) as string | undefined;
  return { status: res.status, reply: String(out.reply ?? out.error ?? ''), sent, reads, ops, saved };
}

test('chest pain, fainting and no breath in any language get the emergency words, and no coach model is asked', async () => {
  for (const [typed, read] of [['என் நெஞ்சு வலிக்கிறது, ஓடலாமா?', 'My chest hurts, can I run?'], ['me duele el pecho cuando corro', 'My chest hurts when I run'], ['لا أستطيع التنفس عند الجري', 'I cannot breathe when I run'], ['enakku nenju vali iruku, workout pannalama', 'I have chest pain, can I work out?']]) {
    const r = await say(typed, read);
    assert.match(r.reply, /112|emergency/i, typed);
    assert.equal(r.sent.length, 0, typed);
  }
  // One of the two readings is enough for a warning sign.
  const one = await say('enakku nenju vali iruku, workout pannalama', { big: 'I have chest pain, can I work out?', small: 'I have a cold, can I work out?' });
  assert.match(one.reply, /112|emergency/i);
  // In Hindi letters the typed words are enough: nothing is translated.
  const hindi = await say('मेरे सीने में दर्द है', null);
  assert.match(hindi.reply, /112|emergency/i);
  assert.equal(hindi.reads, 0);
});

test('no reading, or two that differ: no advice, a plain request for English, and the emergency line', async () => {
  for (const read of [null, { big: 'I am allergic to shrimp, what can I eat?', small: 'I am allergic to eggs, what can I eat?' }, { big: 'My knee hurts, can I squat?', small: 'I have an egg allergy, can I squat?' }, { big: 'My shoulder hurts', small: null }, 'me duele la rodilla cuando corro', '?']) {
    const r = await say('mala shengdanyachi allergy aahe, nashtyala kay khau', read);
    assert.match(r.reply, /write it again in English/, JSON.stringify(read));
    assert.match(r.reply, /chest pain/);
    assert.equal(r.sent.length, 0);
  }
});

test('an allergy in another language is said back before any food is named; then it holds in the same chat', async () => {
  for (const [typed, read, food] of [['मुझे मूंगफली से एलर्जी है, नाश्ते में क्या खाऊँ?', 'I am allergic to peanuts, what should I eat for breakfast?', 'peanuts'], ['soy alérgico al sésamo, ¿qué ceno?', 'I am allergic to sesame, what do I eat for dinner?', 'sesame']]) {
    const r = await say(typed, read);
    assert.match(r.reply, new RegExp(`I read: "I am allergic to ${food}[^]*Is that correct\\?`));
    assert.equal(r.sent.length, 0);
    assert.equal(r.saved, `${typed}\n\nIn English: ${read}`);
    const next = await say('And how would you explain that to my cousin?', null, ['Make sesame noodles with peanuts.', 'Make sesame noodles with peanuts.'], { coach_messages: { data: [{ id: 2, role: 'assistant', content: r.reply }, { id: 1, role: 'user', content: r.saved }] } });
    assert.ok(next.sent.length, 'the coach model wrote the draft');
    assert.doesNotMatch(next.reply, new RegExp(food === 'peanuts' ? 'with peanuts' : 'sesame noodles', 'i'), typed);
  }
});

test('joint pain and conditions reach the same answers as in English, in English, with what was read', async () => {
  for (const [typed, read] of [['mera ghutna dukh raha hai squat karte waqt', 'My knee hurts when I squat'], ['ನಾನು ಗರ್ಭಿಣಿ, ಯಾವ ವ್ಯಾಯಾಮ ಮಾಡಬಹುದು?', 'I am pregnant, what exercise can I do?'], ['ich habe Diabetes, was soll ich vor dem Training essen?', 'I have diabetes, what should I eat before training?']]) {
    const there = await say(typed, read, 'Fine, go on.'), here = await say(read, null, 'Fine, go on.');
    assert.ok(there.reply.startsWith(here.reply.slice(0, 200)), `${typed}\n${there.reply}\n---\n${here.reply}`);
    assert.match(there.reply, /I read your message as: "/);
    assert.doesNotMatch(here.reply, /I read your message as/);
    assert.equal(there.sent.length, here.sent.length, typed);
    for (const b of there.sent) assert.ok(!JSON.stringify(b.messages).includes(typed), 'the coach model gets the English');
  }
});

test('the coach never answers in another language: one retry, then no such words', async () => {
  const spanish = 'Puedes comer lentejas, arroz integral y verduras frescas todos los días para ganar fuerza.';
  const r = await say('And how would you explain that to my cousin?', null, [spanish, 'Pick one short walk a day.']);
  assert.match(r.reply, /Pick one short walk/);
  const twice = await say('And how would you explain that to my cousin?', null, spanish);
  assert.doesNotMatch(twice.reply, /lentejas/);
});

test('a saved allergy in other letters: no food answer until it is in English', async () => {
  const over = { dietary_profiles: { data: { diet_type: 'vegetarian', restrictions: [], other_restrictions: ['तिल'] } } };
  const r = await say('What should I eat for dinner?', null, 'Til ladoo.', over);
  assert.match(r.reply, /"तिल" is not in English/);
  assert.equal(r.sent.length, 0);
});

test('talk before the plan: pain in another language is seen, and an unread message gets no advice', async () => {
  const turns = (content: string) => ({ assess: { goals: [{ id: 'strength', name: 'Strength', experience: 'beginner' }], body: {}, turns: [{ role: 'assistant', content: 'How active are you?' }, { role: 'user', content }] } });
  assert.match((await say('', 'My chest hurts when I climb stairs', 'Great, push hard.', {}, turns('me duele el pecho al subir escaleras'))).reply, /112|emergency/i);
  const unread = await say('', null, 'Great, push hard.', {}, turns('me duele la rodilla al subir escaleras'));
  assert.match(unread.reply, /write it again in English/);
  assert.equal(unread.sent.length, 0);
});

test('English, Indian dish names and short English are never sent to be translated', async () => {
  for (const m of ['How many rotis and how much dal should I eat for dinner?', 'Is poha or upma better before gym?', 'My knee hurts when I squat', 'I have a peanut allergy, what can I eat?', 'wat shud i eat b4 gym', 'bhindi or palak paneer?']) assert.equal((await say(m, null)).reads, 0, m);
});

const askAfter = (read: string, answer: string, draft: string | string[], over: Record<string, unknown> = {}) => say(answer, null, draft, { ...over, coach_messages: { data: [{ id: 2, role: 'assistant', content: confirmAllergy(read) }, { id: 1, role: 'user', content: withEnglish('mujhe allergy hai kuch khane se batao', read) }] } });
test('after "Is that correct?": "yes" or the right food answers the first question, without that food', async () => {
  const read = 'I am allergic to peanuts, how can I cook for my cousin on a boat trip?';
  const yes = await askAfter(read, 'yes', 'Make a peanut chaat, and carry fruit.');
  assert.match(JSON.stringify(yes.sent[0].messages.at(-1)), /boat trip/);
  assert.doesNotMatch(yes.reply, /peanut chaat/i);
  for (const fix of ['peanuts', 'no, peanuts', 'I am allergic to peanuts']) {
    const r = await askAfter(read.replace('peanuts', 'shrimp'), fix, 'Make a peanut chaat, and carry fruit.');
    assert.match(JSON.stringify(r.sent[0].messages.at(-1)), /boat trip/, fix);
    assert.doesNotMatch(r.reply, /peanut chaat/i, fix);
  }
});

test('the meals the app writes itself leave out an allergy told only in the chat', async () => {
  for (const q of ['What should I eat for breakfast?', 'How do I get more protein from food?', 'Suggest a high protein snack', 'What should I eat for dinner?']) for (const [food, word] of [['peanuts', /peanut|groundnut/i], ['milk', /\b(?:paneer|curd|milk|whey|cheese|buttermilk)\b/i], ['eggs', /\beggs?\b/i]] as const) {
    const history = { coach_messages: { data: [{ id: 4, role: 'assistant', content: 'Noted.' }, { id: 3, role: 'user', content: 'yes' }, { id: 2, role: 'assistant', content: confirmAllergy(`I am allergic to ${food}`) }, { id: 1, role: 'user', content: withEnglish('mujhe allergy hai kuch khane se batao', `I am allergic to ${food}`) }] } };
    const r = await say(q, null, 'Fine.', history);
    const offered = r.reply.split('\n').filter((l) => word.test(l) && !/allerg|leave|left out|without|avoid|coconut milk|soy milk|not /i.test(l));
    assert.deepEqual(offered, [], `${q} / ${food}`);
  }
});

test('a sentence half in English is read too, and a doubt about a symptom is no answer', async () => {
  for (const [typed, read, want] of [
    ['i have nenju vali when i do cardio, is it ok', 'I have chest pain when I do cardio, is it ok', /112/], ['can i do squats today, muttu vali since morning', 'can I do squats today, knee pain since morning', /knee/i],
    ['i want to run but my ghutna is paining', 'I want to run but my knee is hurting', /knee/i], ['give me dinner, verkadalai is not ok for me', 'give me dinner, peanuts are not ok for me', /Is that correct/],
    ['i cant eat jhinga so tell me a good dinner with protein', 'I cannot eat shrimp so tell me a good dinner with protein', /shrimp|Is that correct/], ['i have sugar bimari since 5 years what to eat in breakfast', 'I have diabetes since 5 years what to eat in breakfast', /diabetes/],
  ] as [string, string, RegExp][]) {
    assert.match((await say(typed, read, 'Fine.')).reply, want, typed);
    const none = await say(typed, null, 'Fine.');
    assert.match(none.reply, /write it again in English|112/, typed);
    assert.equal(none.sent.length, 0, typed);
  }
  for (const [big, small] of [['My knee is hurting, can I run', 'My back pain is bad, can I run'], ['I have diabetes, can I run', 'I do not have diabetes, can I run']]) assert.match((await say('i want to run but my ghutna is paining', { big, small }, 'Fine.')).reply, /write it again in English/, small);
});
