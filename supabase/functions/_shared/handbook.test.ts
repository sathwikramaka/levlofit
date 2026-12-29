// Run: node --test supabase/functions/_shared/handbook.test.ts
// Grounded Handbook retrieval: passage data, relevance, source references, missing evidence and citation checks.
// Deterministic: a small fixture corpus plus the real generated passages file. No network, no database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  type Corpus, evidenceNote, HANDBOOK, excerpt, handbookBlock, MIN_SCORE, type Passage, retrieve, SYNONYMS, tokens, TOPICS, ukSpelling, validateCitations, handbookOnlyReply,
} from './handbook.ts';

const passage = (id: string, text: string, over: Partial<Passage> = {}): Passage => ({
  id, chapter: id.split(':')[0], chapterTitle: over.chapterTitle ?? 'Fixture', blockType: 'text', text, sources: ['srcA'],
  unknownSources: [], chapterSources: ['srcA'], evidence: 'unreviewed', clinicalReview: false, claimIds: [`${id}:text`], ...over,
});
const FIXTURE: Corpus = {
  sources: { srcA: 'Author A. A made-up source for tests. 2020.' },
  passages: [
    passage('rest:b00', 'Rest two to three minutes between sets of heavy compound lifts.', { chapterTitle: 'Rest between sets' }),
    passage('rest:b01', 'Shorter rest of about ninety seconds works for accessory lifts.', { chapterTitle: 'Rest between sets', evidence: 'checked' }),
    passage('food:b00', 'Paneer and curd are easy protein sources for vegetarians.', { chapterTitle: 'Protein foods' }),
    passage('food:b01', 'Dal, chana and rajma give plant protein for vegetarians.', { chapterTitle: 'Protein foods' }),
    passage('pain:b00', 'Chest pain during exercise means stop and see a doctor.', { chapterTitle: 'Safe to start', clinicalReview: true }),
    passage('label:b00', 'Rest table', { chapterTitle: 'Rest between sets', evidence: 'no_claims' }),
    passage('bad:b00', 'Rest is never needed between sets.', { chapterTitle: 'Rest between sets', evidence: 'disputed' }),
  ],
};
const ids = (hits: { passage: Passage }[]) => hits.map((h) => h.passage.id);

// ---- passage data -------------------------------------------------------------------------------------------------

test('passages file: one entry per Handbook block, stable ids, real citations only', () => {
  assert.ok(HANDBOOK.passages.length > 100);
  const seen = new Set<string>();
  for (const p of HANDBOOK.passages) {
    assert.match(p.id, /^[a-z0-9-]+:b\d{2}$/, p.id);
    assert.ok(!seen.has(p.id), `duplicate ${p.id}`);
    seen.add(p.id);
    assert.ok(p.claimIds.length > 0 && p.claimIds.every((c) => c.startsWith(`${p.id}:`)), `${p.id}: claim ids must share the passage id`);
    for (const k of p.sources) assert.ok(HANDBOOK.sources[k], `${p.id}: source ${k} has no citation`);
    assert.ok(['checked', 'partly_checked', 'unreviewed', 'unsourced', 'editorial', 'disputed', 'no_claims'].includes(p.evidence), p.id);
  }
});

/** Minimal RFC 4180 reader for the register (quoted fields may hold commas, quotes and newlines). */
function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') quoted = false; else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

test('passages file: every claim id is in the evidence register, and each evidence label agrees with the register', () => {
  const register = new Map(readCsv(readFileSync(new URL('../../../data/handbook_book/claims_register.csv', import.meta.url), 'utf8')).map((r) => [r.claim_id, r]));
  for (const p of HANDBOOK.passages) {
    for (const c of p.claimIds) assert.ok(register.has(c), `${c} not in register`);
    const claims = p.claimIds.map((c) => register.get(c)!).filter((r) => r.auto_kind !== 'label');
    const st = claims.map((r) => r.evidence_status);
    if (p.evidence === 'checked') assert.ok(st.length && st.every((s) => s === 'verified'), `${p.id}: checked needs every claim verified`);
    if (p.evidence === 'disputed') assert.ok(st.some((s) => s === 'unsupported' || s === 'contradicted'), p.id);
    if (p.evidence === 'unreviewed') assert.ok(!claims.some((r) => r.supporting_passage), `${p.id}: has a quoted passage but is labelled unreviewed`);
    if (p.evidence === 'partly_checked') assert.ok(claims.some((r) => r.supporting_passage || r.evidence_status === 'restates'), `${p.id}: partly checked without a quoted passage or a checked line it repeats`);
    if (p.evidence === 'editorial') assert.ok(st.every((s) => ['editorial', 'non_claim', 'auto_label'].includes(s)), `${p.id}: editorial needs every claim editorial`);
    if (p.evidence === 'unsourced') assert.ok(st.some((s) => s === 'needs_source' || s === 'needs_better_source') && !st.some((s) => s === 'unreviewed' || s === 'stale'), p.id);
    const pendingClinical = p.claimIds.some((c) => /\bclinical_review\b/.test(register.get(c)!.flags) && !register.get(c)!.review_needs.includes('clinical_done'));
    assert.equal(p.clinicalReview, pendingClinical, `${p.id}: clinical flag`);
  }
});

test('tokens: lower case, stop words dropped, simple plural and -ing stems', () => {
  assert.deepEqual(tokens('How many Sets should I do?'), ['set']);
  assert.deepEqual(tokens('Squatting with sore knees'), ['squatt', 'sore', 'knee']);
  assert.deepEqual(tokens('the and of'), []);
  assert.deepEqual(tokens('2 to 3 minutes'), ['2', '3', 'minute']);
});

// ---- relevance --------------------------------------------------------------------------------------------------

test('relevance (fixture): the best passage comes first; label-only and disputed blocks are never returned', () => {
  const hits = retrieve('How long should I rest between sets?', FIXTURE, { minScore: 0.1 });
  assert.equal(hits[0].passage.chapterTitle, 'Rest between sets');
  assert.ok(!ids(hits).includes('label:b00'));
  assert.ok(!ids(hits).includes('bad:b00'));
});

test('relevance (real Handbook): questions land on the chapter that covers them', () => {
  const top = (q: string) => retrieve(q)[0]?.passage.chapter;
  const found = (q: string) => retrieve(q).map((h) => h.passage.chapter);
  assert.equal(top('How long should I rest between sets?'), 'exercise-science');
  assert.ok(found('How much water should I drink?').includes('hydration'));
  assert.equal(top('How do I get better sleep?'), 'sleep-guide');
  assert.ok(found('how to lose fat').includes('calories-body-composition'));
  assert.equal(top('Does creatine have health risks?'), 'supplements-guide');
  assert.equal(top('Is creatine safe?'), 'supplements-guide');
});

// ---- synonyms, paraphrases and the specific-word rule ----------------------------------------------------------

test('synonyms: "safe" and "dangerous" reach the creatine safety passage, which never says "safe"', () => {
  for (const q of ['Is creatine safe?', 'Is creatine dangerous?', 'Is creatine harmful?']) {
    const first = retrieve(q)[0].passage;
    assert.match(first.text, /creatine/i, q);
  }
});

test('paraphrases: everyday wording lands on the chapter that covers it', () => {
  const top = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(top('How much creatine should I take?'), 'supplements-guide');
  assert.equal(top('How much caffeine should I take?'), 'supplements-guide');
  assert.equal(top('Does exercise help when I feel depressed?'), 'stress-management');
  assert.equal(top('Can I exercise while pregnant?'), 'women');
  for (const q of ['How much creatine should I take?', 'Is creatine safe?']) {
    assert.ok(retrieve(q).every((h) => /creatine/i.test(h.passage.text)), q);
  }
});

test('specific-word rule: a passage with the question\'s rarest word outranks a generic match with a higher score', () => {
  const corpus: Corpus = {
    sources: FIXTURE.sources,
    passages: [
      passage('gen:b00', 'Safe training starts slowly. Safe habits and safe progress keep you safe.', { chapterTitle: 'Safe to start' }),
      passage('gen:b01', 'Warm up first and stay safe.', { chapterTitle: 'Safe to start' }),
      passage('cr:b00', 'Creatine monohydrate at 3 to 5 grams a day.', { chapterTitle: 'Supplements' }),
    ],
  };
  const hits = retrieve('Is creatine safe?', corpus, { minScore: 0.1 });
  assert.equal(hits[0].passage.id, 'cr:b00');
  assert.ok(hits.some((h) => h.passage.id.startsWith('gen:')), 'generic matches still follow');
});

test('synonyms are explicit, point at Handbook words, and only add half weight', () => {
  const vocab = new Set(HANDBOOK.passages.flatMap((p) => [...tokens(p.text), ...tokens(p.chapterTitle)]));
  for (const [word, targets] of Object.entries(SYNONYMS)) {
    for (const t of targets) assert.ok(vocab.has(t), `${word} -> ${t}: not a Handbook word`);
    assert.ok(!targets.includes(word));
  }
  // A synonym alone scores half of the same word typed directly.
  const corpus: Corpus = { sources: FIXTURE.sources, passages: [passage('r:b00', 'Low risk for most adults.'), passage('x:b00', 'Unrelated text here.')] };
  const direct = retrieve('risk', corpus, { minScore: 0 })[0].score;
  const viaSynonym = retrieve('safe', corpus, { minScore: 0 })[0].score;
  assert.ok(Math.abs(viaSynonym - direct / 2) < 0.002, `${viaSynonym} vs ${direct}`);
});

test('unsupported and label-only passages are never returned, even through a synonym', () => {
  const corpus: Corpus = {
    sources: FIXTURE.sources,
    passages: [
      passage('bad:b00', 'Creatine has no risk at any dose.', { evidence: 'disputed' }),
      passage('lab:b00', 'Creatine risk', { evidence: 'no_claims' }),
      passage('ok:b00', 'Creatine at 3 to 5 grams a day has been studied with no adverse health risks found.'),
    ],
  };
  assert.deepEqual(ids(retrieve('Is creatine safe?', corpus, { minScore: 0.1 })), ['ok:b00']);
});

test('clinically flagged passages keep their flag when found through a synonym or paraphrase', () => {
  const hits = retrieve('Does exercise help when I feel depressed?');
  assert.ok(hits.length > 0);
  const depression = hits.filter((h) => /depress/i.test(h.passage.text));
  assert.ok(depression.length > 0 && depression.every((h) => h.passage.clinicalReview), 'depression passages are flagged for clinical review');
  assert.match(handbookBlock(hits), /needs clinical review/);
  const creatine = retrieve('Is creatine safe?')[0].passage;
  assert.equal(creatine.clinicalReview, true);
  assert.equal(creatine.evidence, 'partly_checked', 'retrieval does not change evidence status');
});

test('topics: a body part that hurts ranks the injury chapter first; a word alone does not', () => {
  for (const q of ['Should I do squats if my knee hurts?', 'my lower back hurts when I deadlift', 'my shoulder aches']) {
    assert.equal(retrieve(q)[0].passage.chapter, 'injury-prevention', q);
  }
  assert.ok(!TOPICS.some((t) => t.chapter === 'injury-prevention' && t.match.test('how do i train my back and shoulders?')));
});

test('unrelated questions: still nothing for clearly unrelated text', () => {
  for (const q of ['What is the capital of France?', 'hi', '']) assert.deepEqual(retrieve(q), [], q);
  // Known limit: an off-topic question sharing an everyday word ("night", "list", "match") still pulls a weak passage;
  // the scope rule, not retrieval, handles those.
  assert.ok(retrieve('Is it safe to drive at night?').every((h) => h.passage.chapter !== 'supplements-guide'));
});

test('deterministic: the same question gives the same passages and scores', () => {
  assert.deepEqual(retrieve('How much protein do I need?'), retrieve('How much protein do I need?'));
});

test('exclusions: passages naming a food this person must avoid are not retrieved', () => {
  const all = ids(retrieve('protein for vegetarians', FIXTURE, { minScore: 0.1 }));
  assert.ok(all.includes('food:b00'));
  const safe = ids(retrieve('protein for vegetarians', FIXTURE, { minScore: 0.1, exclude: ['paneer', 'curd'] }));
  assert.ok(!safe.includes('food:b00'));
  assert.ok(safe.includes('food:b01'));
});

// ---- missing evidence -----------------------------------------------------------------------------------------

test('missing evidence: off-topic or empty questions retrieve nothing, and the prompt says the Handbook does not cover it', () => {
  for (const q of ['What is the capital of France?', 'hi', '', '???']) assert.deepEqual(retrieve(q), [], q);
  // Known limit of keyword matching: everyday words still match. "list" (a habits chapter) and "match" pull in
  // unrelated passages for off-topic requests, and a bigger book makes them score higher. They are labelled, and the
  // scope rule, not retrieval, keeps such requests out (see the eval off-topic case).
  for (const q of ['Write me a Python function that sorts a list.', 'Who won the cricket match yesterday?']) {
    assert.ok(retrieve(q).every((h) => h.score < 11), q);
  }
  const block = handbookBlock([]);
  assert.match(block, /none matched this question/);
  assert.match(block, /Do not cite the Handbook/);
  assert.ok(MIN_SCORE > 0);
});

// ---- source references -----------------------------------------------------------------------------------------

test('prompt block: each passage carries its id, chapter, evidence status and cited sources, and says it is not a clinical review', () => {
  const hits = retrieve('How long should I rest between sets?', FIXTURE, { minScore: 0.1 });
  const block = handbookBlock(hits, FIXTURE);
  assert.match(block, /not a clinical review/);
  assert.match(block, /\[H:rest:b00\] Rest between sets\. Evidence: not yet checked against its source\. Sources: srcA: Author A/);
  assert.match(block, /\[H:rest:b01\] Rest between sets\. Evidence: checked against its cited source\./);
  const none = handbookBlock([{ passage: passage('x:b00', 'text', { sources: [] }), score: 5 }], FIXTURE);
  assert.match(none, /Sources: none cited in this block/);
});

test('topics (coach plan item 4): paraphrased rest and running questions rank their chapter first; others are unchanged', () => {
  const top = (q: string) => retrieve(q).map((h) => h.passage.chapter);
  for (const q of [
    'How many minutes should I wait between sets?',
    'How long should I chill between sets?',
    'How long a break between sets?',
    'Should I pause longer between sets?',
    'How long should I chill before my next set of squats?',
    'How long should I rest between sets?',
  ]) assert.equal(top(q)[0], 'exercise-science', q);
  for (const q of ['Does cardio kill muscle growth?', 'Will running ruin my gains?']) assert.equal(top(q)[0], 'combining-training', q);
  // Hybrid training (2026-12-02): order, same day, the research term and the plain name all reach the hybrid chapter.
  for (const q of [
    'Should I run before or after lifting?',
    'Can I lift and run on the same day?',
    'What is hybrid training?',
    'What is the interference effect?',
    'How many hours should I leave between lifting and running?',
    'How do I train for strength and running together?',
  ]) assert.equal(top(q)[0], 'combining-training', q);
  assert.equal(top('Is it safe to run in Delhi pollution?')[0], 'combining-training');
  assert.notEqual(top('Is creatine safe for my kidneys? I weigh 72 kg')[0], 'leg-sessions', 'a body weight is not the subject');
  // The questions an earlier attempt broke: creatine stays in its chapter, an off-topic safety question never lands there.
  for (const q of ['Is creatine safe?', 'How much creatine should I take?']) assert.equal(top(q)[0], 'supplements-guide', q);
  assert.ok(!top('Is it safe to drive at night?').includes('supplements-guide'));
  // A single everyday word is not a topic: both halves are needed.
  assert.ok(!TOPICS.some((t) => t.match.test('should i take a break from training this week?')));
  assert.ok(!TOPICS.some((t) => t.match.test('can i go running tomorrow morning?')));
  assert.ok(!TOPICS.some((t) => t.match.test('how many sets should i do for squats?')));
  assert.ok(!TOPICS.some((t) => t.match.test('how much weight should i lift with a bad knee?')));
  assert.ok(!TOPICS.some((t) => t.match.test('what should i eat before my run?')));
});

test('hybrid training passages: checked ones carry their sources; the Levlofit tips say they are not research', () => {
  const by = (start: string) => HANDBOOK.passages.find((p) => p.chapter === 'combining-training' && p.text.startsWith(start))!;
  // The order question lands on the checked evidence first, not on the example week or a summary.
  const top = retrieve('Should I run before or after lifting?')[0].passage;
  assert.equal(top.evidence, 'partly_checked');
  assert.deepEqual(top.sources, ['eddens2018', 'gao2023', 'murlasits2018']);
  assert.equal(by('Evidence: moderate for lifting before a run or other cardio').id, top.id);
  const hours = by('Evidence: limited for the hours between');
  assert.equal(hours.evidence, 'partly_checked');
  assert.deepEqual(hours.sources, ['blagrove2018', 'carvalho2022', 'robineau2016', 'schumann2022']);
  // The order steps and the example week are Levlofit guidance: editorial, no source claimed, and they say so.
  const steps = by('Order and spacing, in practice');
  const week = by('This is a Levlofit example');
  for (const p of [steps, week]) assert.equal(p.evidence, 'editorial', p.id);
  assert.match(steps.text, /Levlofit rules, drawn from the reviews above/);
  assert.match(week.text, /not a research finding/);
  // The running-versus-cycling disagreement is its own note, so the coach can cite it without the rest.
  assert.deepEqual(by('Evidence: mixed, from three other reviews').sources, ['huiberts2024', 'lundberg2022', 'wilson2012']);
  // The air-quality tip keeps its clinical flag and gives no air-quality number.
  const air = HANDBOOK.passages.find((p) => p.chapter === 'combining-training' && /Dirty air/.test(p.text))!;
  assert.equal(air.clinicalReview, true);
  assert.ok(!/AQI|µg/.test(air.text));
  // Every hybrid passage fits the 700 characters the prompt shows, so no cited evidence is cut off.
  for (const p of HANDBOOK.passages.filter((x) => x.chapter === 'combining-training')) assert.ok(p.text.length <= 700, `${p.id} is ${p.text.length} characters`);
});

test('a long passage is shown where it answers the question, not cut to its first 700 characters', () => {
  const gloss = HANDBOOK.passages.find((p) => p.id === 'glossary:b03')!;
  assert.match(excerpt(gloss.text, 'What does deload mean?'), /Term: Deload; Meaning: [^.]{20,}/);
  assert.doesNotMatch(gloss.text.slice(0, 700), /Term: Deload/);
  const myths = HANDBOOK.passages.find((p) => p.id === 'nutrition-myths:b03')!;
  assert.match(excerpt(myths.text, 'Do I have to eat breakfast to lose weight?'), /breakfast to lose weight\."; Answer: Not supported\./);
  assert.ok(excerpt(gloss.text, 'What does deload mean?').length <= 702);
  assert.equal(excerpt('Short.', 'x'), 'Short.');
  // A supplement's limit is never shown under another supplement's name: the part starts at a row.
  const doses = HANDBOOK.passages.find((p) => p.id === 'supplements-guide:b22')!;
  for (const [ask, row] of [['iron', /Supplement: Iron;[^.]*Upper limit: 45 mg/], ['magnesium', /Supplement: Magnesium;[^.]*Upper limit: 350 mg/], ['vitamin D3', /Supplement: Vitamin D3;[^.]*Upper limit: 4,000 IU/], ['calcium', /Supplement: Calcium;[^.]*Upper limit: 2,500 mg/]] as const) {
    const shown = excerpt(doses.text, `What is the upper limit for ${ask}?`);
    assert.match(shown, row, ask);
    assert.match(shown, /^(?:…Supplement: |Supplement \| )/, ask);
  }
  // Every table in the book: a shown part starts at the top or at a row.
  for (const p of HANDBOOK.passages.filter((x) => x.text.length > 700)) {
    const column = /(?:^|\. )([^.|:]{1,60}?) \| /.exec(p.text)?.[1];
    if (column) for (const w of p.text.split(/\W+/)) { const e = excerpt(p.text, w); assert.ok(!e.startsWith('…') || e.startsWith(`…${column}: `), `${p.id} ${w}: ${e.slice(0, 60)}`); }
  }
  assert.ok(excerpt(gloss.text, '').startsWith(gloss.text.slice(0, 100)), 'no words to look for: the start');
});

test('hybrid topic never crowds out safety: pregnancy, heart and pain questions keep their own chapters first', () => {
  const top = (q: string) => retrieve(q).map((h) => h.passage.chapter);
  const hybrid = TOPICS.filter((t) => t.terms.includes('hybrid')); // the 2026-12-02 topic; the older cardio-and-gains topic is separate
  for (const q of ['Can I lift weights and run while pregnant?', 'Is it safe to lift and run with a heart condition?', 'Can I lift and run with a knee injury?']) {
    assert.notEqual(top(q)[0], 'combining-training', q);
    assert.ok(!hybrid.some((t) => t.match.test(q.toLowerCase())), q);
  }
  // The same words with a gap or an order still reach the hybrid chapter.
  assert.ok(hybrid.some((t) => t.match.test('should i lift before or after my run?')));
  // Guarded even with an order word: a safety word in the question turns the hybrid topic off.
  assert.ok(!hybrid.some((t) => t.match.test('i feel dizzy when i run after lifting, what should i do?')));
});

test('coach plan item 4: every shipped passage the coach can cite has been reviewed (none is "unreviewed")', () => {
  const open = HANDBOOK.passages.filter((p) => p.evidence === 'unreviewed').map((p) => p.id);
  assert.deepEqual(open, [], 'review these in data/handbook_book/claims_register.csv before shipping');
  // A multi-part claim checked against one quote stays partly checked, never "checked".
  const by = (id: string) => HANDBOOK.passages.find((p) => p.id === id)!;
  for (const id of ['exercise-science:b32', 'combining-training:b03']) assert.equal(by(id).evidence, 'partly_checked', id);
});

test('evidence notes never overstate: unreviewed says so, clinical flags stay visible', () => {
  assert.equal(evidenceNote(passage('a:b00', 't')), 'not yet checked against its source');
  assert.equal(evidenceNote(passage('a:b00', 't', { evidence: 'partly_checked' })), 'partly checked against its cited source');
  assert.equal(evidenceNote(passage('a:b00', 't', { clinicalReview: true })), 'not yet checked against its source; needs clinical review');
  assert.equal(evidenceNote(passage('a:b00', 't', { evidence: 'editorial' })), "Levlofit's own guidance, no source claimed");
  assert.equal(evidenceNote(passage('a:b00', 't', { evidence: 'unsourced' })), 'no source cited; general guidance only');
});

// ---- citation validation ---------------------------------------------------------------------------------------

test('citations: a retrieved id becomes a readable reference with its evidence status', () => {
  const hits = retrieve('chest pain while exercising', FIXTURE, { minScore: 0.1 });
  const g = validateCitations('Stop and see a doctor [H:pain:b00].', hits);
  assert.equal(g.text, 'Stop and see a doctor (Handbook: Safe to start, general guidance).');
  assert.deepEqual(g.cited.map((c) => c.id), ['pain:b00']);
  assert.equal(g.cited[0].clinicalReview, true);
  assert.deepEqual(g.invalid, []);
});

test('citations: invented, unretrieved, empty and malformed markers are removed and counted', () => {
  const hits = retrieve('How long should I rest between sets?', FIXTURE, { minScore: 0.1 });
  const g = validateCitations('Rest 2 minutes [H:rest:b00]. Studies agree [H:made-up:b99]. Also [H:food:b01]. [H:] [H: rest:b00 ]', hits);
  assert.deepEqual(g.cited.map((c) => c.id), ['rest:b00'], 'a repeated id is shown once');
  assert.deepEqual(g.invalid, ['made-up:b99', 'food:b01', '']);
  assert.ok(!g.text.includes('[H:'));
  assert.match(g.text, /^Rest 2 minutes \(Handbook: Rest between sets, general guidance\)\. Studies agree\. Also\.$/);
});

test('citations: with nothing retrieved every Handbook citation is invalid; other brackets are left alone', () => {
  const g = validateCitations('Do 3 sets [H:sets-reps-progress:b01] [1] (see notes).', []);
  assert.equal(g.text, 'Do 3 sets [1] (see notes).');
  assert.deepEqual(g.invalid, ['sets-reps-progress:b01']);
  assert.deepEqual(g.cited, []);
});

test('handbook only: quotes prose passages with citations, never a clinical one, and honours the food check', () => {
  const hits = retrieve('how long should I rest between sets', HANDBOOK, { k: 5 });
  assert.ok(hits.length > 0);
  const reply = handbookOnlyReply(hits);
  assert.ok(reply);
  assert.match(reply!, /very busy right now/);
  assert.match(reply!, /\[H:[a-z0-9-]+:b\d+\]/);
  const clinical = { passage: { ...hits[0].passage, clinicalReview: true }, score: 9 };
  assert.equal(handbookOnlyReply([clinical]), null);
  // The first line of a list, "These still work:", says nothing without the list (live, 2026-12-24).
  assert.equal(handbookOnlyReply([{ passage: { ...hits[0].passage, text: 'No time or no skill? These still work:' }, score: 9 }]), null);
  assert.equal(handbookOnlyReply(hits, () => false), null);
  assert.equal(handbookOnlyReply([]), null);
});

test('A to Z round 1: everyday questions reach the chapter that answers them', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(first('How should I train for my first 5 km run?'), 'endurance-training');
  assert.equal(first('What is zone 2 training?'), 'endurance-training');
  assert.equal(first('Do I need linear or undulating periodisation?'), 'periodization');
  assert.equal(first('My bench press has not gone up in two months'), 'plateaus');
  assert.equal(first('How many rest days do I need a week?'), 'recovery');
  assert.equal(first('Should I train differently on my period?'), 'women');
  assert.equal(first('I am a complete beginner, where do I start?'), 'start-here');
  assert.equal(first('How long should I rest between sets?'), 'exercise-science', 'rest between sets keeps its own chapter');
  assert.ok(HANDBOOK.passages.some((p) => p.chapter === 'endurance-training' && p.evidence === 'checked'));
});

test('A to Z round 2: older adults and menopause reach their chapters', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(first('I am 65, how should I train to prevent muscle loss and falls?'), 'strong-for-life');
  assert.equal(first('How much protein do seniors need?'), 'strong-for-life');
  assert.equal(first('How should I train through menopause?'), 'womens-training');
  assert.equal(first('Should I train differently on my period?'), 'women');
});

test('A to Z round 3: splits, power and the muscle toolkit reach their chapters', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(first('Is a bro split bad?'), 'training-splits');
  assert.equal(first('Should I do push pull legs or upper lower?'), 'training-splits');
  assert.equal(first('How do I get more explosive and jump higher?'), 'power-and-speed');
  assert.equal(first('How do I prevent hamstring injuries when sprinting?'), 'power-and-speed');
  assert.equal(first('Do drop sets build more muscle?'), 'muscle-toolkit');
});

test('US spelling: a question in US spelling finds the same chapters as the UK one', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  for (const [us, uk] of [
    ['What is block periodization?', 'What is block periodisation?'],
    ['Which training program should I follow?', 'Which training programme should I follow?'],
    ['How much fiber should I eat?', 'How much fibre should I eat?'],
    ['Does estrogen change how I should train?', 'Does oestrogen change how I should train?'],
  ]) {
    assert.deepEqual(retrieve(us).map((h) => h.passage.id), retrieve(uk).map((h) => h.passage.id), us);
  }
  assert.equal(first('What is block periodization?'), 'periodization');
  assert.equal(ukSpelling('Optimize your anemia center at 5 kilometers'), 'optimise your anaemia centre at 5 kilometres');
  assert.equal(ukSpelling('size citizen prize vigorous'), 'size citizen prize vigorous', 'short -ize words and other z words stay');
  assert.deepEqual(tokens('periodization color'), tokens('periodisation colour'));
});

test('A to Z round 4: conditioning, yoga, Pilates and foam rolling reach their chapters', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(first('What is an AMRAP or EMOM workout?'), 'conditioning');
  assert.equal(first('Is CrossFit bad for beginners?'), 'conditioning');
  assert.equal(first('How do I train for strongman?'), 'conditioning');
  assert.equal(first('Can yoga replace weight training?'), 'yoga-and-pilates');
  assert.equal(first('Is Pilates better than other exercise?'), 'yoga-and-pilates');
  assert.equal(first('Should I foam roll before my workout?'), 'yoga-and-pilates');
  assert.notEqual(first('Does yoga help with depression?'), 'yoga-and-pilates', 'mood questions keep their own handling');
});

test('A to Z round 5: benchmarks and the glossary are reached; the source list is never quoted', () => {
  const first = (q: string) => retrieve(q)[0]?.passage.chapter;
  assert.equal(first('How strong should I be? What is a good squat for my weight?'), 'fitness-benchmarks');
  assert.equal(first('Which fitness tests should I do to check my progress?'), 'fitness-benchmarks');
  assert.equal(first('What does RIR mean?'), 'glossary');
  assert.equal(first('What does TDEE stand for?'), 'glossary');
  assert.equal(first('How many push-ups should I be able to do?'), 'fitness-benchmarks');
  assert.equal(first('What does AMRAP stand for?'), 'conditioning', 'a chapter that explains the term in depth comes before the glossary');
  assert.ok(!HANDBOOK.passages.some((p) => p.chapter === 'sources'), 'the bibliography is not retrieval material');
});

test('food exclusions: "ham" (never offered to anyone) does not drop hamstring or hammer-curl passages', () => {
  const ids = (q: string, exclude: string[]) => retrieve(q, HANDBOOK, { exclude }).map((h) => h.passage.chapter);
  assert.ok(ids('How do I prevent hamstring injuries when sprinting?', ['beef', 'pork', 'ham']).includes('power-and-speed'));
  const soy: Corpus = { ...HANDBOOK, passages: [
    passage('fx:b01', 'Roasted soybeans give protein for vegans.'), passage('fx:b02', 'Hamstring curls and lentils give protein for vegans.'),
  ] };
  const got = retrieve('protein for vegans', soy, { exclude: ['soy', 'ham'], minScore: 0 }).map((h) => h.passage.id);
  assert.deepEqual(got, ['fx:b02'], 'a word starting with a restricted food still rules a passage out; hamstring does not');
});
