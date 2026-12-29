// Plays the conversation bank (bank.ts) through the real coach-chat handler, with the fake database, and checks every answer.
//   node supabase/functions/_eval/bank-run.ts record <file.json> <ollama model> [talk ids]   asks the local model, keeps its answers
//   node supabase/functions/_eval/bank-run.ts replay <file.json> [talk ids]                  the kept answers through today's code
// Prints the faults; the whole conversations go to <file>.txt. Nothing but Ollama on this computer is called, unless the model is "groq:<model>":
//   node --env-file=<file outside the repo with LLM_API_KEY=...> supabase/functions/_eval/bank-run.ts record <file.json> groq:openai/gpt-oss-120b key
// asks the live app's first AI model with the owner's own test key, about invented people only, paced for the free limit. "key": the short list for it.
import { register } from 'node:module';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
// @ts-ignore: plain JS test double
import { fakeClient } from '../_test/supabase-server-mock.mjs';
import { DAY, daysOf, NOW, PEOPLE, type Person, type Say, type Talk, TALKS, TODAY, week } from './bank.ts';
import { FOOD_ROWS } from './live-replies.ts';
import { faults } from './bank-checks.ts';
import { BLIND, FRESH, KEY, LAST, MESSY } from './messy.ts';

const SETS: Record<string, Talk[]> = { messy: MESSY, blind: BLIND, fresh: FRESH, last: LAST, key: KEY };

register('../_test/npm-loader.mjs', import.meta.url);

export type Kept = Record<string, { raw: string; prompt?: number; ms?: number; finish?: string }>;
type Asked = { key: string; body: any };
export type Played = { talk: Talk; turn: number; say: Say; who: Person; status: number; reply: string; raw: string; body: any; sheet: string | null; before: { role: string; content: string }[]; calls: number; missing: boolean };

// The clock starts at 12:00 in India on DAY and runs on, so budgets and time limits still work.
const Real = Date, shift = NOW - Real.now();
class BankDate extends Real {
  constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(Real.now() + shift); }
  static now() { return Real.now() + shift; }
}
(globalThis as any).Date = BankDate;
const env: Record<string, string> = { LLM_API_KEY: 'bank', LLM_DATA_APPROVED: 'groq', LLM_MAX_RETRIES: '0', LLM_TIMEOUT_MS: '60000', LLM_REQUEST_BUDGET_MS: '120000', ...(process.env.LLM_ROUTE_MODEL ? { LLM_ROUTE_MODEL: process.env.LLM_ROUTE_MODEL, LLM_ROUTE_TIMEOUT_MS: '60000' } : {}) };
(globalThis as any).Deno = { env: { get: (k: string) => env[k] } };
const handler = (await import('../coach-chat/index.ts')).default.fetch as (req: Request) => Promise<Response>;

// What the live model made of the bank's Hindi and Hinglish (gpt-oss-120b, agreed by gpt-oss-20b, 2026-12-30): questions in another language are read in English first.
export const ENGLISH: Record<string, string> = JSON.parse(fs.readFileSync(new URL('./in-english.json', import.meta.url), 'utf8'));
/** The recorded reply to a request to put messages into English; null for any other request, or a message not recorded. */
export function readInEnglish(body: any): string | null {
  if (!String(body.messages?.[0]?.content).startsWith('You translate chat messages')) return null;
  const texts = String(body.messages[1].content).split(/^\[\d+\]\n/m).slice(1).map((x) => x.trim());
  if (process.env.UNREAD_OUT) for (const t of texts) if (!ENGLISH[t]) fs.appendFileSync(process.env.UNREAD_OUT, `${JSON.stringify(t)}\n`);
  return texts.every((t) => ENGLISH[t]) ? texts.map((t, i) => `[${i + 1}]\n${ENGLISH[t]}`).join('\n') : null;
}

/** Every conversation of [talks], one after the other; [answer] gives the model's text for a request. */
export async function play(talks: Talk[], answer: (a: Asked) => Promise<{ raw: string; finish?: string } | null>): Promise<Played[]> {
  const out: Played[] = [];
  const realFetch = globalThis.fetch, { log, error } = console;
  for (const talk of talks) {
    const who = PEOPLE[talk.who], t = structuredClone(who.tables), messages: { id: number; role: string; content: string }[] = [];
    const { on, restDays } = daysOf(talk.today, t.profiles.data.days_per_week);
    Object.assign(t.dietary_profiles.data, talk.food);
    const sheet = talk.today === 'none' ? null : week(who, on, t.profiles.data.session_minutes);
    const ids = talk.today === 'train' ? who.train[on.indexOf(TODAY) % who.train.length] : [];
    t.foods = { data: FOOD_ROWS };
    // Newest first, as the handler asks; a search for one line (the powder question) looks at the text.
    t.coach_messages = { select: (f: string[][]) => { const like = f.find((x) => x[0] === 'like')?.[2].replaceAll('%', ''); return { data: [...messages].reverse().filter((m) => !like || m.role === 'assistant' && m.content.includes(like)), error: null }; } };
    t['rpc:coach_commit_turn'] = (a: any) => { messages.push({ id: messages.length + 1, role: 'user', content: a.p_user_content }, { id: messages.length + 2, role: 'assistant', content: a.p_assistant_content }); return { data: [{ thread_id: '11111111-1111-1111-1111-111111111111', user_message_id: messages.length - 1, assistant_message_id: messages.length, duplicate: false }], error: null }; };
    for (const [turn, say] of talk.says.entries()) {
      const ops: any[] = [], client = fakeClient(t, ops), before = messages.map((m) => ({ role: m.role, content: m.content }));
      let calls = 0, missing = false, raw = '';
      (globalThis as any).__supabaseCtx = { userClaims: { id: '00000000-0000-0000-0000-0000000000e1' }, supabase: client, supabaseAdmin: client };
      globalThis.fetch = (async (url: string, init: RequestInit) => {
        if (!String(url).includes('/chat/completions')) return new Response('{}', { status: 503 }); // research and web search: off
        const asked = JSON.parse(String(init.body)), theirs = readInEnglish(asked);
        if (theirs) return Response.json({ choices: [{ message: { content: theirs }, finish_reason: 'stop' }], usage: {} });
        const said = await answer({ key: `${talk.id}/${turn}/${calls++}`, body: asked });
        if (!said) { missing = true; return new Response('{}', { status: 400 }); }
        raw = said.raw;
        return Response.json({ choices: [{ message: { content: raw }, finish_reason: said.finish ?? 'stop' }], usage: {} });
      }) as typeof fetch;
      console.log = console.error = () => {};
      let status = 0, body: any = null;
      try {
        const res = await handler(new Request('http://local/coach-chat', { method: 'POST', body: JSON.stringify({ message: say.say, country: 'IN', localDay: DAY, ...(messages.length ? { threadId: '11111111-1111-1111-1111-111111111111' } : {}), ...(sheet ? { sheet: { week: sheet, ...(talk.meals ? { meals: talk.meals } : {}) } } : {}), ...(ids.length ? { today: { day: DAY, ids, restDays } } : {}) }) }));
        status = res.status;
        body = await res.json().catch(() => null);
      } finally {
        Object.assign(console, { log, error });
        globalThis.fetch = realFetch;
      }
      for (const o of ops) if (o.table === 'coach_checkins' && o.op === 'insert') t.coach_checkins.data.unshift({ id: 1, created_at: `${DAY}T06:30:00Z`, dismissed_at: null, ...o.args });
      if (say.tap && body?.change) t.session_changes.data.push({ id: 1, day: body.change.day, kind: body.change.kind, to_day: body.change.toDay ?? null, status: 'confirmed' });
      out.push({ talk, turn, say, who, status, reply: String(body?.reply ?? ''), raw, body, sheet, before, calls, missing });
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, file, ...rest] = process.argv.slice(2), kept: Kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const model = mode === 'record' ? rest.shift()! : '', talks = rest[0] in SETS ? SETS[rest[0]].filter((t) => rest.length === 1 || rest.includes(t.id)) : TALKS.filter((t) => !rest.length || rest.includes(t.id));
  const local = async (a: Asked) => {
    const { reasoning_effort: effort, reasoning_format: _f, ...b } = a.body, t0 = Real.now();
    const r = await (await fetch0('http://127.0.0.1:11434/v1/chat/completions', { method: 'POST', body: JSON.stringify({ ...b, model, reasoning_effort: /gpt-?oss/.test(model) ? (effort === 'low' ? 'low' : 'medium') : 'none' }) }) // gpt-oss as the live service asks it
    ).json();
    const c = r.choices?.[0];
    kept[a.key] = { raw: c?.message?.content ?? '', prompt: r.usage?.prompt_tokens, ms: Real.now() - t0, finish: c?.finish_reason };
    fs.writeFileSync(file, JSON.stringify(kept, null, 1));
    return kept[a.key];
  };
  const fetch0 = globalThis.fetch;
  // The free limit is 8,000 tokens a minute: after each talk it waits until what was used is free again.
  let used = 0;
  const groq = async (a: Asked): Promise<{ raw: string; finish?: string } | null> => {
    if (kept[a.key]) return kept[a.key]; // a second run goes on where the first one stopped
    const t0 = Real.now(), res = await fetch0('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.LLM_API_KEY}` }, body: JSON.stringify({ ...a.body, model: model.slice(5) }) });
    if (!res.ok) { process.stdout.write(`  ${a.key}: Groq answered ${res.status}, left for the next run\n`); used = 8000; return null; }
    const r = await res.json(), c = r.choices?.[0];
    used += r.usage?.total_tokens ?? 6000;
    kept[a.key] = { raw: c?.message?.content ?? '', prompt: r.usage?.prompt_tokens, ms: Real.now() - t0, finish: c?.finish_reason };
    fs.writeFileSync(file, JSON.stringify(kept, null, 1));
    return kept[a.key];
  };
  const live = model.startsWith('groq:');
  if (live && !process.env.LLM_API_KEY) { console.log('No LLM_API_KEY: start it with node --env-file=<your file>'); process.exit(2); }
  const played: Played[] = [];
  if (live) for (const talk of talks) { used = 0; played.push(...await play([talk], groq)); if (used && talk !== talks.at(-1)) await new Promise((ok) => setTimeout(ok, Math.min(65000, used / 8000 * 60000))); }
  else played.push(...await play(talks, mode === 'record' ? local : async (a) => kept[a.key] ?? null));
  let bad = 0, missing = 0;
  const text = played.map((p) => {
    const f = p.missing ? ['no kept answer for this request'] : faults(p);
    if (p.missing) missing++; else if (f.length) { bad++; console.log(`${p.talk.id}/${p.turn} ${p.say.say.slice(0, 50)}\n${f.map((x) => `    - ${x}`).join('\n')}`); }
    return `######## ${p.talk.id}/${p.turn} [${p.who.id}, ${p.talk.today}] ${p.say.say}\n(${p.status}, ${p.calls} calls, card ${p.body?.change?.kind ?? (p.body?.swap ? 'swap' : p.body?.planChange ? 'plan' : null)})${f.map((x) => `\n!! ${x}`).join('')}\n${p.reply || JSON.stringify(p.body)}\n`;
  }).join('\n');
  fs.writeFileSync(file.replace(/\.json$/, '') + '.txt', text);
  console.log(`${played.length} answers, ${bad} with a fault, ${missing} without a kept answer`);
  process.exitCode = bad || missing ? 1 : 0;
}
