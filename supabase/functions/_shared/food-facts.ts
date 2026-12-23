// Food figures in Levlofit AI's replies, checked in code against the app's own food data (public.foods) and the plan's
// soya chunk limit. Live test 2026-12-23: the coach planned 100 g of dry soya chunks a day beside a 50 g limit and gave
// 250 ml of milk 3.2 g of protein. Pure functions, no I/O; what cannot be read for certain is left as the model wrote it.
import { restrictedMentions } from './coach-context.ts';
import { cellsOf, fixTotals, NUTRIENT, NUMBER, valueOf } from './red-flags.ts';

type Macro = 'kcal' | 'protein_g' | 'carb_g' | 'fat_g' | 'fiber_g';
/** One row of public.foods, values per 100 g. */
export type FoodRow = { code: string } & Partial<Record<Macro, number | string | null>>;

const SOYA = 'FDC174275';
// Dal as the app serves it: a 150 ml bowl is 30 g dry (app/lib/diet_plan.dart _servings). The boiled rows are drained
// lentils, about twice as thick, so they are never used for "dal".
const DAL = 30 / 150;
type Food = {
  name: string; code: string; re: RegExp; not?: RegExp;
  state?: 'dry' | 'cooked'; // counts only when the text says so
  share?: number; // grams of the row in one gram (or ml) as served
  piece?: number; // grams of the row in one piece
  bowl?: number; // grams of the row in one bowl, as the app serves it
  ml?: true;
  show?: string; // the portion sent to the model
  grams?: number; // and the grams of the row in it
};
// Dishes and look-alikes whose protein is not the plain food's.
const DISH = /\b(curry|masala|gravy|parathas?|sandwich|wraps?|rolls?|soup|bhurji|pulao|biryani|khichdi|chillas?|cheelas?|dosas?|idlis?|kheer|flour|powder|butter|cakes?|chikki|laddoos?|bars?|shakes?|smoothies?|sprout\w*|roasted chana|snack mix)\b/i;
const dal = (name: string, code: string, re: RegExp): Food[] => [
  { name: `${name} dal, dry`, code, re, state: 'dry' },
  { name: `${name} dal`, code, re, state: 'cooked', share: DAL, ml: true, bowl: 30, not: /\b(boiled|drained)\b/i },
];
const FOODS: Food[] = [
  { name: 'milk', code: 'FDC171265', re: /\bmilk\b/i, not: /\b(soya?|almond|oats?|coconut|rice|cashew|peanut|plant|butter|buffalo|condensed|evaporated|protein|chocolate)[\s-]+milk\b/i, ml: true, show: '250 ml', grams: 250 },
  { name: 'curd', code: 'FDC171284', re: /\b(curd|dahi|yogh?urt)\b/i, not: /\b(hung|greek|strained|thick|skyr|protein|soya?|coconut|rice|flavou?red)\b/i, ml: true, bowl: 100, show: '100 g', grams: 100 },
  { name: 'paneer', code: 'L003', re: /\bpaneer\b/i, not: /\b(low|reduced|skim\w*|light)\b/i, show: '100 g', grams: 100 },
  { name: 'soya chunks', code: SOYA, re: /\bsoya?(?:bean)?[\s-]+(?:chunks?|nuggets?|granules?|mince)\b|\bmeal[\s-]?maker\b/i, show: '50 g dry', grams: 50 },
  ...dal('toor', 'FDC172436', /\b(toor|tur|arhar)\b/i),
  ...dal('moong', 'FDC174256', /\bmoong\b/i),
  ...dal('masoor', 'FDC174284', /\bmasoor\b/i),
  // Plain "dal": toor, unless a kind is named.
  { ...dal('any', 'FDC172436', /\bda+l\b/i)[0], not: /\b(chana|urad|toor|tur|arhar|moong|masoor|makhani)\b/i },
  { ...dal('any', 'FDC172436', /\bda+l\b/i)[1], name: 'cooked dal', not: /\b(chana|urad|toor|tur|arhar|moong|masoor|makhani|boiled|drained)\b/i, show: '150 ml bowl', grams: 30 },
  { name: 'boiled chickpeas (chana)', code: 'FDC173757', re: /\b(chickpeas?|chana|chole)\b/i, not: /\bda+l\b|\broasted\b|\bhummus\b/i, state: 'cooked', show: '100 g', grams: 100 },
  { name: 'dry chickpeas', code: 'FDC173756', re: /\b(chickpeas?|chana|chole)\b/i, not: /\bda+l\b|\broasted\b/i, state: 'dry' },
  { name: 'boiled rajma', code: 'FDC175194', re: /\b(rajma|kidney beans?)\b/i, state: 'cooked', show: '100 g', grams: 100 },
  { name: 'dry rajma', code: 'FDC173744', re: /\b(rajma|kidney beans?)\b/i, state: 'dry' },
  { name: 'cooked rice', code: 'FDC168878', re: /\brice\b/i, not: /\b(brown|red|black|fried|curd|lemon|puffed|flaked|flattened|poha)\b/i, state: 'cooked', show: '150 g', grams: 150 },
  { name: 'cooked brown rice', code: 'FDC169704', re: /\bbrown rice\b/i, state: 'cooked' },
  { name: 'raw rice', code: 'FDC169756', re: /\brice\b/i, not: /\b(brown|red|black|puffed|flaked|flattened|poha)\b/i, state: 'dry' },
  { name: 'cooked quinoa', code: 'FDC168917', re: /\bquinoa\b/i, state: 'cooked', show: '150 g', grams: 150 },
  { name: 'egg', code: 'FDC173424', re: /\beggs?\b/i, not: /\b(whites?|yolks?|omelett?e?s?|eggless)\b/i, piece: 50, show: '1 boiled', grams: 50 },
  { name: 'cooked chicken breast', code: 'FDC171477', re: /\bchicken breasts?\b/i, state: 'cooked', show: '100 g', grams: 100 },
  { name: 'raw chicken breast', code: 'FDC171077', re: /\bchicken breasts?\b/i, state: 'dry' },
  { name: 'peanuts', code: 'FDC172430', re: /\b(peanuts?|groundnuts?)\b/i, not: /\b(oil|sauce|chutney|milk)\b/i, show: '30 g', grams: 30 },
  { name: 'almonds', code: 'H001', re: /\b(almonds?|badam)\b/i, not: /\bmilk\b/i, show: '30 g', grams: 30 },
  { name: 'dry oats', code: 'FDC173904', re: /\boats?\b/i, not: /\b(milk|porridge|cooked|overnight)\b/i, show: '40 g', grams: 40 },
  { name: 'roti', code: 'FDC168893', re: /\b(rotis?|chapat(?:h|t)?is?)\b/i, not: /\b(bajra|jowar|ragi|makk[ai]|missi|stuffed|multi\w*)\b/i, piece: 30, show: '1 (30 g flour)', grams: 30 },
];
export const FOOD_CODES = [...new Set(FOODS.map((f) => f.code))];

export type FoodFacts = Map<string, FoodRow>;
export const foodFacts = (rows: FoodRow[] | null | undefined): FoodFacts => new Map((rows ?? []).map((r) => [r.code, r]));
const per100 = (facts: FoodFacts, code: string, m: Macro): number | null => {
  const v = facts.get(code)?.[m];
  return v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v);
};
const tidy = (g: number) => (g >= 5 ? Math.round(g) : Math.round(g * 10) / 10);

/** The figures sent with a food question: a short list of common portions, without foods the person must avoid. */
export function foodFiguresBlock(facts: FoodFacts, terms: string[], soyaCap: number | null): string {
  const list = FOODS.flatMap((f) => {
    const p = per100(facts, f.code, 'protein_g');
    return f.show && f.grams && p !== null && !restrictedMentions(f.name, terms).length ? [`${f.name} ${f.show} ${tidy((p * f.grams) / 100)}`] : [];
  });
  if (!list.length) return '';
  const soya = soyaCap && list.some((l) => l.startsWith('soya')) ? ` Soya chunks: at most ${soyaCap} g dry in the whole day, all meals together.` : '';
  return `FOOD FIGURES (grams of protein, from the app's food data; use these, scaled to the portion): ${list.join('; ')}. For a food not listed say "about" and name no source.${soya}`;
}

// ---- reading one food and its amount -----------------------------------------------------------------------------

const AMOUNT = /(\d+(?:\.\d+)?)\s*(g|gm|grams?|ml)\b/i;
const DRY = /\b(dry|raw|uncooked)\b/i;
const WET = /\b(cooked|boiled|soaked|rehydrated|steamed|grilled|roasted|bowls?|ml)\b/i;

// Sides with next to no protein (the app's data: 1 g or less a serving), so "+ salad" does not hide a wrong meal figure.
const SIDE = /^(salads?|cucumbers?|tomato(es)?|onions?|carrots?|lemon|lime|salt|cinnamon|spices?|herbs?|coriander|pickle|ghee|oil|water|tea|coffee|fruits?|apples?|bananas?|oranges?|papaya|pears?|small|medium|large|fresh|green|black|side|mixed|plain|pinch|cup|glass|bowl|tsp|tbsp|g|ml|a|an|of|or|and|with|in|for|cooking)$/i;
const isSide = (item: string) => {
  const words = item.match(/[a-z]+/gi) ?? [];
  return words.length > 0 && words.every((w) => SIDE.test(w));
};

/** Protein in one item ("250 ml milk", "2 rotis"), or null when the food, the amount or its state is not certain. */
function proteinOf(item: string, facts: FoodFacts, context = '', grams: number | null = null): number | null {
  if (isSide(item)) return 0;
  const amount = AMOUNT.exec(item);
  // The state next to the amount wins ("50 g dry, soaked"), then the item's, then the table header's.
  const near = amount ? item.slice(amount.index + amount[0].length).split(/\d/)[0] : '';
  const state = [near, item, context].map((t) => (DRY.test(t) ? 'dry' : WET.test(t) ? 'cooked' : null)).find(Boolean) ?? null;
  if (DISH.test(item)) return null;
  const hits = FOODS.filter((f) => f.re.test(item) && !f.not?.test(item));
  const names = new Set(hits.map((f) => f.re.source));
  if (names.size !== 1) return null;
  const food = hits.find((f) => !f.state || f.state === state);
  if (!food || (food.code === SOYA && state === 'cooked')) return null; // soaked weight: the dry grams are not known
  const p = per100(facts, food.code, 'protein_g');
  if (p === null) return null;
  let g = grams;
  if (g === null && amount) g = /ml/i.test(amount[2]) && !food.ml ? null : Number(amount[1]);
  if (g === null && !amount && food.piece) {
    const n = /(?:^|[^\d.])(\d{1,2})\s+(?:[a-z-]+\s+){0,3}(?:eggs?|rotis?|chapat)/i.exec(item);
    g = n ? Number(n[1]) * food.piece : null;
  }
  const bowls = g === null && !amount && food.bowl ? /(?:^|[^\d.])(\d)\s+(?:[a-z-]+\s+){0,2}bowls?\b/i.exec(item) : null;
  if (bowls) return (Number(bowls[1]) * food.bowl! * p) / 100;
  return g === null ? null : (g * (food.share ?? 1) * p) / 100;
}

/** Off by more than rounding or kitchen differences explain. */
const wrong = (said: number, real: number) => Math.abs(said - real) > Math.max(1, real * 0.2);

// ---- soya chunks -------------------------------------------------------------------------------------------------

const SOYA_NAME = String.raw`(?:soya?(?:bean)?[\s-]+(?:chunks?|nuggets?|granules?|mince)|meal[\s-]?maker)`;
// "100 g dry soya chunks", or "soya chunks (100 g dry"; never "52 g protein from soya chunks" or "soya chunks, 100 g paneer".
const SOYA_AMOUNT = new RegExp(
  String.raw`(\d+(?:\.\d+)?)(\s*g(?:m|rams?)?(?:[\s(]+(?:of|dry|raw|uncooked|cooked|textured|defatted|plain|weight|[a-z]+ed)\b[),]?){0,3}[\s|]+${SOYA_NAME}\b)` +
  String.raw`|(\b${SOYA_NAME}\b[^\d+;]{0,40}?)(\d+(?:\.\d+)?)(?=\s*g(?:m|rams?)?\b(?!\s+(?!dry|raw|uncooked|cooked|soaked|boiled|dried|per|for|at|in|with|gives?|has|contains?|provides?)[a-z]))`, 'gi');

/** Every dry soya chunk amount in [text]; a soaked or cooked weight is not one. */
function soyaAmounts(text: string): { at: number; len: number; grams: number }[] {
  return [...text.matchAll(SOYA_AMOUNT)].flatMap((m) => {
    const around = m[0] + text.slice(m.index + m[0].length).split(/[+;|]|,\s/)[0];
    if (!DRY.test(around) && /\b(cooked|boiled|soaked|rehydrated)\b/i.test(around)) return [];
    const number = m[1] ?? m[4];
    return [{ at: m.index + (m[1] ? 0 : m[3].length), len: number.length, grams: Number(number) }];
  });
}
/** [text] with each soya amount scaled by [k], down to 5 g steps, and the grams taken out. */
function scaleSoya(text: string, k: number): { text: string; cut: number } {
  let cut = 0;
  for (const a of soyaAmounts(text).reverse()) {
    const g = Math.floor((a.grams * k + 1e-6) / 5) * 5 || Math.floor(a.grams * k);
    cut += a.grams - g;
    text = text.slice(0, a.at) + g + text.slice(a.at + a.len);
  }
  return { text, cut };
}
const soyaSum = (texts: string[]) => texts.flatMap(soyaAmounts).reduce((n, a) => n + a.grams, 0);

// ---- tables ------------------------------------------------------------------------------------------------------

const macroOf = (head: string): Macro | null => {
  const h = head.replace(/[*_]/g, '').trim();
  if (!NUTRIENT.test(h)) return null;
  return /cal|energy/i.test(h) ? 'kcal' : /protein|^p\b/i.test(h) ? 'protein_g' : /carb|^c\b/i.test(h) ? 'carb_g' : /fat|^f\b/i.test(h) ? 'fat_g' : 'fiber_g';
};
const PER100 = /(per|\/)\s*100/i;
const setCell = (cell: string, v: number) => cell.replace(NUMBER, (_m, pre, _n, _d, post) => `${pre}${v.toLocaleString('en-US')}${post}`);
/** Items of a meal cell: split on "+", ";" and commas outside brackets. */
const itemsOf = (cell: string) => cell.split(/\s\+\s|;\s*|,\s+(?![^(]*\))|\s&\s/).filter((s) => s.trim());
const isTotal = (row: string[]) => /^\W*((daily|day|grand|sub)[\s-]*)?totals?\b/i.test(row[0] ?? '');

function checkTable(lines: string[], facts: FoodFacts, cap: number | null): { lines: string[]; cut: boolean; changed: boolean } {
  const head = cellsOf(lines[0]);
  const macros = head.map(macroOf);
  const words = head.map((_, c) => c).filter((c) => macros[c] === null);
  const rows = lines.slice(2).map(cellsOf);
  // In a list of foods the name and the amount may be in different cells, so its rows are read whole.
  const list = /\b(foods?|sources?|items?|ingredients?|options?)\b/i.test(head[0]);
  // Rows of one day share the day's limit: its meals, or foods added up in a total. Other rows have it one by one.
  const oneDay = /\b(meals?|time|when)\b/i.test(head[0]) || rows.some(isTotal);
  const body = rows.filter((r) => !isTotal(r));
  const joined = (r: string[]) => words.map((c) => r[c] ?? '').join(' | ');
  // "Meal | Food | Amount": one food and its amount in two cells are read together; several foods are not matched up.
  const amountAt = words.find((c) => c > 0 && /\b(amounts?|quantity|qty|portions?|servings?|weight|grams?)\b/i.test(head[c]) && !/\b(foods?|meals?|dish(es)?|items?)\b/i.test(head[c]));
  const foodAt = words.find((c) => c > 0 && c !== amountAt);
  const whole = (r: string[]) => list || (amountAt !== undefined && foodAt !== undefined && itemsOf(r[foodAt] ?? '').length === 1);
  const texts = (r: string[]) => (whole(r) ? [joined(r)] : words.map((c) => r[c] ?? ''));
  const daySum = oneDay ? soyaSum(body.flatMap(texts)) : 0;
  let cutAny = false, changed = false;
  const out = rows.map((row, n) => {
    if (isTotal(row)) return lines[n + 2];
    const r = [...row];
    const sum = oneDay ? daySum : soyaSum(texts(r));
    let cut = 0;
    if (cap && sum > cap) {
      if (!whole(row)) {
        for (const c of words) {
          const s = scaleSoya(r[c] ?? '', cap / sum);
          if (s.cut) (r[c] = s.text, cut += s.cut);
        }
      } else {
        const s = scaleSoya(joined(r), cap / sum);
        if (s.cut) s.text.split(' | ').forEach((t, i) => (r[words[i]] = t));
        cut = s.cut;
      }
    }
    if (cut) {
      cutAny = true;
      macros.forEach((m, c) => {
        const said = valueOf(r[c] ?? ''), p = m && per100(facts, SOYA, m);
        if (m && said !== null && p !== null && !PER100.test(head[c])) r[c] = setCell(r[c], Math.max(0, Math.round(said - (cut * p) / 100)));
      });
    }
    const col = macros.indexOf('protein_g');
    const said = col < 0 ? null : valueOf(r[col] ?? '');
    if (said !== null) {
      const items = whole(row) ? [joined(r)] : words.slice(1).flatMap((c) => itemsOf(r[c] ?? ''));
      const values = items.map((i) => proteinOf(i, facts, words.map((c) => head[c]).join(' '), PER100.test(head[col]) ? 100 : null));
      const known = values.reduce<number>((n, v) => n + (v ?? 0), 0);
      // Every item known: the sum. Some known: the row cannot hold less than those.
      const all = known > 0 && values.every((v) => v !== null);
      if (wrong(said, known) && (all || said < known)) r[col] = setCell(r[col], tidy(known));
    }
    if (r.every((c, i) => c === row[i])) return lines[n + 2];
    changed = true;
    return `| ${r.join(' | ')} |`;
  });
  return { lines: [lines[0], lines[1], ...out], cut: cutAny, changed };
}

/** The protein in a table's Total row, or null. */
function totalProtein(table: string[]): number | null {
  const col = cellsOf(table[0]).map(macroOf).indexOf('protein_g');
  const row = table.slice(2).map(cellsOf).find(isTotal);
  return col < 0 || !row ? null : valueOf(row[col] ?? '');
}

// ---- sentences ---------------------------------------------------------------------------------------------------

const PROTEIN_SAID = /(\d+(?:\.\d+)?)(\s*g(?:rams?)?\s+(?:of\s+)?protein\b)|(\bprotein\s*[:=≈~]\s*(?:about\s+)?)(\d+(?:\.\d+)?)(?=\s*g\b)/gi;
const NOT_A_PORTION = /\b(target|goal|limit\w*|max\w*|cap|exceed\w*|over|more than|at most|up to|never|not|don'?t|avoid|instead of|above|too much|less than|under)\b/i;
/** Told back to them: what they ate is a record, not a plan. */
const ATE = /\b(you|you've|you have) (just |already )?(had|ate|eaten|logged)\b/i;
const MEAL_LABEL = /^[\s>*_\-\d.•]*(breakfast|lunch|dinner|supper|snacks?|mid[\s\u2010-\u2014-]?(?:morning|afternoon)|(?:early |late )?(?:morning|afternoon|evening|night)|(?:pre|post)[\s\u2010-\u2014-]?workout|bedtime|before bed)\b/i;

function checkSentence(s: string, facts: FoodFacts): string {
  const said = [...s.matchAll(PROTEIN_SAID)];
  if (said.length > 1) {
    const parts = s.split(/(,\s+(?![^(]*\))|;\s+|\s\+\s|\s+and\s+)/);
    return parts.length > 1 ? parts.map((p) => ([...p.matchAll(PROTEIN_SAID)].length === 1 ? checkSentence(p, facts) : p)).join('') : s;
  }
  if (said.length !== 1 || NOT_A_PORTION.test(s) || /\b(a|per|each|every) (day|meal)\b|\bdaily\b/i.test(s)) return s;
  const rest = s.replace(PROTEIN_SAID, ' ');
  if ([...rest.matchAll(new RegExp(AMOUNT, 'gi'))].length > 1) return s;
  const real = proteinOf(rest, facts);
  const value = Number(said[0][1] ?? said[0][4]);
  return real === null || !wrong(value, real) ? s : s.replace(PROTEIN_SAID, (_m, a, after, before) => (a ? `${tidy(real)}${after}` : `${before}${tidy(real)}`));
}

/** A line with its soya scaled by [k], and its one protein figure brought along. */
function capLine(line: string, k: number, facts: FoodFacts): string {
  const { text, cut } = scaleSoya(line, k);
  const checked = checkSentence(text, facts), p = per100(facts, SOYA, 'protein_g');
  if (!cut || checked !== text || p === null || [...text.matchAll(PROTEIN_SAID)].length !== 1 || proteinOf(text.replace(PROTEIN_SAID, ' '), facts) !== null) return checked;
  const less = (n: string) => String(Math.max(0, Math.round(Number(n) - (cut * p) / 100)));
  return text.replace(PROTEIN_SAID, (_m, a, after, before, b) => (a ? `${less(a)}${after}` : `${before}${less(b)}`));
}

// ---- the whole reply ---------------------------------------------------------------------------------------------

/**
 * A reply with soya chunks inside the plan's daily limit ([soyaCap], g dry) and protein figures from the food data.
 * A day table that changed gets its new day total and the target in one line below it, and the line above it stops
 * promising the old total; the Total row itself is added up by fixTotals afterwards.
 * ponytail: a day's meals share the soya limit in one table or in lines that start with a meal name; a day spread
 * over headings is limited portion by portion.
 */
export function checkFoods(reply: string, facts: FoodFacts, soyaCap: number | null, proteinTarget: number | null): string {
  const lines = reply.split('\n');
  const out: string[] = [];
  const meals: number[] = []; // lines of [out] that are one day's meals, written as a list
  const closeDay = () => {
    const sum = soyaSum(meals.map((n) => out[n]));
    if (soyaCap && sum > soyaCap) for (const n of meals) out[n] = capLine(out[n], soyaCap / sum, facts);
    meals.length = 0;
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.includes('|') && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] ?? '') && lines[i + 1].includes('|')) {
      let end = i + 2;
      while (end < lines.length && lines[end].includes('|')) end++;
      const table = lines.slice(i, end);
      const t = checkTable(table, facts, soyaCap);
      const before = totalProtein(table), after = totalProtein(fixTotals(t.lines.join('\n')).split('\n'));
      const moved = t.changed && before !== null && after !== null && before !== after;
      if (moved) {
        // The nearest line above, when it promises about the old total ("Sample day to hit ~170 g protein").
        let up = out.length - 1;
        while (up >= 0 && !out[up].trim()) up--;
        if (up >= 0 && !/\b(target|need|should|aim)\b/i.test(out[up])) {
          out[up] = out[up].replace(/(\d+)(?=\s*g\b)/g, (n) => (Math.abs(Number(n) - before) <= before * 0.05 ? String(after) : n));
        }
      }
      out.push(...t.lines);
      const limit = t.cut && !out.some((x) => x.startsWith('Soya chunks are kept')) ? `Soya chunks are kept to your plan's limit of ${soyaCap} g dry a day. ` : '';
      const day = moved ? `This day comes to about ${after} g of protein${proteinTarget ? `; your plan's target is ${proteinTarget} g` : ''}.` : '';
      if (limit || day) out.push('', `${limit}${day}`.trim());
      i = end - 1;
      continue;
    }
    if (/^\s*#|^\W*day \d/i.test(l)) closeDay();
    // One portion over the limit is cut where it stands; a sentence about the limit itself is left alone.
    const text = l.split(/(?<=[.!?])(?<!\b(?:approx|e\.g|i\.e)\.)(?=\s)/i).map((s) => {
      const sum = soyaSum([s]);
      return soyaCap && sum > soyaCap && !NOT_A_PORTION.test(s) && !PER100.test(s) && !ATE.test(s) ? capLine(s, soyaCap / sum, facts) : checkSentence(s, facts);
    }).join('');
    out.push(text);
    if (MEAL_LABEL.test(l)) meals.push(out.length - 1);
  }
  closeDay();
  return out.join('\n');
}
