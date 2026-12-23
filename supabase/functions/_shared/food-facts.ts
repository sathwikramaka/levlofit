// Food numbers in Levlofit AI's replies are built here, never by the model (owner decision 2026-12-23, after live
// replies with guessed figures, sums and sources). The model names foods and writes the words. This file reads each
// food it wrote, sets the portion, and writes kcal, protein, carbs, fat, totals and the source from the rows of
// public.foods. A food without a checked figure gets none, and the reply says so. Pure functions, no I/O.
import { restrictedMentions, SHEET_MEALS_MAX } from './coach-context.ts';
import { cellsOf, NUTRIENT } from './red-flags.ts';

const MACROS = ['kcal', 'protein_g', 'carb_g', 'fat_g'] as const;
type Macro = (typeof MACROS)[number];
/** One row of public.foods, values per 100 g. */
export type FoodRow = { code: string; source?: string | null } & Partial<Record<Macro, number | string | null>>;
export type FoodFacts = Map<string, FoodRow>;
export const foodFacts = (rows: FoodRow[] | null | undefined): FoodFacts => new Map((rows ?? []).map((r) => [r.code, r]));

// ---- the foods the coach can use -----------------------------------------------------------------------------------

type Food = {
  name: string; // as shown after the amount
  code: string;
  re: RegExp;
  not?: RegExp;
  unit: 'g' | 'ml' | 'pc';
  per: number; // grams of the row in one unit
  portion: number; // the usual serving, in units
  max: number; // the most in one meal
  step: number;
  fit?: 'protein' | 'energy'; // portions the day's fit may change
  state?: 'dry' | 'cooked'; // two entries for one food: the text's state picks, cooked when it says nothing
  many?: string; // plural of a piece
};
const SOYA = 'FDC174275';
// Portions follow the app's own servings (app/lib/diet_plan.dart _servings, _maxPortion). A 150 ml bowl of dal is 30 g
// dry; the USDA boiled rows are drained lentils, about twice as thick, so they are never used for dal.
const g = (name: string, code: string, re: RegExp, portion: number, max: number, step: number, more: Partial<Food> = {}): Food =>
  ({ name, code, re, unit: 'g', per: 1, portion, max, step, ...more });
const pc = (name: string, many: string, code: string, re: RegExp, per: number, portion: number, max: number, more: Partial<Food> = {}): Food =>
  ({ name, many, code, re, unit: 'pc', per, portion, max, step: 1, ...more });
const dal = (kind: string, code: string, re: RegExp, not?: RegExp): Food[] => [
  { name: `cooked ${kind}dal`, code, re, not, unit: 'ml', per: 0.2, portion: 150, max: 300, step: 75, fit: 'protein', state: 'cooked' },
  g(`dry ${kind}dal`, code, re, 30, 60, 15, { not, state: 'dry', fit: 'protein' }),
];
const FOODS: Food[] = [
  { name: 'milk', code: 'FDC171265', re: /\bmilk\b/i, not: /\b(soya?|almond|oats?|coconut|rice|cashew|peanut|plant|butter|buffalo|condensed|evaporated|protein|chocolate|flavou?red)[\s-]+milk\b|\bmilk (solids?|chocolate)\b/i, unit: 'ml', per: 1, portion: 200, max: 300, step: 50, fit: 'protein' },
  g('curd', 'FDC171284', /\b(curd|dahi|yogh?urt)\b/i, 100, 150, 50, { not: /\b(hung|greek|strained|thick|skyr|protein|soya?|coconut|rice|flavou?red)\b/i, fit: 'protein' }),
  g('paneer', 'L003', /\bpaneer\b/i, 100, 150, 25, { not: /\b(low|reduced|skim\w*|light)\b/i, fit: 'protein' }),
  g('dry soya chunks', SOYA, /\bsoya?(?:bean)?[\s-]+(?:chunks?|nuggets?|granules?|mince)\b|\bmeal[\s-]?maker\b/i, 25, 50, 5, { fit: 'protein' }),
  ...dal('toor ', 'FDC172436', /\b(toor|tur|arhar)\b/i),
  ...dal('moong ', 'FDC174256', /\bmoong\b/i),
  ...dal('masoor ', 'FDC174284', /\bmasoor\b/i),
  ...dal('', 'FDC172436', /\bda+l\b|\blentils?\b/i, /\b(chana|urad|makhani)\b/i),
  g('boiled chickpeas (chana)', 'FDC173757', /\b(chickpeas?|chana|chole)\b/i, 100, 200, 25, { not: /\bda+l\b|\broasted\b/i, state: 'cooked', fit: 'protein' }),
  g('dry chickpeas (chana)', 'FDC173756', /\b(chickpeas?|chana|chole)\b/i, 35, 70, 5, { not: /\bda+l\b|\broasted\b/i, state: 'dry', fit: 'protein' }),
  g('boiled rajma (kidney beans)', 'FDC175194', /\b(rajma|kidney beans?)\b/i, 100, 200, 25, { state: 'cooked', fit: 'protein' }),
  g('dry rajma (kidney beans)', 'FDC173744', /\b(rajma|kidney beans?)\b/i, 35, 70, 5, { state: 'dry', fit: 'protein' }),
  g('cooked brown rice', 'FDC169704', /\bbrown rice\b/i, 150, 300, 50, { fit: 'energy' }),
  g('cooked rice', 'FDC168878', /\brice\b/i, 150, 300, 50, { not: /\b(brown|red|black|fried|curd|lemon|puffed|flaked|flattened|poha|flakes)\b/i, state: 'cooked', fit: 'energy' }),
  g('raw rice', 'FDC169756', /\brice\b/i, 50, 100, 10, { not: /\b(brown|red|black|puffed|flaked|flattened|poha|flakes)\b/i, state: 'dry' }),
  g('cooked quinoa', 'FDC168917', /\bquinoa\b/i, 150, 250, 50, { fit: 'energy' }),
  pc('boiled egg', 'boiled eggs', 'FDC173424', /\beggs?\b/i, 50, 2, 4, { not: /\b(whites?|yolks?|omelett?e?s?|omlet|eggless|bhurji)\b/i, fit: 'protein' }),
  g('cooked chicken breast', 'FDC171477', /\bchicken\b/i, 100, 200, 25, { not: /\b(legs?|thighs?|wings?|liver|drumsticks?|keema|mince)\b/i, state: 'cooked', fit: 'protein' }),
  g('raw chicken breast', 'FDC171077', /\bchicken\b/i, 125, 250, 25, { not: /\b(legs?|thighs?|wings?|liver|drumsticks?|keema|mince)\b/i, state: 'dry', fit: 'protein' }),
  g('raw rohu fish', 'S006', /\b(rohu|fish)\b/i, 125, 200, 25, { not: /\b(oil|tuna|salmon|sardines?|mackerel|pomfret|fingers?)\b/i, fit: 'protein' }),
  g('peanuts', 'FDC172430', /\b(peanuts?|groundnuts?)\b/i, 30, 40, 10, { not: /\b(oil|sauce|chutney|milk)\b/i, fit: 'energy' }),
  g('almonds', 'H001', /\b(almonds?|badam)\b/i, 20, 40, 10, { fit: 'energy' }),
  g('cashews', 'H005', /\b(cashews?|kaju)\b/i, 20, 40, 10),
  g('walnuts', 'H021', /\b(walnuts?|akhrot)\b/i, 20, 40, 10),
  g('pistachios', 'H018', /\b(pistachios?|pista)\b/i, 20, 40, 10),
  g('sunflower seeds', 'H020', /\bsunflower seeds?\b/i, 15, 30, 5),
  g('sesame seeds (til)', 'H011', /\b(sesame|til|gingelly)\b/i, 10, 30, 5, { not: /\boil\b/i }),
  g('dry oats', 'FDC173904', /\b(oats?|oatmeal)\b/i, 40, 80, 10, { not: /\b(milk|bran)\b/i, fit: 'energy' }),
  g('muesli', 'FDC169076', /\bmuesli\b/i, 45, 80, 5),
  g('corn flakes', 'FDC174648', /\bcorn[\s-]?flakes\b/i, 30, 60, 10),
  g('dry daliya (broken wheat)', 'FDC170688', /\b(dal[iy]+a|broken wheat)\b/i, 40, 80, 10),
  g('dry rava (semolina)', 'FDC168933', /\b(rava|suji|semolina)\b/i, 50, 80, 10),
  g('dry poha (flattened rice)', 'A011', /\b(poha|flattened rice)\b/i, 50, 80, 10, { fit: 'energy' }),
  g('besan (gram flour)', 'FDC174288', /\b(besan|gram flour)\b/i, 30, 60, 10, { fit: 'protein' }),
  pc('jowar flatbread (40 g flour)', 'jowar flatbreads (40 g flour each)', 'FDC168943', /\bjowar\b/i, 40, 2, 3),
  pc('bajra flatbread (40 g flour)', 'bajra flatbreads (40 g flour each)', 'FDC169702', /\bbajra\b/i, 40, 2, 3),
  pc('ragi flatbread (30 g flour)', 'ragi flatbreads (30 g flour each)', 'A010', /\bragi\b/i, 30, 2, 4),
  pc('roti (30 g flour)', 'rotis (30 g flour each)', 'FDC168893', /\b(rotis?|chapat(?:h|t)?is?|phulkas?)\b/i, 30, 2, 4, { not: /\b(makk[ai]|missi|stuffed|multi\w*)\b/i, fit: 'energy' }),
  g('boiled potato', 'FDC170440', /\b(potato(es)?|aloo)\b/i, 150, 250, 50, { not: /\bsweet\b/i }),
  g('sweet potato', 'F013', /\b(sweet potato(es)?|shakarkandi)\b/i, 150, 250, 50),
  g('green peas', 'D061', /\b(green peas|peas|matar)\b/i, 80, 150, 20),
  g('mushrooms', 'J001', /\bmushrooms?\b/i, 100, 200, 50),
  g('spinach (palak)', 'FDC168462', /\b(spinach|palak)\b/i, 150, 200, 50),
  g('cabbage', 'FDC169975', /\bcabbage\b/i, 150, 200, 50),
  g('cauliflower', 'FDC169986', /\b(cauliflower|gobi|gobhi)\b/i, 150, 200, 50),
  g('okra (bhindi)', 'FDC169260', /\b(okra|bhindi)\b/i, 150, 200, 50),
  g('carrot', 'FDC170393', /\bcarrots?\b/i, 100, 200, 50),
  g('cucumber', 'FDC168409', /\bcucumbers?\b/i, 100, 200, 50),
  g('tomato', 'FDC170457', /\btomato(es)?\b/i, 100, 200, 50, { not: /\b(sauce|ketchup|soup)\b/i }),
  pc('banana', 'bananas', 'FDC173944', /\bbananas?\b/i, 120, 1, 2),
  pc('apple', 'apples', 'FDC171688', /\bapples?\b/i, 150, 1, 2, { not: /\b(custard|wood)\b/i }),
  pc('orange', 'oranges', 'FDC169097', /\boranges?\b/i, 130, 1, 2),
  pc('guava', 'guavas', 'FDC173044', /\bguavas?\b/i, 100, 1, 2),
  g('papaya', 'FDC169926', /\bpapaya\b/i, 120, 250, 30),
  g('mango', 'E036', /\bmango(es)?\b/i, 150, 250, 50),
  g('ripe jackfruit', 'E030', /\bjack ?fruit\b/i, 100, 200, 50, { not: /\bseeds?\b/i }),
  g('dates', 'E017', /\b(dates|khajoor)\b/i, 20, 40, 10),
  g('mustard oil', 'FDC172337', /\bmustard oil\b/i, 5, 15, 5),
  g('cooking oil', 'FDC171025', /\boil\b/i, 5, 15, 5, { not: /\b(mustard|fish|coconut|olive)\b/i }),
  g('ghee', 'T013', /\bghee\b/i, 5, 15, 5),
];
export const FOOD_CODES = [...new Set(FOODS.map((f) => f.code))];

const num = (facts: FoodFacts, code: string, m: Macro): number | null => {
  const v = facts.get(code)?.[m];
  return v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
};
const known = (facts: FoodFacts, f: Food) => MACROS.every((m) => num(facts, f.code, m) !== null);
const tidy = (v: number) => (v >= 5 || v === 0 ? Math.round(v) : Math.round(v * 10) / 10);

type Item = { food: Food; amount: number; prep: string };
const value = (facts: FoodFacts, i: Item, m: Macro) => (i.amount * i.food.per * num(facts, i.food.code, m)!) / 100;
const label = (i: Item) => {
  const { food: f, amount: a } = i;
  const n = String(Math.round(a * 10) / 10);
  return (f.unit === 'pc' ? `${n} ${a > 1 ? f.many : f.name}` : `${n} ${f.unit} ${f.name}`) + (i.prep ? `, ${i.prep}` : '');
};

/** The foods sent with a food question: names for all, and the protein of a usual portion for the protein foods. */
export function foodFiguresBlock(facts: FoodFacts, terms: string[], soyaCap: number | null): string {
  const usable = FOODS.filter((f) => f.state !== 'dry' && !/^cooked \w+ dal$/.test(f.name) && known(facts, f) && !restrictedMentions(f.name, terms).length && !(f.code === SOYA && soyaCap === 0));
  if (!usable.length) return '';
  const main = usable.filter((f) => f.fit);
  const rest = usable.filter((f) => !main.includes(f));
  return `FOOD FIGURES (the app's checked foods; protein of a usual portion): ${main.map((f) => { const i = { food: f, amount: f.portion, prep: '' }; return `${label(i)} ${tidy(value(facts, i, 'protein_g'))} g`; }).join('; ')}.${rest.length ? ` Also checked: ${rest.map((f) => f.name.replace(/ \(.*\)/, '')).join(', ')}.` : ''}${soyaCap && main.some((f) => f.code === SOYA) ? ` Soya chunks: at most ${soyaCap} g dry in the whole day.` : ''}`;
}

// ---- reading what the model wrote ----------------------------------------------------------------------------------

// Foods and dishes made from a listed food whose figures are not the plain food's, and foods the app has no row for.
const UNCHECKED = /\b(tofu|tempeh|seitan|whey|casein|protein (?:powder|shakes?|bars?)|(?:hung|greek|strained|thick)[\s\w()\u2010-\u2014-]{0,12}(?:curd|dahi|yogh?urt)|skyr|(?<!cottage[\s-])cheese|(?:peanut|almond|nut) butter|butter|buttermilk|chaas|lassi|(?:soya?|almond|oat|coconut|rice|cashew) milk|sprout(?:s|ed)(?: \w+)?|hummus|roasted chana|bread|toast|parathas?|naan|pur[iy]s?|dosas?|idlis?|uttapam|upma|chillas?|cheelas?|theplas?|dhokla|khichdi|biryani|pulao|sandwich(?:es)?|wraps?|rolls?|pasta|noodles|pizza|burger|samosas?|pakoras?|kheer|halwa|laddoos?|chikki|granola|smoothies?|shakes?|soup|sambar|kadhi|raita|sattu|makhana|edamame|chia|flax\w*|pumpkin seeds?|(?:milk|protein) powder|rice (?:cakes?|flour)|puffed rice|omelett?e?s?|egg whites?|egg yolks?|mutton|prawns?|tuna|salmon|sardines?|mackerel|avocado|honey|jaggery|sugar)\b/i;
const PREP = /\b(curry|masala|bhurji|tikka|stir[\s\u2010-\u2014-]?fr(?:y|ied)|grilled|roasted|saut[ée]+d|porridge|salad|bhaji|tandoori|steamed|soaked|scrambled)\b/i;
const DRY = /\b(dry|raw|uncooked)\b/i;
const WET = /\b(cooked|boiled|soaked|rehydrated|steamed|grilled|roasted|curry|bowls?|cups?|katoris?|ml)\b/i;
const AMOUNT = /(\d+(?:\.\d+)?)(?:\s*[-\u2010-\u2014]\s*(\d+(?:\.\d+)?))?\s*(kg|g|gm|grams?|ml|litres?|l)\b/i;
const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, half: 0.5, '½': 0.5, '¼': 0.25, '1½': 1.5 };
const N = String.raw`(\d+\s*\/\s*\d+|\d+(?:\.\d+)?½?|½|¼|\b(?:an?|one|two|three|four|half)\b)`;
const count = (s: string): number => {
  const t = s.toLowerCase().replace(/\s/g, '');
  if (t in COUNT) return COUNT[t];
  const f = /^(\d+)\/(\d+)$/.exec(t);
  return f ? Number(f[1]) / Number(f[2]) : t.endsWith('½') ? Number(t.slice(0, -1)) + 0.5 : Number(t);
};
const MEASURE = new RegExp(String.raw`${N}\s+(?:[a-z-]+\s+){0,2}?(bowls?|cups?|katoris?|glass(?:es)?|servings?|portions?|tbsp|tablespoons?|tsp|teaspoons?|handfuls?|scoops?|slices?)\b`, 'i');
const plainText = (s: string) => s.replace(/[*_`]/g, '').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[\u2010\u2011]/g, '-');

/** The checked food in one item, its portion, and whether the text gave the amount; null when there is none. */
function readItem(text: string, facts: FoodFacts, context = ''): (Item & { said: boolean }) | null {
  const t = plainText(text);
  if (UNCHECKED.test(t)) return null;
  const hits = FOODS.filter((f) => !f.not?.test(t)).flatMap((f) => { const m = f.re.exec(t); return m ? [{ f, at: m.index }] : []; });
  if (!hits.length) return null;
  const a = AMOUNT.exec(t);
  const near = a ? t.slice(a.index + a[0].length).split(/\d/)[0] : '';
  const state = [near, t, context].map((s) => (DRY.test(s) ? 'dry' : WET.test(s) ? 'cooked' : null)).find(Boolean) ?? 'cooked';
  const first = Math.min(...hits.map((h) => h.at));
  const same = hits.filter((h) => h.at === first).map((h) => h.f);
  const food = same.find((f) => f.state === state) ?? same.find((f) => !f.state) ?? same[0];
  if (!known(facts, food)) return null;
  let amount: number | null = null;
  // Soaked soya chunks weigh about three times the dry weight the limit is about, so that weight is not used.
  if (a && !(food.code === SOYA && !DRY.test(t) && /\b(cooked|boiled|soaked|rehydrated)\b/i.test(t))) {
    const x = a[2] ? (Number(a[1]) + Number(a[2])) / 2 : Number(a[1]);
    const whole = /^(kg|l|litres?)$/i.test(a[3]) ? x * 1000 : x;
    amount = food.unit === 'pc' ? Math.max(1, Math.round(whole / food.per)) : whole;
  } else if (!a) {
    const m = MEASURE.exec(t);
    if (m && /^(tbsp|table)/i.test(m[2])) amount = /oil|ghee/.test(food.name) ? count(m[1]) * 15 : null;
    else if (m && /^(tsp|tea)/i.test(m[2])) amount = /oil|ghee/.test(food.name) ? count(m[1]) * 5 : null;
    else if (m && !/^(scoop|slice)/i.test(m[2])) amount = food.unit === 'pc' ? null : count(m[1]) * food.portion;
    else if (food.unit === 'pc') {
      const p = new RegExp(String.raw`(?:^|[^\d.])${N}\s*(?:x\s+)?(?:[a-z-]+\s+){0,3}?$`, 'i').exec(t.slice(0, first));
      const after = /^[a-z]+\s*(?:\|\s*|[x×(:-]\s*|\s)(\d{1,2})\b/i.exec(t.slice(first));
      amount = p ? count(p[1]) : after ? Number(after[1]) : null;
    }
  }
  const prep = PREP.exec(t)?.[1]?.toLowerCase() ?? '';
  const said = amount !== null && amount > 0;
  return { food, amount: said ? amount! : food.portion, said, prep: food.name.includes(prep) || /^(soaked|steamed|roasted)$/.test(prep) ? '' : prep };
}

/** Items of a food cell: split on "+", ";", commas, "with", "and" and line breaks outside brackets. */
const itemsOf = (cell: string) =>
  cell.split(/\s*\+\s*|;\s*|,\s+(?![^(]*\))|\s&\s(?![^(]*\))|\s(?:with|and|plus)\s(?![^(]*\))|<br\s*\/?>/i).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s) && !/^(pairs?|paired|serve|served|optional|optionally|topped|top|have|eat|enjoy)$/i.test(s)); // "pair with milk": the verb is not a food
// Next to no protein or energy: not counted, but no reason to leave the day's portions unfitted.
const SIDE = /^(?:[\d.½¼/]+|salads?|green|side|mixed|fresh|small|large|medium|vegetables?|veg|veggies|sabzi|onions?|lemon|lime|salt|cinnamon|spices?|herbs?|coriander|chutney|pickle|water|tea|coffee|green|black|jeera|cumin|haldi|turmeric|pinch|bowl|cup|plate|glass|of|or|a|and|in|g|ml|fruit|seasonal|\W)+$/i;
const TRACE = /^(?:pinch|salt|pepper|spices?|herbs?|water|lemon|lime|coriander|turmeric|haldi|cumin|jeera|cinnamon|tea|of|and|a|or|juice|seasonal|black|\s)+$/i;
const nameOf = (s: string) => plainText(s).replace(/\([^)]*\)?/g, ' ').replace(new RegExp(AMOUNT, 'gi'), ' ').replace(/\b(\d+[\d./]*|½|¼)\s*(tbsp|tsp|cups?|bowls?|slices?|glass(es)?|scoops?|katoris?|pieces?|small|medium|large)?\b/gi, ' ').replace(/[≈~|:.]/g, ' ').replace(/^\s*(of|a|an|cup|bowl|slices?)\s+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();

type Part = { item: Item; said: boolean } | { other: string };
function readCell(cell: string, facts: FoodFacts, context: string): Part[] {
  return itemsOf(cell).map((s) => {
    // "30 g peanuts (or roasted chana)", "apple or pear": the first of them that has figures.
    const options = [s, ...s.split(/\s*\(?\bor\b\s*/i)];
    for (const o of s.match(/\bor\b/i) ? options.slice(1) : options) {
      const r = readItem(o, facts, context);
      if (r) return { item: { food: r.food, amount: r.amount, prep: r.prep }, said: r.said };
    }
    return { other: s };
  });
}

// ---- the day's portions --------------------------------------------------------------------------------------------

const NO_LIMITS = { soyaCap: null, proteinG: null, kcal: null, message: '' };
export type Limits = { soyaCap: number | null; proteinG: number | null; kcal: number | null; message: string };

/** Soya chunks over all [items] within the plan's limit, scaled down in 5 g steps. True when something was cut. */
function capSoya(items: Item[], cap: number | null): boolean {
  const soya = items.filter((i) => i.food.code === SOYA);
  const sum = soya.reduce((n, i) => n + i.amount, 0);
  if (!cap || sum <= cap) return false;
  for (const i of soya) i.amount = Math.max(5, Math.floor((i.amount * cap) / sum / 5 + 1e-6) * 5);
  return true;
}

// Breakfast, lunch and dinner once each: one day. Anything else is a meal, a list or alternatives, never fitted.
const oneDay = (labels: string[]) => [/breakfast/i, /lunch/i, /dinner|supper/i].every((m) => labels.filter((x) => m.test(x)).length === 1);
// What the person says they eat or ate, not "what should I eat".
const EATS = /(?<!\b(?:should|can|could|must|may|do|did|to|if|will|what) )\b(?:i|we)(?:['’]ve|['’]m| have| am| usually| normally| currently| already| just| only| also)*\s+(?:eat|ate|had|eaten|having|eating|drink|drank|take)\b/i;
const namesFood = (x: string) => FOODS.some((f) => f.re.test(x) && !f.not?.test(x)) || UNCHECKED.test(x);
const theirDay = (message: string) => plainText(message).split(/[.?!\n]+/).some((x) => EATS.test(x) && namesFood(x));

// Energy kept free for each food without figures, so raising the others does not go over the day's energy by its amount.
// ponytail: one rough number for every dish; give the food a row in public.foods when it matters.
const UNKNOWN_KCAL = 150;

/**
 * Portions of a day the coach plans: no larger than one meal's, and moved until the day has the plan's protein within its
 * kcal (owner request 2026-12-23). Protein foods already in the day go up, the leanest first; when the energy is used up,
 * grains, nuts and oats come down to make room. [meals]: the items by meal. [unknown]: foods without figures.
 * True when no food was held at an amount the person gave, so a day still short is short because of the limits.
 */
function fitDay(meals: Item[][], facts: FoodFacts, l: Limits, unknown: number): boolean {
  const items = meals.flat();
  const asked = itemsOf(plainText(l.message)).map((x) => readItem(x, facts)).filter((x) => x?.said);
  const free = items.filter((i) => !asked.some((x) => x!.food.code === i.food.code && x!.amount === i.amount));
  for (const i of free) i.amount = Math.min(i.amount, i.food.max);
  if (!l.proteinG || !l.kcal) return false;
  const all = free.length === items.length;
  const sum = (m: Macro) => items.reduce((n, i) => n + value(facts, i, m), 0);
  // As the table shows it: rounded per meal.
  const protein = () => meals.reduce((n, p) => n + Math.round(p.reduce((k, i) => k + value(facts, i, 'protein_g'), 0)), 0);
  const step = (i: Item, m: Macro) => (i.food.step * i.food.per * num(facts, i.food.code, m)!) / 100;
  const lean = (i: Item) => step(i, 'protein_g') / step(i, 'kcal');
  const most = l.kcal * 1.03 - unknown * UNKNOWN_KCAL;
  const fits = (i: Item) => sum('kcal') + step(i, 'kcal') <= most;
  const grams = (of: Item[], code: string) => of.reduce((n, x) => n + (x.food.code === code ? x.amount * x.food.per : 0), 0);
  // One step more of a food: within one meal's portion, twice that over the day, and the plan's soya limit.
  const canGrow = (i: Item) => {
    const { code, step: s, per, max } = i.food, meal = meals.find((p) => p.includes(i))!;
    return grams(meal, code) + s * per <= max * per && grams(items, code) + s * per <= 2 * max * per && !(code === SOYA && grams(items, SOYA) + s > (l.soyaCap ?? 0));
  };
  const canDrop = (i: Item) => i.amount - i.food.step >= i.food.portion / 2;
  const down = () => free.filter((i) => i.food.fit === 'energy' && canDrop(i)).sort((a, b) => lean(a) - lean(b))[0];
  // Over the day's energy: the energy foods come down first, never below half a usual portion.
  for (let n = 0; n < 200 && sum('kcal') > l.kcal * 1.05; n++) {
    const pick = down();
    if (!pick) break;
    pick.amount -= pick.food.step;
  }
  // Still over, with protein to spare: the least lean protein food comes down, the target kept.
  for (let n = 0; n < 200 && sum('kcal') > l.kcal * 1.05; n++) {
    const pick = free.filter((i) => i.food.fit === 'protein' && canDrop(i) && sum('protein_g') - step(i, 'protein_g') >= l.proteinG!).sort((a, b) => lean(a) - lean(b))[0];
    if (!pick) break;
    pick.amount -= pick.food.step;
  }
  let best = protein(), kept = items.map((i) => i.amount);
  for (let n = 0; n < 400 && best < l.proteinG; n++) {
    const up = free.filter((i) => i.food.fit === 'protein' && canGrow(i)).sort((a, b) => lean(b) - lean(a));
    // Every protein food at its limit: grains, nuts and oats add what still fits in the day's energy.
    const pick = up.length ? up.find(fits) : free.filter((i) => i.food.fit === 'energy' && canGrow(i) && fits(i)).sort((a, b) => lean(b) - lean(a))[0], less = down();
    if (pick) pick.amount += pick.food.step;
    else if (up.length && less && lean(less) < lean(up[0])) less.amount -= less.food.step;
    else break;
    if (protein() > best) (best = protein(), kept = items.map((i) => i.amount));
  }
  items.forEach((i, n) => (i.amount = kept[n])); // room made for nothing is given back
  if (unknown) return all; // their energy is not known, so the day is not filled up
  for (let n = 0; n < 200 && sum('kcal') < l.kcal * 0.93; n++) {
    const pick = free.filter((i) => i.food.fit === 'energy' && canGrow(i) && fits(i)).sort((a, b) => a.amount / a.food.portion - b.amount / b.food.portion)[0];
    if (!pick) break;
    pick.amount += pick.food.step;
  }
  return all;
}

// ---- tables --------------------------------------------------------------------------------------------------------

type Row = { label: string; cells: Part[][]; rest: string[] };
type Built = { lines: string[]; used: Food[]; items?: Item[]; planned?: boolean };
const HEAD = ['kcal', 'P (g)', 'C (g)', 'F (g)'];
const join = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;
const isItem = (p: Part): p is { item: Item; said: boolean } => 'item' in p;
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

/** A food table written by code. [isList]: a food a row, no meal names. [total]: the rows belong together and add up. */
function build(rows: Row[], heads: string[], restHeads: string[], isList: boolean, facts: FoodFacts, l: Limits, total: boolean): Built {
  const parts = rows.map((r) => r.cells.flat().filter(isItem).map((p) => p.item));
  const all = parts.flat();
  const others = [...new Set(rows.flatMap((r) => r.cells.flat()).flatMap((p) => (isItem(p) ? [] : [p.other])))];
  const day = !isList && total && oneDay(rows.map((r) => r.label));
  const cut = total ? capSoya(all, l.soyaCap) : parts.map((p) => capSoya(p, l.soyaCap)).some(Boolean);
  const atLimits = day && !theirDay(l.message) && fitDay(parts, facts, l, others.filter((o) => !SIDE.test(plainText(o))).length);
  // Rounded per row, and the total adds up the rounded rows, so what is shown always sums.
  const figures = parts.map((p) => (p.length ? MACROS.map((m) => Math.round(p.reduce((n, i) => n + value(facts, i, m), 0))) : null));
  const text = (p: Part) => (isItem(p) ? label(p.item) : p.other.replace(/\s*\((?:[^)]*\d[^)]*)\)/g, ''));
  const lines = [join([...heads, ...restHeads, ...HEAD]), join([...heads, ...restHeads, ...HEAD].map(() => '---'))];
  rows.forEach((r, n) => lines.push(join([...(isList ? [] : [r.label]), ...r.cells.map((c) => c.map(text).join(' + ')), ...r.rest, ...(figures[n] ?? HEAD.map(() => 'not known'))])));
  const sums = MACROS.map((_, k) => figures.reduce((n, f) => n + (f?.[k] ?? 0), 0));
  const missing = others.map(nameOf).filter((n) => n.length > 1 && !TRACE.test(n));
  if (total && rows.length > 1) lines.push(join([`**Total**`, ...[...heads.slice(1), ...restHeads].map(() => ''), ...sums.map((s) => `**${s.toLocaleString('en-US')}**`)]));
  const notes: string[] = [];
  if (cut) notes.push(`Soya chunks are kept to your plan's limit of ${l.soyaCap} g dry a day.`);
  if (day && l.proteinG && l.kcal) {
    const gap = l.proteinG - sums[1];
    notes.push(`This day has about ${sums[0].toLocaleString('en-US')} kcal and ${sums[1]} g of protein; your plan's targets are ${l.kcal.toLocaleString('en-US')} kcal and ${l.proteinG} g.${gap > 0 ? ` It is about ${gap} g of protein short${atLimits ? ": larger portions of these foods would go over a normal serving or your plan's limits" : ''}.` : ''}`);
  }
  if (missing.length) notes.push(!total ? `I have no checked figures for ${list([...new Set(missing)])}.` : `Not counted, because I have no checked figures for ${missing.length > 1 ? 'them' : 'it'}: ${list([...new Set(missing)])}.`);
  if (notes.length) lines.push('', notes.join(' '));
  return { lines, used: all.map((i) => i.food), items: all };
}

const clean = (h: string) => plainText(h).trim();
const AMOUNT_HEAD = /\b(amounts?|quantity|qty|portions?|servings?|weight|grams?|size)\b/i;
const FOOD_HEAD = /\b(foods?|dish(es)?|items?|ingredients?|sources?|options?|menu|what to eat|examples?|ideas?|breakfast|lunch|dinner|snacks?)\b/i;
const TOTAL_ROW = /^\W*((daily|day|grand|sub|your|plan)[\s-]*)?(totals?|targets?|goals?|remaining|gap)\b/i;

/** A cell without brackets that hold only nutrition figures, "(5g + 6g = ~11g protein)": their grams are no food's amount. */
const noSums = (cell: string) => cell.replace(/\s*\([^()]*\)/g, (b) => {
  const t = plainText(b);
  return hasFigure(t) && !AMOUNT.test(t.replace(FIGURE, ' ').replace(/\d+(?:\.\d+)?\s*g\s*(?=[+=])/gi, ' ')) ? '' : b;
});

/** A model-written table about food, rebuilt from the food data; null when it is not one. */
function rebuildTable(lines: string[], facts: FoodFacts, l: Limits): Built | null {
  const head = cellsOf(lines[0]).map(clean);
  const macro = head.map((h) => NUTRIENT.test(h) && !/\bfoods?\b/i.test(h)); // "Foods (High-Protein Focus)" holds foods
  const hasMacro = macro.some(Boolean);
  // "paneer + rice = ~30 g protein": the row's own figures come from the food data.
  const body = lines.slice(2).map((r) => cellsOf(r).map(noSums).map((c) => (/[a-z]/i.test(c.split('=')[0]) ? c.replace(/\s*=\s*[≈~*\s]*\d[\d,.]*\s*(?:g|k?cal)\b[^+]*$/i, '') : c)));
  const total = body.some((r) => TOTAL_ROW.test(r[0] ?? ''));
  const rows = body.filter((r) => !TOTAL_ROW.test(r[0] ?? '') && r.some(Boolean));
  const words = head.map((_, c) => c).filter((c) => !macro[c]);
  const byMeal = /\b(meals?|time|when)\b/i.test(head[0]) && !/\b(ideas?|options?)\b/i.test(head[0]);
  const isList = !byMeal && FOOD_HEAD.test(head[0]);
  const byDay = /\bdays?\b/i.test(head[0]);
  if (!rows.length || !(byMeal || isList || byDay)) return null;
  const amountAt = words.find((c) => c > 0 && AMOUNT_HEAD.test(head[c]) && !/\b(foods?|meals?|dish(es)?|items?)\b/i.test(head[c]));
  const foodCols = isList ? [0] : words.filter((c) => c > 0 && c !== amountAt && FOOD_HEAD.test(head[c]));
  if (!foodCols.length && words.length > 1 && hasMacro) foodCols.push(words.find((c) => c > 0 && c !== amountAt) ?? words[1]);
  if (!foodCols.length) return null; // "Meal | Protein": a split of the target, not foods
  const restCols = words.filter((c) => !foodCols.includes(c) && c !== amountAt && c !== 0);
  const context = `${head.join(' ')}`;
  const read = (r: string[]): Row => ({
    label: r[0] ?? '',
    cells: foodCols.map((c) => {
      const cell = r[c] ?? '', amount = amountAt === undefined ? '' : r[amountAt] ?? '';
      if (isList) {
        const one = readCell(`${cell.replace(/[+;,]|\band\b/g, ' ')} | ${amount.replace(/[+;,]/g, ' ')}`, facts, context)[0];
        return [one && isItem(one) ? one : { other: cell }];
      }
      // One food and its amount in two cells belong together; several foods against several amounts pair up in order.
      const foods = itemsOf(cell), amounts = amount.split(/\s*\+\s*|,\s+/).filter(Boolean);
      return amount && foods.length === amounts.length ? foods.flatMap((f, k) => readCell(`${amounts[k]} ${f}`, facts, context)) : readCell(cell, facts, context);
    }),
    rest: restCols.map((c) => gate(r[c] ?? '', facts, NOTHING, []).text),
  });
  const parsed = rows.map(read);
  if (!parsed.some((r) => r.cells.flat().some(isItem))) {
    if (!hasMacro || !foodCols.some((c) => FOOD_HEAD.test(head[c]))) return null;
    // Nothing in it has a checked figure: the words stay, the numbers go.
    const soya = rows.flatMap((r) => words.flatMap((c) => [...(r[c] ?? '').matchAll(SOYA_AMOUNT)].map((m) => Number(m[1]))));
    const sum = isList || byDay ? Math.max(0, ...soya) : soya.reduce((n, x) => n + x, 0);
    const share = (x: number) => (l.soyaCap && sum > l.soyaCap ? Math.max(5, Math.floor((x * l.soyaCap) / sum / 5 + 1e-6) * 5) : x);
    const kept = (r: string[]) => join(words.map((c) => (r[c] ?? '').replace(SOYA_AMOUNT, (n) => String(share(Number(n))))));
    return { lines: [kept(head), join(words.map(() => '---')), ...rows.map(kept), '', 'I have no checked figures for these foods, so I have not given any.'], used: [] };
  }
  const heads = isList ? ['Food'] : [head[0], ...foodCols.map((c) => head[c].replace(/\s*\(.*\)/, ''))];
  // Rows add up when the model gave them a total, or they are one day; three dinners to choose from do not.
  const labels = rows.map((r) => r[0] ?? '');
  const choice = [/breakfast/i, /lunch/i, /dinner|supper/i].some((m) => labels.filter((x) => m.test(x)).length > 1) || labels.some((x) => /\b(option|idea|choice)\b/i.test(x));
  return build(parsed, heads, restCols.map((c) => head[c]), isList, facts, l, !byDay && !choice && (total || (!isList && oneDay(labels))));
}

/** The planned meals the app sent, as a table with the app's own figures; null when the sheet has none. */
export function plannedTable(sheet: string | null): string[] | null {
  const out: string[] = [], sums = [0, 0, 0, 0];
  const F = String.raw`: ([\d,]+) kcal, P ([\d.]+) C ([\d.]+) F ([\d.]+)`;
  const meal = new RegExp(`^(\\S.*?)${F}`), item = new RegExp(`^ {2}(.*?)${F}`);
  let row: { name: string; foods: string[]; n: number[] } | null = null;
  const close = () => {
    if (!row) return;
    out.push(join([row.name, row.foods.join(' + ') || '-', ...row.n]));
    row.n.forEach((v, k) => (sums[k] += v));
  };
  for (const line of (sheet ?? '').split('\n')) {
    const i = item.exec(line), m = i ? null : meal.exec(line);
    if (i) row?.foods.push(i[1]);
    if (m) (close(), row = { name: m[1], foods: [], n: m.slice(2, 6).map((x) => Math.round(Number(x.replace(',', '')))) });
  }
  close();
  if (!out.length) return null;
  // A sheet cut at its length limit has lost meals or foods, so it gets no total.
  const whole = /target .* kcal/.test(sheet!) && sheet!.length < SHEET_MEALS_MAX;
  return [join(['Meal', 'Foods', ...HEAD]), join(['---', '---', ...HEAD.map(() => '---')]), ...out, ...(whole ? [join(['**Total**', '', ...sums.map((s) => `**${s.toLocaleString('en-US')}**`)])] : [])];
}

// ---- sentences -----------------------------------------------------------------------------------------------------

const Q = String.raw`[*_]*[≈~+]?\s*(?:about\s+)?(\d{1,3}(?:[, ]\d{3})+|\d+(?:\.\d+)?)(?:\s*[-\u2010-\u2014]\s*(\d[\d,]*(?:\.\d+)?))?`;
const NUTRIENTS = 'protein|carb(?:s|ohydrates?)?|fat|fib(?:re|er)';
const FIGURE = new RegExp(String.raw`${Q}\s*g(?:rams?)?[*_]*\s+(?:more\s+|extra\s+)?(?:of\s+)?[*_]*(?:${NUTRIENTS})\b|\b(?:${NUTRIENTS})[*_]*\s*[:=≈~]\s*${Q}\s*g\b|${Q}\s*k?cal(?:ories)?\b|${Q}\s*g(?=\s+per\s+100\s*g)`, 'gi');
const macroOf = (figure: string): Macro | null => (/cal/i.test(figure) ? 'kcal' : /carb/i.test(figure) ? 'carb_g' : /fat/i.test(figure) ? 'fat_g' : /fib/i.test(figure) ? null : 'protein_g');
const BURNT = /\bburn(?:s|t|ed|ing)?\b|\bexpend\w*\b/i;
const GOAL = /\b(targets?|goals?|aim\w*|need|needs|should|recommend\w*|enough|per kg|a day|per day|daily|each day|per meal|each meal|a meal|limit)\b/i;
const SUMS = /\b(totals?|adds? up|comes? to|gap|short|still need|more protein|left over|remaining|brings? (you|the day)|until you (reach|hit)|to (reach|hit|close) (the|your))\b|→|->/i;
const MEAL_CLAIM = /\b(breakfast|lunch|dinner|snack|meal|dish|plate|bowl|recipe|combination|combo|swap|this|that|it)\b[^.]*\b(gives?|has|have|adds?|loses?|contains?|provides?|packs?|delivers?|is|gets? you)\b/i;
const SOURCE = /\b(IFCT|USDA|FoodData|Food Composition Tables?)\b|\b(values|figures|amounts)\b[^.]{0,40}\b(in|from) (your|the) plan\b/i;
const numbers = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
const hasFigure = (s: string) => new RegExp(FIGURE.source, 'i').test(plainText(s));

/** The person's own numbers: by nutrient (targets, diary, what they wrote), and the lines that tie a number to a food. */
export type Own = { by: Map<string, number[]>; lines: string[] };
const NOTHING: Own = { by: new Map(), lines: [] };
const amountOf = (m: RegExpMatchArray) => Number((m[1] ?? m[3] ?? m[5] ?? m[7]).replace(/[, ]/g, ''));
const nutrientOf = (figure: string) => macroOf(figure) ?? 'fiber';

/** [data]: plan nutrition, diary and progress as sent. [left]: what is left to a target. [sheet], [theirs]: as written. */
export function ownNumbers(data: unknown[], left: { protein: number[]; kcal: number[] }, sheet: string | null, theirs: string): Own {
  const by = new Map<string, number[]>([['protein_g', [...left.protein]], ['kcal', [...left.kcal]]]);
  const add = (k: string, n: number) => by.set(k, [...(by.get(k) ?? []), n]);
  const lines: string[] = [];
  const walk = (v: unknown, kind: string | null) => {
    if (typeof v === 'number') { if (kind) add(kind, v); }
    else if (typeof v === 'string') { lines.push(v); if (kind) for (const n of numbers(v)) add(kind, n); }
    else if (Array.isArray(v)) for (const x of v) walk(x, kind);
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) walk(x, /protein/i.test(k) ? 'protein_g' : /kcal|energy|calorie/i.test(k) ? 'kcal' : /carb/i.test(k) ? 'carb_g' : /fat/i.test(k) ? 'fat_g' : kind);
      if (typeof (v as { name?: unknown }).name === 'string') lines.push(JSON.stringify(v));
    }
  };
  for (const d of data) walk(d, null);
  const texts = [...(sheet ?? '').split('\n'), ...theirs.split(/[.?!\n]+/)];
  lines.push(...texts);
  // The day's target and planned totals (first sheet line), and figures they wrote about no single food.
  for (const x of [texts[0], ...theirs.split(/[.?!\n]+/).filter((y) => !namesFood(y))]) for (const m of plainText(x).matchAll(FIGURE)) add(nutrientOf(m[0]), amountOf(m));
  return { by, lines };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.6;
const MEAL_WORD = /\b(breakfast|lunch|dinner|supper|snack|pre-workout|post-workout)\b/i;
const GIVES = /\b(gives?|giving|has|have|having|with|adds?|adding|contains?|containing|provides?|providing|packs?|delivers?|is|are|gets? you)\b[^.,;:]*$/i;

/** Whether one figure is the person's: beside the same food or meal in their data, or their target or diary number. */
function theirOwn(m: RegExpMatchArray, t: string, own: Own, l: Limits): boolean {
  const n = amountOf(m), bare = t.replace(FIGURE, ' ');
  // The same nutrient on a line about the same food: the sheet's "P 12", or "24 g protein" in their plan or words.
  const inLine = (x: string) => {
    const row = /([\d,]+) kcal, P ([\d.]+) C ([\d.]+) F ([\d.]+)/.exec(x), at = MACROS.indexOf(nutrientOf(m[0]) as Macro);
    return row ? (at < 0 ? [] : [Number(row[at + 1].replace(',', ''))]) : [...plainText(x).matchAll(FIGURE)].filter((y) => nutrientOf(y[0]) === nutrientOf(m[0])).map(amountOf);
  };
  const beside = (re: RegExp) => own.lines.some((x) => re.test(x) && inLine(x).some((v) => near(v, n)));
  // The food the figure belongs to: the last one named before it, else the first after it.
  const named = [...FOODS.filter((f) => !f.not?.test(bare)).map((f) => f.re), UNCHECKED]
    .flatMap((re) => [...t.matchAll(new RegExp(re.source, 'gi'))].map((x) => ({ re: re === UNCHECKED ? new RegExp(`\\b${x[0].replace(/[^\w\s]/g, '.')}`, 'i') : re, at: x.index! })));
  const prior = named.filter((x) => x.at < m.index!), last = prior.length ? Math.max(...prior.map((x) => x.at)) : Math.min(...named.map((x) => x.at));
  const names = named.filter((x) => x.at === last).map((x) => x.re);
  if (names.some(beside)) return true;
  const meal = MEAL_WORD.exec(bare)?.[0];
  if (!names.length && meal && beside(new RegExp(`^\\s*${meal}`, 'i'))) return true;
  const before = t.slice(0, m.index), after = t.slice(m.index! + m[0].length);
  if (names.length && GIVES.test(before) && !GOAL.test(before)) return false; // "100 g tofu, which has 172 g of protein"
  const perMeal = /^[^.,;]{0,20}\b(per|a|each|every) (main )?meal\b/i.test(after) || /\b(per|each|every) (main )?meal\b/i.test(before);
  const mine = [...(own.by.get(nutrientOf(m[0])) ?? []), ...(perMeal && l.proteinG && nutrientOf(m[0]) === 'protein_g' ? [3, 4, 5].map((x) => Math.round(l.proteinG! / x)) : [])];
  return mine.some((v) => near(v, n));
}
/** "Aim for 40 g protein at lunch", "30 g of protein a meal": advice on how much, not a food's figure. */
const isGoal = (m: RegExpMatchArray, t: string) => {
  const before = t.slice(0, m.index), after = t.slice(m.index! + m[0].length);
  return !GIVES.test(before.replace(/.*\b(?:targets?|goals?) (?:is|are)\b/i, '')) && !/\b(more|extra|left|short|gap)\b/i.test(m[0] + after.slice(0, 12)) &&
    (/\b(targets?|goals?|aim\w*|needs?|reach|hit)\b[^,:;(]{0,40}$/i.test(before) || /^\s*(?:at|per|a|each|every|in each) (?:main )?(?:day|meal|breakfast|lunch|dinner|sitting)\b/i.test(after));
};

// Foods in one piece of a sentence. Read piece by piece, because a food can rule out its neighbour: in "milk + oats"
// the oats were not seen, and milk alone was "corrected" to 1.4 g (live test 2026-12-23).
const foodsIn = (x: string) => FOODS.filter((f) => f.state !== 'dry' && f.re.test(x) && !f.not?.test(x));
const ADDS_UP = /\b(gives?|have|provides?|contains?|adds?|packs?|delivers?|suppl(?:y|ies)|gets? you)\b[^.,;:]*$/i;
/** "The milk + oats give 14 g protein": the foods' own sum, from the amounts in the sentence. */
function together(bare: string, before: string, facts: FoodFacts): Item[] | null {
  if (!ADDS_UP.test(before) || /\b(or|than|instead|swap\w*|replac\w*|without|more|extra)\b/i.test(before)) return null;
  const pieces = itemsOf(before).filter((x) => namesFood(x));
  const items = pieces.map((x) => {
    const r = foodsIn(x).length === 1 ? readItem(x, facts) : null;
    return r?.said ? r : null;
  });
  return items.length > 1 && items.every((x) => x !== null) && !UNCHECKED.test(bare) ? items as Item[] : null;
}

const SUM_VERB = /\b(?:gives?|giving|ha(?:s|ve)|provid(?:es?|ing)|contains?|adds?|packs?|delivers?|suppl(?:y|ies)|totals?|makes?|yields?|gets? (?:you|to)|comes? to|bring(?:s|ing)?|is|are)\b|=/gi;
/**
 * A sentence that adds foods up: "Milk + oats (5 g) + soya chunks (13 g) give ~14 g". Under a table it always goes, right
 * or wrong: the table has the numbers (owner decision 2026-12-23). One food at a time ("paneer has 19 g and milk has 6 g")
 * and amounts to cook ("add 100 g paneer") are not sums.
 */
function addsFoods(t: string): boolean {
  const foods = (x: string) => new Set(itemsOf(x).flatMap(foodsIn)).size;
  const each = /\beach\b|\beither\b/i.test(t); // one food at a time
  // "Together they give ~14 g", "these three give 14 g": the foods are the ones above.
  if (/\b(together|combined|all (?:of )?(?:them|these|three|four)|these (?:two|three|four|foods)|they|both)\b[^.\d]{0,40}[≈~]?\d+\s*(?:g|k?cal)\b(?!\s+(?:dry|cooked|boiled|raw))/i.test(t) && !each && !GOAL.test(t) && !foods(t)) return true;
  // The first number is a nutrient or bare grams, not the amount of a food, a goal or a limit.
  const figure = (x: string) => {
    const n = /^[^\d]{0,40}?\d[\d,.]*(?:\s*[-\u2010-\u2014]\s*\d+)?\s*(?:(k?cal)|g)\b/i.exec(x);
    return n !== null && !each && !/\b(reach|hit|within|under|limit|up to|at most|max\w*|aim|target|goal|stay)\b/i.test(n[0]) && (Boolean(n[1]) || !namesFood(x.slice(n[0].length).split(/\s+/).slice(0, 4).join(' '))) && !foods(n[0]);
  };
  let from = 0;
  for (const m of t.matchAll(SUM_VERB)) {
    if (foods(t.slice(from, m.index)) > 1 && figure(t.slice(m.index + m[0].length))) return true;
    from = m.index + m[0].length;
  }
  // "You get 14 g of protein from milk and oats".
  const back = /\d\s*(?:g|k?cal)\b(?: of)?(?: protein| carbs?| fat| energy)?[^.\d]{0,15}\bfrom\b(.*)$/i.exec(t);
  return back !== null && foods(back[1]) > 1 && !GOAL.test(t.slice(0, back.index)) && !/\bor\b/i.test(back[1]);
}

const GIVEN = String.raw`(?:gives?|giving|has|contains?|provides?|providing|packs?|delivers?|suppl(?:y|ies)|offers?|yields?|adds(?: up)?(?: to)?|add up to|totals?|totall?ing|comes? (?:in )?(?:to|at|out)|brings?|gets? you|lands?|hits?|reach(?:es)?|meets?|covers?|makes?|is|are|equals?|will (?:give|be|have|hit|reach|provide)|sums?)`;
const A_MEAL = String.raw`(?:breakfast|lunch|dinner|supper|snacks?|menu|meals?|day|combo|combination|spread|layout|split|total|(?:this|that|the|above|sample|example) plan|the above)`;
const THE_MEAL = String.raw`(?:(?:this|that|these|the|your|whole|full)\s+(?:\w+\s+)?)?${A_MEAL}`;
const MEAL_GIVES = new RegExp(String.raw`(?<!\b(?:per|a|target|goal)\s)\b(${THE_MEAL}|this|that|it|these|they|together)\b(?!['’]s (?:target|goal))([^.]*?)\b(${GIVEN})\b(.*)$`, 'i');
const WANTED = /\b(targets?|goals?|aim\w*|needs?|should|must|try|limit|recommend\w*|burn\w*|deficit|surplus|maintenance)\b/i;
/**
 * A sentence that says what a meal, menu or day gives: "This breakfast supplies roughly 43 g protein". Under a table it
 * goes even when the number is their target, because the table has the real one (owner decision 2026-12-23). A sentence
 * that only states the target ("Your target is 172 g", "Each meal should have 43 g") stays.
 */
function mealGives(t: string): boolean {
  const figure = (x: string) => new RegExp(FIGURE.source, 'i').test(x) || (BARE_GRAMS.test(x) && !/\b(servings?|portions?|weigh\w*|dry|cooked|raw)\b/i.test(t));
  const m = MEAL_GIVES.exec(t);
  if (m && figure(m[4])) {
    const opening = t.slice(0, m.index), before = opening + m[2], pronoun = /^(this|that|it|these|they|together)$/i.test(m[1]);
    const goal = WANTED.test(before) || /^\s*(?:an?|the|your)?\s*(?:daily |protein )*(?:targets?|goals?)\b/i.test(m[4]) && /^(is|are|has)$/i.test(m[3]) || /\b(deficit|surplus|maintenance)\b/i.test(m[4]) || (/^(is|are)$/i.test(m[3]) && pronoun && (WANTED.test(m[4]) || /\b(why|how|best|split|spread|a day|(?:per|each|every) (?:day|meal)|daily)\b/i.test(m[4])));
    // "100 g paneer at lunch has 19 g": one food's figure, checked against the food data.
    // Foods the meal is made of ("this menu with paneer", "with the paneer, this day") do not make it one food's figure.
    // "This mix hits 172 g" is a meal too; only a bare "this gives 19 g from paneer" can be one food's.
    const oneFood = pronoun ? namesFood(before) || (!m[2].trim() && namesFood(m[4]))
      : (namesFood(opening) && !/^\W*(?:with|by|using|thanks|adding|from|between)\b.*,\s*$/i.test(opening)) || (namesFood(m[2]) && !/^\s*(?:with|of|from|\()/i.test(m[2]));
    if (!goal && !oneFood) return true;
  }
  // "This menu (≈172 g protein)", "you get 172 g of protein with this menu", "for a total of 172 g".
  const near = new RegExp(String.raw`\b(?:this|that|the|your|whole|full) (?:whole |full |sample )?${A_MEAL}\s*[(:=≈~–—-]+(.*)$`, 'i').exec(t);
  if (near && figure(near[1]) && !WANTED.test(t)) return true;
  const back = new RegExp(String.raw`\b(?:get|reach|hit|have|total of)\b(.*?)\b(?:with|from|in|across|over) (?:this|that|the|these) (?:\w+ )?${A_MEAL}`, 'i').exec(t);
  return back !== null && figure(`${back[1]} with`) && !/\b(aim|need|should|must|try|to)\b/i.test(t.slice(0, back.index));
}

/** One sentence (or cell) with its food figures confirmed, corrected or taken out. Null text: the sentence goes. */
function gate(s: string, facts: FoodFacts, own: Own, used: Food[], missing: string[] = [], l: Limits = NO_LIMITS): { text: string; gone: boolean } {
  const t = plainText(s);
  const said = [...t.matchAll(FIGURE)];
  const written = /\d\s*g?\s*\+\s*\d[^=]*=\s*[≈~]?\d+\s*(g|k?cal)\b/.test(t);
  if ((!said.length && !written) || /\[(H|R|W)\d*:?|(per|\/|a)\s*(kg|kilo)/i.test(t)) return { text: s, gone: false };
  // Energy burnt in training is not a food's: "You burned about 350 kcal in that run, so eat a banana (100 kcal)".
  if (BURNT.test(t) && said.length) {
    const parts = s.split(/(,\s+(?:so|and|then)?\s*|;\s+|\s+so\s+)/);
    if (parts.length < 2) { if (said.every((m) => macroOf(m[0]) === 'kcal')) return { text: s, gone: false }; }
    else {
      const done = parts.map((p) => (BURNT.test(p) ? { text: p, gone: false } : gate(p, facts, own, used, missing, l)));
      if (done.every((d) => !d.gone)) return { text: done.map((d) => d.text).join(''), gone: false };
    }
  }
  const bare = t.replace(FIGURE, ' ');
  // A sum written out ("28 + 4 = 32 g") is the model's, unless its result is theirs.
  if (written && !(said.length && said.every((m) => theirOwn(m, t, own, l)))) return { text: '', gone: true };
  // Their own number stays, unless the sentence states an amount of one food: that is always worked out.
  const goals = said.every((m) => isGoal(m, t));
  if (said.every((m) => theirOwn(m, t, own, l)) && (goals || !readItem(bare, facts)?.said)) return { text: s, gone: false };
  // No food named: a claim about a meal ("dinner adds 20 g of protein") goes, a target or energy burnt stays.
  if (!namesFood(bare) && !FOODS.some((f) => f.re.test(bare))) return { text: s, gone: SUMS.test(t) || (MEAL_CLAIM.test(bare) && !goals && !/\b(deficit|surplus|burn\w*|maintenance)\b/i.test(bare)) };
  const several = new Set([bare, ...itemsOf(bare)].flatMap(foodsIn)).size > 1;
  const sum = several && said.length === 1 && macroOf(said[0][0]) && !SUMS.test(t) ? together(bare, t.slice(0, said[0].index), facts) : null;
  if (sum) {
    used.push(...sum.map((i) => i.food));
    const v = tidy(sum.reduce((n, i) => n + value(facts, i, macroOf(said[0][0])!), 0));
    return { text: s.replace(/[\u00a0\u202f]/g, ' ').replace(FIGURE, (m) => m.replace(/\d[\d,]*(?:\.\d+)?(\s*[-\u2010-\u2014]\s*\d[\d,]*(?:\.\d+)?)?/, String(v))), gone: false };
  }
  if (said.length > 1 && (several || UNCHECKED.test(bare))) {
    // "100 g paneer (30 g protein), 250 ml milk (3 g protein)": one food at a time.
    const parts = s.split(/(,\s+(?![^(]*\))|;\s+|\s\+\s|\s+and\s+)/);
    if (parts.length > 1 && parts.every((p) => [...plainText(p).matchAll(FIGURE)].length === (namesFood(plainText(p).replace(FIGURE, ' ')) ? 1 : 0))) {
      const done = parts.map((p) => gate(p, facts, own, used, missing, l));
      if (done.every((d) => !d.gone)) return { text: done.map((d) => d.text).join(''), gone: false };
    }
  }
  if (goals) return { text: s, gone: false }; // "about 30 g of protein a meal, from eggs or dal"
  const item = said.every((m) => macroOf(m[0])) ? readItem(bare, facts) : null;
  if (item && !several && !SUMS.test(t)) {
    used.push(item.food);
    let k = 0;
    // Boiled or dry is said when the sentence leaves it open: 100 g of dry rajma has over twice the protein of boiled.
    const state = item.food.state && !DRY.test(bare) && !WET.test(bare) ? ` (${item.food.name.split(' ')[0]})` : '';
    const PER = item.said ? '' : String.raw`(?:\s+(?:per|a|in (?:a|one))\s+(?:cooked |small |large |medium )?(?:bowl|cup|serving|portion|glass|handful|piece)\b)?`;
    const text = s.replace(/[\u00a0\u202f]/g, ' ').replace(new RegExp(`(?:${FIGURE.source})${PER}`, 'gi'), (match) => {
      const whole = match.replace(/\s+(?:per|a|in (?:a|one))\s+\D*$/i, '');
      const v = tidy(value(facts, item, macroOf(whole)!));
      let first = true;
      const fixed = whole.replace(/\d[\d,]*(?:\.\d+)?(\s*[-\u2010-\u2014]\s*\d[\d,]*(?:\.\d+)?)?/, () => (first ? (first = false, String(v)) : ''));
      return k++ ? fixed : item.said ? fixed + state : `${fixed} per ${label(item)}`;
    });
    return { text, gone: false };
  }
  // A figure nobody can check: out of its brackets, or out with its sentence.
  if (UNCHECKED.test(bare)) missing.push(UNCHECKED.exec(bare)![0].toLowerCase());
  const rest = s.replace(/\s*\([^()]*\)/g, (b) => (hasFigure(b) ? '' : b));
  if (!hasFigure(rest)) return { text: rest, gone: false };
  // Clause by clause, so the advice stays: "Swap the paneer for chana: ... so dinner loses 10 g of protein."
  const clauses = rest.split(/(?<=[:;,])\s+/);
  if (clauses.length < 2) return { text: '', gone: true };
  const loose = (x: string) => {
    const p = plainText(x), all = [...p.matchAll(FIGURE)];
    return all.length > 0 && (SUMS.test(x) || !namesFood(p.replace(FIGURE, ' '))) && !all.every((m) => theirOwn(m, p, own, l) || isGoal(m, p));
  };
  const read = clauses.map((x) => (loose(x) ? { text: '', gone: true } : gate(x, facts, own, used, missing, l)));
  // "…, helping meet the target": it hung on the clause that went.
  const kept = read.filter((x, k) => !x.gone && x.text && !(k && read[k - 1].gone && /^\w+ing\b/.test(clauses[k]))).map((x) => x.text);
  let text = kept.join(' ').replace(/[:;,\s]+$/, '');
  if (/^\W*[A-Z]/.test(s)) text = text.replace(/^(?:and|so|but|then)\s+/i, '').replace(/^\W*[a-z]/, (c) => c.toUpperCase());
  return text.split(/\s+/).length < 3 ? { text: '', gone: true } : { text: /[.!?]$/.test(text) || !/[.!?]$/.test(s) ? text : `${text}.`, gone: false };
}

const SOYA_NAME = String.raw`(?:soya?(?:bean)?[\s-]+(?:chunks?|nuggets?|granules?|mince)|meal[\s-]?maker)`;
const SOYA_AMOUNT = new RegExp(String.raw`(\d+(?:\.\d+)?)(?=\s*g(?:rams?)?(?:[\s(]+(?:of|dry|raw|uncooked|plain|[a-z]+ed)\b[),]?){0,3}\s+${SOYA_NAME}\b)`, 'gi');
const SOYA_RANGE = new RegExp(String.raw`(\d+(?:\.\d+)?)\s*[-\u2010-\u2014]\s*(${SOYA_AMOUNT.source})`, 'gi');
const SOYA_AFTER = new RegExp(String.raw`(\b${SOYA_NAME}\b[\s*_]*(?:\((?:dry|raw|uncooked)\)[\s*_]*)?[:(,–-]\s*(?:about\s+)?)(\d+(?:\.\d+)?)(?:\s*[-\u2010-\u2014]\s*(\d+(?:\.\d+)?))?(?=\s*g(?:rams?)?\b(?!\s*(?:of\s+)?(?:protein|carb|fat|fib|per)))`, 'gi');
const SOYA_CUPS = new RegExp(String.raw`${N}\s+(?:heaped\s+|small\s+|large\s+)?(?:cups?|bowls?|katoris?|handfuls?)\s+(?:of\s+)?(?:(?:dry|raw|uncooked|cooked|soaked|boiled)\s+)?(?=${SOYA_NAME}\b)`, 'gi');
/** Soya chunks in a sentence, within the plan's limit: ranges, "Soya chunks: 100 g", and cups turned into grams dry. */
function capSoyaText(s: string, cap: number): string {
  const portion = FOODS.find((f) => f.code === SOYA)!.portion;
  return s
    .replace(SOYA_CUPS, (_m, n: string) => `${Math.min(Math.round(count(n) * portion), cap)} g dry `)
    .replace(SOYA_RANGE, (m, lo: string, hi: string) => (Number(hi) <= cap ? m : Number(lo) >= cap ? String(cap) : `${lo}-${cap}`))
    .replace(SOYA_AFTER, (m, head: string, a: string, b?: string) => (Number(b ?? a) <= cap ? m : `${head}${b && Number(a) < cap ? `${a}-` : ''}${cap}`))
    .replace(SOYA_AMOUNT, (n) => String(Math.min(Number(n), cap)));
}
/** More soya when the day already holds what fits the limit: "or a second serving of soya chunks" (live test 2026-12-23). */
const MORE_SOYA = /\b(second|another|extra|more|additional|double|increas\w*|bigger|larger|enlarg\w*)\b[^.;:]{0,40}\bsoya?\b(?![\s-]*(?:milk|sauce))/i;
const ADD_SOYA = /\b(add|adding|include|including)\b(?! the\b)[^.;:]{0,40}\bsoya?\b(?![\s-]*(?:milk|sauce))/i;
const NOT_MORE = /\b(don'?t|do not|never|no|not|avoid|without|instead of|limit\w*)\b[^.;:]{0,30}\b(second|another|extra|more|additional|double|increas\w*)\b/i;
// Grams with no food after them, in a sentence that sums: "Total ≈ 111 g", "brings you to the 125-172 g range". The
// table above has the total, and the line under it the gap.
const BARE_GRAMS = /\d\s*g\b\s*(?:$|[^\sa-z(]|\b(?:by|range|goals?|targets?|more|extra|total|in|so|from|and|or|if|with|short|left|a|per|mark|today)\b)/i;
const LIMIT_TALK = /\b(limit\w*|max\w*|cap|over|more than|at most|up to|never|not|don'?t|avoid|instead of|above|too much|less than|under|per 100)\b|\b(you|you've|you have) (just |already )?(had|ate|eaten|logged)\b/i;

const MEAL = String.raw`(?:early |late )?(?:breakfast|lunch|dinner|supper|snacks?|mid[\s-]?(?:morning|afternoon)|morning|afternoon|evening|(?:pre|post)[\s-]?workout|bedtime|before bed)(?: snack| meal| milk| tea| drink| shake)?(?: ?\d)?(?:\s*\([^)]*\))?`;
const MEAL_LINE = new RegExp(String.raw`^[\s>#\-•]*(?:\d+[.)]\s*)?(${MEAL})\s*(?::|\s-\s|–|—|$)\s*(.*)$`, 'i');

/** Meals written as a list, turned into rows: "- Breakfast: 40 g oats + milk", or a meal name over its bullets. */
function mealList(lines: string[], at: number, facts: FoodFacts): { rows: Row[]; end: number } | null {
  const rows: Row[] = [];
  let i = at, end = at, amounts = 0;
  while (i < lines.length) {
    if (!lines[i].trim()) { i++; continue; }
    const m = MEAL_LINE.exec(plainText(lines[i]));
    if (!m) break;
    const foods = m[2].trim() ? [m[2]] : [];
    i++;
    while (!m[2].trim() && i < lines.length && /^\s*[-*•]\s/.test(lines[i]) && !MEAL_LINE.test(plainText(lines[i]))) foods.push(lines[i++].replace(/^\s*[-*•]\s+/, ''));
    const text = foods.join(' + ').replace(/\s*\([^()]*\)/g, (b) => (new RegExp(FIGURE).test(plainText(b)) ? '' : b)).replace(new RegExp(String.raw`\s*(?:[:=→]|\s[-–—]\s)\s*${FIGURE.source}.*$`, 'i'), '').replace(/[.\s]+$/, '');
    const cells = readCell(text, facts, '');
    if (!cells.some(isItem)) return null;
    if (cells.some((p) => isItem(p) && p.said)) amounts++;
    rows.push({ label: m[1].trim().replace(/^./, (c) => c.toUpperCase()), cells: [cells], rest: [] });
    end = i;
  }
  return rows.length >= 2 && amounts * 2 >= rows.length ? { rows, end } : null;
}

// ---- the whole reply -----------------------------------------------------------------------------------------------

const DIET_TAB = '*Planned meals and their figures are from your Diet tab.*';
export const PLANNED_MARK = /^[\s*_]*\[?PLANNED MEALS TABLE\]?[\s*_.]*$/i;
/** The rule sent with a food question. */
export const FOOD_NUMBER_RULES = `Food numbers: the app writes them, from its own food data; you choose the foods and write the words. For a day of eating write a table with only | Meal | Foods | (for example | Breakfast | 200 ml milk + 40 g dry oats |), for a list of foods | Food | Amount |. Never write kcal, protein, carbs, fat, totals, gaps or a source for food: the app adds the figures, the total, the comparison with their targets and the source under the table, and fits the portions to their plan. Prefer foods in FOOD FIGURES; for any other food say you have no checked figure. In a sentence, give a food's protein only as FOOD FIGURES states it. For their planned meals write one line, PLANNED MEALS TABLE, and the app puts the table there.`;

/**
 * The reply with every food number written from the food data. Tables and meal lists are rebuilt, sentences keep a food
 * figure only when the data confirms it, and the source line names the tables the used rows come from. [own]: numbers
 * that are the person's (ownNumbers).
 */
export function buildFood(reply: string, facts: FoodFacts, limits: Limits, own: Own = NOTHING, sheet: string | null = null): string {
  // Soya chunks they ate, or ask the figures of, keep their amount, and the reply says when that is over the limit.
  const theirSoya = theirDay(limits.message) || /\bhow (much|many)\b[^?]*\b(in|does|do)\b/i.test(limits.message) ? Math.max(0, ...[...plainText(limits.message).matchAll(SOYA_AMOUNT)].map((m) => Number(m[1]))) : 0;
  const over = limits.soyaCap !== null && theirSoya > limits.soyaCap;
  const l = over ? { ...limits, soyaCap: theirSoya } : limits;
  const lines = reply.split('\n');
  const out: string[] = [], used: Food[] = [], missing: string[] = [];
  const askedSource = /\b(IFCT|USDA|database)\b|\b(source|where)\b[^?]*\b(numbers?|figures?|values?|data)\b|\b(numbers?|figures?|values?|data)\b[^?]*\b(source|from)\b/i.test(l.message);
  const planned = plannedTable(sheet);
  // They asked for their own meals and every row is a planned one: the app's figures, not worked out again.
  const asksPlanned = /\b(my|today['’]?s|planned)\b[^.?!]*\b(meals?|diet|menu)\b/i.test(l.message) && !/\b(change|swap|instead|replace|new|idea)\b/i.test(l.message);
  const mealName = (x: string) => x.replace(/[*_]/g, '').replace(/\s*\(.*/, '').trim().toLowerCase();
  const isPlanned = (names: string[]) => planned !== null && asksPlanned && names.every((n) => TOTAL_ROW.test(mealName(n)) || planned.slice(2).some((p) => mealName(cellsOf(p)[0]) === mealName(n)));
  let skipList = false, tables = 0, soya = 0;
  let shown = false; // a table with figures stands above
  let sheetShown = false; // it is the app's planned meals, whose own figures may be repeated
  const fromSheet = (t: string) => sheetShown && planned!.slice(2).some((p) => { const c = cellsOf(p), n = numbers(c.slice(2).join(' ').replace(/\*/g, '')); return mealName(c[0]) !== 'total' && t.toLowerCase().includes(mealName(c[0])) && [...t.matchAll(FIGURE)].every((m) => n.includes(amountOf(m))); });
  const add = (b: Built) => {
    tables++;
    out.push(...b.lines);
    used.push(...b.used);
    if (b.items?.length || b.planned) shown = true;
    if (b.planned) sheetShown = true;
    soya = Math.max(soya, (b.items ?? []).reduce((n, i) => n + (i.food.code === SOYA ? i.amount : 0), 0));
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (PLANNED_MARK.test(line)) {
      if (planned) add({ lines: [...planned, '', DIET_TAB], used: [], planned: true });
      else out.push('Open the Diet tab once so I can see your planned meals.');
      continue;
    }
    if (line.includes('|') && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] ?? '') && lines[i + 1].includes('|')) {
      let end = i + 2;
      while (end < lines.length && lines[end].includes('|')) end++;
      const table = lines.slice(i, end);
      // The app's planned meals copied out: their own figures, printed by code.
      const same = isPlanned(table.slice(2).map((r) => cellsOf(r)[0] ?? ''));
      const copied = same || planned && table.slice(2).filter((r) => { const n = numbers(r), name = cellsOf(r)[0]?.toLowerCase().replace(/[*_]/g, ''); return planned.some((p) => name && cellsOf(p)[0].toLowerCase().startsWith(name) && cellsOf(p).slice(2, 4).every((v) => n.includes(Number(v)))); }).length * 2 >= table.length - 2;
      const built = copied ? { lines: [...planned!, '', DIET_TAB], used: [], planned: true } : rebuildTable(table, facts, l);
      if (built) add(built);
      else out.push(...table);
      skipList = false;
      i = end - 1;
      continue;
    }
    const meals = MEAL_LINE.test(plainText(line)) ? mealList(lines, i, facts) : null;
    if (meals) {
      if (isPlanned(meals.rows.map((r) => r.label))) add({ lines: [...planned!, '', DIET_TAB], used: [], planned: true });
      else add(build(meals.rows, ['Meal', 'Foods'], [], false, facts, l, new Set(meals.rows.map((r) => r.label.toLowerCase())).size === meals.rows.length));
      out.push('');
      i = meals.end - 1;
      continue;
    }
    if (skipList && (!line.trim() || /^\s*([-*•]|\d+[.)])\s/.test(line))) continue; // options to close a gap the app did not find
    skipList = false;
    // A title that promises a figure ("Sample day to hit ~170 g protein") the table under it works out itself.
    if (/^\s*(#+\s|\*\*[^*]+\*\*:?\s*$)/.test(line) && /\b(day|menu|meals?)\b/i.test(line)) {
      const title = line.replace(new RegExp(String.raw`\s*(?:\(\s*)?(?:\b(?:to (?:hit|reach|get)|with|for|at|of)\b|[–—:-])?\s*(?:your |the )?(?:${FIGURE.source}|[≈~]?\s*(?:about )?\d[\d,]*\s*g(?:rams)?\b)(?:\s*\))?`, 'gi'), '');
      if (title === line || !new RegExp(String.raw`\b${GIVEN}\W*$`, 'i').test(title)) out.push(title); // "This day hits" says nothing
      continue;
    }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(line)![0];
    const kept: string[] = [];
    let dropped = false;
    for (const s of line.slice(mark.length).split(/(?<=[.!?][*_)]*)(?<!\b(?:approx|e\.g|i\.e|vs)\.)\s+/i)) {
      if (SOURCE.test(plainText(s)) && !/\[(H|R|W)/.test(s)) { dropped = true; continue; }
      if (tables && /\buntil you (reach|hit)\b/i.test(s)) { dropped = true; continue; }
      const plain = plainText(s);
      const more = l.soyaCap !== null && !NOT_MORE.test(plain) ? MORE_SOYA.exec(plain) ?? ADD_SOYA.exec(plain) : null;
      if (more) {
        const grams = Number(/(\d+)\s*g\b/.exec(more[0])?.[1] ?? 25);
        if ((soya || (ADD_SOYA.test(more[0]) ? 0 : 25)) + grams > l.soyaCap!) { dropped = true; continue; }
      }
      if (shown && addsFoods(plain)) { dropped = true; continue; }
      if (shown && mealGives(plain) && !fromSheet(plain)) {
        dropped = true;
        if (!SUMS.test(plain)) continue;
        skipList = true; // the rest of the line and the list under it explain the gap
        break;
      }
      if (shown && SUMS.test(plain) && BARE_GRAMS.test(plain) && !hasFigure(s)) { dropped = true; skipList = true; break; }
      const capped = l.soyaCap && !LIMIT_TALK.test(s) ? capSoyaText(s, l.soyaCap) : s;
      // "Add roughly 43 g more protein tonight": the advice stays, the model's number goes.
      const vague = tables ? capped : capped.replace(/(?:\b(?:roughly|about|around|another|an extra|approximately)\s+)?[≈~]?\d+(?:\s*[-–]\s*\d+)?\s*g (?:more|extra)(?= (?:of )?protein\b)/gi, (m) =>
        (own.by.get('protein_g') ?? []).some((v) => near(v, numbers(m)[0])) ? m : 'more');
      const r = gate(vague, facts, own, used, missing, l);
      if (r.gone) {
        dropped = true;
        if (SUMS.test(plainText(s)) && tables) { skipList = true; break; } // the rest of the line explains the gap
        continue;
      }
      let text = r.text;
      // "100 g paneer (≈19 g) → +31 g": sums in short form.
      const SHORT = /\s*\((?:[≈~+]|(?:about|approx\.?|around|roughly) )\s*\d+(?:\.\d+)?\s*g\)|\s*(?:→|->|=|:|–|—)\s*[≈~+]+\s*\d+(?:\.\d+)?\s*g\b(?!\s*(?:of )?[a-z])|\s*(?:→|->|=)\s*\d+(?:\.\d+)?\s*g\b/gi;
      const short = plainText(text).replace(SHORT, ' ');
      if (FOODS.some((f) => f.re.test(short)) && short !== plainText(text)) {
        // The amount in the same bracket or clause: "100 g paneer (≈25 g)", "80 g of soya chunks (25 g dry = 13 g)".
        const foods = FOODS.filter((f) => f.state !== 'dry' && f.re.test(short) && !f.not?.test(short));
        text = text.replace(SHORT, (_m, at: number, whole: string) => {
          const part = whole.slice(0, at).split(/[(,;]/).pop()!.replace(FIGURE, ' ');
          const r = foods.length === 1 ? readItem(foods[0].re.test(part) ? part : `${part} ${foods[0].name}`, facts) : null;
          if (!r?.said) return '';
          used.push(r.food);
          return `: ${tidy(value(facts, r, 'protein_g'))} g protein`;
        });
      }
      kept.push(text);
    }
    let text = kept.join(' ');
    // A bracket whose first or last sentence went.
    if (dropped) {
      const open = (text.match(/\(/g) ?? []).length, close = (text.match(/\)/g) ?? []).length;
      if (close > open) text = text.replace(/\)(?!.*\))/, '');
      if (open > close) text = text.replace(/\((?!.*\()/, '');
    }
    if (dropped && !text.replace(/[\s*_()]/g, '')) continue;
    out.push(mark + text);
  }
  // "How much protein is in 80 g soya chunks?": answered from the data when the reply is left without the figure.
  const asks = /\bhow (?:much|many)\b[^.?!]*\b(protein|k?cal(?:ories)?)\b/i.test(limits.message) && !/\bshould\b|\bdo i need\b/i.test(limits.message);
  const items = asks ? itemsOf(plainText(limits.message)).map((x) => readItem(x, facts)).filter((x) => x !== null) : [];
  const has = (n: number) => numbers(out.join(' ')).some((v) => near(v, n));
  const open = items.filter((x) => !has(tidy(value(facts, x, 'protein_g'))));
  if (open.length) {
    out.unshift(`${list(open.map((x) => `${label(x)} ${x.food.unit === 'pc' && x.amount > 1 ? 'have' : 'has'} about ${tidy(value(facts, x, 'protein_g'))} g of protein and ${tidy(value(facts, x, 'kcal'))} kcal`))}.`.replace(/^(\d+ g [^,.]*?(?:chunks|chickpeas[^,.]*|oats|peanuts|almonds)) has /, '$1 have '), '');
    used.push(...open.map((x) => x.food));
  }
  const extra = over && !/\blimit\b/i.test(out.join(' ')) ? `\n\nYour plan's limit for dry soya chunks is ${limits.soyaCap} g a day, so ${theirSoya} g is over it.` : '';
  const names = (source: string) => [...new Set(used.filter((f) => facts.get(f.code)?.source === source).map((f) => f.name.replace(/^(cooked|dry|raw|boiled) | \(.*\)/g, '')))];
  const usda = names('usda_fdc'), ifct = names('ifct2017');
  const sources = [usda.length ? `USDA FoodData Central (${usda.join(', ')})` : '', ifct.length ? `Indian Food Composition Tables 2017 (${ifct.join(', ')})` : ''].filter(Boolean);
  const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const unsaid = [...new Set(missing)].filter((m) => !/Not counted/.test(text) || !text.includes(m));
  // Every sentence was a figure nobody could check: say so, never an empty reply.
  const none = text || unsaid.length || askedSource ? '' : "I could not check the food figures for that answer, so I have left them out. Tell me the foods and amounts, and I will work it out from the app's food data.";
  return (text + none + extra + (unsaid.length ? `\n\nI have no checked figures for ${list(unsaid)}, so I have not given any.` : '') +
    (sources.length ? `\n\n*Food figures are from the app's food data: ${sources.join('; ')}.*`
      : askedSource ? "\n\n*Food figures in the app come from USDA FoodData Central and the Indian Food Composition Tables 2017 (ICMR-National Institute of Nutrition).*" : '')).trim();
}
