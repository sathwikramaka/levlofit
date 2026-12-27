// Model provider adapter for Levlofit AI. One OpenAI-compatible chat call with a total time budget, one bounded
// retry on rate limits and provider errors, a small error taxonomy, and logs that never include content.
// Switching provider is configuration only (LLM_PROVIDER, LLM_MODEL, LLM_BASE_URL); no handler code changes. When one
// model's free limit runs out the next one in chainFromEnv answers; every safety check runs on the reply whoever wrote it.
// Pure TypeScript with injected fetch/env, so node tests run it without Deno or a network.

export type Turn = { role: string; content: string };
export type LlmErrorKind = 'config' | 'timeout' | 'rate_limit' | 'auth' | 'bad_request' | 'upstream' | 'malformed' | 'network';
export type LlmUsage = { promptTokens: number | null; completionTokens: number | null };
export type LlmResult =
  | { ok: true; text: string; usage: LlmUsage; attempts: number; provider: string; model: string }
  | { ok: false; kind: LlmErrorKind; upstreamStatus: number | null; attempts: number };

export type LlmConfig = { provider: string; baseUrl: string; model: string; apiKey: string; timeoutMs: number; maxRetries: number; tokenBudget?: number };

/**
 * Known providers. Only Groq has a default model: it is the one the app has been run with. For the others the owner
 * must set LLM_MODEL, because model ids change often and are not verified here. Base URLs are the providers'
 * OpenAI-compatible endpoints; check each provider's current docs and data terms before pointing real users at it.
 */
export const PRESETS: Record<string, { baseUrl: string; model: string | null }> = {
  // Groq lists its free limits per model (100 requests and 200,000 tokens a day each, read 2026-12-23), so the same key
  // goes on with the next one. Qwen last: it is a preview model and the body check needs its allowance.
  groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: null },
  // Backup (read 2026-12-24): 10,000 neurons a day free, about 35 coach answers; keeps nothing, trains on nothing. Zero
  // spend holds only while the account is on Workers Free: Workers Paid bills what goes over, and code cannot see that.
  cloudflare: { baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1', model: '@cf/openai/gpt-oss-120b' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: null },
  // Local models on the developer's machine (evaluation only; nothing leaves the laptop). Any key value works.
  ollama: { baseUrl: 'http://127.0.0.1:11434/v1', model: null },
};

const DEFAULT_TIMEOUT_MS = 25000;
const MIN_RETRY_BUDGET_MS = 50; // a retry needs at least this much of the time budget left

/** The models of a comma-separated LLM_MODEL, in the order they are tried. */
const modelList = (v: string) => v.split(',').map((m) => m.trim()).filter(Boolean);

/** The models set for [provider]. The preset's spares only at its own endpoint: another one may not serve them. */
function modelsFromEnv(get: (k: string) => string | undefined, provider: string): string[] {
  const set = modelList(get('LLM_MODEL') ?? '');
  if (set.length) return set;
  const preset = modelList(PRESETS[provider]?.model ?? '');
  return get('LLM_BASE_URL') ? preset.slice(0, 1) : preset;
}

/** Reads the provider settings, with the first model. Unknown provider, missing key or missing model is a config error, never a guess. */
export function configFromEnv(get: (k: string) => string | undefined): { ok: true; config: LlmConfig } | { ok: false; reason: string } {
  // Emergency kill switch: `supabase secrets set AI_DISABLED=1` stops every model call (coach chat, assessment, body
  // check) without a code change or redeploy; the functions answer 503 as when AI is not configured.
  if (/^(1|true|yes)$/i.test((get('AI_DISABLED') ?? '').trim())) return { ok: false, reason: 'AI_DISABLED is set' };
  const provider = (get('LLM_PROVIDER') ?? 'groq').trim().toLowerCase();
  const preset = PRESETS[provider];
  if (!preset) return { ok: false, reason: `unknown LLM_PROVIDER "${provider}"` };
  const apiKey = get('LLM_API_KEY') ?? (provider === 'groq' ? get('GROQ_API_KEY') : undefined);
  if (!apiKey) return { ok: false, reason: 'missing LLM_API_KEY' };
  const models = modelsFromEnv(get, provider);
  const model = models[0];
  if (!model) return { ok: false, reason: `LLM_MODEL is required for provider "${provider}"` };
  // Zero spend (owner rule): OpenRouter bills any model whose id does not end in ":free".
  if (provider === 'openrouter' && !models.every((m) => m.endsWith(':free'))) return { ok: false, reason: 'LLM_MODEL for openrouter may only name ":free" models' };
  // The owner saved it with a piece of its web address around it (2026-12-24): the one 32-character number in it counts.
  const ids = [...new Set((get('LLM_ACCOUNT_ID') ?? '').match(/(?<![0-9a-z])[0-9a-f]{32}(?![0-9a-z])/gi) ?? [])], account = ids.length === 1 ? ids[0] : '';
  if (provider === 'cloudflare' && !get('LLM_BASE_URL') && !account) return { ok: false, reason: 'missing LLM_ACCOUNT_ID' };
  const baseUrl = (get('LLM_BASE_URL') ?? preset.baseUrl).replace('{account}', account).replace(/\/+$/, '');
  const t = Number(get('LLM_TIMEOUT_MS') ?? DEFAULT_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(t) ? Math.min(Math.max(t, 100), 60000) : DEFAULT_TIMEOUT_MS;
  const r = Number(get('LLM_MAX_RETRIES') ?? 1);
  const maxRetries = Number.isInteger(r) ? Math.min(Math.max(r, 0), 2) : 1;
  // Tokens one request may ask for (prompt plus reply cap). Groq's free plan refuses any request over 8,000 tokens a
  // minute outright, so a long question with a long history failed as "busy". LLM_TOKEN_BUDGET overrides it; 0 = none.
  // Cloudflare counts tokens against its free day: the same size, so it lasts.
  const tb = Number(get('LLM_TOKEN_BUDGET') ?? (provider === 'groq' || provider === 'cloudflare' ? 7600 : 0));
  const tokenBudget = Number.isFinite(tb) && tb > 0 ? tb : undefined;
  return { ok: true, config: { provider, baseUrl, model, apiKey, timeoutMs, maxRetries, ...(tokenBudget ? { tokenBudget } : {}) } };
}

/**
 * Whether the owner has approved sending real user data to [provider]: LLM_DATA_APPROVED must name it (after
 * reviewing that provider's data terms). Unset, a yes-flag or another provider's name means no. When [baseUrl] is not
 * the provider's documented endpoint (an LLM_BASE_URL override), the entry must also name the host:
 * "groq@proxy.example.com", so an override can never send data somewhere nobody approved. The offline and live
 * evaluations use synthetic personas only.
 */
export function dataUseApproved(get: (k: string) => string | undefined, provider: string, baseUrl?: string): boolean {
  const approved = (get('LLM_DATA_APPROVED') ?? '').split(',').map((p) => p.trim().toLowerCase());
  const preset = PRESETS[provider]?.baseUrl;
  const host = (u: string) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
  if (!baseUrl || (preset && host(baseUrl) === host(preset))) return approved.includes(provider);
  return host(baseUrl) !== '' && approved.includes(`${provider}@${host(baseUrl)}`);
}

/** Backup providers, in the order they are asked: LLM_FALLBACK_PROVIDER, then LLM_FALLBACK2_PROVIDER. */
const BACKUPS = ['LLM_FALLBACK_', 'LLM_FALLBACK2_'];
/** The settings of a backup provider under the primary's names. */
const fallbackEnv = (get: (k: string) => string | undefined, prefix: string) => (k: string) =>
  k === 'LLM_TIMEOUT_MS' || k === 'LLM_MAX_RETRIES' ? get(k) : k === 'GROQ_API_KEY' ? undefined : get(k.replace(/^LLM_/, prefix));

/**
 * An optional backup provider, read from the same settings with its prefix (LLM_FALLBACK_PROVIDER, LLM_FALLBACK_API_KEY,
 * LLM_FALLBACK_MODEL, LLM_FALLBACK_ACCOUNT_ID, LLM_FALLBACK_BASE_URL). Null when it is not set. It never
 * borrows the primary key, and it must be named in LLM_DATA_APPROVED like the primary.
 */
function fallbackFromEnv(get: (k: string) => string | undefined, prefix: string): { ok: true; config: LlmConfig } | { ok: false; reason: string } | null {
  if (!get(`${prefix}PROVIDER`)) return null;
  const fb = configFromEnv(fallbackEnv(get, prefix));
  if (!fb.ok) return { ok: false, reason: `fallback: ${fb.reason.replace('LLM_', prefix)}` };
  if (!dataUseApproved(get, fb.config.provider, fb.config.baseUrl)) return { ok: false, reason: `fallback: data use not approved for "${fb.config.provider}"` };
  return fb;
}

/**
 * Every model a request may use, in order: the primary provider's models, then those of the backups. Not ok when the
 * primary is not configured or not approved for user data; a backup without key or approval is left out and
 * named in [skipped].
 */
export function chainFromEnv(get: (k: string) => string | undefined): { ok: true; chain: LlmConfig[]; skipped: string | null } | { ok: false; reason: string } {
  const main = configFromEnv(get);
  if (!main.ok) return main;
  const { config } = main;
  // Profile, plan and chat history go to the provider: never before the owner has approved that provider.
  if (!dataUseApproved(get, config.provider, config.baseUrl)) return { ok: false, reason: 'data use not approved for this provider' };
  const chain = modelsFromEnv(get, config.provider).map((model) => ({ ...config, model }));
  const skipped: string[] = [];
  for (const prefix of BACKUPS) {
    const fb = fallbackFromEnv(get, prefix);
    if (fb?.ok) chain.push(...modelsFromEnv(fallbackEnv(get, prefix), fb.config.provider).map((model) => ({ ...fb.config, model })));
    else if (fb) skipped.push(fb.reason);
  }
  return { ok: true, chain, skipped: skipped.join('; ') || null };
}

/** Maps an HTTP status to an error kind. Only rate limits and provider-side errors are worth retrying. */
export function kindForStatus(status: number): LlmErrorKind {
  if (status === 429) return 'rate_limit';
  if (status === 401 || status === 403) return 'auth';
  if (status >= 500) return 'upstream';
  return 'bad_request';
}
const RETRYABLE = new Set<LlmErrorKind>(['rate_limit', 'upstream', 'network']);

const plainMarks = (s: string) => s.replace(/[\u2010\u2011]/g, '-').replace(/(\d)[\u00a0\u2009\u202f](?=\d{3}\b)/g, '$1,').replace(/[\u00a0\u2009\u202f]/g, ' ');

/**
 * Qwen 3.8 on Groq thinks only when asked: reasoning_effort "none" keeps it in instruct mode, and JSON mode needs
 * reasoning_format "parsed" or "hidden" (raw puts <think> text in the reply and is refused with JSON mode). Hidden
 * returns only the answer. Other models get neither field, since a model without reasoning can refuse them.
 */
export const reasoningOff = (model: string) => (/qwen3\.8/i.test(model) ? { reasoning_effort: 'none', reasoning_format: 'hidden' } : {});

/** Provider-specific request fields, kept here so the handler stays provider-neutral. */
function extraParams(cfg: LlmConfig): Record<string, unknown> {
  // gpt-oss reasons before answering; medium stays quick but careful. Gemini 3 models always reason (it cannot be
  // switched off) and bill it as output, so they get the same level: comparable answers and bounded cost. Only sent to
  // models that accept it.
  // Small local models think by default and can spend the whole token cap on it, leaving no answer: switched off.
  if (cfg.provider === 'ollama') return { reasoning_effort: 'none' };
  // OpenRouter passes requests on to other companies: only to those that neither train on nor keep them.
  if (cfg.provider === 'openrouter') return { provider: { data_collection: 'deny', zdr: true }, reasoning: { effort: 'low', exclude: true } };
  if (/qwen3\.8/i.test(cfg.model)) return reasoningOff(cfg.model);
  return /^(?:@cf\/)?openai\/gpt-oss/.test(cfg.model) || cfg.model.startsWith('gemini-3') ? { reasoning_effort: 'medium' } : {};
}

export type LlmDeps = {
  fetch?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  log?: (line: string, error: boolean) => void;
};

/** A chat request. [deadline] (epoch ms) is a request-wide limit shared by every call the handler makes. */
export type LlmRequest = { system: string; turns: Turn[]; temperature?: number; maxTokens?: number; deadline?: number };

/** Rough token count: 3.5 characters a token. Groq counted about 4.1 on full coach prompts but 2.8 on dense meal and
 * workout sheets (2026-12-23), so it stays on the careful side. A
 * request the provider still finds too large (413) is retried once by coach-chat with its context trimmed. */
/** Text without characters nobody sees: "cur\u200bd" matched no food and no allergy word (live test 2026-12-23). The two
 * joiners stay outside English words, because Hindi letters and emoji need them. */
export const visible = (text: string) => text.replace(/[\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]|(?<=[a-z])[\u200c\u200d]+(?=[a-z])/gi, '');

export const estimateTokens = (text: string) => Math.ceil(text.length / 3.5) + 4;

/** Least reply tokens worth asking for; below this the oldest turns are dropped instead. */
export const MIN_REPLY_TOKENS = 1200;

/**
 * Fits a request into [budget] tokens: drops the oldest turns (never the newest) until the reply can have at least
 * MIN_REPLY_TOKENS, then caps max_tokens to what is left. Without a budget the request is unchanged.
 * ponytail: character-based estimate, a real tokenizer if the margin proves too thin.
 */
export function fitRequest(req: LlmRequest, budget?: number): { turns: Turn[]; maxTokens: number } {
  const want = req.maxTokens ?? 1400;
  if (!budget) return { turns: req.turns, maxTokens: want };
  const turns = [...req.turns];
  const size = () => estimateTokens(req.system) + turns.reduce((n, t) => n + estimateTokens(t.content), 0);
  while (turns.length > 1 && budget - size() < Math.min(want, MIN_REPLY_TOKENS)) turns.shift();
  return { turns, maxTokens: Math.max(Math.min(want, budget - size()), 256) };
}

/**
 * A reply the length limit cut off, ended at its last complete line or sentence: a half table row, sentence, list item
 * or action line goes, and so does a heading or "Next step:" left with nothing under it. Unchanged when nothing whole
 * would be left.
 */
export function endCleanly(text: string): string {
  const lines = text.trimEnd().split('\n');
  const last = lines.pop()!;
  const pipes = (l: string) => l.split('|').length;
  if (/^\s*\|/.test(last)) {
    if (/\|\s*$/.test(last) && lines.length && pipes(last) === pipes(lines[lines.length - 1])) lines.push(last);
  } else {
    // The last sentence end; not a list number ("3."), a decimal or "e.g.".
    const ends = [...last.matchAll(/(?<!^\s*\d+|\b(?:e\.g|i\.e|approx|vs))[.!?][)\]"”'’*_]*(?=\s|$)/gi)];
    const end = ends.at(-1);
    if (end) {
      const kept = last.slice(0, end.index + end[0].length);
      lines.push((kept.match(/\*\*/g)?.length ?? 0) % 2 ? `${kept}**` : kept);
    }
  }
  const dangling = (l: string) => /^\s*(#.*|\*\*[^*]*[^*.!]\*\*|[-*_]{3,}|\|[\s|:-]+\|)?\s*$/.test(l) || /:$/.test(l.replace(/[*_\s]+$/, ''));
  while (lines.length && (dangling(lines[lines.length - 1]) || (/^\s*\|/.test(lines[lines.length - 1]) && !/^\s*\|/.test(lines[lines.length - 2] ?? '')))) lines.pop();
  return lines.join('\n') || text;
}

/** One chat completion within cfg.timeoutMs (and the request deadline) in total, across at most 1 + cfg.maxRetries attempts. */
export async function complete(cfg: LlmConfig, req: LlmRequest, deps: LlmDeps = {}): Promise<LlmResult> {
  const doFetch = deps.fetch ?? fetch;
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const random = deps.random ?? Math.random;
  const log = deps.log ?? ((line: string, error: boolean) => (error ? console.error(line) : console.log(line)));
  const started = now();
  const deadline = Math.min(started + cfg.timeoutMs, req.deadline ?? Infinity);
  if (deadline - started <= MIN_RETRY_BUDGET_MS) {
    log(JSON.stringify({ event: 'llm_error', provider: cfg.provider, model: cfg.model, ms: 0, kind: 'timeout', upstreamStatus: null, attempts: 0, retrying: false }), true);
    return { ok: false, kind: 'timeout', upstreamStatus: null, attempts: 0 };
  }
  const fit = fitRequest(req, cfg.tokenBudget);
  // A tight reply cap gets less reasoning, so the thinking cannot use up the tokens meant for the answer.
  const tight = fit.maxTokens < (req.maxTokens ?? 1400);
  const lowEffort = tight || fit.maxTokens < MIN_REPLY_TOKENS;
  const extra = extraParams(cfg);
  // The model cannot see its cap, so a tight one is said in words (about 5 tokens a word with tables and reasoning).
  const system = tight ? `${req.system}\n\nLENGTH: at most ${Math.floor(fit.maxTokens / 50) * 10} words, tables included. Finish the reply.` : req.system;
  const body = JSON.stringify({
    model: cfg.model,
    temperature: req.temperature ?? 0.7,
    max_tokens: fit.maxTokens,
    ...(lowEffort && 'reasoning_effort' in extra && extra.reasoning_effort !== 'none' ? { ...extra, reasoning_effort: 'low' } : extra),
    messages: [{ role: 'system', content: system }, ...fit.turns],
  });
  if (fit.turns.length < req.turns.length || tight) {
    log(JSON.stringify({ event: 'llm_fit', provider: cfg.provider, dropped: req.turns.length - fit.turns.length, maxTokens: fit.maxTokens }), false);
  }
  const record = (event: string, fields: Record<string, unknown>, error: boolean) =>
    log(JSON.stringify({ event, provider: cfg.provider, model: cfg.model, ms: now() - started, ...fields }), error);

  let attempts = 0;
  for (;;) {
    attempts++;
    const remaining = deadline - now();
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), Math.max(remaining, 0));
    let kind: LlmErrorKind;
    let upstreamStatus: number | null = null;
    let retryAfterMs: number | null = null;
    try {
      const res = await doFetch(`${cfg.baseUrl}/chat/completions`, {
        method: 'POST',
        signal: abort.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` },
        body,
      });
      if (res.ok) {
        // Only the fields read below; anything else in the provider's reply is ignored.
        type Completion = {
          choices?: { message?: { content?: unknown }; finish_reason?: unknown }[];
          usage?: { prompt_tokens?: number | null; completion_tokens?: number | null };
        } | null;
        let out: Completion;
        try {
          out = (await res.json()) as Completion;
        } catch {
          out = null;
        }
        const said: unknown = out?.choices?.[0]?.message?.content;
        // A model that thinks out loud before answering: the thinking is never shown, also when it was cut off.
        const text = typeof said === 'string' ? visible(said).replace(/^\s*<think>[\s\S]*?(?:<\/think>\s*|$)/i, '') : said;
        const usage = { promptTokens: out?.usage?.prompt_tokens ?? null, completionTokens: out?.usage?.completion_tokens ?? null };
        if (typeof text === 'string' && text.trim()) {
          // The live protein answer of 2026-12-23 stopped mid-sentence and was shown like that: nothing read this field.
          const cutOff = out?.choices?.[0]?.finish_reason === 'length';
          record('llm_ok', { attempts, ...usage, ...(cutOff ? { cutOff } : {}) }, false);
          // gpt-oss writes "soy\u2011free" with a hyphen no rule after it knows, and thin spaces before units.
          return { ok: true, text: plainMarks(cutOff ? endCleanly(text) : text), usage, attempts, provider: cfg.provider, model: cfg.model };
        }
        kind = 'malformed';
      } else {
        upstreamStatus = res.status;
        kind = kindForStatus(res.status);
        const ra = Number(res.headers.get('retry-after') ?? NaN); // Number(null) is 0: no header meant no pause
        if (Number.isFinite(ra) && ra >= 0) retryAfterMs = ra * 1000;
      }
    } catch (e) {
      kind = (e as Error).name === 'AbortError' ? 'timeout' : 'network';
    } finally {
      clearTimeout(timer);
    }

    const left = deadline - now();
    // Told to wait longer than fits (a daily limit): asking again would only be refused after a pointless wait.
    const canRetry = RETRYABLE.has(kind) && attempts <= cfg.maxRetries && left > MIN_RETRY_BUDGET_MS && (retryAfterMs ?? 0) <= left / 2;
    record('llm_error', { kind, upstreamStatus, attempts, retrying: canRetry }, true);
    if (!canRetry) return { ok: false, kind, upstreamStatus, attempts };
    // Back off with jitter, honouring Retry-After when given; never past half the time that is left.
    const wait = Math.min(retryAfterMs ?? 250 + random() * 500, left / 2);
    await sleep(wait);
  }
}

/**
 * [complete] with the first model of [chain], then the next ones until one answers, so a spent free limit, an outage or
 * a retired model never stops the chat. A request found too large (413) goes back to the caller, who trims it. When
 * nobody answers, a limit or outage is reported rather than a later model's setup error, because the caller has an
 * answer for those.
 */
export async function completeWithFallback(chain: LlmConfig[], req: LlmRequest, deps: LlmDeps = {}): Promise<LlmResult> {
  const now = deps.now ?? Date.now;
  let busy: LlmResult | null = null;
  for (let i = 0; ; i++) {
    const last = i === chain.length - 1;
    // Only the last model waits and tries again; the others get 60% of the time left, so the next one is never starved.
    const cfg = last ? chain[i] : { ...chain[i], maxRetries: 0 };
    const r = await complete(cfg, last || req.deadline === undefined ? req : { ...req, deadline: now() + (req.deadline - now()) * 0.6 }, deps);
    if (r.ok) return r;
    if (r.upstreamStatus === 413) return busy && !busy.ok ? { ...r, kind: busy.kind } : r;
    if (RETRYABLE.has(r.kind)) busy = r;
    if (last) return busy ?? r;
    (deps.log ?? ((l: string) => console.error(l)))(JSON.stringify({ event: 'llm_fallback', from: cfg.model, kind: r.kind, to: chain[i + 1].model }), true);
  }
}

/** HTTP status the handler returns for a failed call: 504 for a timeout, 503 for misconfiguration, else 502. */
export function statusForFailure(kind: LlmErrorKind): number {
  return kind === 'timeout' ? 504 : kind === 'config' ? 503 : 502;
}
