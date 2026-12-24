// Run: node --test supabase/functions/_shared/llm.test.ts
// Contract tests for the model provider adapter, with an injected fetch and clock. No network, no keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chainFromEnv, complete, completeWithFallback, configFromEnv, dataUseApproved, endCleanly, fitRequest, kindForStatus, statusForFailure, type LlmConfig } from './llm.ts';

const env = (vars: Record<string, string>) => (k: string) => vars[k];
const cfg = (over: Partial<LlmConfig> = {}): LlmConfig => ({
  provider: 'groq', baseUrl: 'https://llm.invalid/v1', model: 'openai/gpt-oss-120b', apiKey: 'k', timeoutMs: 1000, maxRetries: 1, ...over,
});
const req = { system: 'SYSTEM', turns: [{ role: 'user', content: 'hi' }] };
const ok = (text = 'Hello') => Response.json({ choices: [{ message: { content: text } }], usage: { prompt_tokens: 12, completion_tokens: 3 } });

/** A fetch that answers from a script of responses (or errors) and records every call. */
function scripted(...steps: (Response | Error | 'hang')[]) {
  const calls: { url: string; init: RequestInit; body: any }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init, body: JSON.parse(String(init.body)) });
    const step = steps[Math.min(calls.length - 1, steps.length - 1)];
    if (step === 'hang') return new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    if (step instanceof Error) throw step;
    return step.clone();
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}
const quiet = { sleep: async () => {}, log: () => {} };

// ---- configuration --------------------------------------------------------------------------------------------

test('config: defaults to Groq with its known model; existing LLM_BASE_URL and LLM_MODEL overrides still work', () => {
  const a = configFromEnv(env({ LLM_API_KEY: 'k' }));
  assert.ok(a.ok);
  assert.equal(a.config.provider, 'groq');
  assert.equal(a.config.baseUrl, 'https://api.groq.com/openai/v1');
  assert.equal(a.config.model, 'openai/gpt-oss-120b');
  assert.equal(a.config.timeoutMs, 25000);
  assert.equal(a.config.maxRetries, 1);
  const b = configFromEnv(env({ LLM_API_KEY: 'k', LLM_BASE_URL: 'https://x.invalid/v1/', LLM_MODEL: 'm' }));
  assert.ok(b.ok);
  assert.equal(b.config.baseUrl, 'https://x.invalid/v1', 'trailing slash trimmed');
  assert.equal(b.config.model, 'm');
});

test('data use: user data goes only to the provider the owner named in LLM_DATA_APPROVED', () => {
  assert.equal(dataUseApproved(env({}), 'groq'), false, 'unset: refused');
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: '' }), 'groq'), false);
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'openrouter' }), 'groq'), false, 'another provider: refused');
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'true' }), 'groq'), false, 'a yes-flag is not a provider name');
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: ' Groq ' }), 'groq'), true);
});

test('config: the old GROQ_API_KEY name still works for Groq only', () => {
  assert.ok(configFromEnv(env({ GROQ_API_KEY: 'k' })).ok);
  assert.equal(configFromEnv(env({ GROQ_API_KEY: 'k', LLM_PROVIDER: 'openrouter', LLM_MODEL: 'm' })).ok, false);
});

test('config: other providers need an explicit model; unknown providers and missing keys are refused', () => {
  for (const provider of ['openrouter', 'gemini']) {
    const r = configFromEnv(env({ LLM_API_KEY: 'k', LLM_PROVIDER: provider }));
    assert.equal(r.ok, false, provider);
    assert.match((r as { reason: string }).reason, /LLM_MODEL is required/);
    const s = configFromEnv(env({ LLM_API_KEY: 'k', LLM_PROVIDER: provider, LLM_MODEL: 'some-model:free' }));
    assert.ok(s.ok, provider);
  }
  assert.match((configFromEnv(env({ LLM_API_KEY: 'k', LLM_PROVIDER: 'acme' })) as { reason: string }).reason, /unknown LLM_PROVIDER/);
  assert.match((configFromEnv(env({})) as { reason: string }).reason, /missing LLM_API_KEY/);
});

test('config: timeout and retries are clamped to safe ranges', () => {
  const c = (vars: Record<string, string>) => (configFromEnv(env({ LLM_API_KEY: 'k', ...vars })) as { config: LlmConfig }).config;
  assert.equal(c({ LLM_TIMEOUT_MS: '5' }).timeoutMs, 100);
  assert.equal(c({ LLM_TIMEOUT_MS: '999999' }).timeoutMs, 60000);
  assert.equal(c({ LLM_TIMEOUT_MS: 'soon' }).timeoutMs, 25000);
  assert.equal(c({ LLM_MAX_RETRIES: '9' }).maxRetries, 2);
  assert.equal(c({ LLM_MAX_RETRIES: '0' }).maxRetries, 0);
  assert.equal(c({ LLM_MAX_RETRIES: '1.5' }).maxRetries, 1);
});

// ---- request shape --------------------------------------------------------------------------------------------

test('request: OpenAI-compatible body and bearer key; reasoning_effort only for gpt-oss models', async () => {
  const s = scripted(ok());
  const r = await complete(cfg(), req, { fetch: s.fetch, ...quiet });
  assert.ok(r.ok);
  assert.equal(s.calls[0].url, 'https://llm.invalid/v1/chat/completions');
  assert.equal((s.calls[0].init.headers as Record<string, string>).authorization, 'Bearer k');
  assert.deepEqual(s.calls[0].body.messages, [{ role: 'system', content: 'SYSTEM' }, { role: 'user', content: 'hi' }]);
  assert.equal(s.calls[0].body.reasoning_effort, 'medium');
  const t = scripted(ok());
  await complete(cfg({ model: 'meta/llama' }), req, { fetch: t.fetch, ...quiet });
  assert.equal('reasoning_effort' in t.calls[0].body, false);
  const g = scripted(ok());
  await complete(cfg({ provider: 'gemini', model: 'gemini-3.8-flash' }), req, { fetch: g.fetch, ...quiet });
  assert.equal(g.calls[0].body.reasoning_effort, 'medium', 'Gemini 3 reasons at the same level as gpt-oss');
  const o = scripted(ok());
  await complete(cfg({ provider: 'ollama', model: 'qwen3:8b' }), req, { fetch: o.fetch, ...quiet });
  assert.equal(o.calls[0].body.reasoning_effort, 'none', 'local models answer without thinking');
});

test('success: returns text, token usage, attempts, provider and model', async () => {
  const r = await complete(cfg(), req, { fetch: scripted(ok('Hi there')).fetch, ...quiet });
  assert.deepEqual(r, { ok: true, text: 'Hi there', usage: { promptTokens: 12, completionTokens: 3 }, attempts: 1, provider: 'groq', model: 'openai/gpt-oss-120b' });
});

// ---- errors and retries ---------------------------------------------------------------------------------------

test('errors: HTTP statuses map to kinds; only timeouts and config errors change the handler status', () => {
  assert.equal(kindForStatus(429), 'rate_limit');
  assert.equal(kindForStatus(401), 'auth');
  assert.equal(kindForStatus(403), 'auth');
  assert.equal(kindForStatus(400), 'bad_request');
  assert.equal(kindForStatus(503), 'upstream');
  assert.equal(statusForFailure('timeout'), 504);
  assert.equal(statusForFailure('config'), 503);
  for (const k of ['rate_limit', 'auth', 'bad_request', 'upstream', 'malformed', 'network'] as const) assert.equal(statusForFailure(k), 502, k);
});

test('retry: a rate limit, a provider error or a network error is retried once, then succeeds', async () => {
  for (const first of [new Response('', { status: 429 }), new Response('', { status: 503 }), new TypeError('fetch failed')]) {
    const s = scripted(first, ok('second time'));
    const r = await complete(cfg(), req, { fetch: s.fetch, ...quiet });
    assert.ok(r.ok);
    assert.equal(r.text, 'second time');
    assert.equal(r.attempts, 2);
    assert.equal(s.calls.length, 2);
  }
});

test('retry: never more than 1 + maxRetries attempts, and the last error kind is reported', async () => {
  const s = scripted(new Response('', { status: 503 }));
  const r = await complete(cfg(), req, { fetch: s.fetch, ...quiet });
  assert.deepEqual(r, { ok: false, kind: 'upstream', upstreamStatus: 503, attempts: 2 });
  const z = scripted(new Response('', { status: 503 }));
  assert.equal((await complete(cfg({ maxRetries: 0 }), req, { fetch: z.fetch, ...quiet })).attempts, 1);
});

test('no retry: auth errors, bad requests and malformed replies fail at once', async () => {
  const cases: [Response, string][] = [
    [new Response('', { status: 401 }), 'auth'],
    [new Response('', { status: 400 }), 'bad_request'],
    [Response.json({ choices: [{ message: { content: '   ' } }] }), 'malformed'],
    [Response.json({ nope: true }), 'malformed'],
    [new Response('not json', { status: 200 }), 'malformed'],
  ];
  for (const [res, kind] of cases) {
    const s = scripted(res, ok());
    const r = await complete(cfg(), req, { fetch: s.fetch, ...quiet });
    assert.equal(r.ok, false, kind);
    assert.equal((r as { kind: string }).kind, kind);
    assert.equal(s.calls.length, 1, `${kind}: one call`);
  }
});

test('timeout: a hung provider is aborted within the total budget and is not retried', { timeout: 2000 }, async () => {
  const s = scripted('hang');
  const t0 = Date.now();
  const r = await complete(cfg({ timeoutMs: 150 }), req, { fetch: s.fetch, ...quiet });
  assert.deepEqual(r, { ok: false, kind: 'timeout', upstreamStatus: null, attempts: 1 });
  assert.ok(Date.now() - t0 < 1000, 'ended near the budget');
  assert.equal(s.calls.length, 1);
});

test('no retry when the provider says to wait longer than half the time left (a daily limit)', async () => {
  const s = scripted(new Response('', { status: 429, headers: { 'retry-after': '30' } }), ok());
  const r = await complete(cfg({ timeoutMs: 1000 }), req, { fetch: s.fetch, ...quiet });
  assert.equal(r.ok || r.kind, 'rate_limit');
  assert.equal(s.calls.length, 1);
});

test('timeout budget is shared: a retry gets only the time left, and the backoff never exceeds half of it', async () => {
  let clock = 0;
  const waits: number[] = [];
  const s = scripted(new Response('', { status: 503 }), ok());
  const r = await complete(cfg({ timeoutMs: 1000 }), req, {
    random: () => 1, // the longest wait, 750 ms
    fetch: s.fetch,
    now: () => clock,
    sleep: async (ms) => { waits.push(ms); clock += ms; },
    log: () => {},
  });
  assert.ok(r.ok);
  assert.deepEqual(waits, [500], 'capped at half the remaining 1000 ms');
});

test('no retry when the budget is nearly spent', async () => {
  let clock = 0;
  const s = scripted(new Response('', { status: 503 }), ok());
  const r = await complete(cfg({ timeoutMs: 1000 }), req, {
    fetch: (async (u: string, i: RequestInit) => { clock = 980; return s.fetch(u, i); }) as typeof fetch,
    now: () => clock,
    ...quiet,
  });
  assert.equal(r.ok, false);
  assert.equal(s.calls.length, 1);
});

// ---- logging --------------------------------------------------------------------------------------------------

test('logs: status, kind, timing and token counts only; never the prompt, the reply or the key', async () => {
  const lines: string[] = [];
  const log = (l: string) => lines.push(l);
  await complete(cfg({ apiKey: 'sk-secret' }), { system: 'PRIVATE SYSTEM', turns: [{ role: 'user', content: 'private question' }] }, {
    fetch: scripted(new Response('', { status: 503 }), ok('private reply')).fetch, sleep: async () => {}, log,
  });
  assert.equal(lines.length, 2);
  const all = lines.join('\n');
  for (const secret of ['PRIVATE SYSTEM', 'private question', 'private reply', 'sk-secret']) assert.ok(!all.includes(secret), secret);
  assert.deepEqual(JSON.parse(lines[0]).kind, 'upstream');
  assert.equal(JSON.parse(lines[1]).event, 'llm_ok');
  assert.equal(JSON.parse(lines[1]).promptTokens, 12);
});

const KEYS = { LLM_API_KEY: 'primary', LLM_DATA_APPROVED: 'groq', LLM_FALLBACK_PROVIDER: 'openrouter', LLM_FALLBACK_API_KEY: 'f', LLM_FALLBACK_MODEL: 'z/m:free' };

// ---- model chain ----------------------------------------------------------------------------------------

test('data use: a base URL other than the provider\'s documented endpoint needs approval for that host by name', () => {
  // The preset endpoint: the provider name is enough.
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq' }), 'groq', 'https://api.groq.com/openai/v1'), true);
  // Overridden to another host: the name alone is not enough.
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq' }), 'groq', 'https://proxy.example.com/v1'), false);
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq@proxy.example.com' }), 'groq', 'https://proxy.example.com/v1'), true);
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq@other.example.com' }), 'groq', 'https://proxy.example.com/v1'), false);
  const fb = chainFromEnv(env({ ...KEYS, LLM_FALLBACK_BASE_URL: 'https://x.example/v1', LLM_DATA_APPROVED: 'groq,openrouter' }));
  assert.ok(fb.ok && /not approved/.test(fb.skipped ?? ''), 'the second provider follows the same rule');
});

test('data use: LLM_DATA_APPROVED may list several providers, each by name', () => {
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq, openrouter' }), 'openrouter'), true);
  assert.equal(dataUseApproved(env({ LLM_DATA_APPROVED: 'groq, openrouter' }), 'gemini'), false);
});

test('chain: the same Groq key goes on with its other free models; a second provider needs its own key, model and approval', () => {
  const chain = (vars: Record<string, string>) => {
    const c = chainFromEnv(env(vars));
    return c.ok ? { models: c.chain.map((l) => `${l.provider} ${l.model}`), skipped: c.skipped, chain: c.chain } : { models: [], skipped: c.reason, chain: [] };
  };
  const GROQ = ['groq openai/gpt-oss-120b', 'groq openai/gpt-oss-20b', 'groq qwen/qwen3.8-27b'];
  const base = { LLM_API_KEY: 'primary', LLM_DATA_APPROVED: 'groq' };
  assert.deepEqual(chain(base).models, GROQ);
  assert.equal(chain(base).skipped, null);
  assert.deepEqual(chain({ ...base, LLM_MODEL: 'a, b' }).models, ['groq a', 'groq b'], 'the owner\'s own list');
  assert.deepEqual(chain({ ...base, LLM_MODEL: 'a' }).models, ['groq a'], 'one model only when only one is named');
  // Not configured, not approved or switched off: nothing is called.
  for (const off of [{ LLM_API_KEY: 'k' }, { LLM_DATA_APPROVED: 'groq' }, { ...KEYS, AI_DISABLED: '1' }]) assert.deepEqual(chain(off as Record<string, string>).models, [], JSON.stringify(off));

  const all = chain({ ...KEYS, LLM_DATA_APPROVED: 'groq,openrouter' });
  assert.deepEqual(all.models, [...GROQ, 'openrouter z/m:free']);
  assert.equal(all.chain.at(-1)!.apiKey, 'f', 'never the primary key');
  assert.equal(all.chain.at(-1)!.baseUrl, 'https://openrouter.ai/api/v1');
  // Left out and named, never guessed: no key, not approved, or a model that would cost money.
  for (const [vars, why] of [
    [{ ...KEYS, LLM_FALLBACK_API_KEY: '', LLM_DATA_APPROVED: 'groq,openrouter' }, /LLM_FALLBACK_API_KEY/],
    [KEYS, /not approved/],
    [{ ...KEYS, LLM_FALLBACK_MODEL: 'z/m:free,z/m', LLM_DATA_APPROVED: 'groq,openrouter' }, /:free/],
  ] as const) {
    const r = chain({ ...vars });
    assert.deepEqual(r.models, GROQ);
    assert.match(r.skipped ?? '', why);
  }
});

test('chain: Cloudflare and OpenRouter as two backups, each with its own key, account and approval', async () => {
  const ACCOUNT = '0123456789abcdef0123456789abcdef';
  const vars = { LLM_API_KEY: 'primary', LLM_DATA_APPROVED: 'groq,cloudflare,openrouter', LLM_FALLBACK_PROVIDER: 'cloudflare', LLM_FALLBACK_API_KEY: 'cf-key', LLM_FALLBACK_ACCOUNT_ID: ACCOUNT, LLM_FALLBACK2_PROVIDER: 'openrouter', LLM_FALLBACK2_API_KEY: 'or-key', LLM_FALLBACK2_MODEL: 'z/m:free' };
  const chain = (v: Record<string, string>) => { const c = chainFromEnv(env(v)); assert.ok(c.ok); return c; };
  const both = chain(vars);
  assert.deepEqual(both.chain.slice(3).map((c) => [c.provider, c.model, c.apiKey, c.baseUrl]), [
    ['cloudflare', '@cf/openai/gpt-oss-120b', 'cf-key', `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1`],
    ['openrouter', 'z/m:free', 'or-key', 'https://openrouter.ai/api/v1'],
  ]);
  assert.equal(both.skipped, null);
  // Saved with a piece of its web address around it: the one number in it counts; two different ones do not.
  assert.equal(chain({ ...vars, LLM_FALLBACK_ACCOUNT_ID: `dash.cloudflare.com/${ACCOUNT}` }).chain[3].baseUrl, both.chain[3].baseUrl);
  assert.deepEqual(chain({ ...vars, LLM_FALLBACK_ACCOUNT_ID: `${ACCOUNT}/${'a'.repeat(32)}` }).chain.slice(3).map((c) => c.provider), ['openrouter']);
  // One backup without its approval, key or account is left out and named; the other still stands in.
  for (const [change, why] of [[{ LLM_DATA_APPROVED: 'groq,openrouter' }, /not approved for "cloudflare"/], [{ LLM_FALLBACK_ACCOUNT_ID: '' }, /LLM_FALLBACK_ACCOUNT_ID/], [{ LLM_FALLBACK_ACCOUNT_ID: 'x/../../evil' }, /LLM_FALLBACK_ACCOUNT_ID/], [{ LLM_FALLBACK_API_KEY: '' }, /LLM_FALLBACK_API_KEY/]] as [Record<string, string>, RegExp][]) {
    const c = chain({ ...vars, ...change });
    assert.deepEqual(c.chain.slice(3).map((x) => x.provider), ['openrouter'], JSON.stringify(change));
    assert.match(c.skipped ?? '', why);
  }
  const second = chain({ ...vars, LLM_DATA_APPROVED: 'groq,cloudflare' });
  assert.deepEqual(second.chain.slice(3).map((x) => x.provider), ['cloudflare']);
  // The request itself: Cloudflare's address, its own key, and the same thinking level as on Groq.
  let sent: { url: string; key: string; body: Record<string, unknown> } | null = null;
  const answer = await complete(both.chain[3], { system: 'S', turns: [{ role: 'user', content: 'Q' }] }, { log: () => {}, fetch: (async (url: string, init: RequestInit) => {
    sent = { url, key: (init.headers as Record<string, string>).authorization, body: JSON.parse(String(init.body)) };
    return new Response(JSON.stringify({ choices: [{ message: { content: 'A' } }] }), { status: 200 });
  }) as typeof fetch });
  assert.ok(answer.ok);
  assert.equal(sent!.url, `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`);
  assert.equal(sent!.key, 'Bearer cf-key');
  assert.equal(sent!.body.model, '@cf/openai/gpt-oss-120b');
  assert.equal(sent!.body.reasoning_effort, 'medium');
});

test('chain: a spent limit, an outage, a retired model or a bad key moves on to the next model at once', async () => {
  const chain = [cfg(), cfg({ model: 'openai/gpt-oss-20b' }), cfg({ model: 'qwen/qwen3.8-27b' })];
  for (const failure of [
    new Response('{}', { status: 429, headers: { 'retry-after': '2' } }), new Response('{}', { status: 503 }), new Response('{}', { status: 404 }), new Response('{}', { status: 401 }),
    new Response('{}', { status: 402 }), new Response('{}', { status: 400 }), new Error('reset'), Response.json({ choices: [] }),
  ]) {
    const { fetch, calls } = scripted(failure, ok('From the second model'));
    const waits: number[] = [];
    const lines: string[] = [];
    const r = await completeWithFallback(chain, req, { fetch, sleep: async (ms) => { waits.push(ms); }, log: (l) => lines.push(l) });
    assert.ok(r.ok, String(failure));
    assert.equal(r.text, 'From the second model');
    assert.equal(r.model, 'openai/gpt-oss-20b');
    assert.deepEqual(waits, [], 'no waiting while another model can answer');
    assert.equal(calls.length, 2);
    assert.equal(JSON.parse(lines.at(-1)!).model, 'openai/gpt-oss-20b', 'the log names the model that answered');
  }
});

test('chain: when nobody answers, a limit or outage is reported before a later setup error; too large goes back to be trimmed', async () => {
  const chain = [cfg(), cfg({ model: 'b' })];
  const run = (...steps: (Response | Error)[]) => { const s = scripted(...steps); return completeWithFallback(chain, req, { fetch: s.fetch, ...quiet }).then((r) => ({ r, n: s.calls.length })); };
  const st = (status: number) => new Response('{}', { status });
  const kind = (x: { r: Awaited<ReturnType<typeof completeWithFallback>> }) => x.r.ok ? 'ok' : x.r.kind;
  assert.equal(kind(await run(st(429), st(404))), 'rate_limit');
  assert.equal(kind(await run(st(401), st(401))), 'auth');
  const large = await run(st(413), ok());
  assert.deepEqual([large.n, large.r.ok || large.r.upstreamStatus], [1, 413]);
  const later = await run(st(429), st(413));
  assert.deepEqual([kind(later), later.r.ok || later.r.upstreamStatus], ['rate_limit', 413]);
});

test('chain: each model gets its own fields; OpenRouter only passes requests to companies that do not keep them; thinking is never shown', async () => {
  const sent = async (over: Partial<LlmConfig>, reply = 'Hi') => {
    const s = scripted(ok(reply));
    const r = await complete(cfg({ maxRetries: 0, ...over }), req, { fetch: s.fetch, ...quiet });
    return { body: s.calls[0].body, text: r.ok ? r.text : r.kind };
  };
  const or = (await sent({ provider: 'openrouter', model: 'z/m:free' })).body;
  assert.deepEqual(or.provider, { data_collection: 'deny', zdr: true });
  assert.equal(or.reasoning.exclude, true);
  const qwen = (await sent({ model: 'qwen/qwen3.8-27b' })).body;
  assert.deepEqual([qwen.reasoning_effort, qwen.reasoning_format, qwen.provider], ['none', 'hidden', undefined]);
  assert.equal((await sent({ model: 'openai/gpt-oss-20b' })).body.reasoning_effort, 'medium');
  assert.equal((await sent({}, '<think>They want 20 sets.</think>\n\nDo 10 sets.')).text, 'Do 10 sets.');
  assert.equal((await sent({}, '<think>They want 20')).text, 'malformed', 'cut off while thinking: no answer');
});

test('deadline: a request-wide deadline caps each call, and a fallback only gets the time that is left', { timeout: 3000 }, async () => {
  // Primary hangs; total budget 400 ms although each provider allows 1000 ms.
  const fb = cfg({ provider: 'openrouter', baseUrl: 'https://fallback.invalid/v1', model: 'm', maxRetries: 0 });
  const { fetch, calls } = scripted('hang', 'hang');
  const t0 = Date.now();
  const r = await completeWithFallback([cfg({ maxRetries: 0 }), fb], { ...req, deadline: t0 + 400 }, { fetch, ...quiet });
  const took = Date.now() - t0;
  assert.equal(r.ok, false);
  assert.equal(calls.length, 2, 'the primary was cut short so the fallback still had time');
  assert.ok(took < 700, `took ${took} ms, budget 400`);
});

test('deadline: no call starts once the deadline has passed', async () => {
  const { fetch, calls } = scripted(ok());
  const r = await complete(cfg(), { ...req, deadline: Date.now() - 1 }, { fetch, ...quiet });
  assert.equal(r.ok || r.kind, 'timeout');
  assert.equal(calls.length, 0);
});

test('AI_DISABLED is a kill switch: any configured provider reads as not configured', () => {
  const env = (extra: Record<string, string>) => (k: string) => ({ LLM_API_KEY: 'k', ...extra } as Record<string, string>)[k];
  assert.equal(configFromEnv(env({})).ok, true);
  for (const v of ['1', 'true', 'YES', ' 1 ']) assert.deepEqual(configFromEnv(env({ AI_DISABLED: v })), { ok: false, reason: 'AI_DISABLED is set' }, v);
  for (const v of ['', '0', 'false']) assert.equal(configFromEnv(env({ AI_DISABLED: v })).ok, true, v);
});

test('a long chat is fitted into the token budget: oldest turns dropped, newest kept, reply cap lowered', async () => {
  const long = { role: 'assistant', content: 'x'.repeat(14000) }; // about 4,000 tokens each
  const turns = [long, { role: 'user', content: 'a' }, long, { role: 'user', content: 'big question '.repeat(100) }];
  const fit = fitRequest({ system: 'S'.repeat(14000), turns, maxTokens: 2400 }, 7600);
  assert.equal(fit.turns.at(-1), turns.at(-1), 'the newest message is always sent');
  assert.ok(fit.turns.length < turns.length);
  assert.ok(fit.maxTokens >= 1200 && fit.maxTokens <= 2400);
  assert.deepEqual(fitRequest({ ...req, maxTokens: 2400 }), { turns: req.turns, maxTokens: 2400 }, 'no budget: unchanged');
  const { fetch, calls } = scripted(ok());
  await complete(cfg({ tokenBudget: 7600 }), { system: 'S'.repeat(20000), turns, maxTokens: 2400 }, { fetch, log: () => {} });
  assert.equal(calls[0].body.reasoning_effort, 'low', 'a tight cap reasons less');
  assert.ok(calls[0].body.max_tokens < 2400);
  assert.equal(configFromEnv(env({ LLM_API_KEY: 'k' })).ok && (configFromEnv(env({ LLM_API_KEY: 'k' })) as any).config.tokenBudget, 7600);
});

test('a cut-off reply ends at its last whole line or sentence, and the cut is logged', async () => {
  for (const [cut, whole] of [
    ['Eat dal. Then have 1.5 cups of', 'Eat dal.'],
    ['Eat dal.\n\n**Next step**: Log meals so the app can track the 172', 'Eat dal.'],
    ['Eat dal.\n\n## Why\n- ', 'Eat dal.'],
    ['Eat dal.\nUse pulses, e.g. chana', 'Eat dal.'],
    ['Steps:\n1. Soak.\n2. Cook.\n3. Ser', 'Steps:\n1. Soak.\n2. Cook.'],
    ['Logged below.\nMEAL: lunch A001 8', 'Logged below.'],
    ['| Food | P |\n|---|---|\n| Dal | 9 |\n| Milk | 8', '| Food | P |\n|---|---|\n| Dal | 9 |'],
    ['Eat dal.\n\n| Food | P |\n|---|---|\n| Da', 'Eat dal.'],
    ['**Eat dal. Then', '**Eat dal.**'],
    ['one unfinished thought', 'one unfinished thought'],
    ['Eat dal.\n\n**Why it works**', 'Eat dal.'],
    ['Eat dal.\n\n**Eat slowly.**', 'Eat dal.\n\n**Eat slowly.**'],
  ]) assert.equal(endCleanly(cut), whole, cut);
  const lines: string[] = [];
  const reply = (finish_reason: string) => scripted(Response.json({ choices: [{ message: { content: 'Eat dal. Then ha' }, finish_reason }] })).fetch;
  const a = await complete(cfg(), req, { fetch: reply('length'), log: (l) => lines.push(l) });
  assert.equal(a.ok && a.text, 'Eat dal.');
  assert.match(lines.join(), /"cutOff":true/);
  const b = await complete(cfg(), req, { fetch: reply('stop'), log: () => {} });
  assert.equal(b.ok && b.text, 'Eat dal. Then ha', 'a finished reply is never changed');
});
