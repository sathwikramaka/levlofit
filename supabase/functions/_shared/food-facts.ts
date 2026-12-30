// Food numbers in Levlofit AI's replies are built here, never by the model (owner decision 2026-12-23, after live
// replies with guessed figures, sums and sources). The model names foods and writes the words. This file reads each
// food it wrote, sets the portion, and writes kcal, protein, carbs, fat, totals and the source from the rows of
// public.foods. A food without a checked figure gets none, and the reply says so. Pure functions, no I/O.
import { ASSUMED, dishFits, eatsOut, howTo, type Kitchen, makeable, ON_HEAT } from './kitchen.ts';
import { restrictedMentions, SHEET_MEALS_MAX } from './coach-context.ts';
import { cellsOf, NUTRIENT, SUPPLEMENT_SAFETY_LINE, withoutEmptyHeadings } from './red-flags.ts';
import { weightDirection } from './plan-engine.ts';

const MACROS = ['kcal', 'protein_g', 'carb_g', 'fat_g'] as const;
type Macro = (typeof MACROS)[number];
/** One row of public.foods, values per 100 g. */
export type FoodRow = { code: string; source?: string | null } & Partial<Record<Macro, number | string | null>>;
export type FoodFacts = Map<string, FoodRow>;
// USDA FoodData Central, SR Legacy 2018-04 (CC0), per 100 g; carbs without fibre, as in public.foods. They live here because
// public.foods has no such rows yet; a row there with the same code wins.
const BUNDLED: FoodRow[] = [
  { code: 'FDC172448', source: 'usda_fdc', kcal: 78, protein_g: 9.04, carb_g: 1.95, fat_g: 4.17 }, // tofu, firm, nigari
  { code: 'FDC171304', source: 'usda_fdc', kcal: 97, protein_g: 9, carb_g: 3.98, fat_g: 5 }, // yogurt, Greek, plain, whole milk
  { code: 'FDC172470', source: 'usda_fdc', kcal: 598, protein_g: 22.21, carb_g: 17.31, fat_g: 51.36 }, // peanut butter, smooth, without salt
  { code: 'FDC174924', source: 'usda_fdc', kcal: 266, protein_g: 8.85, carb_g: 46.72, fat_g: 3.33 }, // bread, white, commercially prepared
  { code: 'FDC1999630', source: 'usda_fdc', kcal: 38, protein_g: 3.55, carb_g: 1.29, fat_g: 2.12 }, // soy milk, unsweetened, plain, shelf stable
  { code: 'FDC172183', source: 'usda_fdc', kcal: 52, protein_g: 10.9, carb_g: 0.73, fat_g: 0.17 }, // egg white, raw, fresh; a large one is 33 g
  { code: 'FDC172688', source: 'usda_fdc', kcal: 252, protein_g: 12.45, carb_g: 36.71, fat_g: 3.5 }, // bread, whole-wheat, commercially prepared
];
/** No rows at all means the food data could not be read: then nothing has figures. */
export const foodFacts = (rows: FoodRow[] | null | undefined): FoodFacts => new Map((rows?.length ? [...BUNDLED, ...rows] : []).map((r) => [r.code, r]));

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
  { name: 'unsweetened soya milk', code: 'FDC1999630', re: /\bso(?:ya?|ybean)[\s-]+milk\b/i, not: /\b(?:chocolate|vanilla|flavou?red|sweetened)\b/i, unit: 'ml', per: 1, portion: 200, max: 300, step: 50 },
  { name: 'milk', code: 'FDC171265', re: /\bmilk\b/i, not: /\b(soya?|almond|oats?|coconut|rice|cashew|peanut|plant|based|butter|buffalo|condensed|evaporated|protein|chocolate|flavou?red)[\s-]+milk\b|\bmilk (solids?|chocolate)\b/i, unit: 'ml', per: 1, portion: 200, max: 300, step: 50, fit: 'protein' },
  g('curd', 'FDC171284', /\b(curd|dahi|yogh?urt)\b/i, 100, 150, 50, { not: /\b(hung|greek|strained|thick|skyr|protein|soya?|coconut|rice|flavou?red)\b/i, fit: 'protein' }),
  g('paneer', 'L003', /\bpaneer\b/i, 100, 100, 25, { not: /\b(low|reduced|skim\w*|light)\b/i, fit: 'protein' }),
  g('firm tofu', 'FDC172448', /\btofu\b/i, 100, 200, 25, { fit: 'protein' }),
  g('hung curd (counted as plain Greek yogurt)', 'FDC171304', /\b(?:hung|greek|strained)\b[\s\w()\u2010-\u2014-]{0,20}\b(?:curd|dahi|yogh?urt)\b|\b(?:curd|dahi|yogh?urt) \((?:hung|strained|greek)/i, 100, 200, 50, { not: /\b(?:low|reduced|no|non|zero)[\s-]?fat\b|\bfat[\s-]free\b|\bskim\w*|\bflavou?red\b/i, fit: 'protein' }),
  g('dry soya chunks', SOYA, /\bsoya?(?:bean)?[\s-]+(?:chunks?|nuggets?|granules?|mince)\b|\bmeal[\s-]?maker\b/i, 25, 50, 5, { fit: 'protein' }),
  ...dal('toor ', 'FDC172436', /\b(toor|tur|arhar)\b/i),
  ...dal('moong ', 'FDC174256', /\b(?:moong|mung|green gram)\b/i),
  ...dal('masoor ', 'FDC174284', /\bmasoor\b/i),
  ...dal('', 'FDC172436', /\bda+l\b|\blentils?\b/i, /\b(chana|urad|makhani)\b/i),
  g('boiled chickpeas (chana)', 'FDC173757', /\b(chickpeas?|chana|chole)\b/i, 100, 200, 25, { not: /\bda+l\b|\broasted\b/i, state: 'cooked', fit: 'protein' }),
  // The data has no roasted row: roasted chana is dry chana with a little less water, so it is counted as dry chana.
  g('roasted chana (counted as dry chana)', 'FDC173756', /\b(?:roasted|bhuna|bhuja)[\s-]+(?:chana|chickpeas?|(?:bengal )?gram)\b/i, 30, 50, 10, { fit: 'protein' }),
  g('dry chickpeas (chana)', 'FDC173756', /\b(chickpeas?|chana|chole)\b/i, 35, 70, 5, { not: /\bda+l\b|\broasted\b/i, state: 'dry', fit: 'protein' }),
  g('boiled rajma (kidney beans)', 'FDC175194', /\b(rajma|kidney beans?)\b/i, 100, 200, 25, { state: 'cooked', fit: 'protein' }),
  g('dry rajma (kidney beans)', 'FDC173744', /\b(rajma|kidney beans?)\b/i, 35, 70, 5, { state: 'dry', fit: 'protein' }),
  g('cooked brown rice', 'FDC169704', /\bbrown rice\b/i, 150, 300, 50, { fit: 'energy' }),
  g('cooked rice', 'FDC168878', /\brice\b/i, 150, 300, 50, { not: /\b(brown|red|black|fried|curd|lemon|puffed|flaked|flattened|poha|flakes)\b/i, state: 'cooked', fit: 'energy' }),
  g('raw rice', 'FDC169756', /\brice\b/i, 50, 100, 10, { not: /\b(brown|red|black|puffed|flaked|flattened|poha|flakes)\b/i, state: 'dry' }),
  g('cooked quinoa', 'FDC168917', /\bquinoa\b/i, 150, 250, 50, { fit: 'energy' }),
  pc('boiled egg', 'boiled eggs', 'FDC173424', /\beggs?\b/i, 50, 2, 2, { not: /\b(whites?|yolks?|omelett?e?s?|omlet|eggless|bhurji)\b/i, fit: 'protein' }),
  pc('egg white', 'egg whites', 'FDC172183', /\begg[\s-]whites?\b|\bwhites? of (?:an )?eggs?\b/i, 33, 3, 8),
  g('cooked chicken breast', 'FDC171477', /\bchicken\b/i, 100, 200, 25, { not: /\b(legs?|thighs?|wings?|liver|drumsticks?|keema|mince)\b/i, state: 'cooked', fit: 'protein' }),
  g('raw chicken breast', 'FDC171077', /\bchicken\b/i, 125, 250, 25, { not: /\b(legs?|thighs?|wings?|liver|drumsticks?|keema|mince)\b/i, state: 'dry', fit: 'protein' }),
  g('raw rohu fish', 'S006', /\b(rohu|fish)\b/i, 125, 200, 25, { not: /\b(oil|tuna|salmon|sardines?|mackerel|pomfret|fingers?)\b/i, fit: 'protein' }),
  g('peanuts', 'FDC172430', /\b(peanuts?|groundnuts?)\b/i, 30, 40, 10, { not: /\b(oil|sauce|chutney|milk|butter)\b/i, fit: 'energy' }),
  g('peanut butter', 'FDC172470', /\bpeanut butter\b/i, 30, 30, 15, { fit: 'energy' }),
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
  pc('roti (30 g flour)', 'rotis (30 g flour each)', 'FDC168893', /\b(rotis?|chapat(?:h|t)?is?|phulkas?)\b/i, 30, 2, 4, { not: /\b(makk[ai]|makai|missi|stuffed|multi\w*|jowar|bajra|ragi|nachni|corn|rice|besan|rajgira|singhara|kuttu|millets?|sorghum|buckwheat|amaranth|gluten[- ]free)\b/i, fit: 'energy' }),
  // "2 slices of toast" is bread; a slice weighs about 30 g (USDA: 29 g white, 32 g whole wheat).
  pc('slice of whole wheat bread (30 g)', 'slices of whole wheat bread (30 g each)', 'FDC172688', /\b(?:whole[\s-]?(?:wheat|grain|meal)|atta)[\s-]+(?:bread|toast)s?\b/i, 30, 2, 3, { fit: 'energy' }),
  pc('slice of bread (30 g)', 'slices of bread (30 g each)', 'FDC174924', /\b(?:bread|toast)s?\b/i, 30, 2, 3, { not: /\b(?:whole[\s-]?(?:wheat|grain|meal)|atta)\b/i, fit: 'energy' }),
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
  // Seven ripe kinds are in the table, 8 to 13 g of carbs per 100 g. The highest is used, and it is the closest to USDA's
  // 15 g: too low a figure is the dangerous side for someone with diabetes (new questions 2026-12-24).
  g('mango', 'E042', /\bmango(es)?\b/i, 150, 250, 50),
  g('ripe jackfruit', 'E030', /\bjack ?fruit\b/i, 100, 200, 50, { not: /\bseeds?\b/i }),
  g('dates', 'E017', /\b(dates|khajoor)\b/i, 20, 40, 10),
  g('mustard oil', 'FDC172337', /\bmustard oil\b/i, 5, 15, 5),
  g('cooking oil', 'FDC171025', /\boil\b/i, 5, 15, 5, { not: /\b(mustard|fish|liver|coconut|olive)\b/i }),
  g('ghee', 'T013', /\bghee\b/i, 5, 15, 5),
];
// Dishes with figures from USDA's survey recipes: asked for only, never planned with.
const COOKED_DISHES: { name: string; code: string; re: RegExp }[] = [
  { name: 'samosa', code: 'FDC2708730', re: /\bsamosas?\b/ }, { name: 'pakora', code: 'FDC2710066', re: /\b(?:pakor[ai]s?|bhajiy?as?)\b/ }, { name: 'idli', code: 'FDC2708346', re: /\bidl(?:i|y|is|ies)\b/ },
  { name: 'masala dosa', code: 'FDC2709129', re: /\bmasala dosas?\b/ }, { name: 'plain dosa', code: 'FDC2708347', re: /\b(?<!masala )dosas?\b/ }, { name: 'upma', code: 'FDC2709128', re: /\bupma\b/ },
  { name: 'paratha', code: 'FDC2707715', re: /\b(?<!(?:aloo|gobi|paneer|egg) )parathas?\b/ }, { name: 'naan', code: 'FDC2707613', re: /\b(?<!(?:garlic|butter|cheese) )naans?\b/ },
  { name: 'chicken biryani', code: 'FDC2706538', re: /\bchicken biryani\b/ }, { name: 'vegetable biryani', code: 'FDC2708985', re: /\bveg(?:etable)? biryani\b/ },
];
const DISH_ASK = /^(?:so )?(?:how (?:much|many) (?:protein|calories|kcal|carbs|fat)(?: and (?:protein|calories))? (?:is |are |does |do )?(?:there )?(?:in )?|(?:protein|calories|kcal) (?:in|of) )(?:(?:a|an|one|two|three|four|five|\d+|1 plate|a plate|one plate|plate) (?:plate )?(?:of )?)?([a-z ]{4,20}?)(?: have| has| contain)?$/;
/** "How much protein is in 3 samosas?" */
export function dishAsk(message: string): string | null {
  const x = DISH_ASK.exec(plainText(message).toLowerCase().replace(/[?.!\s]+$/, ''))?.[1], d = x && COOKED_DISHES.find((y) => y.re.test(x));
  return d && x!.replace(d.re, '').trim() === '' ? d.name : null;
}
export const FOOD_CODES = [...new Set([...FOODS, ...COOKED_DISHES].map((f) => f.code))];

const num = (facts: FoodFacts, code: string, m: Macro): number | null => {
  const v = facts.get(code)?.[m];
  return v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
};
const known = (facts: FoodFacts, f: Food) => MACROS.every((m) => num(facts, f.code, m) !== null);
const tidy = (v: number) => (v >= 5 || v === 0 ? Math.round(v) : Math.round(v * 10) / 10);

type Item = { food: Food; amount: number; prep: string }; // prep: "grilled", or the dish as written ("paneer bhurji")
const value = (facts: FoodFacts, i: Item, m: Macro) => (i.amount * i.food.per * num(facts, i.food.code, m)!) / 100;
const label = (i: Item) => {
  const { food: f, amount: a } = i;
  const n = String(Math.round(a * 10) / 10);
  const name = f.unit === 'pc' && a > 1 ? f.many! : f.name, whole = f.unit === 'pc' ? `${n} ${name}` : `${n} ${f.unit} ${name}`;
  if (!i.prep) return whole;
  // A dish keeps its name: "paneer, bhurji" was read as egg bhurji and warned about (live test 2026-12-23).
  if (!DISH.test(i.prep)) return `${whole}, ${i.prep}`;
  const [first, dish] = i.prep.split(' ');
  return name.endsWith(first) ? `${whole} ${dish}` : `${whole.replace(/ \([^)]*[a-z]\)$/i, (m) => (/\d/.test(m) ? m : ''))} (${i.prep})`;
};

/** The foods sent with a food question: names for all, and the protein of a usual portion for the protein foods. */
export function foodFiguresBlock(facts: FoodFacts, terms: string[], soyaCap: number | null, kitchen: Kitchen | null = null): string {
  const usable = FOODS.filter((f) => f.state !== 'dry' && !/^cooked \w+ dal$/.test(f.name) && known(facts, f) && !restrictedMentions(f.name, terms).length && !(f.code === SOYA && soyaCap === 0) && (!kitchen || kitchen.mess.length > 0 || makeable(f.name, kitchen.have)));
  if (!usable.length) return '';
  const main = usable.filter((f) => f.fit);
  const rest = usable.filter((f) => !main.includes(f));
  return `FOOD FIGURES (the app's checked foods; protein of a usual portion): ${main.map((f) => { const i = { food: f, amount: f.portion, prep: '' }; return `${label(i)} ${tidy(value(facts, i, 'protein_g'))} g`; }).join('; ')}.${rest.length ? ` Also checked: ${rest.map((f) => f.name.replace(/ \(.*\)/, '')).join(', ')}.` : ''}${soyaCap && main.some((f) => f.code === SOYA) ? ` Soya chunks: at most ${soyaCap} g dry in the whole day.` : ''}`;
}

// ---- reading what the model wrote ----------------------------------------------------------------------------------

// Foods and dishes made from a listed food whose figures are not the plain food's, and foods the app has no row for.
const UNCHECKED = /\b((?:silken|soft|smoked|dried|(?<!stir[\s-])fried) tofu|tofu (?:yogh?urt|puffs?)|tempeh|seitan|whey|casein|protein (?:powder|shakes?|bars?)|(?:flavou?red|(?:low|reduced)[\s-]fat|(?:fat|sugar)[\s-]free|non[\s-]?fat|skim\w*|fruit)\s(?:hung|greek|strained)[\s\w()\u2010-\u2014-]{0,12}(?:curd|dahi|yogh?urt)|(?<!\b(?:greek|hung)\b[\s\w\u2010-\u2014-]{0,10})thick(?![\s\w()\u2010-\u2014-]{0,20}\b(?:hung|greek|strained)\b)[\s\w()\u2010-\u2014-]{0,12}(?:curd|dahi|yogh?urt)|skyr|(?<!cottage[\s-])cheese|(?:chocolate|reduced[\s-]fat) peanut butter|peanut butter (?:powder|cookies?|balls?)|(?:almond|cashew|nut) butter|(?<!peanut )butter|buttermilk|chaas|lassi|(?:chocolate|vanilla|flavou?red|sweetened) soya? milk|(?:almond|oat|coconut|rice|cashew) milk|sprout(?:s|ed)(?: \w+)?|hummus|(?:garlic|pita|banana|multi[\s-]?grain|gluten[\s-]free|jowar|bajra|ragi|millet|corn|rye|sourdough|milk|fruit|sweet|flat)[\s-]bread|bread (?:crumbs?|sticks?|pudding)|french toast|(?<!(?:\d|[½¼]|\b(?:slices?|pieces?|one|two|three|four|wheat|grain|brown|white))(?: of)?(?: (?:whole|brown|white|plain|dry))?[\s-](?:wheat[\s-]|grain[\s-])?)toast|parathas?|naan|pur[iy]s?|dosas?|idlis?|uttapam|upma|chillas?|cheelas?|theplas?|dhokla|khichdi|biryani|pulao|sandwich(?:es)?|wraps?|rolls?|pasta|noodles|pizza|burger|samosas?|pakoras?|kheer|halwa|laddoos?|chikki|granola|smoothies?|shakes?|soup|sambar|kadhi|raita|sattu|makhana|edamame|chia|flax\w*|pumpkin seeds?|palak[\s-]paneer|(?:milk|protein) powder|rice (?:cakes?|flour)|puffed rice|omelett?e?s?|egg yolks?|mutton|prawns?|tuna|salmon|sardines?|mackerel|avocado|honey|jaggery|sugar)\b/i;
const PREP = /\b(curry|masala|bhurji|tikka|stir[\s\u2010-\u2014-]?fr(?:y|ied)|grilled|roasted|saut[ée]+d|porridge|salad|bhaji|tandoori|steamed|soaked|scrambled)\b/i;
const DISH = /\b([a-z]{3,})\s+(curry|masala|bhurji|tikka|bhaji|salad|porridge)\b/i;
const DRY = /\b(dry|raw|uncooked)\b/i;
const WET = /\b(cooked|boiled|soaked|rehydrated|steamed|grilled|roasted|curry|bowls?|cups?|katoris?|ml)\b/i;
// "a 30-g roti" is 30 g, never 30 rotis (question round 2026-12-24).
const AMOUNT = /(\d+(?:\.\d+)?)(?:\s*[-\u2010-\u2014]\s*(\d+(?:\.\d+)?))?[\s\u2010\u2011-]*(kg|g|gm|grams?|ml|litres?|l)\b/i;
const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, half: 0.5, '½': 0.5, '¼': 0.25, '1½': 1.5 };
const N = String.raw`(\d+\s*\/\s*\d+|\d+(?:\.\d+)?½?|½|¼|\b(?:an?|one|two|three|four|half)\b)`;
const count = (s: string): number => {
  const t = s.toLowerCase().replace(/\s/g, '');
  if (t in COUNT) return COUNT[t];
  const f = /^(\d+)\/(\d+)$/.exec(t);
  return f ? Number(f[1]) / Number(f[2]) : t.endsWith('½') ? Number(t.slice(0, -1)) + 0.5 : Number(t);
};
const MICRO = /\b(?:calcium|iron|zinc|magnesium|potassium|sodium|iodine|folate|folic acid|omega[- ]?3|vitamin (?:[abcdek]\d*)|b12)\b/i;
// "One tablespoon of sesame gives nearly 80% of your daily needs": the app has no figures for these, so the AI's are guesses.
const MICRO_FIGURE = /\d[\d.,]*\s*(?:[-–]\s*\d[\d.,]*\s*)?(?:mg|mcg|µg|μg|iu)\b|\d+\s*(?:%|percent)[^.!?]{0,20}\b(?:daily|day['’]?s|needs?|requirements?|rda|value)\b/i;
const MEASURE = new RegExp(String.raw`${N}\s+(?:[a-z-]+\s+){0,2}?(bowls?|cups?|katoris?|glass(?:es)?|servings?|portions?|tbsp|tablespoons?|tsp|teaspoons?|handfuls?|scoops?|slices?)\b`, 'i');
/** A planned meal as a list. The app writes an amount twice ("(150 g raw) (150 g raw)") and says what a roti is: once is enough. */
export const plannedList = (s: string) => plainText(s).split(' + ').map((x) => `- ${x.replace(/ \([^()\d]*\)(?= \()/, '').replace(/( \((\d+ (?:g|ml))[^()]*\)) \(\2[^()]*\)/, '$1').replace(/^[a-z]/, (c) => c.toUpperCase())}`).join('\n');
const plainText = (s: string) => s.replace(/[*_`]/g, '').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[\u2010\u2011]/g, '-');

/** The checked food in one item, its portion, and whether the text gave the amount; null when there is none. */
function readItem(text: string, facts: FoodFacts, context = ''): (Item & { said: boolean }) | null {
  // "2 rotis (30 g flour each)" is this file's own label: the grams are of one piece.
  const t = plainText(text).replace(/\(\s*[≈~]?\s*\d+\s*g\s+(?:\w+\s+)?each\s*\)/i, ' ').replace(/\brice \((brown|white)\)/i, '$1 rice');
  if (UNCHECKED.test(t)) return null;
  const hits = FOODS.filter((f) => !f.not?.test(t)).flatMap((f) => { const m = f.re.exec(t); return m ? [{ f, at: m.index }] : []; });
  if (!hits.length) return null;
  const a = AMOUNT.exec(t);
  // "20 almonds (3.7 g)", "2 rotis (8 g)": grams in brackets that match the food's protein are its protein, no portion.
  if (a && /g|gm|grams?/i.test(a[3]) && !/kg/i.test(a[3]) && /\([^()]*$/.test(t.slice(0, a.index))) {
    const bare = readItem(t.replace(/\([^()]*\)?/g, ' '), facts, `${context} ${t}`), x = Number(a[2] ?? a[1]);
    const protein = bare ? value(facts, bare, 'protein_g') : 0;
    if (bare?.food.unit === 'pc' && x < bare.food.per / 2) return bare; // "rotis (8 g)": less than half of one
    if (bare && (bare.said || x < bare.food.portion / 5) && x >= protein * 0.6 && x <= protein * 1.3) return bare;
  }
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
    if (m && /^(tbsp|table)/i.test(m[2])) amount = /oil|ghee/.test(food.name) ? count(m[1]) * 15 : food.name === 'peanut butter' ? count(m[1]) * 15 : null; // USDA: 32 g in 2 tablespoons
    else if (m && /^(tsp|tea)/i.test(m[2])) amount = /oil|ghee|peanut butter/.test(food.name) ? count(m[1]) * 5 : null;
    else if (m && !/^(scoop|slice)/i.test(m[2])) amount = food.unit === 'pc' ? null : count(m[1]) * food.portion;
    else if (food.name === 'almonds' && /\b\d+\s+(?:[a-z]+\s+)?almonds\b/i.test(t)) amount = Math.round(Number(/(\d+)\s+(?:[a-z]+\s+)?almonds/i.exec(t)![1]) * 1.2); // one is about 1.2 g
    else if (food.unit === 'pc') {
      const p = new RegExp(String.raw`(?:^|[^\d.])${N}\s*(?:x\s+)?(?:[a-z-]+\s+){0,3}?$`, 'i').exec(t.slice(0, first));
      const after = /^[a-z]+\s*(?:\|\s*|[x×(:-]\s*|\s)(\d{1,2})\b/i.exec(t.slice(first));
      amount = p ? count(p[1]) : after ? Number(after[1]) : null;
    }
  }
  // Only a dish of this food: "spinach and jeera salad" is no name for spinach.
  const m = DISH.exec(t.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ')), dish = m && food.re.test(`${m[1]} `) ? m : null;
  // "Bhurji (paneer)": the dish is named after its food, or it reads as egg.
  const of = /\bbhurji\b/i.test(t) && !dish ? /\b(paneer|tofu|soya?|chana|mushroom|gobi|besan)\b/i.exec(t)?.[1] : null;
  const prep = (dish ? `${dish[1]} ${dish[2]}` : of ? `${of} bhurji` : PREP.exec(t)?.[1] ?? '').toLowerCase();
  // "mixed veggies (spinach) | 2-3 g" under a wrong heading: no one eats a fortieth of a portion.
  const said = amount !== null && amount > (food.unit === 'g' ? food.portion / 20 : 0);
  return { food, amount: said ? amount! : food.portion, said, prep: food.name.includes(prep) || /^(soaked|steamed|roasted)$/.test(prep) ? '' : prep };
}

// "25 g dry soya chunks + re-hydrated + tossed + spices": how it is made is no food of its own (live test 2026-12-23).
const HOW_ONLY = /^(?:re-?hydrated|soaked|tossed|boiled|steamed|cooked|drained|squeezed|rinsed|washed|chopped|sliced|diced|grated|mashed|crumbled|cubed|mixed|seasoned|sprinkled|crushed|peeled|warmed|chilled|roasted|grilled|saut[ée]+d|stir[- ]?fried|lightly|well|warm|hot|cold|plain|in|and|or|then|\s|-)+$/i;
/** Items of a food cell: split on "+", ";", commas, "with", "and" and line breaks outside brackets. */
const itemsOf = (cell: string) => {
  // "Smoothie: 150 ml milk + 1 banana", "300 ml smoothie (1 banana + 300 ml milk": the foods count, the drink's name is none (live v91).
  cell = cell.replace(/^\W*(?:[a-z-]+ ){0,2}(?:smoothie|(?<!protein )shake|milkshake|bowl|parfait|sandwich|chaat|salad)\s*:\s*(?=[\d½¼¾])/i, '').replace(/(^|\+\s*)(?:\d+\s*ml\s+)?(?:[a-z-]+ )?(?:smoothie|milkshake)\s*\(((?=[^()]*\+)[^()]*(?:\([^()]*\)[^()]*)*)\)?/gi, '$1$2');
  // "40 g dry oats (soaked in 200 ml milk)" is two foods with two amounts; "seeds (sunflower + sesame)" is one.
  return cell.replace(/(?:<br\s*\/?>|^|\+)\s*•\s*/gi, (m) => (/^\s*•/.test(m) ? '' : ' + ')).replace(/\(\s*(?:soaked|cooked|mixed|stirred|made|boiled)\s+(?:in|with)\s+(\d+\s*(?:ml|g)\s[^(),;]*)[^()]*\)/gi, '+ $1').split(/\s*\+\s*(?![^()\d]*\))|;\s*|,\s+(?![^(]*\))|\s&\s(?![^(]*\))|\s(?:with|and|plus)\s(?![^(]*\))|\son\s(?=[^,;+|]*\b(?:bread|toast)\b)|<br\s*\/?>/i).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s) && !/^\d+ ?ml (?:of )?(?:hot |boiling |warm |cold )water$/i.test(s) && !/^(pairs?|paired|serve|served|optional|optionally|topped|top|have|eat|enjoy)$/i.test(s) && !/^or\b/i.test(s) && !HOW_ONLY.test(plainText(s))); // "pair with milk": the verb is not a food
};
// Next to no protein or energy: not counted, but no reason to leave the day's portions unfitted.
const SIDE = /^(?:[\d.½¼/]+|salads?|green|side|mixed|fresh|small|large|medium|vegetables?|veg|veggies|sabzi|onions?|lemon|lime|salt|cinnamon|spices?|herbs?|coriander|chutney|pickle|water|tea|coffee|green|black|jeera|cumin|haldi|turmeric|pinch|bowl|cup|plate|glass|of|or|a|and|in|g|ml|fruit|seasonal|\W)+$/i;
const TRACE = /^(?:pinch|[\d¼½¾./]+|tsp|tbsp|cardamom|elaichi|ginger|garlic|masala|chaat|garam|chill?i|flakes|mustard seeds|curry leaves|powder|mint|salt|pepper|spices?|herbs?|water|lemon|lime|coriander|turmeric|haldi|cumin|jeera|ground|cilantro|cinnamon|tea|of|and|a|or|juice|seasonal|seeds?|leaves|fresh|chopped|minced|slit|ice|cubes|black|green|herbal|chamomile|warm|lukewarm|\s)+$/i;
const nameOf = (s: string) => plainText(s).replace(/\([^)]*\)?/g, ' ').replace(new RegExp(AMOUNT, 'gi'), ' ').replace(/\b(\d+[\d./]*|½|¼)\s*(tbsp|tsp|cups?|bowls?|slices?|glass(es)?|scoops?|katoris?|pieces?|small|medium|large)?\b/gi, ' ').replace(/[≈~|:.]/g, ' ').replace(/^\s*(?:(?:of|a|an|cup|bowl|slices?|handful|plate|cooked|steamed)\s+)+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();

type Part = { item: Item; said: boolean } | { other: string };
function readCell(cell: string, facts: FoodFacts, context: string): Part[] {
  return itemsOf(cell).map((s) => {
    // "30 g peanuts (or roasted chana)", "apple or pear": the first of them that has figures.
    const options = [s, ...s.split(/\s*\(?\bor\b\s*|(?<=[a-z]{3})\s*\/\s*(?=[a-z]{3})/i)];
    for (const o of options.length > 2 ? options.slice(1) : options) {
      const r = readItem(o, facts, context);
      if (r) return { item: { food: r.food, amount: r.amount, prep: r.prep }, said: r.said };
    }
    return { other: s.replace(/^(?:and|with|plus)\s+/i, '') };
  });
}

// ---- the day's portions --------------------------------------------------------------------------------------------

export type Limits = {
  soyaCap: number | null; proteinG: number | null; kcal: number | null; message: string;
  person?: Person; // without it no food is added
  day?: string | null; // the last answer in this chat that added up a day of food
  energy?: { bmrKcal: number; maintenanceKcal: number; floor: unknown } | null; // how the plan's kcal were worked out
  last?: string | null; // the last answer in this chat
  proteinFrom?: number | null; // the low end of the plan's useful protein range
  foodOnly?: boolean; // they just answered "food only": the foods that do it come next
  reachNote?: string | null; // the plan's own note that food alone will hardly reach the protein target
  proteinRule?: { perKg: number; kg: number; top: number } | null; // how the protein target was worked out
  conditions?: boolean; // a saved health condition
  askedCarbs?: boolean; // with diabetes, whether a food with carbs suits them
  fill?: boolean; // a day written for them: what closes its protein gap goes into the table, not under it
  weightGoal?: string | null; easyPace?: boolean; // on a cut, going over the energy is no daily habit
};
/** Who the day is for. [terms]: food words they must not be offered (restrictedTerms). [saved]: foods in their diary and planned meals. */
export type Person = { diet: string | null; terms: string[]; saved: string; savedCodes: string[]; said: string[]; kitchen: Kitchen | null; kidney: boolean;
  noSoaking?: boolean; quick?: boolean; lowBudget?: boolean; doctor?: boolean; powder?: 'no' | 'offer' | 'plant' | null; askPowder?: boolean; shakes?: number }; // powder null: said nothing we can rely on, so none is offered

const NOT_LIKED = /\b(dislikes?|hates?|don'?t (?:like|eat|want|have|use|add|include|give|put|suggest)|doesn'?t (?:like|eat|want)|do not (?:like|eat|want|use|add|include|give|put|suggest)|does not (?:like|eat)|can'?t (?:eat|have|stand)|cannot eat|avoids?|allerg\w*|intoleran\w*|no|not|without|never|sick of|bored of|tired of|(?:can'?t|cannot) (?:get|find|afford)|(?:too|so|very) (?:costly|expensive|pricey)|ran out of)\b/i;
// Turned down in this very message, named beside the refusal: "paneer is too costly", "I don't like oats", "without rice".
const TURNED_DOWN = /\b(?:without|dislikes?|hates?|(?:don'?t|do not) (?:like|want|eat|have)|(?:can'?t|cannot) (?:eat|have|stand|get|find|afford)|allergic to|(?:sick|bored|tired) of|ran out of)\s+((?:[a-z]+\s?){1,4})|((?:[a-z]+\s?){1,3})\s(?:is|are) (?:(?:too|so|very|getting|really) )?(?:costly|expensive|pricey)/gi;
// "Without rice" is brown rice, too; the plain words of a food's name ("cooked", "dry") refuse nothing.
const refusedWords = (s: string) => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/s$/, '')).filter((w) => !/^(?:cooked|boiled|roasted|flour|green|bean|chunk|breast|seed|food|meal|protein|today|that|this|with|anything|something|much|more|very|corn|flake|sweet|cooking|kidney|broken|wheat|counted)$/.test(w));
const turnedDown = (message: string, f: Food) => [...plainText(message.replace(/’/g, "'")).matchAll(TURNED_DOWN)].some((m) => f.re.test(m[1] ?? m[2]) || refusedWords(m[1] ?? m[2]).some((w) => new RegExp(`\\b${w}\\b`, 'i').test(f.name.replace(/\(.*/, ''))));
/** The parts of what they said that turn food down: "I don't want whey, suggest paneer, curd or milk" refuses whey only. */
const refusals = (said: string[]) => said.flatMap((x) => plainText(x.replace(/’/g, "'").replace(/\bno (?:beef|pork)(?:,? (?:or|and|no) (?:beef|pork))?\b/gi, ' ')).split(/[.?!;\n]+|\bbut\b|(?<!\b(?:not|never|don't|dont|doesn't|can't|cannot|won't|no|to) (?:ever )?)\b(?=(?:(?:can|could|should|shall|may) (?:i|we|you)\b|maybe|suggest|give me|using|use|include|add|prefer|what about|how about|plan|make|instead)\b)|,\s*(?=(?:with|so|just|only)\b)/i))
  .flatMap((x) => { const parts = x.split(/,\s*/), fine = parts.findIndex((p, k) => k > 0 && !NOT_LIKED.test(p) && /\b(fine|ok|okay|good|love|like|enjoy|happy|i (?:do |can )?(?:eat|have))\b/i.test(p)); return fine < 0 ? [x] : [parts.slice(0, fine).join(', ')]; })
  .filter((x) => NOT_LIKED.test(x));

const POWDER = /\b(whey|casein|mass gainers?|(?:protein|plant|pea|soya?|vegan|egg)[\s\u2010-\u2014-]+(?:protein[\s-]+)?(?:powders?|isolates?|shakes?|supplements?)|protein bars?)\b/i;
// How they may call it when they turn it down; "no chilli powder" is about a spice.
const ANY_POWDER = String.raw`(?:${POWDER.source}|(?<!\b(?:chill?i|turmeric|coriander|cumin|masala|baking|cocoa|garlic|pepper|amla|mango|milk|curry) )\b(?:powders?|supplements?|shakes)\b)`;
const NO_POWDER = new RegExp(String.raw`\b(?:no|not|never|without|avoid\w*|hates?|dislikes?|skip|against|allerg\w*|(?:don'?t|do not|doesn'?t|won'?t)(?! know| mind)|can'?t (?:take|have|drink|afford|tolerate|digest))\b[^,.;?!]{0,40}?${ANY_POWDER}|${ANY_POWDER}[^,.;?!]{0,15}\b(?:is not|isn'?t|not for|does ?n[o']?t suit|upsets?|makes me)\b|\b(?:whole |real |natural |normal |just |only )?foods?[ -]only\b|\b(?:only|just) (?:from |with |through |real |natural |normal |whole |home )*foods?\b`, 'i');
/** What they last said about protein powder, newest first: 'no', 'ok' (they asked about it or take it), or null. */
export function powderSaid(newestFirst: string[]): 'no' | 'ok' | null {
  for (const x of newestFirst) for (const s of plainText(x.replace(/’/g, "'")).split(/(?<=[.?!;\n])\s*|,?\s+but\s+/).reverse()) {
    if (NO_POWDER.test(s) && !/^\s*(?:why|is|are|can|could|should|does)\b.*\?/i.test(s)) return 'no';
    if (POWDER.test(s)) return 'ok';
  }
  return null;
}
/** Asked once, when a day falls short and nobody has asked them yet (owner request 2026-12-23). */
export const POWDER_ASK = 'Would you be open to a protein powder, or do you want food only?';
export const powderOffer = (plant: boolean) => `One more option, never a must: a ${plant ? 'plant ' : ''}protein powder, a serving as its label says. ${SUPPLEMENT_SAFETY_LINE}`;
const powderLine = (p: Person): string[] => (p.powder !== 'offer' && p.powder !== 'plant' ? [] : [p.askPowder ? POWDER_ASK : powderOffer(p.powder === 'plant')]);
// A refusal worth keeping: "I don't want whey", "no powder please", never a question, a passing "not today" or "I eat only home food".
const KEEP_NO = new RegExp(String.raw`\b(?:don'?t|do not|never|won'?t|will not) (?:ever )?(?:want|like|use|take any|touch)\b[^,.;?!]{0,40}?${ANY_POWDER}|\bno (?:more )?${ANY_POWDER}|${ANY_POWDER}[^,.;?!]{0,10}\bnot for me\b|\bhates? ${ANY_POWDER}`, 'i');
/** Their own yes or no to protein powder in this message, to be remembered; [asked]: the coach's last message put the question. Asking about powder is neither. */
export function powderAnswer(message: string, asked: boolean): 'yes' | 'no' | null {
  const t = plainText(message.replace(/’/g, "'")).trim();
  if (powderSaid([t]) === 'no' && t.split(/(?<=[.?!;\n])\s*|,?\s+but\s+/).some((s) => !s.includes('?') && KEEP_NO.test(s) && !/\b(?:today|tonight|right now|for now|this (?:week|time|meal|month))\b/i.test(s))) return 'no';
  if (POWDER.test(t) && !t.includes('?') && /^(?:yes\W+)?i(?:'m| am| can| could| do|'ve| have)?(?: \w+)? (?:take|taking|drink|use|using|started|start|okay|ok|fine|open|happy|bought|want)\b/i.test(t)) return 'yes';
  if (!asked || t.length > 80) return null;
  if (!t.includes('?') && powderSaid([t]) === 'no') return 'no';
  if (/^(?:no|nope|nah|nahi|nahin|not (?:really|now|for me)|never|(?:just |only )?food|neither)\b(?! problem| issue| worries)/i.test(t)) return 'no';
  return /^(?:yes|yeah|yep|yup|sure|haan|i(?:'m| am) (?:open|ok|okay|fine)|open to it|powder|either)\b/i.test(t) ? 'yes' : null;
}
/** The protein their plan says to aim for first, where food alone hardly reaches the target (live v99: 172 g in one answer, 125 g in the next). */
export const firstAim = (reachNote?: string | null): number | null => Number(/(?:Aim for|Take) (\d+) g/.exec(reachNote ?? '')?.[1]) || null;
/** "Your target of 172 g can be met entirely with whole foods": wrong for a plan whose note says food will hardly reach it. */
const ALL_FROM_FOOD = /\b(?:protein|targets?|goals?|\d+ ?g)\b[^.!?\n]*\b(?:can|could|will|is|are|easily)\b[^.!?\n]*\b(?:met|reach\w*|hit|cover\w*|achiev\w*|possible|doable|enough)\b[^.!?\n]*\b(?:foods?|meals?|vegetarian|diet|without)\b|\byou can\b[^.!?\n]*\b(?:meet|reach|hit|cover|get|achieve)\b[^.!?\n]*\b(?:targets?|goals?|all (?:of )?(?:your|the) protein|\d+ ?g)\b[^.!?\n]*\b(?:foods?|meals?|vegetarian|diet|without)\b/i;
const overclaims = (s: string) => ALL_FROM_FOOD.test(plainText(s)) && !/\b(?:can(?:no|['’])t|can not|won['’]t|will not|couldn['’]t|not|hard(?:ly)?|difficult|tough)\b[^.!?:;,]{0,25}\b(?:reach\w*|meet|met|hit|cover\w*|get|achiev\w*|possible|doable|enough)\b|\b(?:is|are|be) (?:\w+ )?(?:hard|difficult|tough|a stretch)\b/i.test(s);
/** Without such claims. Only for a reply about protein ("you can hit your sleep goal without screens" stays), and a line keeps its exact text when nothing goes. */
const withoutOverclaim = (reply: string, bad = overclaims) => !/protein|\d ?g\b/i.test(reply) ? reply : reply.split('\n').map((l) => {
  const all = l.includes('|') ? [] : l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/);
  const kept = all.filter((s) => !bad(s));
  return kept.length === all.length ? l : kept.join(' ');
}).join('\n');
/** "This covers your protein and energy needs for the day" under one lunch of 18 g (live v92): what a day has is worked out from the food data, never said by the AI. */
const DAY_COVERED = /\b(?:(?:covers|meets|hits|reaches|satisfies|fulfill?s|completes)|(?:these|those|they|together)\b[^.!?,;]{0,30}\b(?:cover|meet|hit|reach|satisfy|fulfill?|complete)|(?:gives|provides) you)\s+(?:all |most |almost |nearly |of )*(?:your|the)\b[^.!?,;]{0,40}\b(?:protein|energy|calori\w*|kcal|nutrition\w*|macros?|nutrients?)\b(?=[^.!?;]*\b(?:day|daily|today)\b)(?=[^.!?;]*\b(?:needs?|targets?|goals?|requirements?)\b)[^.!?,;]*/i;
const coversDay = (s: string) => DAY_COVERED.test(plainText(s)) && !/\b(?:not|never|no|hardly|only if|until)\b|n['’]t\b/i.test(s);
const withoutDayClaim = (reply: string) => withoutOverclaim(reply.replace(/,? (?:which|and (?:this|that|it)) (?=(?:covers|meets|hits|reaches|satisfies|fulfill?s)\b)[^.!?\n|]*/gi, (m) => (coversDay(m) ? '' : m)), coversDay);
/** The model's answer without the powder it offers someone who said no; "without whey" may stay. */
function withoutPowder(reply: string): string {
  const offers = (x: string) => POWDER.test(plainText(x)) && !/\b(no|not|without|never|skip|instead of|rather than|don['’]?t|need(?:ing)? no)\b/i.test(x);
  const left = reply.split('\n').flatMap((line) => {
    if (!offers(line)) return [line];
    if (line.includes('|')) {
      const cut = cellsOf(line).map((c) => (offers(c) ? c.split(/\s*\+\s*/).filter((x) => !offers(x)).join(' + ') : c));
      return cut.slice(1).some((c) => /[a-z]/i.test(c)) || !cellsOf(line).slice(1).some((c) => /[a-z]/i.test(c)) && cut[0] ? [join(cut)] : [];
    }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(line)![0];
    const kept = line.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => !offers(s)).join(' ');
    return kept.trim() ? [mark + kept] : [];
  }).join('\n');
  return /[a-z]/i.test(left) ? left : reply;
}

/** Protein foods the code may add to a day: allowed by diet, allergies, dislikes and kitchen, and not in it yet. */
function addable(items: Item[], facts: FoodFacts, p: Person): Food[] {
  const words = (f: Food) => new RegExp(`\\b(?:${f.name.replace(/\(counted.*\)/, '').replace(/\b(cooked|dry|raw|boiled|breast|chunks|kidney|beans)\b/g, '').match(/[a-z]+/g)!.join('|')})s?\\b`, 'i');
  const group = p.terms.some((t) => /\b(pulses?|legumes?|lentils?|beans?|dals?)\b/i.test(t));
  const refused = refusals(p.said);
  // Tofu and soya milk are for those who eat no paneer or milk: an offer the others did not ask for.
  const no = (food: string) => restrictedMentions(food, p.terms).length > 0, noSoya = refusals(p.said).some((r) => /\bsoy/i.test(r));
  return [...FOODS, SPROUTS].filter((f) => (f.fit === 'protein' || f.name === SOYA_MILK && no('milk')) && f.state !== 'dry' && !(noSoya && /tofu|soya/.test(f.name)) && !/^(?:besan|cooked \w+ dal$|hung curd)/.test(f.name) && (f.name !== 'firm tofu' || no('paneer')) && (!p.quick || QUICK.test(f.name)) && known(facts, f) &&
    !items.some((i) => i.food.re.test(f.name) || f.re.test(i.food.name)) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !(group && /dal|chana|rajma|soya|moong/.test(f.name)) && !refused.some((x) => f.re.test(x) || words(f).test(x)) &&
    // Meat, fish and eggs only for someone whose saved diet has them.
    (!/chicken|fish/.test(f.name) || p.diet === 'non_vegetarian') && (!/egg/.test(f.name) || p.diet === 'non_vegetarian' || p.diet === 'eggitarian') &&
    (!p.lowBudget || !DEAR.test(f.name)) && (!p.kitchen || makeable(f.name, p.kitchen.have)) && (f !== SPROUTS || !p.noSoaking));
}
/** What the smallest budget leaves out, as sign-up says it. */
const DEAR = /paneer|tofu|chicken|fish|almonds|walnuts|cashews|pistachios|quinoa/;
/** Money is short in this very message. */
/** "No budget constraint", or 800 rupees for a day: money is not short, whatever sign-up says. Without either, null. */
export function moneySaid(message: string): 'tight' | 'free' | null {
  if (/\b(?:no|without|not? (?:a|any)) (?:tight )?budget (?:constraints?|limits?|issues?|problems?|restrictions?)\b|\b(?:budget|money|cost|price) (?:is |are )?(?:not |no |isn'?t |is ?n'?t )(?:a |an |any )?(?:constraints?|limits?|issues?|problems?)\b/i.test(message)) return 'free';
  const rupees = [...message.matchAll(/(?:₹|\brs\.?|\binr) ?(\d[\d,]*)|(\d[\d,]*) ?(?:₹|rs\b|rupees?\b|inr\b)/gi)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, '')));
  if (rupees.some((r) => r >= 400) && /\bday\b|\bdaily\b/i.test(message) && !/\b(?:week|month)/i.test(message) && !/\b(?:ch(?:ea|e)p\w*|costly|expensive|afford\w*|tight)\b/i.test(message)) return 'free';
  return CHEAPER.test(message) ? 'tight' : null;
}
export const CHEAPER = /\b(?:ch(?:ea|e)p\w*|(?<!\b(?:no|without) )budget|costly|expensive|pricey|afford\w*|low[- ]cost|sast[aei]|meh[ae]?ng\w*|costs? less|\d+ ?(?:rupees?|rs)|rs\.? ?\d+)\b|₹/i;

const SOYA_MILK = 'unsweetened soya milk';
/** What is on the plate in about ten minutes. */
const QUICK = /^(?:dry oats|muesli|corn flakes|slice of|dry poha|milk|unsweetened soya milk|curd|hung curd|paneer|firm tofu|boiled egg|dry soya|roasted chana|peanut|almonds|cashews|walnuts|banana|apple|orange|guava|papaya|cucumber|tomato|carrot)/;

/** Soya chunks over all [items] within the plan's limit, scaled down in 5 g steps. True when something was cut. */
function capSoya(items: Item[], cap: number | null): boolean {
  const soya = items.filter((i) => i.food.code === SOYA);
  const sum = soya.reduce((n, i) => n + i.amount, 0);
  if (!cap || sum <= cap) return false;
  for (const i of soya) i.amount = Math.max(5, Math.floor((i.amount * cap) / sum / 5 + 1e-6) * 5);
  return true;
}

// Breakfast, lunch and dinner once each: one day. Anything else is a meal, a list or alternatives, never fitted.
// "Breakfast, Mid-morning, Lunch, Evening": the evening meal is that day's dinner.
const asDinner = (labels: string[]): string[] => {
  const evening = labels.flatMap((x, n) => (/^\W*(?:late )?(?:evening|night)(?: meal)?\W*(?:\(|$)/i.test(x) ? [n] : []));
  return evening.length === 1 && labels.some((x) => /breakfast/i.test(x)) && labels.some((x) => /lunch/i.test(x)) && !labels.some((x) => /dinner|supper/i.test(x)) ? labels.map((x, n) => (n === evening[0] ? 'Dinner' : x)) : labels;
};
const oneDay = (labels: string[]) => [/breakfast/i, /lunch/i, /dinner|supper/i].every((m) => labels.filter((x) => m.test(x)).length === 1);
// What the person says they eat or ate, not "what should I eat".
const EATS = /(?<!\b(?:should|can|could|must|may|do|did|to|if|will|what) )\b(?:i|we)(?:['’]ve|['’]m| have| am| usually| normally| currently| already| just| only| also)*\s+(?:eat|ate|had|eaten|having|eating|drink|drank|take|have(?=\s+(?:\d|an?\b|one\b|two\b|three\b|four\b|half\b|only\b|just\b)))\b/i;
const namesFood = (x: string) => FOODS.some((f) => f.re.test(x) && !f.not?.test(x)) || UNCHECKED.test(x);
/** "100 g paneer and 2 rotis": foods with figures, their amounts and nothing else. "Paneer for weight loss", "raw chicken" and "my dinner" are not. */
export const onlyFoods = (text: string): boolean => {
  const items = itemsOf(plainText(text).replace(/^(?:the|a|an|some|one) (?=[a-z])/i, '')).map((x) => x.replace(/^and /i, ''));
  return text.length < 200 && items.length > 0 && items.length < 9 && items.every((x) => {
    const f = FOODS.find((o) => o.re.test(x) && !o.not?.test(x));
    return !!f && !UNCHECKED.test(x) && !/[a-z]/i.test(x.replace(new RegExp(f.re.source, 'gi'), ' ').replace(new RegExp(AMOUNT, 'gi'), ' ').replace(/\b(?:one|two|three|four|five|six|half|an?|of|cups?|bowls?|katoris?|glass(?:es)?|slices?|pieces?|pcs|tbsp|tsp|small|medium|large|big|whole|breast|cooked|boiled|plain|fresh|steamed|homemade)\b/gi, ' '));
  });
};
/**
 * A question about one plate, read whole: "Is my mess lunch of dal rice curd and sabzi enough protein?" (live v94 left it to the
 * AI, which said "will fall short" and then "is close"). [sides] have no checked figure and are named as not counted; with
 * anything else in the message it is another question: null. [verdict]: they ask if it is enough, not only how much it is.
 */
const PLATE = /\b(?:breakfast|lunch|dinner|meal|thali|plate)\b/i;
const PLATE_SIDE = /^(?:(?:\d+|an?|one|two|some|mixed|green) )*(?:(?:cups?|bowls?|katoris?|pieces?) (?:of )?)?(?:(?:mixed|green|veg|aloo|seasonal) )*(?:sabzi|sabji|subzi|bhaji|vegetables?|veggies|veg|salad|papad|pickle|achar|chutney|sambar|rasam|buttermilk|chaas)$/i;
// Foods said in a row, "dal rice curd sabzi". Curd rice, paneer sabzi and rajma salad are dishes: never split.
const ROW = /\b(dal|rice|rotis?|chapatis?) (?=(?:dal|rice|curd|dahi|rotis?|chapatis?|sabzi|sabji|rajma|chole|sambar)\b)|\b(rajma|chole|sabzi|sabji|curd|dahi) (?=(?:dal|rotis?|chapatis?|curd|dahi)\b)|\b(rajma|chole) (?=rice\b)/g;
export function readPlate(message: string): { foods: string[]; sides: string[]; verdict: boolean } | null {
  const text = plainText(message).toLowerCase().replace(/['’]s\b/g, ' is'), verdict = /\benough\b/.test(text);
  if (message.length > 200 || !PLATE.test(text) || !verdict && !/\bhow (?:much|many)\b[^.?!]*\b(?:protein|calories|kcal)\b/.test(text)) return null;
  const parts = text.replace(/[.?!:;\n]+/g, ', ').replace(ROW, (x) => x.trim() + ', ')
    .replace(/\bhow (?:much|many)\b|\b(?:hi|hey|coach|please|is|are|was|were|will|be|it|its|this|that|these|the|my|our|there|in|at|from|for|of|on|to|me|i|we|do|does|did|get|had|have|has|ate|got|only|just|today|enough|protein|calories|kcal|mess|canteen|hostel|pg|breakfast|lunch|dinner|meal|thali|plate)\b/g, ' ')
    .split(/,|\+|&|\b(?:and|with|plus)\b/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const sides = parts.filter((x) => PLATE_SIDE.test(x)), foods = parts.filter((x) => !PLATE_SIDE.test(x));
  return foods.length && foods.every(onlyFoods) ? { foods, sides, verdict } : null;
}
const theirDay = (message: string) => plainText(message).split(/[.?!\n]+/).some((x) => EATS.test(x) && namesFood(x));

// Energy kept free for each food without figures, so raising the others does not go over the day's energy by its amount.
// ponytail: one rough number for every dish; give the food a row in public.foods when it matters.
const UNKNOWN_KCAL = 150;

/**
 * Portions of a day the coach plans: no larger than one meal's, and moved until the day has the plan's protein within its
 * kcal (owner request 2026-12-23). Protein foods already in the day go up, the leanest first; when the energy is used up,
 * grains, nuts and oats come down to make room. [meals]: the items by meal. [unknown]: foods without figures.
 * [atLimits]: no food was held at an amount the person gave, so a day still short is short because of the limits.
 * [added]: the one protein food put in when raising portions was not enough (owner request 2026-12-23).
 */
// Not in the table's foods: "100 g sprouts" is a wet weight, and the data has moong's dry one.
const SPROUTS: Food = g('moong sprouts', 'FDC174256', /\bsprout(?:s|ed)\b|\bmoong\b/i, 30, 50, 10, { fit: 'protein' });
const SNACKS = /^(milk|unsweetened soya milk|curd|roasted chana.*|moong sprouts)$/;
const NEW_SNACK = 'a snack';
/** A food as a coach says it: "30 g roasted chana", "a bowl of steamed sprouts from 30 g dry moong". */
const spoken = (i: Item) => (i.food === SPROUTS ? `a bowl of steamed sprouts (from ${i.amount} g dry moong)` : label(i).replace(' (counted as dry chana)', ''));

type Change = { item: Item; meal: number; less?: { item: Item; amount: number; meal: number }; protein: number; kcal: number };
/**
 * What a coach would tell a client whose day stays short (owner request 2026-12-23): up to three changes, each on top of
 * the one before, a protein food added or taken in place of some grain or nuts, inside the plan's energy, normal
 * portions and the soya limit. [over]: one food more, when they accept going over their energy.
 */
function closeGap(day: Item[][], names: string[], facts: FoodFacts, l: Limits, fixed: (i: Item) => boolean, unknown: number) {
  const meals = day.map((p) => p.map((i) => ({ ...i }))), labels = [...names];
  if (!labels.some((x) => /snack/i.test(x))) (labels.push(NEW_SNACK), meals.push([]));
  const row = (p: Item[], m: Macro) => Math.round(p.reduce((n, i) => n + value(facts, i, m), 0));
  const total = (m: Macro) => meals.reduce((n, p) => n + row(p, m), 0); // rounded per meal, as the table shows it
  const grams = (of: Item[], code: string) => of.reduce((n, x) => n + (x.food.code === code ? x.amount * x.food.per : 0), 0);
  const most = l.kcal! * 1.03 - unknown * UNKNOWN_KCAL, foods = addable([], facts, l.person!), done = new Set<string>(), cutOnce = new Set<Item>();
  const saved = (f: Food) => f.re.test(l.person!.saved) || l.person!.savedCodes.includes(f.code);
  const slots = (f: Food) => {
    const where = f.name === 'curd' ? /breakfast|lunch|dinner|supper|snack/i : SNACKS.test(f.name) ? (/milk$/.test(f.name) ? /breakfast|snack|bed/i : /snack/i) : /egg/.test(f.name) ? /breakfast|snack/i : /lunch|dinner|supper/i;
    // The meal with the least protein first, so the day also spreads better.
    return labels.flatMap((x, n) => (where.test(x) && !meals[n].some((i) => i.food.code === f.code) ? [n] : [])).sort((a, b) => row(meals[a], 'protein_g') - row(meals[b], 'protein_g')).slice(0, 1);
  };
  const next = (limit: number): Change | undefined => {
    const before = { p: total('protein_g'), k: total('kcal') }, gap = l.proteinG! - before.p, tries: Change[] = [];
    for (const food of foods) for (const meal of done.has(food.code) ? [] : slots(food)) {
      const room = Math.min(food.max, 2 * food.max - grams(meals.flat(), food.code) / food.per, food.code === SOYA ? (l.soyaCap ?? 0) - grams(meals.flat(), SOYA) : Infinity);
      for (let amount = Math.ceil(food.portion / 2 / food.step) * food.step; amount <= room; amount += food.step) {
        const item: Item = { food, amount, prep: '' };
        meals[meal].push(item);
        const over = total('kcal') - limit;
        // Room is made with one grain or nut: down to half a usual portion, or a small serving left out where the meal has more.
        const options = over <= 0 ? [undefined] : meals.flatMap((p, n) => p.filter((i) => i.food.fit === 'energy' && !fixed(i) && !cutOnce.has(i)).flatMap((i) => {
          const cut = Math.ceil(over / value(facts, { ...i, amount: i.food.step }, 'kcal')) * i.food.step;
          if (i.amount - cut >= i.food.portion / 2) return [{ item: i, amount: cut, meal: n }];
          return cut <= i.amount && i.amount <= i.food.portion && p.length > 1 && !(/lunch|dinner|supper/i.test(labels[n] ?? '') && !p.some((x) => x !== i && x.food.fit === 'energy' && GRAIN.test(x.food.name))) ? [{ item: i, amount: i.amount, meal: n }] : [];
        }));
        for (const less of options) {
          if (less) less.item.amount -= less.amount;
          if (total('kcal') <= limit) tries.push({ item, meal, less, protein: total('protein_g') - before.p, kcal: total('kcal') - before.k });
          if (less) less.item.amount += less.amount;
        }
        meals[meal].pop();
      }
    }
    // The biggest gain, never more than is missing. When it brings at least half as much, first a food they already eat,
    // then one the day does not have yet; and the second change is a snack when the day has none.
    const score = (c: Change) => Math.min(c.protein, gap) - Math.max(0, c.protein - gap) / 10 - c.kcal / 1000;
    const good = tries.filter((c) => c.protein >= (c.less ? 5 : 3)).sort((a, b) => score(b) - score(a));
    const near = good.filter((c) => score(c) * 2 >= score(good[0])), has = (c: Change) => day.flat().some((i) => i.food.code === c.item.food.code);
    return (done.size === 1 && labels.length > names.length ? good.find((c) => labels[c.meal] === NEW_SNACK) : undefined)
      ?? near.find((c) => saved(c.item.food) && !has(c)) ?? near.find((c) => !has(c)) ?? good[0];
  };
  const take = (c: Change) => { meals[c.meal].push(c.item); if (c.less) (c.less.item.amount -= c.less.amount, cutOnce.add(c.less.item)); done.add(c.item.food.code); };
  const changes: Change[] = [];
  while (changes.length < 3 && total('protein_g') < l.proteinG!) {
    const c = next(most);
    if (!c) break;
    take(c);
    changes.push(c);
  }
  const end = { protein: total('protein_g'), kcal: total('kcal') };
  const over = end.protein < l.proteinG! && !unknown ? next(end.kcal + 250) : undefined;
  return { changes, end, over, labels, meals };
}

export const GAP_TITLE = '**How to close the gap with food:**';
/** [closeGap] in words. Every figure is worked out from the food data. */
function coachGap(day: Item[][], names: string[], facts: FoodFacts, l: Limits, fixed: (i: Item) => boolean, unknown: number): { lines: string[]; used: Food[] } {
  const p = l.person!, { changes, end, over, labels } = closeGap(day, names, facts, l, fixed, unknown);
  const protein = day.map((x) => Math.round(x.reduce((n, i) => n + value(facts, i, 'protein_g'), 0))), now = protein.reduce((n, x) => n + x, 0);
  const at = (n: number) => { const x = labels[n].replace(/[*_]|\s*\(.*\)/g, '').trim().toLowerCase(); return x === NEW_SNACK ? `as ${x}` : /snack/.test(x) ? `in your ${x}` : `at ${x}`; };
  const less = (c: NonNullable<Change['less']>) => (c.item.food.unit === 'pc' ? `${c.amount} ${c.amount > 1 ? c.item.food.many!.replace(/ \(.*\)/, '') : c.item.food.name.replace(/ \(.*\)/, '')}` : `${c.amount} g ${c.item.food.name}`);
  const cost = (k: number) => (Math.abs(k) <= 25 ? 'about the same calories' : `${Math.abs(k)} kcal ${k > 0 ? 'more' : 'less'}`);
  const lines: string[] = [];
  if (changes.length) {
    lines.push('', GAP_TITLE, ...changes.map((c) => {
      const what = !c.less ? `Add ${spoken(c.item)} ${at(c.meal)}` : c.less.meal === c.meal ? `${at(c.meal).replace(/^[a-z]/, (x) => x.toUpperCase())}, have ${spoken(c.item)} in place of ${less(c.less)}` : `Add ${spoken(c.item)} ${at(c.meal)}, and have ${less(c.less)} less ${at(c.less.meal)}`;
      return `- ${what}: ${c.protein} g more protein, ${cost(c.kcal)}.`;
    }), '', `With ${['', 'that change', 'both', 'all three'][changes.length]}, the day has about ${end.protein} g of protein and ${end.kcal.toLocaleString('en-US')} kcal.${l.proteinFrom && end.protein >= l.proteinFrom ? ` That is inside your plan's useful range, which starts at ${l.proteinFrom} g.` : ''}`);
  }
  const left = l.proteinG! - end.protein, more: string[] = [];
  if (left > 0) {
    if (unknown) more.push(`${changes.length ? `About ${left} g is still missing. ` : ''}Some foods in this day have no checked figures, so I kept room for their calories, and the real gap may be smaller.`);
    else more.push(changes.length ? `About ${left} g is still missing, and your calories leave little room for more.` : day.flat().reduce((n, i) => n + value(facts, i, 'kcal'), 0) < l.kcal! - 60 || p.kitchen && left > 20 ? `The foods that fit you and your kitchen bring no more protein than this in normal portions.${p.kitchen && !p.kitchen.mess.length ? cookedFor(facts, l) : ''}` : 'Your calories leave no room for more protein from the foods that fit you.');
  }
  // A target food cannot reach is said plainly, with the first step the plan itself names (owner request 2026-12-23).
  const step = /Take (\d+) g as your target/.exec(l.reachNote ?? '')?.[1];
  if (l.proteinFrom && !(changes.length && end.protein >= l.proteinFrom)) more.push(now >= l.proteinFrom ? `Your plan's useful range starts at ${l.proteinFrom} g, so this day is already inside it.`
    : step ? `So take ${step} g as your target for now: that is about what food reaches inside your calories. ${l.proteinFrom} g, where your plan's useful range starts, is the next step.`
    : `Aim for ${l.proteinFrom} g first, where your plan's useful range starts.`);
  if (over && l.weightGoal === 'cut') more.push(`On a hard training day you can add ${spoken(over.item)} ${at(over.meal)}: ${over.protein} g more protein and ${over.kcal} kcal more. Not every day, or your fat loss slows.${l.easyPace ? '' : ' An easier pace leaves more room for food; ask me to change it.'}`);
  else if (over) more.push(`If you are fine with going over your calories, add ${spoken(over.item)} ${at(over.meal)}: ${over.protein} g more protein and ${over.kcal} kcal more.`);
  if (more.length) lines.push('', more.join(' '));
  // Spreading is a habit of its own and adds nothing to the total.
  const main = labels.flatMap((x, n) => (/breakfast|lunch|dinner|supper/i.test(x) && n < day.length && protein[n] > 0 ? [{ x: at(n).replace(/^at /, ''), g: protein[n] }] : [])).sort((a, b) => a.g - b.g), top = main[main.length - 1];
  if (!l.fill && main.length > 1 && main[0].g < 20 && top.g >= 2 * main[0].g && !changes.some((c) => at(c.meal) === `at ${main[0].x}`)) lines.push('', `Spread it out too: ${main[0].x} has ${main[0].g} g and ${top.x} ${top.g} g. Move a protein food from ${top.x} to ${main[0].x}; the total stays the same, but every meal then has its share.`);
  if (p.shakes && p.powder !== 'no') lines.push('', `The ${p.shakes > 1 ? `${p.shakes} protein shakes` : 'protein shake'} a day in your plan ${p.shakes > 1 ? 'are' : 'is'} not in this table.`);
  else lines.push(...powderLine(p).flatMap((x) => ['', x]));
  return { lines, used: [...changes.map((c) => c.item.food), ...(over ? [over.item.food] : [])] };
}

function fitDay(meals: Item[][], labels: string[], facts: FoodFacts, l: Limits, unknown: number): { atLimits: boolean; added?: { item: Item; meal: number }; removed?: Item[]; tips?: { lines: string[]; used: Food[] } } {
  const asked = itemsOf(plainText(l.message)).map((x) => readItem(x, facts)).filter((x) => x?.said);
  const free = meals.flat().filter((i) => !asked.some((x) => x!.food.code === i.food.code && x!.amount === i.amount));
  for (const i of free) i.amount = Math.min(i.amount, i.food.max);
  if (!l.proteinG || !l.kcal) return { atLimits: false };
  const atLimits = free.length === meals.flat().length;
  const sum = (m: Macro) => meals.flat().reduce((n, i) => n + value(facts, i, m), 0);
  // As the table shows it: rounded per meal.
  const protein = () => meals.reduce((n, p) => n + Math.round(p.reduce((k, i) => k + value(facts, i, 'protein_g'), 0)), 0);
  const step = (i: Item, m: Macro) => (i.food.step * i.food.per * num(facts, i.food.code, m)!) / 100;
  const lean = (i: Item) => step(i, 'protein_g') / step(i, 'kcal');
  const most = l.kcal * 1.03 - unknown * UNKNOWN_KCAL;
  const fits = (i: Item) => sum('kcal') + step(i, 'kcal') <= most;
  const grams = (of: Item[], code: string) => of.reduce((n, x) => n + (x.food.code === code ? x.amount * x.food.per : 0), 0);
  // One step more of a food: within one meal's portion, twice that over the day, and the plan's soya limit.
  const canGrow = (i: Item) => {
    const { code, step: s, per, max } = i.food, meal = meals.find((p) => p.includes(i))!, all = meals.flat();
    return grams(meal, code) + s * per <= max * per && grams(all, code) + s * per <= 2 * max * per && !(code === SOYA && grams(all, SOYA) + s > (l.soyaCap ?? 0));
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
  // Still far over ("2,913 kcal" on a cut of 2,290, test bank 2026-12-23): whole foods go, first one the day has several
  // times, then the least lean, never the last of a meal.
  const removed: Item[] = [];
  for (let n = 0; n < 20 && sum('kcal') > l.kcal * 1.1; n++) {
    const times = (i: Item) => meals.flat().filter((x) => x.food === i.food).length;
    const left = (i: Item) => { const m = meals.find((x) => x.includes(i))!; return m.length > 1 ? m.reduce((k, x) => k + (x === i ? 0 : value(facts, x, 'protein_g')), 0) : -1; };
    // The only grain of lunch or dinner goes last: a dinner of curd and tomato (110 kcal) is no dinner (new set 2026-12-30).
    const grain = (i: Item) => { const n = meals.findIndex((x) => x.includes(i)); return Number(/lunch|dinner/i.test(labels[n]) && i.food.fit === 'energy' && !meals[n].some((x) => x !== i && x.food.fit === 'energy')); };
    const pick = free.filter((i) => left(i) >= 0).sort((a, b) => grain(a) - grain(b) || Number(left(b) >= 12) - Number(left(a) >= 12) || times(b) - times(a) || lean(a) - lean(b))[0]; // no meal is left without protein
    if (!pick) break;
    const meal = meals.find((m) => m.includes(pick))!;
    meal.splice(meal.indexOf(pick), 1), free.splice(free.indexOf(pick), 1), removed.push(pick);
  }
  if (l.person?.kidney) return { atLimits: false, removed }; // how much protein is their doctor's call: nothing is pushed up
  const raise = () => {
    const items = meals.flat();
    let best = protein(), kept = items.map((i) => i.amount);
    for (let n = 0; n < 400 && best < l.proteinG!; n++) {
      const up = free.filter((i) => i.food.fit === 'protein' && canGrow(i)).sort((a, b) => lean(b) - lean(a));
      // Every protein food at its limit: grains, nuts and oats add what still fits in the day's energy.
      const pick = up.length ? up.find(fits) : free.filter((i) => i.food.fit === 'energy' && canGrow(i) && fits(i)).sort((a, b) => lean(b) - lean(a))[0], less = down();
      if (pick) pick.amount += pick.food.step;
      else if (up.length && less && lean(less) < lean(up[0])) less.amount -= less.food.step;
      else break;
      if (protein() > best) (best = protein(), kept = items.map((i) => i.amount));
    }
    items.forEach((i, n) => (i.amount = kept[n])); // room made for nothing is given back
  };
  const start = meals.flat().map((i) => i.amount);
  raise();
  // "Only dal and rice" is their choice of foods; "food only, no powder" is not.
  // Nor is "I only have a kettle" or "only 10 minutes".
  const onlyThese = /\bonly\b/i.test(l.message.replace(/\bonly\b(?=[^.?!,;]{0,30}\b(?:kettle|blender|mixer|mixie|microwave|cooker|stove|induction|fridge|equipment|kitchen|min\w*|hours?|time|money|rs|rupees)\b)/gi, '').replace(/\b(?:foods?|veg\w*)[ -]only\b|\bonly (?!these|this|those|the|my)(?:\w+ )?(?:foods?|veg\w*)\b/gi, ''));
  // Still short: one protein food more, the one that brings the day closest. A food they asked for goes first, and one they already eat when it brings at least half as much.
  let added: { item: Item; meal: number } | undefined;
  if (l.person && protein() < l.proteinG && !onlyThese) {
    const p = l.person, items = meals.flat(), before = protein(), after = items.map((i) => i.amount);
    const set = (amounts: number[]) => items.forEach((i, n) => (i.amount = amounts[n]));
    const tries: { item: Item; meal: number; amount: number; amounts: number[]; gain: number; saved: boolean }[] = [];
    for (const food of addable(items, facts, p).filter((f) => f !== SPROUTS)) { // a table shows eaten weights, sprouts are counted dry
      const where = /milk$/.test(food.name) ? /breakfast|snack|morning|evening|bed/i : /^roasted/.test(food.name) ? /snack/i : /curd|egg/.test(food.name) ? /breakfast|lunch|dinner|supper|snack/i : /lunch|dinner|supper/i;
      const has = (n: number) => meals[n].reduce((k, i) => k + value(facts, i, 'protein_g'), 0);
      const meal = labels.flatMap((x, n) => (where.test(x) && !(food.code === SOYA && /\bmess\b/i.test(x)) ? [n] : [])).sort((a, b) => has(a) - has(b))[0];
      if (meal === undefined) continue;
      const item: Item = { food, amount: 0, prep: '' };
      set(start);
      meals[meal].push(item), free.push(item);
      raise();
      const gain = Math.min(protein(), l.proteinG) - before;
      if (item.amount >= food.portion / 2 && (gain >= 5 || protein() >= l.proteinG)) tries.push({ item, meal, amount: item.amount, amounts: items.map((i) => i.amount), gain, saved: food.re.test(p.saved) || p.savedCodes.includes(food.code) });
      meals[meal].pop(), free.pop();
    }
    const best = tries.sort((a, b) => b.gain - a.gain)[0], pick = tries.find((t) => t.item.food.re.test(plainText(l.message))) ?? tries.find((t) => t.saved && t.gain * 2 >= best.gain) ?? best;
    set(pick?.amounts ?? after);
    if (pick) {
      pick.item.amount = pick.amount;
      meals[pick.meal].push(pick.item), free.push(pick.item);
      added = pick;
    }
  }
  for (let n = 0; n < 200 && !unknown && sum('kcal') < l.kcal * 0.93; n++) { // a food of unknown energy: the day is not filled up
    const pick = free.filter((i) => i.food.fit === 'energy' && canGrow(i) && fits(i)).sort((a, b) => a.amount / a.food.portion - b.amount / b.food.portion)[0];
    if (!pick) break;
    pick.amount += pick.food.step;
  }
  const tips = l.person && !onlyThese && l.proteinG - protein() >= 5 ? coachGap(meals, labels, facts, l, (i) => asked.some((x) => x!.food.code === i.food.code), unknown) : undefined;
  return { atLimits, added, removed, tips };
}

// ---- tables --------------------------------------------------------------------------------------------------------

type Row = { label: string; cells: Part[][]; rest: string[] };
type Built = { lines: string[]; used: Food[]; fewer?: boolean; items?: Item[]; planned?: boolean; tips?: { lines: string[]; used: Food[] }; homeMade?: string[] };
const HEAD = ['kcal', 'P (g)', 'C (g)', 'F (g)'];
const join = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;
const isItem = (p: Part): p is { item: Item; said: boolean } => 'item' in p;
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

/** "Mid-morning snack" -> "mid-morning snack"; "Dinner 2" -> "dinner"; not a meal -> ''. */
const mealOf = (label: string) => (new RegExp(`^(?:${MEAL})$`, 'i').test(plainText(label).replace(/\/.*$/, '').trim()) ? plainText(label).toLowerCase().replace(/\s*\(.*?\)|\d+/g, '').trim() : '');

/** "Lunch (~600 kcal)" -> "Lunch": a row's name without the figures the model put in it, never empty. */
const rowLabel = (x: string) => x.replace(/\s*\([^()]*\)/g, (b) => (hasFigure(b) || /\d\s*g\b/i.test(b) ? '' : b)).replace(new RegExp(String.raw`\s*[,:–—-]?\s*${FIGURE.source}`, 'gi'), '').trim() || x.replace(/\d.*$/, '').trim();

/** The meal a text names: "Change breakfast." -> "breakfast". */
const slotOf = (text: string) => /\b(breakfast|lunch|dinner|supper|(?:mid-?morning|evening|afternoon|morning) snack)\b/i.exec(plainText(text))?.[1].toLowerCase() ?? '';
/** What the day of the last food table has with this meal in the place of its own; '' without one. */
function inPlace(slot: string, kcal: number, protein: number, l: Limits, facts: FoodFacts): string {
  const was = slot ? lastDay(l, facts).filter((m) => m.label.toLowerCase() === slot) : [], day = [...(l.day ?? '').matchAll(/This day has about ([\d,]+) kcal and (\d+) g/g)].at(-1);
  return day && was.length === 1 ? ` With this in place of the ${slot} in my last table, the day has about ${(Number(day[1].replace(/,/g, '')) - was[0].kcal + kcal).toLocaleString('en-US')} kcal and ${Number(day[2]) - was[0].protein + protein} g of protein.` : '';
}
/** "A breakfast with 30 g protein": what to leave out of a meal that has far more, or how much one is short. */
const wantedProtein = (message: string) => Number(/\b(\d{2,3})\s*g(?:rams?)?\s+(?:of\s+)?protein\b/i.exec(message)?.[1] ?? 0);
/** The protein food that brings one meal to [want], with the fewest calories, in a portion that is still a portion. */
function mealFill(want: number, items: Item[], protein: number, facts: FoodFacts, l?: Limits): Item | null {
  const fits = l?.person ? addable(items, facts, l.person).filter((f) => f !== SPROUTS && !turnedDown(l.message, f) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0)) : []; // sprouts are counted by their dry weight, which nobody has on the plate
  const morning = l && slotOf(l.message) === 'breakfast' ? fits.filter((f) => /egg|paneer|milk|curd|roasted chana/.test(f.name)) : [];
  return l ? (morning.length ? morning : fits)
    .map((food) => ({ food, prep: '', amount: Math.min(food.max, food.code === SOYA ? l.soyaCap! : food.max, Math.max(food.step, Math.ceil((want - protein) / value(facts, { food, amount: 1, prep: '' }, 'protein_g') / food.step) * food.step)) }))
    .sort((a, b) => Number(protein + value(facts, b, 'protein_g') >= want * 0.95) - Number(protein + value(facts, a, 'protein_g') >= want * 0.95) || value(facts, a, 'kcal') - value(facts, b, 'kcal'))[0] ?? null : null;
}
function asFor(message: string, items: Item[], protein: number, facts: FoodFacts, l?: Limits): string {
  const want = wantedProtein(message);
  if (!want || want > 80 || items.length > 8) return '';
  if (protein < want * 0.85) {
    const fill = mealFill(want, items, protein, facts, l);
    return ` That is about ${want - protein} g short of the ${want} g you asked for.${fill ? ` Add ${label(fill)}, and it has about ${Math.round(protein + value(facts, fill, 'protein_g'))} g of protein (${Math.round(value(facts, fill, 'kcal'))} kcal more).` : ''}`;
  }
  if (protein < want * 1.25) return '';
  const g = (x: Item[], m: Macro) => Math.round(x.reduce((n, i) => n + value(facts, i, m), 0));
  const sets = Array.from({ length: 2 ** items.length - 2 }, (_, k) => items.filter((_x, i) => !((k + 1) >> i & 1))).filter((x) => g(x, 'protein_g') >= want * 0.95);
  const best = sets.sort((a, b) => g(a, 'protein_g') - g(b, 'protein_g') || b.length - a.length)[0];
  return best ? ` You asked for ${want} g: leave out ${list(items.filter((i) => !best.includes(i)).map(label))}, and it has about ${g(best, 'kcal')} kcal and ${g(best, 'protein_g')} g.` : '';
}

/** "How do I get calcium without milk?" asks for foods, not for a day that must reach the protein target. */
const aboutOther = (message: string) => MICRO.test(message) && !/\b(?:protein|calories|kcal|plan (?:my|a|the)|full day|whole day|day of eating|menu)\b/i.test(message);

/** What a mess, a tiffin or a shop can cook for someone without a stove: the protein their room cannot make. */
function cookedFor(facts: FoodFacts, l: Limits): string {
  const p = l.person!, best = addable([], facts, { ...p, kitchen: null }).filter((f) => f !== SPROUTS && !turnedDown(l.message, f) && !makeable(f.name, p.kitchen!.have) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0)).map((food): Item => ({ food, prep: '', amount: food.code === SOYA ? Math.min(food.portion, l.soyaCap!) : food.portion })).sort((a, b) => value(facts, b, 'protein_g') - value(facts, a, 'protein_g')).slice(0, 3);
  // Kept out only for its price: one that needs no stove is still named, with that said.
  const dear = p.lowBudget ? addable([], facts, { ...p, lowBudget: false }).filter((f) => DEAR.test(f.name) && !turnedDown(l.message, f)).map((food): Item => ({ food, prep: '', amount: food.portion })).sort((a, b) => value(facts, b, 'protein_g') - value(facts, a, 'protein_g'))[0] : undefined;
  return (best.length ? ` The way out is one cooked portion a day from the mess, a tiffin or a shop: ${best.map((i) => `${label(i)} (${Math.round(value(facts, i, 'protein_g'))} g of protein)`).join(', or ')}.` : '') + (dear ? ` If your money allows it, ${label(dear)} needs no stove and brings ${Math.round(value(facts, dear, 'protein_g'))} g.` : '');
}

/** The energy food of a meal made without a stove, the first that fits them; one the day does not have yet goes first. */
function noStoveBase(label: string, day: Item[], facts: FoodFacts, l: Limits): Food | undefined {
  const p = l.person!, refused = refusals(p.said), order = /breakfast|morning/i.test(label) ? ['dry oats', 'muesli', 'corn flakes', 'dry poha'] : ['cooked rice', 'dry poha', 'muesli', 'dry oats', 'corn flakes'];
  const fits = order.map((n) => FOODS.find((f) => f.name.startsWith(n))!).filter((f) => makeable(f.name, p.kitchen!.have) && known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !turnedDown(l.message, f) && !refused.some((r) => f.re.test(r)));
  return fits.find((f) => !day.some((i) => i.food === f)) ?? fits[0];
}
/** The protein food of such a meal. */
function noStoveProtein(label: string, day: Item[], meal: Item[], facts: FoodFacts, l: Limits): Food | undefined {
  const order = /breakfast|morning/i.test(label) ? /^(?:milk|curd|boiled egg|paneer|roasted chana)/ : /^(?:dry soya|paneer|boiled egg|curd|roasted chana|milk)/;
  const from = (items: Item[]) => addable(items, facts, l.person!).filter((f) => order.test(f.name) && !turnedDown(l.message, f) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0)).sort((a, b) => rank(a) - rank(b))[0];
  const rank = (f: Food) => order.source.split('|').findIndex((w) => f.name.startsWith(w.replace(/^\^\(\?:|\)$/g, '')));
  return from(day) ?? from(meal);
}
const VEG = /^(?:boiled potato|sweet potato|green peas|mushrooms|spinach|cabbage|cauliflower|okra|carrot|cucumber|tomato)/;
/**
 * The rows with only what someone without a stove can make: a food that needs one gives way to one that does not, the
 * mess meals stay as they are, and a food they asked about by name stays unless they want to cook it.
 */
function inKitchen(rows: Row[], isList: boolean, facts: FoodFacts, l: Limits): Row[] {
  const k = l.person?.kitchen;
  if (!k || theirDay(l.message) || eatsOut(l.message)) return rows;
  const theirs = /\b(?:make|cook|recipe|prepare|plan|menu)\b/i.test(l.message) ? [] : itemsOf(foodAsked(l.message)).map((x) => readItem(x, facts)).flatMap((x) => (x ? [x.food] : []));
  const day: Item[] = [];
  return rows.map((r) => {
    if (!isList && k.mess.some((m) => mealOf(r.label).includes(m))) return r;
    const gone: Food[] = [];
    let dishes = 0;
    const cells = r.cells.map((c) => c.filter((x) => {
      if (!isItem(x)) { const ok = dishFits(plainText(x.other), k.have); dishes += ok ? 0 : 1; return ok; }
      const { food } = x.item;
      if (!theirs.includes(food) && !makeable(food.name, k.have)) { gone.push(food); return false; }
      if (ON_HEAT.test(x.item.prep) || /\b(?:curry|masala|bhaji|boiled|steamed)\b/i.test(x.item.prep)) x.item.prep = ''; // plain paneer needs no pan, bhurji does
      return true;
    }));
    const meal = cells.flat().filter(isItem).map((x) => x.item), add: Food[] = [];
    if (!isList && (gone.length || dishes) && /breakfast|lunch|dinner|supper|snack|morning|evening|meal/i.test(r.label)) {
      const has = (fit: Food['fit']) => meal.some((i) => i.food.fit === fit);
      const base = /breakfast|lunch|dinner|supper|\bmeal\b/i.test(r.label) && !has('energy') ? noStoveBase(r.label, day, facts, l) : undefined;
      const protein = !has('protein') && (dishes || gone.some((f) => f.fit === 'protein')) ? noStoveProtein(r.label, day, meal, facts, l) : undefined;
      const veg = gone.some((f) => VEG.test(f.name)) && !meal.some((i) => VEG.test(i.food.name)) ? FOODS.find((f) => /^(?:cucumber|tomato|carrot)$/.test(f.name) && known(facts, f) && !day.some((i) => i.food === f) && !restrictedMentions(f.name, l.person!.terms).length && !turnedDown(l.message, f)) : undefined;
      add.push(...[base, protein, veg].filter((f) => f !== undefined));
    }
    const items = add.map((food): Item => ({ food, amount: food.code === SOYA ? Math.min(food.portion, l.soyaCap ?? food.portion) : food.portion, prep: '' }));
    day.push(...meal, ...items);
    const at = Math.max(cells.findIndex((c) => c.length), 0);
    return cells.length ? { ...r, cells: cells.map((c, n) => (n === at ? [...c, ...items.map((item) => ({ item, said: false }))] : c)), rest: gone.length || dishes ? r.rest.map(() => '') : r.rest } : r;
  });
}

/** Water, salt, a squeeze of lemon: a row of its own in a recipe, with nothing to count. */
const trace = (s: string) => TRACE.test(plainText(s).toLowerCase().replace(/\//g, ' ').replace(/\(.*?\)|\b(?:juice|boiled|boiling|hot|to taste|a pinch|a squeeze)\b/g, ' ').replace(/[,&/]/g, ' ').replace(/\s+/g, ' ').trim());

/** A meal of an energy food and a protein food that fit them, at usual servings. */
function stopgap(label: string, items: Item[], facts: FoodFacts, l: Limits): Item[] {
  if (!l.person || !/breakfast|lunch|dinner|supper/i.test(label)) return [];
  const morning = /breakfast/i.test(label), p = l.person, refused = refusals(p.said);
  if (p.kitchen && !p.kitchen.mess.some((m) => mealOf(label).includes(m))) return [noStoveBase(label, items, facts, l), noStoveProtein(label, items, [], facts, l)].flatMap((food) => (food ? [{ food, amount: food.portion, prep: '' }] : []));
  const base = FOODS.filter((f) => f.fit === 'energy' && (morning ? /poha|oats|roti/ : /^cooked rice|roti|quinoa/).test(f.name) && known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !turnedDown(l.message, f) && !refused.some((r) => f.re.test(r)))
    .sort((a, b) => Number(items.some((i) => i.food === a)) - Number(items.some((i) => i.food === b)))[0];
  const with0 = addable(items, facts, p).find((f) => (morning ? /^(?:milk|curd|paneer|roasted chana|.*eggs?\b)/ : /dal|rajma|chickpeas|paneer|chicken/).test(f.name) && !turnedDown(l.message, f));
  return [base, with0].flatMap((food) => (food ? [{ food, amount: food.portion, prep: '' }] : []));
}

/** A column whose every cell lost its figure ("Why it helps | - | - |"). */
function withoutBareColumns(lines: string[]): string[] {
  const out = [...lines], row = (x: string | undefined) => /^\s*\|/.test(x ?? '');
  for (let i = 0; i < out.length; i++) {
    if (!row(out[i]) || row(out[i - 1])) continue;
    let end = i;
    while (row(out[end + 1])) end++;
    const cells = out.slice(i, end + 1).map(cellsOf), body = cells.slice(2);
    if (body.length < 2) continue;
    const keep = cells[0].map((_, k) => k === 0 || body.some((c) => !/^\W*$/.test(c[k] ?? '')));
    if (keep.some((k) => !k) && keep.filter(Boolean).length > 1) for (let n = i; n <= end; n++) out[n] = join(cells[n - i].filter((_, k) => keep[k] ?? true));
    i = end;
  }
  return out;
}

/** The tables the figures of these foods come from. */
function sourcesOf(used: Food[], facts: FoodFacts): string[] {
  const names = (source: string) => [...new Set(used.filter((f) => facts.get(f.code)?.source === source).map((f) => f.name.replace(/^(cooked|dry|raw|boiled|firm|slice of) | \(.*\)/g, '')))];
  const usda = names('usda_fdc'), ifct = names('ifct2017');
  return [usda.length ? `USDA FoodData Central (${usda.join(', ')})` : '', ifct.length ? `Indian Food Composition Tables 2017 (${ifct.join(', ')})` : ''].filter(Boolean);
}

/**
 * "What can I make for dinner in 10 minutes?", "a breakfast with 30 g protein": two meals that fit their diet, dislikes and
 * kitchen, with the app's own figures. The AI named a stove, an option 16 g short and a food nobody
 * has figures for (question round 2026-12-24). Null when the app cannot give two good ones.
 */
export function mealAnswer(message: string, slot: string, facts: FoodFacts, l: Limits, sheet: string | null = null): string | null {
  const p = l.person, snack = slot === 'snack', minutes = Number(/\b(\d+) ?min/i.exec(message)?.[1] ?? 60);
  if (!p || p.kidney || !l.proteinG || p.kitchen?.mess.includes(slot) || !p.kitchen && minutes < 20) return null;
  // "1500 cal, 90 g protein, plan a dinner" names their day, not that dinner.
  const said = wantedProtein(message), want = said && said <= 60 ? said : snack ? 0 : Math.min(40, Math.round(l.proteinG / 4)), asked = foodAsked(message);
  const refused = refusals(p.said), usual = (food: Food): Item => ({ food, amount: Math.min(food.portion, food.code === SOYA ? l.soyaCap ?? 0 : food.portion), prep: '' });
  const fine = (f: Food) => known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !turnedDown(message, f) && !refused.some((r) => f.re.test(r)) && (!p.kitchen || makeable(f.name, p.kitchen.have)) && (!p.lowBudget || !DEAR.test(f.name) || f.re.test(asked));
  const named = itemsOf(asked).flatMap((x) => x.split(/\b(?:and|with)\b/)).map((x) => readItem(x, facts)).flatMap((x) => (x && fine(x.food) ? [x.food] : []));
  if (UNCHECKED.test(message.replace(/\bpre[- ]?work-?out\b/gi, ' '))) return null;
  const options: Item[][] = [];
  // "Give me 3 snacks with their protein and the total" got two and no total (2026-12-30).
  const wish = /\b(3|three|4|four) (?:[a-z-]+ ){0,3}(?:snacks?|ideas?|options?|breakfasts?|lunch(?:es)?|dinners?|meals?)\b/i.exec(message)?.[1].toLowerCase(), count = !wish ? 2 : /^(?:3|t)/.test(wish) ? 3 : 4;
  for (let n = 0; n < count; n++) {
    const was = options.flat(), protein = snack ? addable(was, facts, p).filter((f) => f !== SPROUTS && fine(f)) : [];
    let meal: Item[];
    if (snack) {
      const nuts = ['peanuts', 'almonds', 'walnuts'].map((n) => FOODS.find((f) => f.name === n)!).filter((f) => fine(f) && !was.some((i) => i.food === f));
      // "Give me a high protein evening snack" got 100 g curd and an apple, 4 g (live v101): then the richest foods first, two of them together.
      const rich = /\bprotein\b/i.test(message), grams = (f: Food) => value(facts, usual(f), 'protein_g'), DAIRY = /^(?:milk|curd|paneer)/;
      const pick = protein.filter((f) => (rich ? /^(?:roasted chana|curd|boiled egg|milk|unsweetened soya milk|paneer|firm tofu)/ : /^(?:roasted chana|curd|boiled egg|milk)/).test(f.name)).sort((x, y) => (rich ? grams(y) - grams(x) : 0));
      const a = [...pick, ...nuts][0], b = rich && pick.slice(1).find((f) => !(DAIRY.test(f.name) && DAIRY.test(pick[0].name))) || ['banana', 'apple', 'orange', 'guava'].map((n) => FOODS.find((f) => f.name === n)).find((f) => f && fine(f) && !was.some((i) => i.food === f));
      meal = [a, b].flatMap((f) => (f ? [usual(f)] : []));
    } else {
      // Ordinary plates: roti or rice with dal, curd, paneer, eggs or chicken; oats and muesli go with milk, never with soya chunks.
      const morning = slot === 'breakfast', second = options.length > 0, by = (names: string[]) => names.map((n) => FOODS.find((f) => f.name.replace(/^2 /, '').startsWith(n) && fine(f))).filter((f): f is Food => !!f && !was.some((i) => i.food === f && f.fit === 'energy'));
      const base = p.kitchen ? noStoveBase(slot, was, facts, l) : by(morning ? ['dry oats', 'roti', 'dry poha', 'slice', 'cooked rice'] : ['roti', 'cooked rice', 'jowar flatbread', 'bajra flatbread', 'cooked quinoa'])[0], sweet = /oats|muesli|flakes/.test(base?.name ?? '');
      if (!base) return null;
      const order = sweet || !second && morning && /\boats\b/i.test(message) ? /^(?:milk|boiled egg|paneer|curd|roasted chana|unsweetened soya milk)/ : morning ? (second ? /^(?:boiled egg|curd|paneer|milk|roasted chana|firm tofu|boiled chickpeas)/ : /^(?:boiled egg|paneer|curd|milk|roasted chana|firm tofu|boiled chickpeas)/)
        : second ? /^(?:boiled rajma|boiled chickpeas|cooked dal|curd|boiled egg|paneer|dry soya|roasted chana|firm tofu)/ : /^(?:cooked chicken|chicken|cooked dal|paneer|dry soya|curd|boiled egg|boiled chickpeas|roasted chana|firm tofu)/;
      const rank = (f: Food) => order.source.slice(4, -1).split('|').findIndex((n) => f.name.startsWith(n));
      const from = addable([], facts, p).filter((f) => f !== SPROUTS && fine(f) && order.test(f.name) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0) && !named.includes(f)).sort((x, y) => rank(x) - rank(y));
      // "Maybe oats with berries": the grain they think of comes first.
      const grain = named.find((f) => f.fit === 'energy') ?? (morning && !second && !SWAPS.test(message) ? FOODS.find((f) => /oats|poha|daliya|muesli/.test(f.name) && f.re.test(message) && fine(f)) : undefined);
      meal = [usual(grain ?? base), ...named.filter((f) => f !== grain).map(usual)];
      const has = () => meal.reduce((n, i) => n + value(facts, i, 'protein_g'), 0);
      const pulse = /dal|rajma|chickpeas|chana|soya/;
      // Without paneer, eggs, meat or fish the protein of a plate is two pulses, such as dal and soya chunks: curd or milk brings too little.
      // A breakfast with curd or milk stays with one, and is smaller.
      const light = !from.some((f) => !pulse.test(f.name) && !/^(?:curd|milk|unsweetened soya milk)/.test(f.name)), pulses = light && !(morning && from.some((f) => !pulse.test(f.name))) ? 2 : 1;
      for (const f of from) if (has() < want * 0.95 && meal.length < 4 && !(pulse.test(f.name) && meal.filter((i) => pulse.test(i.food.name)).length >= pulses) && !(f.name === 'curd' && meal.some((i) => i.food.name === 'milk'))) meal.push(usual(f));
      for (const i of [...meal].reverse()) while (i.food !== base && has() < want * 0.95 && i.amount + i.food.step <= (i.food.code === SOYA ? l.soyaCap ?? 0 : i.food.max)) i.amount += i.food.step;
      if (has() < want * (said && said <= 60 ? 0.9 : morning && light ? 0.35 : 0.6)) return null; // a breakfast without milk, eggs and soya brings less, and its figure says so
    }
    if (meal.length < 2 || l.kcal && meal.reduce((n, i) => n + value(facts, i, 'kcal'), 0) > l.kcal * 0.45) break;
    options.push(meal);
  }
  if (options.length < 2) return null;
  const all = options.flat(), names = all.map((i) => i.food.name), sum = (o: Item[], m: Macro) => Math.round(o.reduce((n, i) => n + value(facts, i, m), 0)), how = p.kitchen ? howTo([...new Set(names)], p.kitchen, !restrictedMentions('milk', p.terms).length) : '';
  const eaters = /\bfor (?:(\d)|two|three|four)\b(?= (?:people|persons?|of us|adults))/i.exec(message)?.[0].replace(/^for /i, '');
  const planned = plannedTable(sheet)?.slice(2).map((x) => cellsOf(x)).find((c) => new RegExp(slot, 'i').test(c[0]));
  return [planned ? `Your Food tab has this planned for ${slot}:\n\n${plannedList(planned[1])}\n\nIf you want something else:` : `${['Two', 'Three', 'Four'][options.length - 2]} ${slot} ideas that fit your food settings:`, '', ...options.map((o) => `- **${o.map(label).join(' + ')}**: about ${sum(o, 'kcal')} kcal and ${sum(o, 'protein_g')} g of protein`), ...(/\b(?:total|together|altogether)\b/i.test(message) ? ['', `All ${['two', 'three', 'four'][options.length - 2]} together have about ${sum(all, 'kcal').toLocaleString('en-US')} kcal and ${sum(all, 'protein_g')} g of protein.`] : []), '',
    ...(eaters && eaters !== '1' ? [`These amounts are for you alone. For ${eaters} people, cook ${eaters} times as much.`, ''] : []), ...(how ? [how, ''] : []), snack ? 'Pick one, and log it in the Food tab.' : 'Pick one and add vegetables or salad to it. Log what you eat in the Food tab.', '', `*Food figures are from the app's food data: ${sourcesOf(all.map((i) => i.food), facts).join('; ')}.*`].join('\n');
}

/** The foods that close a day short of energy, for someone who wants to gain weight. */
function moreKcal(gap: number, day: Item[], facts: FoodFacts, l: Limits): string {
  const p = l.person, plain = 'take larger portions of your grains, or add a snack';
  if (!p) return plain;
  const add: Item[] = [];
  for (const n of ['peanut butter', 'banana', 'almonds', 'dry oats', 'milk', SOYA_MILK, 'dates']) {
    const food = FOODS.find((f) => f.name === n)!, item = { food, amount: food.portion, prep: '' };
    if (gap < 100 || add.length > 2) break;
    if (!known(facts, food) || restrictedMentions(n, p.terms).length || p.terms.some((t) => food.re.test(t)) || turnedDown(l.message, food) || refusals(p.said).some((r) => food.re.test(r)) || day.filter((i) => i.food === food).length > 1) continue;
    add.push(item), gap -= value(facts, item, 'kcal');
  }
  return add.length ? `add ${list(add.map((i) => `${label(i)} (${Math.round(value(facts, i, 'kcal'))} kcal)`))} as snacks` : plain;
}

/**
 * A whole day of food as a table, for buildFood to weigh and add up: ordinary meals from their diet, dislikes, kitchen, mess
 * and time. The AI's days were the coach's weakest answers (poha with soya chunks for a cook of ten minutes, 49 g of protein
 * for someone who eats tofu; question rounds 2026-12-24). [turn]: how many days this chat has already, for another one.
 */
export function dayDraft(message: string, facts: FoodFacts, l: Limits, turn = 0): string | null {
  const p = l.person;
  if (!p || p.kidney || !l.proteinG || !l.kcal || UNCHECKED.test(message.replace(new RegExp(POWDER, 'gi'), ' '))) return null; // powder is no food of the day; the notes under it speak of it
  const refused = refusals(p.said), eats = (f: Food) => known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !turnedDown(message, f) && !refused.some((r) => f.re.test(r) || /\bsoy/i.test(r) && /tofu|soya/.test(f.name))
    && (!/chicken|fish/.test(f.name) || p.diet === 'non_vegetarian') && (!/egg/.test(f.name) || p.diet === 'non_vegetarian' || p.diet === 'eggitarian') && (f.code !== SOYA || (l.soyaCap ?? 0) >= 25) && (!p.lowBudget || !DEAR.test(f.name) || f.re.test(foodAsked(message)));
  const have = p.kitchen?.have, hot = !!have && ['kettle', 'multi_kettle', 'microwave'].some((k) => have.has(k)), day: Food[] = [];
  // The first of [names] that fits; one the day has not had goes first. [turn] starts the list further on.
  const pick = (names: string[], mess = false, shift = 0): Food[] => {
    const from = [...names.slice(shift % names.length), ...names.slice(0, shift % names.length)].flatMap((n) => { const f = FOODS.find((x) => x.name.startsWith(n) && x.state !== 'dry' || x.name === n); return f && eats(f) && (mess || (!have || makeable(f.name, have)) && (!p.quick || QUICK.test(f.name))) ? [f] : []; });
    const f = from.find((x) => !day.includes(x)) ?? from[0];
    if (f) day.push(f);
    return f ? [f] : [];
  };
  const asked = itemsOf(foodAsked(message)).flatMap((x) => x.split(/\b(?:and|with)\b/)).map((x) => readItem(x, facts)?.food).filter((f): f is Food => !!f && f.fit === 'protein' && f.state !== 'dry' && eats(f)).map((f) => f.name);
  const FRUIT = ['banana', 'apple', 'guava', 'orange'], VEGS = ['spinach', 'cauliflower', 'cabbage', 'okra', 'carrot'], SALAD = ['cucumber', 'tomato', 'carrot'], NUTS = restrictedMentions('peanuts', p.terms).length ? [] : ['peanuts', 'almonds', 'walnuts'], MILK = ['milk', SOYA_MILK];
  const MAIN = ['cooked chicken breast', 'paneer', 'firm tofu', 'boiled rajma', 'dry soya chunks', 'boiled chickpeas'];
  const main = [...asked.filter((n) => !/egg|milk|curd/.test(n)), ...MAIN.slice(turn % MAIN.length), ...MAIN.slice(0, turn % MAIN.length)];
  const PLANT = l.fill && eats(FOODS.find((f) => f.name === 'milk')!) ? [] : [SOYA_MILK]; // soya milk is for those who drink no milk
  const mess = (slot: string) => !!p.kitchen?.mess.includes(slot), cook = !p.kitchen && !p.quick;
  const rows: [string, Food[]][] = [];
  const base = pick(['dry oats', 'dry poha', 'roti', 'muesli', 'corn flakes'], mess('breakfast'), turn), milk = pick(MILK);
  rows.push(['Breakfast', [...base, ...milk, ...(milk.length ? [] : pick(NUTS).concat(!base.length && !NUTS.length ? pick(['roasted chana', 'boiled chickpeas'], true) : [])), ...pick(FRUIT, true, turn), ...(p.diet === 'eggitarian' || p.diet === 'non_vegetarian' ? pick(['boiled egg'], mess('breakfast')) : [])]]);
  if (l.kcal > 2400) rows.push(['Mid-morning snack', [...pick(['peanut butter', ...NUTS], true), ...pick(FRUIT, true, turn)]]);
  const plate = (slot: string, first: boolean) => mess(slot) ? [...pick(first ? ['roti', 'cooked rice'] : ['cooked rice', 'roti'], true), ...pick(['cooked dal'], true), ...(first ? pick(['curd'], true) : pick(['paneer', 'curd', 'boiled chickpeas'], true))]
    : cook ? first ? [...pick(['roti', 'cooked rice'], false, turn), ...pick(['cooked dal'], false), ...pick(['curd']), ...pick(VEGS, false, turn)] : [...pick(['cooked rice', 'roti', 'cooked quinoa'], false, turn), ...pick(main), ...pick(VEGS, false, turn)]
    : [...pick(first ? ['slice of whole wheat bread', 'dry poha', 'cooked rice', 'muesli'] : hot || !have ? ['dry poha', 'cooked rice', 'slice of whole wheat bread', 'muesli'] : ['muesli', 'slice of whole wheat bread', 'corn flakes']), ...pick(first ? ['paneer', 'firm tofu', 'boiled egg', 'dry soya chunks', 'roasted chana'] : hot || !have ? ['dry soya chunks', 'boiled egg', 'curd', 'roasted chana'] : ['curd', ...PLANT, 'milk', 'roasted chana']), ...(first && have && !hot && l.fill ? pick(['curd', ...PLANT]) : []), ...pick(first || hot || !have || l.fill && p.lowBudget ? SALAD : NUTS)];
  rows.push(['Lunch', plate('lunch', true)], ['Evening snack', [...pick(have && l.fill ? ['milk', 'curd', ...PLANT, 'roasted chana'] : ['roasted chana', 'peanuts', 'curd'], true), ...(have && l.fill && !hot ? pick(['roasted chana'], true) : []), ...pick(FRUIT, true, turn)]], ['Dinner', plate('dinner', false)]);
  if (rows.some(([, foods]) => foods.length < 2)) return null;
  return ['| Meal | Foods |', '| --- | --- |', ...rows.map(([meal, foods]) => `| ${meal}${mess(meal.toLowerCase()) ? ' (mess)' : ''} | ${[...new Set(foods)].map((food) => label({ food, amount: Math.min(food.portion, food.code === SOYA ? l.soyaCap ?? 0 : food.portion), prep: '' })).join(' + ')} |`)].join('\n');
}
/** The dish a message asks a recipe for, and nothing else. */
const RECIPE_WORDS = new Set("give me a an the some easy simple quick high protein healthy good recipe recipes for with of using to make cook prepare how do can i should from my please want need tell show suggest hostel room kettle in pg veg vegetarian indian style at home ways way one only just have got".split(' '));
const DISHES: [string, RegExp][] = [['smoothie', /\b(?:smoothies?|(?:protein|banana|milk|oats) ?shakes?|milkshakes?)\b/], ['soya', /\b(?:soya|soy)(?: (?:chunks?|nuggets?))?\b/], ['dal', /\b(?:(?:moong|mung|masoor|toor|arhar) )?dal\b/], ['paneer', /\bpaneer(?: bhurji)?\b/], ['chana', /\b(?:chickpeas?|chole|kabuli chana|chana)(?: (?:salad|chaat))?\b/], ['oats', /\b(?:overnight )?oats\b/], ['egg', /\beggs?\b/]];
export function recipeAsk(message: string): string | null {
  const t = message.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(), hit = DISHES.filter(([, re]) => re.test(t));
  if (message.length > 120 || hit.length !== 1 || !/\b(?:recipes?|smoothies?|shakes?)\b|\bhow (?:do i|can i|should i|to) (?:make|cook|prepare)\b/.test(t)) return null;
  return t.replace(hit[0][1], ' ').split(' ').filter(Boolean).every((w) => RECIPE_WORDS.has(w)) ? hit[0][0] : null;
}
/**
 * A recipe for one, in words of our own; buildFood weighs it. The AI's left steps out, named pans in a room with a kettle, and
 * counted cooked food for dry amounts (question rounds 2026-12-24). Null: a food they do not eat, or a kitchen that cannot.
 */
export function recipeDraft(dish: string, message: string, facts: FoodFacts, l: Limits, conditions: string[] = []): string | null {
  const p = l.person;
  if (!p || p.kidney) return null;
  const have = p.kitchen?.have ?? (/\bkettle\b/i.test(message) ? new Set(['kettle']) : undefined), eats = (name: string) => { const f = FOODS.find((x) => x.name === name); return !!f && known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((x) => f.re.test(x)) && !refusals(p.said).some((r) => f.re.test(r)) && (!/egg/.test(name) || p.diet === 'eggitarian' || p.diet === 'non_vegetarian'); };
  const milk = eats('milk') ? 'milk' : eats(SOYA_MILK) ? SOYA_MILK : null, stove = !have, hot = !!have && (have.has('kettle') || have.has('multi_kettle')), soya = Math.min(50, l.soyaCap ?? 0);
  type R = [title: string, foods: string[], steps: string[], minutes: number];
  const r: R | null = dish === 'smoothie' ? (stove || have!.has('blender')) && milk && eats('banana') ? ['Banana peanut smoothie', [`300 ml ${milk}`, '1 banana', ...(eats('peanut butter') ? ['30 g peanut butter'] : eats('almonds') ? ['20 g almonds'] : []), ...(eats('dry oats') ? ['40 g dry oats'] : [])], ['Put the oats and the milk in the blender and leave them for 5 minutes, so the oats get soft.', 'Add the rest and blend for about a minute, until it is smooth.', 'Drink it fresh. If it is too thick, add a little water.'], 8] : null
    : dish === 'soya' ? soya < 25 || !eats('dry soya chunks') ? null : stove ? ['Soya chunks masala', [`${soya} g dry soya chunks`, '100 g tomato', '5 g cooking oil'], ['Soak the chunks in hot water for 10 minutes, then squeeze the water out well.', 'Heat a teaspoon of oil. Fry a small chopped onion until it is soft, then add ginger, garlic, turmeric, chilli and salt.', 'Add the chopped tomato and cook until it turns to a thick sauce, about 5 minutes.', 'Add the chunks and a small cup of water. Cover and cook for 5 to 8 minutes on low heat.'], 25]
      : hot ? ['Soya chunks chaat from the kettle', [`${soya} g dry soya chunks`, '100 g tomato', '100 g cucumber'], ['Boil water in the kettle and pour it over the chunks in a bowl. Cover for 10 minutes.', 'Pour the water away, rinse the chunks once with clean water and squeeze them well.', 'Mix them with the chopped tomato and cucumber, lemon juice, salt and chaat masala.'], 15] : null
    : dish === 'dal' ? stove && eats('dry moong dal') && !/\b(?:toor|arhar|masoor)\b/i.test(message) ? ['Simple moong dal', ['50 g dry moong dal', '100 g tomato', '5 g cooking oil'], ['Rinse the dal two or three times, until the water stays almost clear.', 'Cook it with about 300 ml water, turmeric and salt: 3 whistles in a pressure cooker, or 25 to 30 minutes in a covered pot, until it is soft.', 'Heat a teaspoon of oil. Let cumin seeds crackle, then add a small chopped onion and garlic, and the tomato after 3 minutes. Cook until soft.', 'Stir this into the dal and let it boil for 2 minutes. Add water if it is too thick.'], 35] : null
    : dish === 'paneer' ? !eats('paneer') ? null : stove ? ['Paneer bhurji', ['100 g paneer', '100 g tomato', '5 g cooking oil'], ['Heat a teaspoon of oil and fry a small chopped onion until it is soft.', 'Add the chopped tomato, turmeric, chilli and salt, and cook for about 5 minutes.', 'Crumble the paneer in with your hands, stir for 2 to 3 minutes, and take it off the heat before it gets dry.'], 15] : ['Paneer salad without cooking', ['100 g paneer', '100 g tomato', '100 g cucumber'], ['Cut the paneer, tomato and cucumber into cubes.', 'Mix with lemon juice, salt and black pepper, and eat it straight away.'], 5]
    : dish === 'chana' ? !eats('boiled chickpeas') ? null : ['Chana salad', ['150 g boiled chickpeas', '100 g tomato', '100 g cucumber'], [stove ? 'Soak dry chickpeas overnight and pressure cook them until soft, or use canned ones, rinsed.' : 'Use canned chickpeas, which are cooked already. Pour them out and rinse them with clean water.', 'Mix with the chopped tomato and cucumber, lemon juice, salt and chaat masala.'], 10]
    : dish === 'oats' ? !eats('dry oats') || !milk ? null : ['Oats with banana', ['50 g dry oats', `200 ml ${milk}`, '1 banana'], stove ? ['Bring the oats and the milk to a gentle boil and stir for 3 to 5 minutes.', 'Slice the banana on top. Add cinnamon if you like it.'] : ['Mix the oats and the milk in a covered bowl and leave them in a fridge overnight. Without a fridge, soak the oats in just-boiled water for 5 minutes and drink the milk with them.', 'Slice the banana on top before you eat.'], 8]
    : dish === 'egg' ? !eats('boiled egg') || have && !have.has('multi_kettle') ? null : ['Boiled eggs with salad', ['2 boiled eggs', '100 g tomato', '100 g cucumber'], ['Cover the eggs with water, bring it to a boil and cook them for 9 to 10 minutes, until the yolk is firm.', 'Cool them in cold water for a minute and peel them.', 'Slice them over the chopped tomato and cucumber with salt and pepper.'], 15] : null;
  if (!r || r[1].some((x) => { const f = readItem(x, facts)?.food; return f && restrictedMentions(f.name, p.terms).length; })) return null;
  return [`**${r[0]}** (for one, about ${r[3]} minutes)`, '', '| Food |', '| --- |', ...r[1].map((x) => `| ${x} |`), '', '**How to make it:**', ...r[2].map((x, i) => `${i + 1}. ${x}`),
    ...(conditions.length ? ['', `**With your health condition:** ${conditions.some((c) => /hypertension|heart/.test(c)) ? 'leave the salt out or use very little, and take lemon and spices for taste. ' : ''}Show this to your doctor or dietitian if they gave you limits for food.`] : [])].join('\n');
}
/** "And how much protein is in that?" after two ideas for a meal: the figures of both, as they were given. */
export function ideaFigures(last: string): string | null {
  const ideas = [...last.matchAll(/^- \*\*([^*\n]+)\*\*: about ([\d,]+) kcal and (\d+) g of protein/gm)];
  if (!/ideas that fit your food settings/.test(last) || ideas.length < 2) return null;
  return `The ${ideas.length === 2 ? 'two' : ideas.length} ideas have about this much:\n\n${ideas.map((m) => `- **${m[1]}**: ${m[3]} g of protein and ${m[2]} kcal`).join('\n')}\n\nMore of the protein food in either of them raises it. The figures are the ones from the app's food data above.`;
}
export const NO_FIGURES = "I only give protein and calorie figures from the app's own data, and it has none for that answer.";
/** The line above it. */
export const DAY_LEAD = 'Here is a day of food that fits your settings:';

/** "What should I pick from the mess at lunch?": a plate around the protein foods they eat. */
export function messAnswer(facts: FoodFacts, l: Limits): string | null {
  const p = l.person;
  if (!p || p.kidney) return null;
  const free = { ...p, kitchen: null }, picks = addable([], facts, free).filter((f) => /^(?:cooked dal|boiled rajma|boiled chickpeas|curd|boiled egg|paneer|cooked chicken|chicken)/.test(f.name) && !turnedDown(l.message, f)).sort((a, b) => value(facts, { food: b, amount: b.portion, prep: '' }, 'protein_g') - value(facts, { food: a, amount: a.portion, prep: '' }, 'protein_g'));
  if (picks.length < 2) return null;
  const fig = (i: Item) => `${label(i)}, about ${tidy(value(facts, i, 'protein_g'))} g of protein`;
  const roti = !restrictedMentions('roti', p.terms).length;
  return ['Build the plate around protein first, then fill it up:', '', ...picks.map((food) => `- ${fig({ food, amount: food.portion, prep: '' })}`), '',
    `Take the first one on this list that is served today, and one more beside it. Add rice${roti ? ' or rotis' : ''} for energy and a full serving of the vegetables. Go easy on deep-fried food: it adds calories and little protein.`, '',
    `*Food figures are from the app's food data: ${sourcesOf(picks, facts).join('; ')}.*`].join('\n');
}

/** "My kitchen only has chickpeas", "i only have lentils": the food at home, in their words. */
const atHome = (message: string): string => /\bonly (?:has|have|got|had) ([^.?!,;]{3,40})|\bhave only ([^.?!,;]{3,40})/i.exec(plainText(message))?.slice(1).find(Boolean) ?? '';
/** Foods with the protein of a usual portion of [food], for "paneer is too costly, what can I use instead?". */
export function insteadAnswer(food: string, message: string, facts: FoodFacts, l: Limits): string | null {
  const scoop = food === 'whey', from = scoop ? null : readItem(food, facts), p = l.person;
  if (!scoop && from?.food.fit !== 'protein' && from?.food.name !== SOYA_MILK || !p || p.kidney) return null;
  // "30+ grams of protein": the amount they name counts, not the portion of the food that goes.
  const named = Number(/\b(\d{2})\s*\+?\s*(?:g|gms?|grams?)\b[^.?!\d]{0,12}\bprotein\b/i.exec(message)?.[1] ?? 0), own = named >= 15 && named <= 50 ? named : 0;
  const want = own || (from ? value(facts, { ...from, amount: from.food.portion }, 'protein_g') : SCOOP_G);
  const swaps = [...addable([], facts, p), ...FOODS.filter((f) => f.name === 'firm tofu' && !p.lowBudget && known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.kitchen)]
    .filter((f, i, all) => all.indexOf(f) === i && f !== from?.food && f !== SPROUTS && !turnedDown(message, f) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0))
    .map((f): Item => { const most = f.code === SOYA ? l.soyaCap ?? 0 : f.max, need = want / value(facts, { food: f, amount: 1, prep: '' }, 'protein_g'); return { food: f, prep: '', amount: Math.min(most, Math.max(f.step, Math.round(need / f.step) * f.step)) }; })
    .sort((a, b) => Math.abs(want - value(facts, a, 'protein_g')) - Math.abs(want - value(facts, b, 'protein_g'))).slice(0, 5);
  // "Can I swap paneer with tofu?": their own food is answered first, when it fits them.
  const aim = TARGET.exec(plainText(message)), theirs = aim && !scoop ? readItem(foodIn((aim[1] ?? aim[2] ?? aim[3]).split(/\b(?:for|to|in|because|as|that|which)\b/)[0]), facts)?.food : undefined;
  const idea: Item | null = theirs && theirs.fit === 'protein' && theirs !== from?.food && theirs.state !== 'dry' && !restrictedMentions(theirs.name, p.terms).length && !p.terms.some((t) => theirs.re.test(t)) && (!/chicken|fish/.test(theirs.name) || p.diet === 'non_vegetarian') && (!/egg/.test(theirs.name) || p.diet !== 'vegetarian' && p.diet !== 'vegan') && (theirs.code !== SOYA || (l.soyaCap ?? 0) > 0) ? { food: theirs, prep: '', amount: Math.min(theirs.code === SOYA ? l.soyaCap ?? 0 : theirs.max, Math.max(theirs.step, Math.round(want / value(facts, { food: theirs, amount: 1, prep: '' }, 'protein_g') / theirs.step) * theirs.step)) } : null;
  if (idea) swaps.splice(0, swaps.length, idea, ...swaps.filter((i) => i.food !== idea.food).slice(0, 4));
  // "I only have lentils": what is at home stands first, whatever protein it brings.
  const home = atHome(message), mine = home ? FOODS.find((f) => f.fit === 'protein' && f.state !== 'dry' && f.re.test(home) && known(facts, f) && !restrictedMentions(f.name, p.terms).length) ?? FOODS.find((f) => /dal$/.test(f.name) && f.re.test(home) && known(facts, f) && !restrictedMentions(f.name, p.terms).length) : undefined;
  if (mine && mine !== from?.food) swaps.splice(0, swaps.length, { food: mine, prep: '', amount: Math.min(mine.max, 300) === 300 && mine.unit === 'ml' ? 300 : mine.portion }, ...swaps.filter((i) => i.food !== mine).slice(0, 4));
  // A room without a stove leaves only small protein foods: what the mess or a tiffin can bring is named beside them (every hostel question, 2026-12-29).
  const best = Math.max(0, ...swaps.map((i) => value(facts, i, 'protein_g'))), bought = p.kitchen && best < want * 0.7 ? addable([], facts, { ...p, kitchen: null }).filter((f) => f !== from?.food && f !== SPROUTS && !turnedDown(message, f) && !swaps.some((i) => i.food === f) && !makeable(f.name, p.kitchen!.have) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0))
    .map((f): Item => { const most = f.code === SOYA ? l.soyaCap ?? 0 : f.max; return { food: f, prep: '', amount: Math.min(most, Math.max(f.step, Math.round(want / value(facts, { food: f, amount: 1, prep: '' }, 'protein_g') / f.step) * f.step)) }; })
    .sort((a, b) => Math.abs(want - value(facts, a, 'protein_g')) - Math.abs(want - value(facts, b, 'protein_g'))).slice(0, 3) : [];
  if (swaps.length + bought.length < 2) return null;
  // "30 g in one meal" and no food here brings it alone: the two that do together, with their sum.
  const both = own && best < own * 0.9 ? swaps.flatMap((a, i) => swaps.slice(i + 1).map((b) => [a, b])).map((x) => ({ x, p: x.reduce((n, i) => n + value(facts, i, 'protein_g'), 0), k: x.reduce((n, i) => n + value(facts, i, 'kcal'), 0) })).filter((x) => x.p >= own * 0.95).sort((a, b) => a.k - b.k)[0] : undefined;
  const fig = (i: Item) => `about ${tidy(value(facts, i, 'protein_g'))} g of protein and ${Math.round(value(facts, i, 'kcal'))} kcal`, whole = from && { ...from, amount: from.food.portion };
  // A food they avoid is not named back to them: the check on their settings would drop the answer.
  const left = !!from && restrictedMentions(from.food.name, p.terms).length > 0;
  const works = !!idea && value(facts, idea, 'protein_g') >= want * 0.8;
  return [idea && !own ? `**${works ? `Yes, that works: ${label(idea)}` : `It works, but with less protein: ${label(idea)}`}.** Other foods that fit your food settings:` : both ? `**For about ${own} g of protein in one meal, take two foods together: ${both.x.map(label).join(' + ')}.** That is about ${tidy(both.p)} g of protein and ${Math.round(both.k)} kcal. No single food that fits you brings it in a normal portion:` : own ? `**For about ${own} g of protein in one meal, these come closest and fit your food settings:**` : !whole ? `**Yes, food can do the job of a scoop of whey (about ${SCOOP_G} g of protein, see your label).** These come closest and fit your food settings:` : left ? 'These fit your food settings and come closest to the protein in one portion of it:' : `For the protein in ${label(whole)} (${fig(whole)}), these come closest and fit your food settings:`, '', ...(bought.length ? ['**From the mess, a tiffin or a shop, cooked:**', '', ...bought.map((i) => `- **${label(i)}**: ${fig(i)}`), '', '**In your room, without a stove.** Each has less protein, so take two:', ''] : []), ...swaps.map((i) => `- **${label(i)}**: ${fig(i)}`), '',
    'I have no shop prices, so compare them where you buy. Two smaller portions, such as dal and curd in one meal, do the same job.'.replace(', such as dal and curd in one meal,', ' in one meal'), '', `*Food figures are from the app's food data: ${sourcesOf([...(left || !from ? [] : [from.food]), ...bought.map((i) => i.food), ...swaps.map((i) => i.food)], facts).join('; ')}.*`].join('\n');
}

// "Now I want less carbs, what should I try?" after idli got oats from the AI, with as many carbs (new questions 2026-12-29). What
// they want less or more of is compared here, on the amounts really eaten, for every food put in the place of another.
type Need = 'carbs' | 'kcal' | 'fat' | 'protein' | 'cheap';
const LESS = '(?:less(?:er)?|fewer|low(?:er)?(?: on)?|cut(?:ting)?(?: down)?(?: on)?|reduc\\w+|minus|kam|no|without|avoid\\w*|high on|too (?:much|many))';
const NEEDS: [Need, RegExp][] = [
  ['carbs', new RegExp(`\\b(?:it'?s|is|are|too|so|very) (?:too |so |very )?high (?:in |on )?carb\\w*|\\b${LESS}[- ](?:in |the |my |of )?(?:carb\\w*|starch\\w*)|\\bcarb\\w* (?:kam|less|ko kam)|\\b(?:bahut|bohot|zyada|jyada|lots? of|full of|too) carb\\w*(?! kha)|\\bcarbs? (?:bahut|bohot|zyada|jyada)\\b`, 'i')],
  ['kcal', new RegExp(`\\b${LESS}[- ](?:in |the |my |of )?(?:k?cal\\w*)|\\bcalories? (?:kam|ko kam)|\\bsomething (?:lighter|light)\\b|\\b(?:lighter|light)\\b[^.?!]{0,12}\\b(?:breakfast|lunch|dinner|snack|option|meal|food|swap|alternative)`, 'i')],
  ['fat', /\b(?:less|low(?:er)?|kam)[- ](?:fat|oil\w*|fried)\b(?! loss)|\b(?:less|not so) oily\b/i],
  ['protein', /\b(?:more|high(?:er)?|extra|zyada|jyada)[- ](?:in )?protein\b|\bprotein[- ]?(?:boost\w*|rich(?:er)?|righ?|packed|wala|heavy)\b/i],
  ['cheap', CHEAPER],
];
const SWAPS = /\b(?:instead|replac\w*|swap\w*|alternativ\w*|substitut\w*|switch\w*|change|in (?:its |the )?place|(?:ki|uski) jagah|badl\w*|badal\w*|trad(?:e|ing))\b/i;
/** Whether they want one food in the place of another. */
export const asksSwap = (message: string): boolean => SWAPS.test(message);
/** Butter, ghee or oil is the food that goes: which fat to cook with is a saved answer. */
export const swapsFat = (message: string): boolean => { const m = GOES.exec(plainText(message)); return /^(?:butter|ghee|(?:cooking |mustard |coconut |palm )?oil|cream|malai|makhan)$/i.test((m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim()); };
/** The answer on oils without the foods they do not eat: a vegan reads nothing about ghee, a soy allergy no soybean oil. */
export const oilFor = (answer: string | null, names: (text: string) => boolean): string | null => answer && (names('soy') || names('soybean') ? answer.replace(' soybean,', '') : answer).split('\n').filter((l) => !(/^- .*ghee/i.test(l) && names('butter'))).join('\n').replace(/ in place of butter and ghee/, names('butter') ? ' in place of animal fat' : '$&');
const WHAT_ELSE = /\b(?:what|which|suggest\w*|options?|ideas?|recommend\w*|kya|something|chahiye)\b/i;
// Usual plates of dishes that have figures only per 100 g; the answer names the grams.
const DISH_G: Record<string, number> = { samosa: 100, pakora: 100, idli: 150, 'masala dosa': 200, 'plain dosa': 100, upma: 200, paratha: 100, naan: 90, 'chicken biryani': 300, 'vegetable biryani': 300 };
const dishFood = (d: (typeof COOKED_DISHES)[number]): Food => ({ ...g(d.name, d.code, d.re, DISH_G[d.name], 400, 50), fit: 'energy' });
const TARGET = /\b(?:replac\w*|swap\w*|switch\w*|chang\w*|substitut\w*)\b[^.?!]*?\b(?:with|to|by|for)\s+(.+)$|\b(?:eat|have|take|try|use) ((?:(?!\b(?:what|which|can|should|i)\b)[^,.?!]){2,25}?) (?:instead|in place)\b|\bko ([^,.?!]{2,30}?) se (?:replace|badal|change|swap)/i;
// The food right after "replace", "swap" or "instead of" is the one that goes, whatever else the message names: "i eat rice and dal,
// can i replace chickpeas" got a swap for the rice (new questions 2026-12-29).
const ITS = "(?:(?:my|the|this|that|a|an|some|out|of|white|daily|usual) )*", NOT_IT = '(?!(?:it|this|that|them|these|those|something|what|which|one|for|to|with|by|se|a|an|my|the)\\b(?! [a-z]))', NAME = "((?:(?:one|1|ek|half) )?[a-z][a-z -]{1,28}?)";
const GOES = new RegExp(`\\b(?:replac\\w*|swap\\w*|switch\\w*|substitut\\w*|change)\\s+(?!for\\b|to\\b|with\\b|by\\b)${ITS}${NOT_IT}${NAME}(?=\\s+(?:with|for|to|by|in|at|and|but|as|kar\\w*|se)\\b|\\s*[,.?!]|\\s*$)|\\b(?:instead of|in place of|(?:alternatives?|substitutes?|replacements?|swaps?) (?:to|for))\\s+${ITS}${NOT_IT}${NAME}(?=\\s+(?:with|for|to|that|which|in|at|and|but|if|as|because)\\b|\\s*[,.?!]|\\s*$)|\\b([a-z]+) (?:ko\\b[^.?!]{2,30}\\bse (?:replace|badal|change|swap)|(?:ki|ke) (?:jagah|badle))\\b`, 'i');
/** "low-calorie" or "easy" in the place of the food is a wish, not a food: "easy swap for a low-calorie alternative" had no dish to compare (practice set 2026-12-30). */
const LOOKS = /\b(?:(?:low|high|less|lower|fewer|more|protein)[- ](?:calorie|cal|carb|fat|protein|oil|boosting|rich|packed)s?|classic|spicy|healthy|healthier|usual|regular|normal|favou?rite|quick|easy|cheap|cheaper|lighter|light|tasty|homemade|options?|alternatives?)\b/gi;
const foodIn = (name: string | undefined) => (name ?? '').replace(LOOKS, ' ').replace(/\s+/g, ' ').trim();
const WHEY = /\b(?:whey|(?:protein|plant) (?:powders?|shakes?)|isolates?|mass gainers?)\b/i, SCOOP_G = 24; // what most labels give for one scoop
const MEAL_WORD = /^(?:breakfast|nashta|lunch|dinner|snacks?|meals?|foods?|plate|thali|it|this|that|them|these|those|uski|iski|us|is|un|something|carbs?|calories|protein)\b/i;
/** What they want of a swap, the food it is for and the food they think of; null when the message asks for no such swap. */
export function swapNeed(message: string): { needs: Need[]; from: string | null; to: string | null; slot: string; part: string | null } | null {
  const t = plainText(message.replace(/[’‘]/g, "'").replace(/[\u2010-\u2014]/g, '-')), needs = NEEDS.filter(([, re]) => re.test(t)).map(([n]) => n);
  // "Can I replace rice with cauliflower rice?" says no reason: both foods are compared (new questions 2026-12-29).
  const plain = !needs.length && /\b(?:can|could|should|may|shall) (?:i|we)\b|\bkya\b/i.test(t) && GOES.test(t) && TARGET.test(t);
  if (!needs.length && !plain || t.length > 300 || !SWAPS.test(t) && !WHAT_ELSE.test(t) && !/\b(?:costly|expensive|pricey)\b[^]*\bany\b/i.test(t) || /\b(?:recipe|how (?:much|many)|full day|whole day|diet (?:plan|chart)|meal plan|week)\b/i.test(t.replace(/\bno (?:diet|meal) plan\b/i, ' '))) return null;
  const at = [...FOODS.filter((f) => f.state !== 'dry' && f.fit !== undefined || /oats|poha|muesli|flakes|flatbread|potato|daliya|rava|soya milk/.test(f.name)), ...COOKED_DISHES.map(dishFood)], m = GOES.exec(t), near = m ? t.slice(0, m.index).split(/[.?!]/).at(-1)! + t.slice(m.index).split(/[.?!]/)[0] : t, // the food that comes stands in the sentence of the one that goes
    aim = TARGET.exec(near) ?? TARGET.exec(t), wish = aim?.[1] ?? aim?.[2] ?? aim?.[3] ?? '';
  const seen = (s: string) => at.flatMap((f) => { const m = !f.not?.test(s) && f.re.exec(s.toLowerCase()); return m ? [{ f, i: m.index, n: m[0].length }] : []; }).sort((a, b) => a.i - b.i || b.n - a.n); // "chicken biryani" is the dish, not the chicken
  // "A cheap swap for almonds" names what goes.
  // What an allergy rules out is not the food they eat now: "i love dosa ... allergic to dairy so no paneer".
  const own = t.replace(/\ballergic to [^.?!]*/gi, ' '), others = seen(wish ? own.replace(wish, ' ') : own).map((x) => x.f), had = others.length ? others : seen(t).map((x) => x.f), light = /^(?!.*\bquinoa\b.*millet).*?\b(cauliflower|cabbage|gobh?i|millets?|ragi|jowar|bajra)\b/i.exec(wish)?.[1].replace(/millets?/i, 'jowar'), to = light ? FOODS.find((f) => f.re.test(light)) ?? null : others.length ? seen(wish.replace(/\b(?:in|at|for|along with) (?:my|the|our)\b.*$/i, ''))[0]?.f ?? null : null; // "something protein-rich in my roti meals" wants no roti
  // The food with most of what they want less of; "paneer is too costly" names its own.
  const named = foodIn(m?.[1] ?? m?.[2] ?? m?.[3]), part = named && !MEAL_WORD.test(named) ? named : null, goes = part ? /^(?:one )?soya?(?: ?beans?)?$/i.test(part) ? FOODS.find((f) => f.code === SOYA) : /\b(?:banana|garlic|fruit) bread\b/i.test(part) ? undefined : seen(part)[0]?.f : undefined;
  if (part && WHEY.test(part)) return { needs, from: null, to: null, part: 'whey', slot: 'lunch' };
  if (!part && needs.includes('cheap') && /\b(?:whey|protein (?:shake|powder))\b/i.test(t) && SWAPS.test(t)) return { needs, from: null, to: null, part: 'whey', slot: 'lunch' }; // "can't afford whey, a cheaper alternative?"
  // A food without figures (mac and cheese): what has few carbs or calories by itself. Butter is another answer.
  if (part && !goes) return needs.length && !swapsFat(message) ? { needs, from: null, to: seen(wish)[0]?.f.name ?? null, part, slot: /\b(breakfast|lunch|dinner|snack)s?\b/i.exec(t)?.[1].toLowerCase() ?? 'lunch' } : null;
  if (plain && (!goes || !to || to === goes)) return null;
  const from = goes ?? had.find((f) => turnedDown(own, f)) ?? (needs.includes('cheap') && needs.length === 1 ? had.find((f) => DEAR.test(f.name)) : had.find((f) => f.fit !== 'protein')) ?? had[0] ?? null;
  const said = /\b(breakfast|nashta|lunch|dinner|supper|snack)s?\b/i.exec(t)?.[1].toLowerCase(), slot = said === 'nashta' ? 'breakfast' : said === 'supper' ? 'dinner' : said ?? (/\b(?:morning|subah|[6-9] ?a\.?m)\b/i.test(t) || /idli|dosa|upma|poha|paratha|oats|muesli|flakes|bread/.test(from?.name ?? '') ? 'breakfast' : /samosa|pakora/.test(from?.name ?? '') || /\bevening\b/i.test(t) ? 'snack' : '');
  // Without a food or a meal it is a question about diets, and without a word for a swap a list of cheap or rich foods.
  if (!from && !said || from && !SWAPS.test(t) && !turnedDown(own, from) && !needs.some((n) => n === 'carbs' || n === 'kcal' || n === 'fat')) return null;
  return { needs, from: from?.name ?? null, to: to && to !== from ? to.name : null, part, slot: NUTS.test(from?.name ?? '') ? 'nuts' : slot || 'lunch' };
}
const BESIDE = 'Vegetables beside any of them fill you up for few calories.';
/** "More protein" than a food that is rich in it; "still protein rich" asks for about as much. */
const MORE_PROTEIN = /\b(?:more|higher|extra|zyada|jyada)[- ](?:in )?protein\b/i;
const MACRO: Record<Exclude<Need, 'cheap'>, Macro> = { carbs: 'carb_g', kcal: 'kcal', fat: 'fat_g', protein: 'protein_g' };
const NUTS = /^(?:almonds|cashews|walnuts|pistachios)$/;
const FOR_SLOT: Record<string, RegExp> = {
  nuts: /^(?:peanuts|sunflower seeds|sesame seeds|roasted chana)/,
  breakfast: /^(?:boiled egg|egg white|curd|milk|unsweetened soya|paneer|firm tofu|besan|roasted chana|boiled chickpeas)/,
  snack: /^(?:roasted chana|curd|boiled egg|milk|unsweetened soya|guava|apple|orange|papaya|boiled chickpeas|cucumber)/,
  lunch: /^(?:cooked (?:moong |masoor |toor )dal|boiled rajma|boiled chickpeas|dry soya|paneer|firm tofu|cooked chicken|raw rohu|boiled egg|curd|besan|cauliflower|cabbage|spinach)/,
};
export const NOT_IN_PREGNANCY = '**In pregnancy, do not cut carbs or calories on your own.** Ask your doctor or midwife first. Until then, eat regular meals with a protein food, a grain and vegetables in each. If one food does not agree with you, tell me which one, and I name others.';
/** The other food in the same amount, so that the comparison is fair: grams of the same kind, or flatbreads of the same flour. Else its usual portion. */
const FLOUR = /\((\d+) g flour\)/;
function sameAmount(was: Item, to: Food, facts?: FoodFacts): Item {
  const a = Number(FLOUR.exec(was.food.name)?.[1]), b = Number(FLOUR.exec(to.name)?.[1]);
  if (DISH_G[was.food.name] && DISH_G[to.name]) return { food: to, prep: '', amount: to.portion }; // a plate of idli against a plate of dosa
  // Tofu for paneer: as much as brings its protein, in a normal portion.
  if (was.food.fit === 'protein' && to.fit === 'protein' && facts && to.unit === was.food.unit) return { food: to, prep: '', amount: Math.max(to.step, Math.min(to.max, Math.round(value(facts, was, 'protein_g') / value(facts, { food: to, amount: 1, prep: '' }, 'protein_g') / to.step) * to.step)) };
  return { food: to, prep: '', amount: a && b ? (was.amount * a) / b : to.unit === 'g' && was.food.unit === 'g' && (to.state === 'dry') === (was.food.state === 'dry') ? Math.min(was.amount, to.max) : to.portion };
}
const amountOf = (i: Item) => (FLOUR.test(i.food.name) && i.amount % 1 ? `${i.food.name.replace(/ \(.*/, '')} from ${Math.round(i.amount * Number(FLOUR.exec(i.food.name)![1]))} g of flour` : label(i));
/** One food in the place of another, without a reason given: what changes on the plate, in figures. */
function eitherAnswer(from: Food, to: Food, was: Item, facts: FoodFacts, l: Limits): string {
  const now = sameAmount(was, to), v = (i: Item, m: Macro) => value(facts, i, m), row = (i: Item) => `about ${Math.round(v(i, 'kcal'))} kcal, ${tidy(v(i, 'carb_g'))} g of carbs, ${tidy(v(i, 'protein_g'))} g of protein`;
  const less = v(now, 'carb_g') <= v(was, 'carb_g') * 0.8, light = v(now, 'kcal') <= v(was, 'kcal') * 0.8, more = v(now, 'protein_g') >= v(was, 'protein_g') * 1.25 && v(now, 'protein_g') - v(was, 'protein_g') >= 2;
  const gains = [...(light ? ['fewer calories'] : []), ...(less ? ['fewer carbs'] : []), ...(more ? ['more protein'] : [])];
  const costs = [...(v(now, 'kcal') >= v(was, 'kcal') * 1.2 ? ['more calories'] : []), ...(v(now, 'carb_g') >= v(was, 'carb_g') * 1.2 ? ['more carbs'] : [])];
  return [`**Yes, you can. ${costs.length ? `${gains.length ? `It brings ${list(gains)}, but` : 'But it brings'}${gains.length ? ' also' : ''} ${list(costs)} in a usual portion.` : gains.length ? `It brings ${list(gains)}.` : 'It changes little, so take the one you like better.'}**`, '', `- **Before:** ${label(was)}, ${row(was)}`, `- **After:** ${amountOf(now)}, ${row(now)}`, '',
    ...(v(was, 'protein_g') - v(now, 'protein_g') >= 4 ? [`**It has less protein:** ${tidy(v(now, 'protein_g'))} g, not ${tidy(v(was, 'protein_g'))} g. Eat more of it, or add another protein food.`, ''] : []), ...(l.conditions ? ['With the health condition you saved, ask your doctor how much of either fits you.', ''] : []), ...(v(now, 'protein_g') < 8 ? ['Keep the protein food of that meal as it is.', ''] : []), `*Food figures are from the app's food data: ${sourcesOf([from, to], facts).join('; ')}.*`].join('\n');
}
// A part of a dish is replaced by something that does the same job there, never by another meal (fresh questions 2026-12-29).
const DISH_WORD = '(?:pizzas?|pastas?|mac(?:aroni)?(?: (?:and|n|&) cheese)?|lasagn[ae]|sandwich\\w*|burgers?|parath\\w*|wraps?|rolls?|salads?|sauces?|soups?|curr(?:y|ies)|grav(?:y|ies)|biryani|dosas?|samosas?|toast|omelett?es?|noodles|maggi|pulao|dish)';
const JOBS: { job: string; re: string; how: string; foods: [RegExp, number, string][] }[] = [
  { job: 'creamy', re: 'cheese|cream|malai|white sauce|mayo(?:nnaise)?', how: 'Blend it smooth with a little water, salt and pepper, and stir it in off the heat, so that it does not split.', foods: [[/^cauliflower/, 100, 'boiled and blended'], [/^firm tofu/, 50, 'blended'], [/^hung curd/, 50, ''], [/^paneer/, 50, 'blended']] },
  { job: 'the base', re: 'crust|(?:pizza )?base|dough|buns?|tortillas?', how: 'For a cauliflower crust, grate it, cook it for a few minutes, press the water out, bind it with some gram flour, and bake it before the topping goes on. The gram flour adds a little to its figures.', foods: [[/^cauliflower/, 200, 'as a crust'], [/^besan/, 40, 'as a thin chilla'], [/^mushrooms/, 150, 'large caps, baked']] },
  { job: 'the pasta or noodles', re: 'pasta|macaroni|noodles|spaghetti', how: 'Or use half the pasta and fill the plate up with the vegetable.', foods: [[/^cauliflower/, 200, 'in small florets'], [/^cabbage/, 150, 'in thin strips'], [/^mushrooms/, 150, 'sliced']] },
  { job: 'the filling', re: 'potato(?:es)?|aloo|filling|stuffing', how: 'Cook it dry with the same spices, so that it holds together.', foods: [[/^cauliflower/, 100, 'grated'], [/^firm tofu/, 50, 'crumbled'], [/^paneer/, 50, 'grated'], [/^boiled chickpeas/, 50, 'mashed']] },
];
/** "The cheese on my mac and cheese", "the pizza crust": what does the same job in that dish, with figures; null when no part of a dish is meant. */
export function dishPart(message: string, facts: FoodFacts, l: Limits): string | null {
  const t = plainText(message).toLowerCase(), p = l.person;
  if (!p || p.kidney || t.length > 300 || !SWAPS.test(t) || !NEEDS.some(([n, re]) => n !== 'cheap' && re.test(t))) return null;
  const hit = JOBS.map((j) => ({ j, m: new RegExp(`\\b(${j.re})\\b (?:on|in|of|from|inside) (?:my |the |a |an )?(${DISH_WORD})\\b|\\b(${DISH_WORD}) (${j.re})\\b`).exec(t) })).find((x) => x.m);
  if (!hit) return null;
  const { j, m } = hit, part = m![1] ?? m![4], dish = m![2] ?? m![3], fits = j.foods.flatMap(([re, amount, prep]) => {
    const food = FOODS.find((f) => re.test(f.name) && f.state !== 'dry' && known(facts, f)) ?? FOODS.find((f) => re.test(f.name) && known(facts, f));
    return !food || restrictedMentions(food.name, p.terms).length || p.terms.some((x) => food.re.test(x)) || turnedDown(message, food) ? [] : [{ food, amount, prep }];
  });
  if (!fits.length) return null;
  const named = fits.find((i) => i.food.re.test(t));
  const want = (n: Need) => NEEDS.find(([x]) => x === n)![1].test(t), sort: Macro = want('carbs') ? 'carb_g' : want('fat') ? 'fat_g' : want('kcal') ? 'kcal' : 'protein_g', rows = [...fits].sort((a, b) => a === named ? -1 : b === named ? 1 : (value(facts, a, sort) - value(facts, b, sort)) * (sort === 'protein_g' ? -1 : 1));
  const old = FOODS.find((f) => /potato/.test(f.name) && /potato|aloo/.test(part) && known(facts, f)), fig = (i: Item) => `about ${Math.round(value(facts, i, 'kcal'))} kcal, ${tidy(value(facts, i, 'carb_g'))} g of carbs, ${tidy(value(facts, i, 'protein_g'))} g of protein, ${tidy(value(facts, i, 'fat_g'))} g of fat`, name = (f: Food) => f.name.replace(/ \(.*/, '');
  return [`${named ? '**Yes, that works.** ' : ''}**Keep the ${dish} and change only the ${part}.** ${j.job === 'creamy' ? 'These keep it creamy' : `These can take the place of ${j.job}`}, ${named ? 'yours' : 'the best fit for what you asked'} first:`, '', ...rows.map((i) => `- **${i.amount} g ${name(i.food)}${i.prep ? `, ${i.prep}` : ''}**: ${fig(i)}`), '', j.how, '',
    old ? `Before: 100 g ${name(old)}, ${fig({ food: old, amount: 100, prep: '' })}.` : `I have no checked figures for the ${part} you use now. Compare these with its label, for the amount you really use.`, '',
    ...(l.conditions || /\bdiabet/.test(t) ? ['**With diabetes or another health condition,** ask the doctor before cutting carbs, because the same medicine and fewer carbs can drop the sugar too low.', ''] : []),
    `*Food figures are from the app's food data: ${sourcesOf([...rows.map((i) => i.food), ...(old ? [old] : [])], facts).join('; ')}. Which food goes where in a dish is kitchen practice, not research.*`].join('\n');
}
// A dish is swapped for the plate that comes closest to it, never for a bare block of paneer (practice questions 2026-12-30).
// Which plate is close to which dish, and what makes a dish heavy, is kitchen practice; every figure is from the food data.
type Plate = [food: string, amount: number, prep?: string][];
const ROASTED = 'in curd and spices, roasted', GRAVY = 'in a tomato gravy';
// [same]: the usual plate of it, for "cheaper, and still high in protein": about as much protein, from foods that usually cost less.
const CLOSE: { re: RegExp; heavy: string; plates: Plate[]; same?: Plate; main?: true }[] = [
  { re: /\b(?:paneer(?: (?:curry|sabzi|bhurji|tikka|butter masala|masala))?|(?:kadh?ai|shahi|matar|palak) paneer)\b/, heavy: '', same: [['paneer', 100]], plates: [[['dry soya chunks', 40, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['boiled egg', 3, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['boiled chickpeas (chana)', 200, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['boiled rajma (kidney beans)', 200, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['cooked dal', 300], ['curd', 100]]] },
  { re: /\b(?:chana masala|chol[ae](?: masala)?|chick ?peas?|rajma(?: masala)?|chicken(?: curry)?|fish(?: curry)?)\b/, heavy: '', same: [['boiled chickpeas (chana)', 150]], plates: [[['dry soya chunks', 40, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['boiled egg', 3, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['cooked dal', 300], ['curd', 100]], [['cooked dal', 300], ['roasted chana (counted as dry chana)', 30, 'beside it']], [['boiled chickpeas (chana)', 200, GRAVY], ['tomato', 100], ['cooking oil', 5]]] },
  { re: /\b(?:(?:chicken|paneer|fish|murgh) tikka|tandoori (?:chicken|paneer|fish))\b(?! masala)/, heavy: '', main: true, plates: [[['cooked chicken breast', 150, ROASTED]], [['firm tofu', 200, ROASTED]], [['paneer', 100, ROASTED]], [['dry soya chunks', 40, ROASTED]], [['boiled chickpeas (chana)', 150, 'in tikka spices, roasted']]] },
  { re: /\b(?:butter chicken|chicken (?:tikka masala|korma|butter masala|makhani|malai|changezi)|malai chicken|murgh makhani)\b/, heavy: 'the butter, cream and oil in the gravy, not the chicken', plates: [[['cooked chicken breast', 150, ROASTED]], [['cooked chicken breast', 100, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['paneer', 100, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['firm tofu', 150, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['dry soya chunks', 40, GRAVY], ['tomato', 100], ['cooking oil', 5]]] },
  { re: /\b(?:paneer (?:butter masala|makhani|tikka masala|lababdar|do pyaza|pakoras?)|shahi paneer|kadh?ai paneer|matar paneer|malai kofta)\b/, heavy: 'the butter, cream and oil in the gravy', plates: [[['firm tofu', 150, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['paneer', 100, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['dry soya chunks', 40, GRAVY], ['tomato', 100], ['cooking oil', 5]], [['boiled chickpeas (chana)', 150, GRAVY], ['tomato', 100], ['cooking oil', 5]]] },
  { re: /\bdal makhani\b/, heavy: 'the butter and cream', plates: [[['cooked dal', 300]], [['boiled rajma (kidney beans)', 150, GRAVY], ['tomato', 100], ['cooking oil', 5]]] },
  { re: /\b(?:masala dosas?|dosas?)\b/, heavy: 'the potato filling and the oil', plates: [[['plain dosa', 100], ['cooked dal', 100, 'as sambar']], [['idli', 150], ['cooked dal', 100, 'as sambar']], [['besan (gram flour)', 40, 'as a thin chilla'], ['curd', 100]], [['besan (gram flour)', 35, 'as a thin chilla'], ['tomato', 100]]] },
  { re: /\b(?:(?:aloo|gobi|gobhi|paneer|stuffed|plain) )?par(?:a|an)th?as?\b/, heavy: 'the oil or ghee it is fried in', plates: [[['roti (30 g flour)', 2], ['curd', 100]], [['besan (gram flour)', 40, 'as a thin chilla'], ['curd', 100]], [['roti (30 g flour)', 2], ['boiled egg', 2]]] },
  { re: /\b(?:butter |garlic |cheese )?naans?\b/, heavy: 'the white flour and butter', plates: [[['roti (30 g flour)', 2]], [['jowar flatbread (40 g flour)', 1]], [['roti (30 g flour)', 1], ['cooked dal', 150]]] },
  { re: /\b(?:(?:chicken|veg|vegetable|egg|mutton|dum|hyderabadi) )?biryanis?\b/, heavy: 'the large share of rice and the oil', plates: [[['cooked rice', 100], ['cooked chicken breast', 100, ROASTED], ['cucumber', 100]], [['cooked rice', 100], ['paneer', 50, ROASTED], ['cauliflower', 150]], [['cooked rice', 100], ['firm tofu', 100, ROASTED], ['cauliflower', 150]], [['cooked rice', 100], ['dry soya chunks', 25, 'soaked, in biryani spices'], ['cauliflower', 150]], [['cooked rice', 100], ['boiled chickpeas (chana)', 75, 'in biryani spices'], ['cauliflower', 150]], [['cooked rice', 100], ['boiled egg', 2], ['cucumber', 100]], [['cooked rice', 50], ['boiled chickpeas (chana)', 75, 'in biryani spices'], ['cauliflower', 200, 'grated, as half of the rice']]] },
  { re: /\b(?:(?:egg|veg|chicken|schezwan) )?fried rice\b|\b(?:veg )?pulao\b|\b(?:jeera|lemon) rice\b/, heavy: 'the oil and the large share of rice', plates: [[['cooked rice', 100], ['boiled egg', 2], ['cabbage', 150]], [['cooked rice', 100], ['firm tofu', 100], ['cabbage', 150]], [['cooked rice', 100], ['paneer', 50], ['cabbage', 150]], [['cooked rice', 100], ['cooked chicken breast', 100], ['cabbage', 150]], [['cooked rice', 100], ['dry soya chunks', 25], ['cabbage', 150]]] },
  { re: /\b(?:(?:hakka |schezwan |instant )?noodles|chow ?mein|maggi|pasta|macaroni|spaghetti)\b/, heavy: 'the white flour and oil, with little protein', plates: [[['cabbage', 150, 'in thin strips, stir-fried'], ['boiled egg', 2], ['cooking oil', 5]], [['cabbage', 150, 'in thin strips, stir-fried'], ['paneer', 75], ['cooking oil', 5]], [['cabbage', 150, 'in thin strips, stir-fried'], ['firm tofu', 150], ['cooking oil', 5]], [['cabbage', 150, 'in thin strips, stir-fried'], ['dry soya chunks', 40], ['cooking oil', 5]], [['cabbage', 150, 'in thin strips, stir-fried'], ['cooked chicken breast', 100], ['cooking oil', 5]]] },
  { re: /\b(?:chol[ae] (?:bhat\w+|puri|poori)|bhatur[ae]s?|(?:aloo )?p(?:u|oo)ris?)\b/, heavy: 'the deep-fried bread', plates: [[['boiled chickpeas (chana)', 150], ['roti (30 g flour)', 2]], [['boiled chickpeas (chana)', 150], ['curd', 100], ['cucumber', 100]], [['boiled chickpeas (chana)', 100, GRAVY], ['paneer', 50], ['cucumber', 100]], [['besan (gram flour)', 40, 'as a thin chilla'], ['curd', 100]]] },
  { re: /\b(?:vada ?pav|(?:\w+ )?burgers?|pizzas?|pav ?bhaji|momos?|(?:\w+ )?frankies?|kath?i rolls?)\b/, heavy: 'the white flour, cheese, butter and frying oil', plates: [[['slice of whole wheat bread (30 g)', 2, 'as a sandwich'], ['boiled egg', 2], ['cucumber', 100]], [['slice of whole wheat bread (30 g)', 2, 'as a sandwich'], ['cooked chicken breast', 75], ['cucumber', 100]], [['slice of whole wheat bread (30 g)', 2, 'as a sandwich'], ['paneer', 50], ['cucumber', 100]], [['slice of whole wheat bread (30 g)', 2, 'as a sandwich'], ['firm tofu', 100], ['cucumber', 100]], [['besan (gram flour)', 40, 'as a thin chilla'], ['curd', 100]]] },
  { re: /\b(?:da+l|rajma|chol[ae]|sambh?ar)[- ](?:chawal|rice|bhat)\b/, heavy: 'the large share of rice', plates: [[['cooked rice', 50], ['cooked dal', 300], ['cabbage', 150]], [['cooked quinoa', 100], ['cooked dal', 300], ['cabbage', 150]], [['cooked dal', 300], ['curd', 150], ['cabbage', 150]], [['cooked rice', 50], ['cooked dal', 150], ['boiled egg', 2]]] },
];
const fits = (f: Food, message: string, facts: FoodFacts, l: Limits, low: boolean) => { const p = l.person!; return known(facts, f) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t) && !f.not?.test(t)) && !turnedDown(message, f) && !refusals(p.said.filter((x) => x !== message)).some((r) => f.re.test(r))
  && (!/chicken|fish/.test(f.name) || p.diet === 'non_vegetarian') && (!/egg/.test(f.name) || p.diet === 'non_vegetarian' || p.diet === 'eggitarian') && (!low || !DEAR.test(f.name)) && (f.code !== SOYA || (l.soyaCap ?? 0) >= 25) && (!p.kitchen || makeable(f.name, p.kitchen.have)); };
/** "Swap butter chicken for something lighter": the plates that come closest to the dish, lightest or richest first as they asked. */
export function closeSwap(message: string, facts: FoodFacts, l: Limits): string | null {
  const t = plainText(message).toLowerCase(), p = l.person, needs = NEEDS.filter(([, re]) => re.test(t)).map(([x]) => x);
  if (!p || p.kidney || t.length > 300 || !SWAPS.test(t) || !needs.length && !/\binstead of\b/.test(t)) return null;
  const m = GOES.exec(t), named = foodIn(m?.[1] ?? m?.[2] ?? m?.[3]), thrifty = needs.includes('cheap') && needs.includes('protein'), hit = CLOSE.filter((c) => !c.same || thrifty).map((c) => ({ c, dish: (named && !MEAL_WORD.test(named) && c.re.exec(named) || c.re.exec(t))?.[0] })).filter((x) => x.dish && (!named || MEAL_WORD.test(named) || named.includes(x.dish) || x.dish.includes(named))).sort((a, b) => b.dish!.length - a.dish!.length)[0]; // "chole bhature" is not "chole"
  if (!hit) return null;
  const { c, dish } = hit, dear = DEAR.test(dish!), low = p.lowBudget || needs.includes('cheap'), all = [...FOODS, ...COOKED_DISHES.map(dishFood)], v = (o: Item[], k: Macro) => o.reduce((n, i) => n + value(facts, i, k), 0);
  const was = COOKED_DISHES.filter((d) => d.re.test(dish!) || dish === 'biryani' && d.name === (p.diet === 'non_vegetarian' ? 'chicken biryani' : 'vegetable biryani')).map(dishFood).find((f) => known(facts, f)), meat = /chicken|fish/.test(dish!), usual = (c.same || c.main) && !meat ? all.find((f) => f.fit === 'protein' && f.state !== 'dry' && f.re.test(dish!)) ?? all.find((f) => f.name === c.same?.[0][0]) : null, base = was ? [{ food: was, amount: was.portion, prep: '' }] : usual && known(facts, usual) ? [{ food: usual, amount: c.same?.[0][1] ?? usual.portion, prep: '' }] : null;
  const plates = c.plates.map((o) => o.map(([name, amount, prep]) => { const food = all.find((f) => f.name === name); return food && fits(food, message, facts, l, low) ? { food, prep: prep && restrictedMentions(prep, p.terms).length ? 'roasted with spices' : prep ?? '', amount: food.code === SOYA ? Math.min(amount, l.soyaCap ?? 0) : amount } : null; })).filter((o): o is Item[] => o.every(Boolean) && !(was && o.some((i) => i!.food.name === was.name)) && !((c.same || c.main) && o.some((i) => i!.food.fit === 'protein' && i!.food.re.test(dish!))));
  const by: Exclude<Need, 'cheap'> = (needs.find((x) => x !== 'cheap') as Exclude<Need, 'cheap'>) ?? 'protein', sign = by === 'protein' ? -1 : 1, dense = needs.includes('protein') && (needs.includes('kcal') || needs.includes('fat')); // both wishes: the most protein for its calories
  // Less has to be less: compared with the dish itself where it has figures.
  const misses = (o: Item[]) => (!base ? [] : needs.filter((n): n is Exclude<Need, 'cheap'> => n !== 'cheap' && !(n === 'protein' ? v(o, 'protein_g') >= v(base, 'protein_g') * (c.same ? 0.85 : 1.2) : v(o, MACRO[n]) <= v(base, MACRO[n]) * 0.8)));
  // Nothing meets every wish: the plates that meet the most, and which wish they miss is said.
  const least = Math.min(...plates.map((o) => misses(o).length)), good = plates.filter((o) => misses(o).length === least && (!least || c.same && least < needs.length - 1)).sort((a, b) => (dense ? v(b, 'protein_g') / v(b, 'kcal') - v(a, 'protein_g') / v(a, 'kcal') : sign * (v(a, MACRO[by]) - v(b, MACRO[by]))));
  // "My kitchen only has chickpeas": what they have at home comes first.
  const home = atHome(message), own0 = good.findIndex((o) => o.some((i) => i.food.re.test(home)));
  if (home && own0 > 0) good.unshift(...good.splice(own0, 1));
  const aim = TARGET.exec(t), wish = aim?.[1] ?? aim?.[2] ?? aim?.[3] ?? '', theirs = good.findIndex((o) => o.some((i) => i.food.re.test(wish)));
  // They named their own swap: needSwap says whether it works, unless they do not eat it or it costs too much for them.
  const toName = theirs < 0 ? swapNeed(message)?.to ?? null : null, out = !!toName && restrictedMentions(toName, p.terms).length > 0;
  if (toName && !out && !(low && DEAR.test(toName))) return null;
  // No figures for the dish: a plate with far more of what they want less of than the lightest one is no answer to that wish.
  const lean = !base && by !== 'protein' ? good.filter((o) => v(o, MACRO[by]) <= 1.5 * Math.min(...good.map((x) => v(x, MACRO[by]))) + { carbs: 10, kcal: 0, fat: 3, protein: 0 }[by]) : good;
  const own = theirs >= 0 ? good[theirs] : null, light = lean.length > 1 ? lean : good, heavier = !!own && !light.includes(own);
  const picks = (own && !heavier ? [own, ...light.filter((o) => o !== own)] : light).slice(0, 3);
  if (!picks.length || c.main && (picks.length < 2 || wantedProtein(message))) return null; // the foods with its protein are the better answer then
  // One plate is a thin answer where the dish has figures: the wider comparison names more.
  const wider = picks.length < 2 && was && needs.includes('protein') ? needSwap(message, facts, l) : null;
  if (wider) return wider;
  const heavy = was?.name === 'plain dosa' ? 'the oil' : c.heavy;
  const fig = (o: Item[]) => `about ${Math.round(v(o, 'kcal'))} kcal, ${tidy(v(o, 'carb_g'))} g of carbs, ${tidy(v(o, 'protein_g'))} g of protein, ${tidy(v(o, 'fat_g'))} g of fat`, say = (i: Item) => `${label({ ...i, prep: '' })}${i.prep ? ` ${i.prep}` : ''}`;
  // A dish or a part of it that they leave out is not named back to them: the check on their settings would drop the answer.
  const told = !restrictedMentions(`${dish} ${c.heavy}`, p.terms).length;
  const missed = [...new Set(picks.flatMap(misses))].map((n) => ({ carbs: 'far fewer carbs', kcal: 'far fewer calories', fat: 'far less fat', protein: 'more protein' })[n]);
  const wanted = needs.filter((n) => n !== 'cheap').map((n) => ({ carbs: 'fewer carbs', kcal: 'fewer calories', fat: 'less fat', protein: 'more protein' })[n as Exclude<Need, 'cheap'>]).concat(low && needs.includes('cheap') ? ['a smaller bill'] : []);
  return [...(out ? ['The food you name yourself is outside your food settings, so I left it out.', ''] : toName ? [`I left ${toName} out, because it usually costs more.`, ''] : []), ...(l.conditions && needs.includes('carbs') ? ['**Ask your doctor before you cut carbs,** because with diabetes medicine the same dose and fewer carbs can drop your sugar too low.', ''] : []),
    `**${own && !heavier ? 'Yes, that works. ' : ''}In place of ${told ? `the ${dish}` : 'that dish'}${c.same ? `${dear ? ', cheaper and' : ','} still high in protein` : wanted.length ? `, for ${list(wanted)}` : ''}:** ${picks.length > 1 ? 'these plates come closest' : 'this plate comes closest'}.`, '', ...picks.map((o) => `- **${o.map(say).join(' + ')}**: ${fig(o)}`), '',
    ...(heavier ? [`**Your own idea**, ${own!.map(say).join(' + ')}, has ${fig(own!)}. That is far more than the plates above, so it does less for what you want.`, ''] : []),
    ...(missed.length ? [`**Not every wish fits in one plate:** not all of these have ${list(missed)}. Compare the figures and take what matters most to you.`, ''] : []),
    !told ? 'I have no checked figures for the dish itself, because every kitchen makes it differently.' : base ? `Before: ${label(base[0])}, ${fig(base)}.${heavy ? ` What makes it heavy is ${heavy}.` : c.same && dear ? ' All of these usually cost less, but shops differ.' : ''}` : !c.heavy ? (c.main ? `I have no checked figures for ${dish} itself, because every kitchen makes it differently.` : dear ? 'These usually cost less, but shops differ.' : '') : `What makes ${dish} heavy is ${c.heavy}. I have no checked figures for the dish itself, because every kitchen makes it differently.`, '',
    ...(c.heavy ? ['You can also keep it and eat half, with a large salad or a bowl of vegetables beside it.', ''] : []),
    ...(l.weightGoal === 'bulk' && needs.some((n) => n === 'carbs' || n === 'kcal') ? ['You want to gain weight, so eat the calories that go missing here at another meal.', ''] : []),
    ...(low ? ['I have no shop prices, so compare them where you buy.', ''] : []),
    `*Food figures are from the app's food data: ${sourcesOf([...new Set([...(base && told ? [base[0].food] : []), ...(heavier ? own! : []).map((i) => i.food), ...picks.flat().map((i) => i.food)])], facts).join('; ')}. Which plate is close to which dish is kitchen practice, not research.*`].join('\n');
}
/** "Can I snack on roasted chickpeas, does it fit in 500 calories?": one portion with its figures. */
export function okFood(message: string, facts: FoodFacts, l: Limits): string | null {
  const m = /^Can I eat ([a-z ]{3,40}?)(?: in (\d{2,4}) calories)?\?$/i.exec(message), p = l.person, food = m && readItem(m[1], facts)?.food;
  if (!m || !food || !p || p.kidney || !fits(food, '', facts, l, false)) return null;
  const i: Item = { food, amount: food.portion, prep: '' }, kcal = Math.round(value(facts, i, 'kcal')), protein = value(facts, i, 'protein_g'), room = Number(m[2] ?? 0);
  const fit = room ? kcal <= room ? ` That fits in your ${room} calories${room - kcal >= 40 ? ` and leaves about ${room - kcal} for something else` : ''}.` : ` That is more than your ${room} calories, so take a smaller portion.` : '';
  return [`**Yes, you can eat it. One portion is ${label(i).replace(/ \(.*\)/, '')}: about ${kcal} kcal and ${tidy(protein)} g of protein.**${fit}`, '',
    ...(protein * 4 >= kcal * 0.18 ? ['- **It brings protein,** so it does more for your day than biscuits or chips.'] : ['- **It brings energy more than protein,** so have a protein food beside it.']),
    '- **Put the portion in a bowl** and leave the packet in the kitchen, because the second handful counts as much as the first.', '- **Count it in your day:** it replaces another snack, it does not come on top.', '',
    `*Food figures are from the app's food data: ${sourcesOf([food], facts).join('; ')}. The tips are our own coaching guidance.*`].join('\n');
}
// What does the same job in the pot when an ingredient is missing. Kitchen practice, and said so.
const IN_THE_POT: { re: RegExp; ways: [string, string][]; tip: string }[] = [
  { re: /^tomato(?:e?s)?$/, ways: [['curd', '**Curd, two or three spoons, whisked:** for a gravy. Stir it in on low heat, so that it does not split.'], ['tamarind', '**Tamarind water, a spoon:** for dal, sambar and chickpeas.'], ['lemon', '**Lemon juice:** at the very end, for dal and vegetables.'], ['mango powder', '**Dry mango powder (amchur), half a teaspoon:** for dry vegetables.'], ['bottle gourd', '**Grated bottle gourd or pumpkin:** gives the gravy its body.']], tip: 'Tomato brings the sour taste and the body of a gravy, so use one thing for each.' },
  { re: /^onions?$/, ways: [['cabbage', '**Finely cut cabbage, fried until soft:** gives a gravy body and some sweetness.'], ['bottle gourd', '**Grated bottle gourd:** disappears into the gravy.'], ['tomato', '**More tomato, cooked down well:** for a thicker gravy.'], ['curd', '**Whisked curd:** for a creamy gravy, stirred in on low heat.'], ['ginger', '**Cumin and ginger in the hot oil:** bring back the smell.']], tip: 'A gravy without onion needs a little longer on the heat to get thick.' },
  { re: /^garlic$/, ways: [['ginger', '**Ginger:** the same amount.'], ['cumin', '**Cumin seeds in the hot oil.**'], ['curry leaves', '**Curry leaves and mustard seeds:** for dal and vegetables.']], tip: 'Garlic is only there for the taste, so you can also leave it out.' },
];
const GRAIN = /^(?:roti|jowar|bajra|ragi|cooked rice|cooked brown|cooked quinoa|dry poha|dry oats|dry daliya|boiled potato|sweet potato|slice of whole)/;
/** "What can I use instead of rice", "no tomatoes at home": something that does the same job; null when no food is meant. */
export function sameJob(message: string, facts: FoodFacts, l: Limits): string | null {
  const t = plainText(message).toLowerCase(), p = l.person, m = GOES.exec(t), name = (m?.[1] ?? m?.[2] ?? m?.[3])?.trim();
  if (!p || p.kidney || !name || t.length > 300 || !/\b(?:instead of|in place of|alternatives? (?:to|for)|substitutes? (?:to|for))\b/.test(t)) return null;
  const pot = IN_THE_POT.find((x) => x.re.test(name)), ways = pot?.ways.filter(([food]) => !restrictedMentions(food, p.terms).length && !refusals(p.said).some((r) => r.toLowerCase().includes(food))) ?? [];
  if (pot && ways.length > 1) return [`**No ${name}? Use one of these in the same dish:**`, '', ...ways.slice(0, 4).map(([, x]) => `- ${x}`), '', `${pot.tip} The calories and protein of the dish hardly change.`, '', '*This is kitchen practice, not research.*'].join('\n');
  const from = readItem(name, facts)?.food;
  if (!from) return null;
  if (from.fit === 'protein' || from.name === SOYA_MILK) return insteadAnswer(name, message, facts, l);
  if (!GRAIN.test(from.name)) return null;
  const kcal = value(facts, { food: from, amount: from.portion, prep: '' }, 'kcal'), same = FOODS.filter((f) => GRAIN.test(f.name) && f !== from && f.state !== 'dry' && fits(f, message, facts, l, !!p.lowBudget)).map((food): Item => ({ food, prep: '', amount: Math.max(food.step, Math.min(food.max, Math.round(kcal / value(facts, { food, amount: 1, prep: '' }, 'kcal') / food.step) * food.step)) })).slice(0, 5);
  if (same.length < 2) return null;
  const fig = (i: Item) => `about ${Math.round(value(facts, i, 'kcal'))} kcal, ${tidy(value(facts, i, 'carb_g'))} g of carbs, ${tidy(value(facts, i, 'protein_g'))} g of protein`, usual: Item = { food: from, amount: from.portion, prep: '' };
  return [`**In place of ${label(usual)}, any of these gives you about the same energy:**`, '', ...same.map((i) => `- **${label(i)}**: ${fig(i)}`), '', `Before: ${label(usual)}, ${fig(usual)}. Keep the protein food and the vegetables of that meal as they are.`, '', `*Food figures are from the app's food data: ${sourcesOf([from, ...same.map((i) => i.food)], facts).join('; ')}.*`].join('\n');
}
/** Foods in the place of another that really have less (or more) of what they asked for, with the figures of both. */
export function needSwap(message: string, facts: FoodFacts, l: Limits, plate?: 'lunch'): string | null {
  const read0 = swapNeed(message), ask = read0 && plate ? { ...read0, slot: plate } : read0, p = l.person, slotNow = ask?.slot;
  if (!ask || !p) return null;
  if (ask.part === 'whey') return insteadAnswer('whey', message, facts, { ...l, person: { ...p, lowBudget: p.lowBudget || ask.needs.includes('cheap') } });
  const all = [...FOODS, ...COOKED_DISHES.map(dishFood)], by = (n: string | null) => all.find((f) => f.name === n && known(facts, f)) ?? null, from = by(ask.from), to = by(ask.to);
  if (ask.from && !from) return null;
  const read = from && readItem(ask.part ?? message, facts) || from && readItem(message, facts), whole: Item | null = from && { food: from, prep: '', amount: read && read.food === from && read.said ? Math.min(read.amount, from.max) : from.portion };
  const v = (o: Item[], m: Macro) => o.reduce((n, i) => n + value(facts, i, m), 0), round = (o: Item[], m: Macro) => tidy(v(o, m)), low = p.lowBudget || ask.needs.includes('cheap');
  const fig = (o: Item[]) => `about ${Math.round(v(o, 'kcal'))} kcal, ${round(o, 'carb_g')} g of carbs, ${round(o, 'protein_g')} g of protein${ask.needs.includes('fat') ? ` and ${round(o, 'fat_g')} g of fat` : ''}`, name = (o: Item[]) => o.map((i) => (i.food.name === 'besan (gram flour)' ? `a besan chilla from ${i.amount} g gram flour` : label(i).replace(' (counted as dry chana)', '').replace(/raw rohu fish/, 'rohu fish (raw weight)'))).join(' + ');
  const short = (f: Food) => f.name.replace(/^(?:cooked|boiled|dry|raw|slice of) | \(.*/g, ''), avoided = (f: Food | null) => !!f && restrictedMentions(f.name, p.terms).length > 0;
  const both = from && to && !p.kidney && !avoided(from) && !avoided(to) ? eitherAnswer(from, to, whole!, facts, l) : null;
  if (!ask.needs.length) return both;
  // "Replace rice with quinoa, is it cheaper?": their own swap is judged first, and the price is said not to be known.
  if (both && ask.needs.every((n) => n === 'cheap')) return both.replace(/\n\n\*/, () => '\n\n**Cheaper?** I have no shop prices, so compare them where you buy.\n\n*');
  const want = ask.needs.filter((n) => n !== 'cheap') as Exclude<Need, 'cheap'>[], wanted = want.map((n) => ({ carbs: 'fewer carbs', kcal: 'fewer calories', fat: 'less fat', protein: 'more protein' })[n]).concat(low && ask.needs.includes('cheap') ? ['a smaller bill'] : []);
  // Kidney trouble: which food and how much is not the app's to say. Diabetes: fewer carbs on the same medicine can drop the sugar too low.
  if (p.kidney) return `**With the kidney condition you saved, ask your doctor or dietitian before you change this,** because protein and salts count for you too.${whole && !avoided(from) ? ` For your next visit, the figures of ${name([whole])}: ${fig([whole])}.\n\n*Food figures are from the app's food data: ${sourcesOf([from!], facts).join('; ')}.*` : ''}`;
  // A cheap swap for a protein food is one with its protein.
  const richOne = !!from && (from.fit === 'protein' || from.name === SOYA_MILK);
  const alike = () => (richOne ? insteadAnswer(short(from!), message, facts, { ...l, person: { ...p, lowBudget: low } }) : null);
  if (richOne && !want.length) return alike();
  if (!from && !want.some((n) => n !== 'protein')) return mealAnswer(to && !avoided(to) ? `${ask.slot} with ${short(to)} and protein` : message, ask.slot, facts, { ...l, person: { ...p, lowBudget: low } });
  const base = whole ? [whole] : null, CAP: Record<Exclude<Need, 'cheap'>, number> = { carbs: 25, kcal: 300, fat: 10, protein: 15 };
  const good = (o: Item[]) => want.every((n) => { const x = v(o, MACRO[n]); return n === 'protein' ? x >= (base ? richOne && !MORE_PROTEIN.test(message) ? v(base, 'protein_g') * 0.85 : Math.max(v(base, 'protein_g') * 1.4, 8) : CAP.protein) : x <= (base ? v(base, MACRO[n]) * (n === 'kcal' ? 0.8 : 0.6) : CAP[n]); })
    // Never a hidden price: less of one thing is no reason for many more calories.
    && (!base || v(o, 'kcal') <= v(base, 'kcal') * 1.1) && (want.includes('carbs') || ask.slot === 'nuts' || v(o, 'carb_g') <= (base ? v(base, 'carb_g') * 1.2 : 60));
  const refused = refusals(p.said.filter((x) => x !== message)), pool = FOODS.filter((f) => known(facts, f) && f !== from && (FOR_SLOT[ask.slot] ?? FOR_SLOT.lunch).test(f.name) && !restrictedMentions(f.name, p.terms).length && !p.terms.some((t) => f.re.test(t)) && !turnedDown(message, f) && !refused.some((r) => f.re.test(r))
    && (!/chicken|fish/.test(f.name) || p.diet === 'non_vegetarian') && (!/egg/.test(f.name) || p.diet === 'non_vegetarian' || p.diet === 'eggitarian') && (!low || !DEAR.test(f.name)) && (!p.kitchen || makeable(f.name, p.kitchen.have)) && (f.name !== 'unsweetened soya milk' || restrictedMentions('milk', p.terms).length > 0) && (f.code !== SOYA || (l.soyaCap ?? 0) > 0));
  const usual = (food: Food): Item => ({ food, prep: '', amount: ask.slot === 'nuts' && base ? Math.max(food.step, Math.min(food.max, Math.round(v(base, 'kcal') / value(facts, { food, amount: 1, prep: '' }, 'kcal') / food.step) * food.step)) : food.code === SOYA ? Math.min(food.portion, l.soyaCap ?? 0) : food.portion });
  const DAIRY = /^(?:milk|curd|paneer|firm tofu)/, EGG = /^(?:boiled egg|egg white|cooked chicken|raw rohu)/, PULSE = /dal|rajma|chickpeas|chana|soya|besan/, VEG = /^(?:cauliflower|cabbage|spinach|cucumber)/, kin = [DAIRY, EGG, PULSE, VEG];
  // Usual portions first; a step less only where those bring too much.
  const paired = (less: boolean) => pool.map((f) => ({ ...usual(f), amount: Math.max(f.step, usual(f).amount - (less ? f.step : 0)) })).flatMap((a, i, all) => [[a], ...all.slice(i + 1).filter((b) => !kin.some((k) => k.test(a.food.name) && k.test(b.food.name))).map((b) => [a, b])]).filter((o) => good(o) && !l.last?.includes(`**${name(o)}**`) && !o.every((i) => VEG.test(i.food.name)) && (ask.slot === 'nuts' ? o.length === 1 : ask.slot === 'snack' || v(o, 'protein_g') >= (base && v(base, 'kcal') < 130 ? 3 : 6)));
  const full = paired(false), plates = full.length > 1 ? full : [...full, ...paired(true)];
  // As filling as it was: closest to its energy first, then the most protein.
  const target = base ? v(base, 'kcal') : 250, score = (o: Item[]) => Math.abs(v(o, 'kcal') - target) / target - v(o, 'protein_g') / 60 + (o.length - 1) * 0.05 - (/\b(?:da+l|lentils?|pulses?|besan|chana)[- ]based\b/i.test(message) && o.some((i) => PULSE.test(i.food.name) && i.food.code !== SOYA) ? 5 : 0);
  const picks: Item[][] = [];
  for (const o of [...plates].sort((a, b) => score(a) - score(b))) if (picks.length < 3 && !picks.some((x) => x.some((i) => o.some((j) => j.food === i.food && !VEG.test(i.food.name))))) picks.push(o);
  // Keeping the food: half of it, with a protein food beside it.
  const half: Item | null = whole && !avoided(from) ? { ...whole, amount: whole.food.unit === 'pc' ? Math.floor(whole.amount / 2) : Math.round(whole.amount / 2 / 5) * 5 } : null;
  const keep = half && half.amount > 0 ? [...pool].filter((f) => !VEG.test(f.name)).map((f) => [half, usual(f)]).filter((o) => v(o, 'kcal') <= v(base!, 'kcal') * 1.1 && want.every((n) => (n === 'protein' ? v(o, 'protein_g') > v(base!, 'protein_g') * 1.2 : v(o, MACRO[n]) <= v(base!, MACRO[n]) * 0.8))).sort((a, b) => v(b, 'protein_g') - v(a, 'protein_g'))[0] ?? (want.includes('protein') ? null : [half]) : null;
  if (!picks.length && slotNow !== 'lunch' && slotNow !== 'nuts') return needSwap(message, facts, l, 'lunch'); // nothing small fits: a proper plate does
  if (!picks.length && !keep) {
    if (richOne) { // the foods with its protein, and that they do not bring the rest
      const same = alike(), rest = want.filter((n) => n !== 'protein' || MORE_PROTEIN.test(message)).map((n) => ({ carbs: 'far fewer carbs', kcal: 'far fewer calories', fat: 'far less fat', protein: 'much more protein' })[n]);
      // A food they never eat is no measure of what the others miss.
      return same && rest.length && !avoided(from) ? `${avoided(to) ? 'The food you name yourself is outside your food settings. ' : ''}**No food that fits your settings does all of that at once.** I found none in place of it with ${list(rest)} as well.\n\n${same}` : same;
    }
    // Said as it is: nothing on their list does it, so what to put beside it.
    const add = whole && !avoided(from) && want.includes('protein') ? pool.filter((f) => !VEG.test(f.name)).map(usual).sort((a, b) => v([b], 'protein_g') - v([a], 'protein_g')).slice(0, 3) : [];
    return add.length ? [`**Nothing that fits your settings has much more protein for the same calories, so keep the ${short(from!)} and add one of these:**`, '', ...add.map((i) => `- **${name([i])}**: ${fig([i])} on top`), '', `*Food figures are from the app's food data: ${sourcesOf(add.map((i) => i.food), facts).join('; ')}.*`].join('\n') : null;
  }
  const sweet = l.conditions && want.includes('carbs') ? '**Ask your doctor before you cut carbs,** because with diabetes medicine the same dose and fewer carbs can drop your sugar too low.\n\n' : '';
  // A handful of nuts in the place of a meal is no comparison.
  const verdict = to && base && !avoided(to) && want.length && (NUTS.test(to.name) === NUTS.test(from!.name)) ? (() => { const x = [sameAmount(whole!, to, facts)], worse = want.filter((n) => (n === 'protein' ? v(x, 'protein_g') < v(base, 'protein_g') * 0.9 : v(x, MACRO[n]) > v(base, MACRO[n]) * 1.1)), ok = want.every((n) => (n === 'protein' ? v(x, 'protein_g') >= v(base, 'protein_g') * 1.2 : v(x, MACRO[n]) <= v(base, MACRO[n]) * 0.8)); return `**${ok || avoided(from) && !worse.length ? 'Yes, that works' : worse.length ? `No, that has ${list(worse.map((n) => ({ carbs: 'more carbs', kcal: 'more calories', fat: 'more fat', protein: 'less protein' })[n]))}` : 'That changes little'}:** ${amountOf(x[0])}, ${fig(x)}. ${ok ? 'More choices:' : worse.length ? 'These fit better:' : 'These do more:'}`; })() : null;
  // "Low carb naan", "low carb wraps": a product, and only its label knows.
  const shop = /\blow[- ]carb (?:\w+ )?(?:naan|rotis?|bread|wraps?|chapat\w+|rice|pasta|noodles|oats)\b/i.exec(plainText(message))?.[0];
  const lead = (ask.part && !from ? 'I have no checked figures for that dish, so I cannot compare it for you.\n\n' : '') + (shop ? `**"${shop[0].toUpperCase()}${shop.slice(1).toLowerCase()}" from a shop: only the label can tell.** Compare the carbs in one piece with the figures below.\n\n` : '') + (verdict ?? (from && !avoided(from) ? `**For ${list(wanted)}, eat one of these in place of the ${short(from)}:**` : `**For ${list(wanted)}, these fit your food settings:**`)), used = [...(whole && !avoided(from) ? [whole] : []), ...picks.flat(), ...(keep ?? []), ...(verdict ? [usual(to!)] : [])].map((i) => i.food);
  return [sweet + lead, '', ...picks.map((o) => `- **${name(o)}**: ${fig(o)}`), ...(keep ? [`- **Or keep it and eat half: ${name(keep)}**: ${fig(keep)}`] : []), '',
    ...(whole && !avoided(from) ? [`Before: ${name([whole])}, ${fig([whole])}. ${ask.slot === 'nuts' ? 'Nuts and seeds are rich in calories, so weigh them.' : BESIDE}`, ''] : [BESIDE, '']),
    ...(want.includes('carbs') && !l.conditions ? ['Fewer carbs alone do not take off more fat. With the same calories and protein, low-carb and normal diets worked about equally well, so choose what you can keep up.', ''] : []),
    ...(l.weightGoal === 'bulk' && (want.includes('carbs') || want.includes('kcal')) ? ['You want to gain weight, so eat the calories that go missing here at another meal. Carbs are no enemy of that goal.', ''] : []),
    ...(low ? ['I have no shop prices, so compare them where you buy.', ''] : []), `*Food figures are from the app's food data: ${sourcesOf([...new Set(used)], facts).join('; ')}.${want.includes('carbs') && !l.conditions ? ' Carbs and fat loss: International Society of Sports Nutrition, 2017.' : ''}*`].join('\n');
}

/** "Is peanut butter better than almonds?", "roti ya chawal kya better hai": the two foods asked about, or null. */
export function twoFoods(message: string): [string, string] | null {
  const t = plainText(message).toLowerCase().replace(/\b(?:bhai|yaar|coach|please)\b/g, ' ').replace(/\b(?:white rice|chawal)\b/g, 'rice').replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(), F = '([a-z][a-z -]{2,24}?)';
  const FOR = '(?: (?:for|to) (?:me|muscle(?: gain)?|protein|weight ?(?:loss|gain)|fat loss|lose weight|gain weight|gain muscle|build muscle))?', HAS = '(?:is (?:better|best|healthier|good)|has (?:more|the most) protein|has (?:less|fewer) (?:fat|calories|carbs))';
  const m = new RegExp(`^(?:which|what|which one) ${HAS}${FOR} ${F} (?:or|vs|versus) ${F}$`).exec(t) ?? new RegExp(`^(?:is|are|does|do) ${F} (?:better|healthier|have more protein|have (?:less|fewer) calories) than ${F}${FOR}$`).exec(t)
    ?? new RegExp(`^(?:is )?${F} (?:or|vs|versus|ya) ${F}(?: (?:which (?:one )?${HAS}|kya (?:better|best|acch?a|sahi|behtar)(?: hai)?|(?:mein|me) kya (?:better|best|acch?a|sahi) hai|better|kaunsa (?:better|acch?a) hai))?${FOR}$`).exec(t);
  return m && onlyFoods(m[1]) && onlyFoods(m[2]) ? [m[1], m[2]] : null;
}
/** Two foods side by side from the food data. The AI said almonds have "a bit more protein per gram (21 g against 25 g)" (fresh questions 2026-12-24). */
/** "How much chicken should I eat a day?": the AI put the whole day's protein into one food (fresh questions 2026-12-24). */
const HOW_MUCH = /^(?:so )?how (?:much|many grams of) ([a-z ]{3,24}?) (?:should|can|do|must|could) i (?:eat|have|take|need)(?: (?:a|per|each|every|in a|in one|for one) (?:day|meal)| daily)?$/;
export const oneFoodAmount = (message: string): string | null => { const x = HOW_MUCH.exec(plainText(message).toLowerCase().replace(/[?.!\s]+$/, ''))?.[1], f = x && FOODS.find((y) => y.re.test(x) && !y.not?.test(x)); return f && (f.fit === 'protein' || /\b(?:dal|rajma|chickpeas)\b/.test(f.name)) && f.unit === 'g' && f.code !== SOYA && !/powder|whey/.test(f.name) ? x : null; };
function howMuchAnswer(food: string, facts: FoodFacts, l: Limits): string | null {
  const x = readItem(food, facts); if (!x || !known(facts, x.food) || l.person?.kidney) return null;
  const i: Item = { food: x.food, prep: '', amount: x.food.portion }, of = (m: Macro) => tidy(value(facts, i, m)), name = i.food.name.replace(/ \(.*/, '');
  const day = l.proteinG && !l.conditions ? ` Your plan aims for ${l.proteinG} g of protein a day, and that should come from several foods over your meals.` : '';
  return [l.conditions ? `With the health condition you saved, how much ${name} fits you is a question for your doctor or dietitian. These are the figures to take along.` : `There is no fixed daily amount of ${name}.${day}`, '', 'One usual portion has:', '', `- **${label(i)}**: about ${of('kcal')} kcal, ${of('protein_g')} g of protein, ${of('carb_g')} g of carbs and ${of('fat_g')} g of fat`, '', l.conditions ? 'Until you have asked, keep to one portion.' : 'So plan one such portion at a meal, and take other protein foods for the rest of the day. Ask me for a day of food, and I add it up for you.', '', `*Food figures are from the app's food data: ${sourcesOf([i.food], facts).join('; ')}.*`].join('\n');
}
export function compareAnswer(message: string, facts: FoodFacts, l: Limits): string | null {
  const dish = COOKED_DISHES.find((d) => d.name === dishAsk(message));
  if (dish) {
    const n = (m: Macro) => { const v = num(facts, dish.code, m); return v === null ? null : tidy(v); };
    if (MACROS.some((m) => n(m) === null)) return null;
    return `100 g of ${dish.name} has about ${n('kcal')} kcal, ${n('protein_g')} g of protein, ${n('carb_g')} g of carbs and ${n('fat_g')} g of fat.\n\nPieces and plates differ a lot in size, so weigh yours once and work it out from that. Oil, ghee and filling change it too: this is the USDA's recipe, not yours.${l.conditions ? '\n\nHow much of it fits you is a question for your doctor or dietitian.' : n('protein_g')! < 8 ? '\n\nIt is no protein food, so have one of your protein foods next to it.' : ''}\n\n*Food figures are from the app's food data: USDA FoodData Central (${dish.name}).*`;
  }
  const one = oneFoodAmount(message);
  if (one) return howMuchAnswer(one, facts, l);
  const two = twoFoods(message)?.map((x) => readItem(x, facts));
  if (!two || !two[0] || !two[1] || two[0].food === two[1].food || !two.every((x) => known(facts, x!.food))) return null;
  const items = two.map((x): Item => ({ food: x!.food, prep: '', amount: x!.food.portion })), of = (i: Item, m: Macro) => value(facts, i, m), dense = (i: Item) => (of(i, 'protein_g') / of(i, 'kcal')) * 100;
  const [hi, lo] = dense(items[0]) >= dense(items[1]) ? items : [items[1], items[0]], name = (i: Item) => i.food.name.replace(/ \(.*/, ''), close = dense(hi) - dense(lo) < 1.5 || dense(lo) > dense(hi) * 0.8, cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const [most, least] = of(items[0], 'protein_g') / items[0].amount >= of(items[1], 'protein_g') / items[1].amount ? items : [items[1], items[0]], hundred = (i: Item) => tidy((of(i, 'protein_g') / i.amount) * 100), grams = items.every((i) => i.food.unit === 'g');
  const lead = l.conditions ? 'With the health condition you saved, which one suits you, and how much of it, is a question for your doctor or dietitian. These are the figures to take along.' : grams && /\bprotein\b/i.test(message) ? `${name(most)} has more: about ${hundred(most)} g of protein in 100 g, against ${hundred(least)} g in ${name(least)}.${!close && hi !== most ? ` But for the same calories, ${name(hi)} gives you more.` : ''}` : close ? `On protein they are about equal, for the same calories. So let taste, price and how full it keeps you decide.` : `For protein, ${name(hi)}: about ${tidy(dense(hi))} g for every 100 kcal, against ${tidy(dense(lo))} g from ${name(lo)}. Both can fit into your day.`;
  const end = l.conditions ? 'The portion counts more than the choice. Until you have asked, keep it small and the same each time.' : l.weightGoal === 'cut' ? 'You want to lose fat, so the amount on the plate counts more than the choice between the two. Measure it.' : weightDirection(l.weightGoal) === 'gain' ? 'You want to gain, so the calories help you, and you can use both.' : 'The amount on the plate counts more than the choice between the two.';
  return [cap(lead), '', 'One usual portion has:', '', ...items.map((i) => `- **${label(i)}**: about ${tidy(of(i, 'kcal'))} kcal, ${tidy(of(i, 'protein_g'))} g of protein, ${tidy(of(i, 'carb_g'))} g of carbs and ${tidy(of(i, 'fat_g'))} g of fat`), '', end, '', `*Food figures are from the app's food data: ${sourcesOf(items.map((i) => i.food), facts).join('; ')}.*`].join('\n');
}

/** A food table written by code. [isList]: a food a row, no meal names. [total]: the rows belong together and add up. */
function build(rows: Row[], heads: string[], restHeads: string[], isList: boolean, facts: FoodFacts, l: Limits, total: boolean, meals = !isList): Built {
  if (!theirDay(l.message)) {
    const left = rows.map((r) => ({ ...r, cells: r.cells.map((c) => c.filter((p) => !isItem(p) || !turnedDown(l.message, p.item.food) && !(l.person && restrictedMentions(p.item.food.name, l.person.terms).length))) }));
    if (left.some((r) => r.cells.flat().length)) rows = left;
    // "1 cup dal (243 g)", worked out from a cup, is no amount anyone weighs.
    for (const p of rows.flatMap((r) => r.cells.flat())) if (isItem(p) && p.item.food.unit !== 'pc' && p.item.amount > 20 && p.item.amount % 5) p.item.amount = Math.round(p.item.amount / (p.item.amount > 100 ? 10 : 5)) * (p.item.amount > 100 ? 10 : 5);
  }
  // "Chicken breast, 100 g | 100 g": the portion column says it a second time.
  const AGAIN = /^\W*\d[\d.]*\s*(?:g|gm|grams?|ml|pieces?|pcs?)?\W*$/i;
  for (const r of rows) if (r.cells.flat().some(isItem)) r.cells = r.cells.map((c) => c.filter((p) => isItem(p) || !AGAIN.test(plainText(p.other))));
  rows = inKitchen(rows, isList, facts, l);
  // A main meal whose only food they do not eat is not left out of the day: two foods they do eat take its place.
  if (!isList) rows = rows.map((r) => (r.cells.flat().length ? r : { ...r, cells: r.cells.map(() => []), rest: r.rest.map(() => '') }));
  for (const r of rows) if (!isList && r.cells.length && !r.cells.flat().length) r.cells[0] = stopgap(r.label, rows.flatMap((x) => x.cells.flat().filter(isItem).map((p) => p.item)), facts, l).map((item) => ({ item, said: false }));
  rows = rows.filter((r) => r.cells.flat().length);
  // The same food twice in a list of foods is one line.
  if (isList) rows = rows.filter((r, i) => { const id = (x: Row) => x.cells.flat().map((p) => (isItem(p) ? label(p.item) : '?')).join('+'); return id(r).includes('?') || !rows.slice(0, i).some((x) => id(x) === id(r)); });
  // "200 ml milk + 40 ml milk" in one meal is one food.
  if (!isList) for (const r of rows) {
    const first = new Map<Food, Item>();
    r.cells = r.cells.map((c) => c.filter((p) => {
      const was = isItem(p) ? first.get(p.item.food) : undefined;
      if (isItem(p) && was) (was.amount += p.item.amount, was.prep ||= p.item.prep);
      else if (isItem(p)) first.set(p.item.food, p.item);
      return !was;
    }));
  }
  const parts = rows.map((r) => r.cells.flat().filter(isItem).map((p) => p.item));
  let all = parts.flat();
  const others = [...new Set(rows.flatMap((r) => r.cells.flat()).flatMap((p) => (isItem(p) ? [] : [p.other])))];
  const day = !isList && total && oneDay(rows.map((r) => r.label)) && !aboutOther(l.message);
  const cut = total ? capSoya(all, l.soyaCap) : parts.map((p) => capSoya(p, l.soyaCap)).some(Boolean);
  const fit = day && !theirDay(l.message) ? fitDay(parts, rows.map((r) => r.label), facts, l, others.filter((o) => !SIDE.test(plainText(o)) && !trace(o)).length) : null;
  // "19 g mustard oil" in a single dinner: no more than one meal's portion there either, unless the amount is theirs.
  if (!isList && !fit && !theirDay(l.message)) {
    const asked = itemsOf(plainText(l.message)).map((x) => readItem(x, facts)).filter((x) => x?.said);
    for (const i of all) if (!asked.some((x) => x!.food === i.food)) i.amount = Math.min(i.amount, i.food.max);
  }
  if (fit && l.fill && l.person && l.proteinG && l.kcal) {
    const names = rows.map((r) => r.label);
    if (fit.added) (parts[fit.added.meal].includes(fit.added.item) || parts[fit.added.meal].push(fit.added.item), fit.added = undefined);
    if (fit.removed?.length) (parts.forEach((p, n) => (parts[n] = p.filter((i) => !fit.removed!.includes(i)))), fit.removed = []);
    const full = fit.tips && closeGap(parts, names, facts, { ...l, person: { ...l.person, noSoaking: true } }, () => false, 0);
    // The table always shows what is added up: soya chunks once counted in the total and stood in no meal (new set 2026-12-30).
    const shown = full && full.changes.length && full.labels.length === names.length ? full.meals : parts.map((p) => [...p]);
    rows.forEach((r, n) => { r.cells = r.cells.map((_, k) => (k ? [] : shown[n].filter((i) => i.amount > 0).map((item) => ({ item, said: false })))); parts[n] = r.cells.flat().filter(isItem).map((p) => p.item); });
    // Still far under the energy of the day: larger portions of its grains, fruit and nuts, one step at a time and inside a normal serving.
    const energy = () => parts.flat().reduce((n, i) => n + value(facts, i, 'kcal'), 0), raise = [...new Set(parts.flat())].filter((i) => i.food.fit !== 'protein' && value(facts, { ...i, amount: i.food.step }, 'kcal') >= 15);
    for (let up = true; up && energy() < l.kcal * 0.95;) {
      up = false;
      for (const i of raise) if (i.amount + i.food.step <= i.food.max && energy() + value(facts, { ...i, amount: i.food.step }, 'kcal') <= l.kcal * 1.02) (i.amount += i.food.step, up = true);
    }
    fit.tips = l.proteinG - parts.reduce((n, p) => n + Math.round(p.reduce((k, i) => k + value(facts, i, 'protein_g'), 0)), 0) >= 5 ? coachGap(parts, names, facts, l, () => false, 0) : undefined;
  }
  if (fit?.removed?.length) for (const r of rows) r.cells = r.cells.map((c) => c.filter((p) => !isItem(p) || !fit.removed!.includes(p.item)));
  if (fit?.added) rows[fit.added.meal].cells[0].push({ item: fit.added.item, said: false });
  // "A breakfast with 30 g protein" that has 19 g: the food that closes it goes into the table, not under it (live test 2026-12-24).
  const goal = wantedProtein(l.message), only = !isList && rows.length === 1 && parts[0].length > 0 && parts[0].length < 5 && goal > 0 && goal <= 80 && !theirDay(l.message) && !others.length ? Math.round(parts[0].reduce((n, i) => n + value(facts, i, 'protein_g'), 0)) : null;
  const filled = only !== null && only < goal * 0.85 ? mealFill(goal, parts[0], only, facts, l) : null;
  if (filled) (rows[0].cells[0].push({ item: filled, said: false }), parts[0].push(filled));
  all = parts.flat();
  // Rounded per row, and the total adds up the rounded rows, so what is shown always sums.
  const figures = parts.map((p) => (p.length ? MACROS.map((m) => Math.round(p.reduce((n, i) => n + value(facts, i, m), 0))) : null));
  const even = (s: string) => ((s.match(/\*\*/g) ?? []).length % 2 ? s.replace(/\*\*/g, '') : s);
  const text = (p: Part) => (isItem(p) ? label(p.item) : even(p.other.replace(/\s*\((?:[^)]*\d[^)]*)\)/g, '')));
  const lines = [join([...heads, ...restHeads, ...HEAD]), join([...heads, ...restHeads, ...HEAD].map(() => '---'))];
  rows.forEach((r, n) => lines.push(join([...(isList ? [] : [r.label]), ...r.cells.map((c) => c.map(text).join(c.some(isItem) ? ' + ' : ', ')), ...r.rest, ...(figures[n] ?? HEAD.map(() => (r.cells.flat().every((p) => !isItem(p) && trace(p.other)) ? '–' : 'not known')))])));
  const sums = MACROS.map((_, k) => figures.reduce((n, f) => n + (f?.[k] ?? 0), 0));
  const missing = others.map(nameOf).filter((n) => n.length > 1 && !trace(n) && n.split(/\s+/).length < 5 && !/\b(?:add|make|if|your|available|serve|use)\b/i.test(n));
  if (total && rows.length > 1) lines.push(join([`**Total**`, ...[...heads.slice(1), ...restHeads].map(() => ''), ...sums.map((s) => `**${s.toLocaleString('en-US')}**`)]));
  const notes: string[] = [];
  if (cut) notes.push(`Soya chunks are kept to your plan's limit of ${l.soyaCap} g dry a day.`);
  const amount = (k: number, p: number) => `${k.toLocaleString('en-US')} kcal and ${p} g of protein`;
  if (filled) notes.push(`I added ${label(filled)} for the ${goal} g of protein you asked for.`);
  if (fit?.added) notes.push(`I added ${label(fit.added.item)} to ${rows[fit.added.meal].label.replace(/[*_]|\s*\(.*\)/g, '').trim().toLowerCase()} to bring the day closer to your protein target.`);
  // One line that sums the table up, whatever kind it is: the words around it hold no figures.
  const given = figures.filter((f) => f !== null), least = (k: number) => Math.min(...given.map((f) => f[k])), top = (k: number) => Math.max(...given.map((f) => f[k]));
  if (given.length && !(day && l.proteinG && l.kcal)) {
    if (total && rows.length > 1) notes.push(`Together that is about ${amount(sums[0], sums[1])}.`);
    else if (rows.length === 1 && meals) notes.push(`This meal has about ${amount(sums[0], sums[1])}.${inPlace(slotOf(l.message) || slotOf(rows[0].label), sums[0], sums[1], l, facts)}${asFor(l.message, parts[0], sums[1], facts, l)}`);
    else if (isList && given.length > 1 && aboutOther(l.message)) { /* a list for calcium or iron: the protein is not the point */ }
    else if (isList && given.length > 1) { const n = figures.findIndex((f) => f?.[1] === top(1)); notes.push(`Most protein in this list: ${label(parts[n][0])}, ${top(1)} g.`); }
    else if (new Set(rows.map((r) => mealOf(r.label))).size === rows.length && rows.every((r) => mealOf(r.label))) notes.push(`Together these meals have about ${amount(sums[0], sums[1])}.`);
    else if (given.length > 1) notes.push(`Each of these has ${least(1) === top(1) ? `about ${top(1)}` : `${least(1)} to ${top(1)}`} g of protein and ${least(0)} to ${top(0)} kcal.`); // choices, or days
  }
  if (day && l.proteinG && l.kcal) {
    const gap = l.proteinG - sums[1], overBy = Math.round(sums[0] - l.kcal);
    notes.push(`This day has about ${sums[0].toLocaleString('en-US')} kcal and ${sums[1]} g of protein; your plan's targets are ${l.kcal.toLocaleString('en-US')} kcal and ${l.proteinG} g.${overBy > l.kcal * 0.1 ? ` It is about ${overBy.toLocaleString('en-US')} kcal over.` : ''}${gap > 0 ? ` It is about ${gap} g of protein short${fit?.atLimits && !fit.tips ? ": larger portions of these foods would go over a normal serving or your plan's limits" : ''}.` : ''}${weightDirection(l.weightGoal) === 'gain' && l.kcal - sums[0] > l.kcal * 0.08 ? ` It is about ${(l.kcal - sums[0]).toLocaleString('en-US')} kcal short, and gaining weight needs them: ${moreKcal(l.kcal - sums[0], all, facts, l)}.` : ''}`);
  }
  if (missing.length) notes.push(!total ? `I have no checked figures for ${list([...new Set(missing)])}.` : `Not counted, because I have no checked figures for ${missing.length > 1 ? 'them' : 'it'}: ${list([...new Set(missing)])}.`);
  if (notes.length) lines.push('', notes.join(' '));
  const homeMade = l.person?.kitchen && !isList ? rows.flatMap((r) => (l.person!.kitchen!.mess.some((m) => mealOf(r.label).includes(m)) ? [] : r.cells.flat().filter(isItem).map((x) => x.item.food.name))) : undefined;
  return { lines, used: all.map((i) => i.food), items: all, tips: fit?.tips, homeMade };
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

/** Asked for one thing to make, so a table of foods is what goes in it, not choices. */
const ONE_DISH = /\b(?:a|an|one)\b[^.?!]{0,40}\b(?:smoothie|milkshake|recipe|bowl)\b(?! ideas?)/i;
/** A model-written table about food, rebuilt from the food data; null when it is not one. */
function rebuildTable(lines: string[], facts: FoodFacts, l: Limits): Built | null {
  // "| Lunch: | Foods |" over one food a row is one meal.
  const one = mealOf(cellsOf(lines[0])[0].replace(/[*:\s]+$/, ''));
  if (one && lines.slice(2).every((r) => cellsOf(r).filter((c) => /[a-z]/i.test(c)).length < 2)) {
    const foods = lines.slice(2).map((r) => cellsOf(r)[0]).filter((c) => /[a-z]/i.test(c) && !TOTAL_ROW.test(c));
    if (foods.length > 1) lines = ['| Meal | Foods |', '|---|---|', `| ${one[0].toUpperCase()}${one.slice(1)} | ${foods.join(' + ')} |`];
  }
  const head = cellsOf(lines[0]).map(clean);
  const macro = head.map((h) => NUTRIENT.test(h) && !/\bfoods?\b/i.test(h)); // "Foods (High-Protein Focus)" holds foods
  const hasMacro = macro.some(Boolean);
  // "paneer + rice = ~30 g protein": the row's own figures come from the food data.
  const body = lines.slice(2).map((r) => cellsOf(r).map(noSums).map((c) => (/[a-z]/i.test(c.split('=')[0]) ? c.replace(/\s*=\s*[≈~*\s]*\d[\d,.]*\s*(?:g|k?cal)\b[^+]*$/i, '') : c)));
  const total = body.some((r) => TOTAL_ROW.test(r[0] ?? ''));
  const rows = body.filter((r) => !TOTAL_ROW.test(r[0] ?? '') && r.some(Boolean));
  asDinner(rows.map((r) => r[0] ?? '')).forEach((x, n) => (rows[n][0] = x));
  const words = head.map((_, c) => c).filter((c) => !macro[c]);
  // "Option | Foods" over 1 and 2: the first column numbers the choices, it holds no food.
  const numbered = words.length > 1 && rows.every((r) => /^\W*(?:options?\s*|choice\s*)?(?:\d|[A-D])\W*$/i.test(r[0] ?? ''));
  if (numbered) rows.forEach((r) => (r[0] = `Option ${/\d|[A-D]\b/i.exec(r[0].replace(/options?|choice/i, ''))![0].toUpperCase()}`));
  const byMeal = numbered || /\b(meals?|time|when)\b/i.test(head[0]) && !/\b(ideas?|options?)\b/i.test(head[0]);
  let isList = !byMeal && FOOD_HEAD.test(head[0]);
  const byDay = /\bdays?\b/i.test(head[0]);
  if (!rows.length || !(byMeal || isList || byDay)) return null;
  const amountAt = words.find((c) => c > 0 && AMOUNT_HEAD.test(head[c]) && !/\b(foods?|meals?|dish(es)?|items?)\b/i.test(head[c]));
  // "Snack | What to buy": the names head the rows, the foods and their amounts stand in the next column.
  // So does "Option 1: Curd + Roasted Chana | 200 g curd + 30 g roasted chana", whatever its column is called (live v92: only the curd was read).
  const buy = isList && !byDay ? words.find((c) => c > 0 && rows.filter((r) => itemsOf(r[c] ?? '').filter((x) => readItem(x, facts)?.said).length > 1).length * 2 >= rows.length) : undefined;
  if (buy !== undefined) isList = false;
  const foodCols = buy !== undefined ? [buy] : isList ? [0] : words.filter((c) => c > 0 && c !== amountAt && FOOD_HEAD.test(head[c]));
  if (!foodCols.length && words.length > 1 && hasMacro) foodCols.push(words.find((c) => c > 0 && c !== amountAt) ?? words[1]);
  if (!foodCols.length) return null; // "Meal | Protein": a split of the target, not foods
  const restCols = words.filter((c) => !foodCols.includes(c) && c !== amountAt && c !== 0 && !MICRO.test(head[c])); // "Calcium content: ~60 mg" is a guess
  const context = `${head.join(' ')}`;
  const read = (r: string[]): Row => ({
    label: rowLabel(r[0] ?? ''),
    cells: foodCols.map((c) => {
      const cell = (r[c] ?? '').replace(/^(\W*)option \d+\s*[:.)–-]\s*/i, '$1'); // "Option 2: Protein Smoothie" (live v92)
      // "| 200 ml milk | 6 g protein |": the food has its amount, so the other column is its protein, never 6 ml of milk (test bank 2026-12-24).
      const amount = amountAt === undefined || c === amountAt || itemsOf(cell).every((x) => readItem(x, facts)?.said && AMOUNT.test(plainText(x))) ? '' : r[amountAt] ?? '';
      if (isList) {
        // "200 g curd + 30 g roasted chana" is two foods, each with its amount.
        const several = itemsOf(cell).map((x) => readItem(x, facts));
        if (several.length > 1 && several.every((x) => x?.said)) return readCell(cell, facts, context);
        const one = readCell(`${cell.replace(/[+;,]|\band\b/g, ' ')} | ${amount.replace(/[+;,]/g, ' ')}`, facts, context)[0];
        return [one && isItem(one) ? one : { other: cell }];
      }
      // One food and its amount in two cells belong together; several foods against several amounts pair up in order.
      const foods = itemsOf(cell), amounts = amount.split(/\s*\+\s*|,\s+/).filter(Boolean);
      return amount && foods.length === amounts.length ? foods.flatMap((f, k) => {
        const parts = readCell(`${amounts[k]} ${f}`, facts, context), other = { other: `${AMOUNT.exec(plainText(amounts[k]))?.[0] ?? ''} ${plainText(f)}`.trim() };
        // "1 bowl with vegetables; add 30 g roasted chana" beside "Khichdi": one khichdi and the chana, not khichdi three times.
        return parts.some(isItem) ? parts.filter((p, n) => isItem(p) || parts.findIndex((q) => !isItem(q)) === n).map((p) => (isItem(p) ? p : other)) : [other, ...readCell(amounts[k], facts, context).filter(isItem)];
      }) : readCell(cell, facts, context);
    }),
    rest: restCols.map((c) => wordsOnly(r[c] ?? '', NOTHING).text),
  });
  // A meal written over several rows, its name in the first only, is one row.
  const parsed = rows.map(read).reduce<Row[]>((all, r) => {
    const up = all[all.length - 1];
    if (!byMeal || r.label || !up) return [...all, r];
    up.cells = up.cells.map((c, k) => [...c, ...(r.cells[k] ?? [])]);
    return all;
  }, []).map((r) => ({ ...r, cells: r.cells.map((c) => c.filter((p) => isItem(p) || /[a-z]/i.test(p.other))) }));
  // "Option 2: Protein Smoothie" with nothing in it is no choice (live v92). A dish with a name of its own stays.
  const real = (x: string) => namesFood(plainText(x).replace(/\b(?:protein|smoothies?|shakes?|bowls?|snacks?)\b/gi, ' '));
  const empty = (r: Row) => !r.cells.flat().some((p) => isItem(p) || real(p.other)) && !r.rest.some(real) && /\b(?:smoothie|shake|bowl|snack|combo|mix|plate|option)\b/i.test(r.cells.flat().map((p) => (isItem(p) ? '' : p.other)).join(' ')) && !/\b(?:smoothie|shake|bowl)\b/i.test(l.message);
  // One more choice under the last one, its name left empty (live v99).
  if (/\boptions?\b/i.test(head[0])) parsed.forEach((r, n) => { if (n && !r.label) r.label = 'Or'; });
  const all = parsed.length;
  if (!oneDay(parsed.map((r) => r.label)) && parsed.some((r) => r.cells.flat().some(isItem))) parsed.splice(0, all, ...parsed.filter((r) => !empty(r)));
  const fewer = parsed.length < all;
  // A column left with next to nothing ("Calcium (mg)") goes.
  const full = restCols.filter((_, k) => parsed.filter((r) => /[a-z\d]/i.test(r.rest[k])).length * 2 > parsed.length);
  for (const r of parsed) r.rest = r.rest.filter((_, k) => full.includes(restCols[k]));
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
  const made = build(parsed, heads, full.map((c) => head[c]), isList, facts, l, !byDay && !choice && (total || (!isList && oneDay(labels)) || isList && (ONE_DISH.test(l.message) || recipeAsk(l.message) !== null) || !isList && labels.length > 1 && labels.filter((x) => mealOf(x)).length === 1 && labels.every((x) => mealOf(x) || /^\W*(?:sides?|drinks?|desserts?|salad)\b/i.test(x))), byMeal || buy !== undefined);
  return fewer ? { ...made, fewer } : made;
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
// "about 10 g of high-quality protein" is a figure as much as "10 g of protein" (live v91); "30 g whey protein" is powder.
const KIND_OF = String.raw`(?:(?:(?:high|good|top)[\s\u2010-\u2014-]quality|quality|complete|lean|solid|vegetarian|vegan|animal|dairy|plant(?:[\s\u2010-\u2014-]based)?|(?:fast|slow)[\s\u2010-\u2014-](?:digesting|acting)|healthy|complex)\s+){0,2}`;
const FIGURE = new RegExp(String.raw`${Q}\s*g(?:rams?)?[*_]*\s+(?:more\s+|extra\s+|total\s+)?(?:of\s+)?[*_]*${KIND_OF}(?:${NUTRIENTS})\b|\b(?:${NUTRIENTS})[*_]*\s*[:=≈~]\s*${Q}\s*g\b|${Q}\s*(?:(?:extra|surplus|additional) )?k?cal(?:ories)?\b|${Q}\s*g(?=\s+per\s+100\s*g)`, 'gi');
const macroOf = (figure: string): Macro | null => (/cal/i.test(figure) ? 'kcal' : /carb/i.test(figure) ? 'carb_g' : /fat/i.test(figure) ? 'fat_g' : /fib/i.test(figure) ? null : 'protein_g');
const GAP = /\b(gap|short|still need|more protein|more grams|left over|remaining|until you (reach|hit)|to (reach|hit|close) (the|your))\b/i; // talk of what the day misses
const SOURCE = /^\W*food figures\b[^.]*\b(?:from|database|app)\b|\b(?:this|these|the|that) (?:figures?|values?|numbers?|data)\b[^.]{0,20}\b(?:comes?|is|are|taken) (?:directly |straight )?from\b|\b(IFCT|USDA|FoodData|Food Composition Tables?)\b|\b(values|figures|amounts)\b[^.]{0,40}\b(in|from) (your|the) plan\b/i;
const numbers = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
const hasFigure = (s: string) => new RegExp(FIGURE.source, 'i').test(plainText(s));

/**
 * What the words may state: the person's targets by nutrient, the text of the sources sent with the question (a cited
 * figure must be in it), and their diary, which only code quotes.
 */
export type Own = { targets: Map<string, number[]>; sources: { id: string; text: string; checked?: boolean }[]; diary: { day: string; kcal: number; proteinG: number }[] | null; today: string }; // diary null: it could not be read
const NOTHING: Own = { targets: new Map(), sources: [], diary: null, today: '' };
const valuesOf = (m: RegExpMatchArray) => m.slice(1).filter((x) => x !== undefined).map((x) => Number(x.replace(/[, ]/g, '')));

/** [nutrition]: the plan's targets. A number the person typed is no target ("I eat 1200 kcal a day"). */
export function ownNumbers(nutrition: unknown, more: Partial<Omit<Own, 'targets'>> = {}): Own {
  const targets = new Map<string, number[]>();
  const add = (k: string, n: number) => targets.set(k, [...(targets.get(k) ?? []), n]);
  const walk = (v: unknown, kind: string | null) => {
    if (typeof v === 'number') { if (kind) add(kind, v); }
    else if (Array.isArray(v)) for (const x of v) walk(x, kind);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, /protein/i.test(k) ? 'protein_g' : /kcal|energy|calorie/i.test(k) ? 'kcal' : /carb/i.test(k) ? 'carb_g' : /fat/i.test(k) ? 'fat_g' : /fib/i.test(k) ? 'fiber' : kind);
  };
  walk(nutrition, null);
  return { ...NOTHING, ...more, targets };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.6;
type Figure = { at: number; end: number; kind: string; values: number[] };
// Other ways to write one: "19% protein", "forty grams of protein", "28 grams per meal of protein". They state nothing the code can match, so they go.
const LOOSE_FIGURE = /\bprotein\b[^.\d]{0,40}\d+(?:\.\d+)?\s*g(?:rams?)? (?:per|a|each) (?:serving|meal|portion|bowl|plate)\b|\d+(?:\.\d+)?\s*(?:%|percent)\s*(?:of\s+)?protein\b|\bprotein\b[^.\d]{0,20}\d+(?:\.\d+)?\s*(?:%|percent)|\b(?:ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty(?:[- ]\w+)?|(?:a|one|two|three|four|five|six|seven|eight|nine) (?:hundred|thousand)(?: \w+){0,3}?)\s+(?:g|grams?|k?cal\w*|calories)\b|\d+\s*g(?:rams?)?\s+(?:(?:per|a|each|every)\s+\w+\s+)of\s+protein\b|\d+(?:\.\d+)?\s*g\s*P\b|\d[\d,]*[- ]calories?\b|\b(?:calories|kcal|energy)\s*[:=]\s*(?:about |around |roughly |[≈~])?\d[\d,]*/gi;
// A share worked out by the model: "80% of your target", "halfway to your protein goal", "a third of your calories".
const SHARE = /(?:\b\d+(?:\.\d+)?\s*(?:%|percent)|\b(?:half(?:way)?|(?:an?|one|two|three)[ -](?:thirds?|quarters?|fifths?)))\s+(?:of|to|towards?)\s+(?:(?:the|your|day['’]s|daily|full|total|whole)\s+)*(?:(?:protein|calories?|kcal|energy)\b|targets?\b)/gi;
// "149 of your 172", "30 + 40 + 55 = 125" in talk of protein or calories.
const UNITLESS = /\b\d[\d,]*(?:\s*[+×x*−-]\s*\d[\d,]*)+\s*=\s*\d[\d,]*|\b\d{2,}\s+(?:out\s+)?of\s+(?:your|the)\s+\d{2,}\b(?!\s*(?:min|days?|sessions?|reps?|sets?))/g;
const GRAMS = /[≈~+]?\s*(\d[\d,]*(?:\.\d+)?)(?:\s*[-\u2010-\u2014]\s*(\d[\d,]*(?:\.\d+)?))?\s*(?:g|grams?)\b/gi;
const GIVES = /(?:^\W*(?:counting|including)\b[^,]*,|\b(?:gives?|giving|you (?:now|already) have|you (?!eat|have|use|take|add|cook|buy)\w+ up to|push(?:es)? you (?:past|over|to)|(?:hits?|hitting|reach(?:es|ed|ing)?|covers?|meets?)(?: your| the)?|(?:bumps?|raises?|lifts?|takes?|push(?:es)?|brings?|gets?) (?:\w+ ){1,4}?(?:up )?to|brings?|makes?|becomes?|leaves?|saves?|carr(?:y|ies)(?: another)?|(?:jumps?|rises?|goes|climbs?|drops?)(?: from| to)|stands? at|lands? (?:at|on)|(?:you(?:['’]re| are)|puts? you|gets? you|ends?(?: the day)?|finish(?:es)?(?: the day)?) (?:to|at|on|with|close to)|provid(?:es?|ing)|contains?|containing|suppl(?:y|ies|ying)|delivers?|packs?|offers?|yields?|totals?|adds? up to|comes? (?:in )?(?:to|at)|brings? (?:you|it|the day) to|sums? to|sum is|equals?|adds)(?: you)?|=|→|->)\s*(?:a total of |about |around |roughly |approximately |nearly |up to )?$|\b(?:that(?:['’]s| is)|which is)\s*(?:about |around |roughly )?$/i;
const PROTEIN_TALK = /\b(protein|calories?|macros?|targets?|goals?|totals?|short|gap|to (?:hit|reach|get to)|end(?:s|ing)? the day|you(?:['’]ll| will) (?:be|end|land|get|have))\b/i;
const OTHER_STUFF = /\b(creatine|salt|sodium|sugar|water|oil|ghee|fib(?:re|er)|flour|servings?|portions?|weigh\w*|caffeine|spices?)\b/i;

const NOT_MACROS = /\b(creatine|salt|sodium|sugar|fib(?:re|er)|caffeine|omega|electrolytes?)\b/i;

const CITES = /\[((?:H:\s*|[RW])[^\]\n]{1,80})\]/gi;
const sourceId = (id: string) => id.replace(/\s/g, '').toLowerCase();
/**
 * Whether the source the sentence names gives this very figure: the same amount or range, in a sentence on that nutrient.
 * "9-13 g per serving [H:...]" passed while 9 and 13 only stood somewhere in the passages (Docker test 2026-12-23).
 */
// Energy used by exercise: only a figure of a Handbook passage checked against its source may be said, never one from a
// research abstract or a website (owner decision 2026-12-23). The Handbook has none today, so today no such figure is said.
const BURNED = /\bburn\w*|\b(?:expend\w*|energy (?:used|spent|cost)|use up)\b|\b(?:per|an|each) (?:hour|min\w*|km|kilomet\w*|mile)\b/i;
function inSource(t: string, f: Figure, own: Own): boolean {
  if (f.kind === 'kcal' && BURNED.test(t)) own = { ...own, sources: own.sources.filter((x) => x.checked && x.id.startsWith('H:')) };
  const amounts = (x: string) => [...x.matchAll(/(\d[\d,]*(?:\.\d+)?)(?:\s*(?:-|\u2013|to|and)\s*(\d[\d,]*(?:\.\d+)?))?\s*(?:g|grams?|k?cal\w*|calories)\b/gi)].map((m) => ({ at: m.index!, end: m.index! + m[0].length, v: valuesOf(m), kcal: /cal\w*$/i.test(m[0]), rest: x.slice(m.index! + m[0].length) }));
  const said = amounts(t).find((a) => a.at < f.end && f.at < a.end);
  if (!said) return false;
  const named = [...t.matchAll(CITES)].flatMap((m) => m[1].split(/[,;]/)).map(sourceId);
  const word = f.kind === 'kcal' ? /k?cal/i : f.kind === 'protein_g' ? /protein/i : f.kind === 'carb_g' ? /carb/i : f.kind === 'fat_g' ? /fat/i : /fib/i;
  // The nutrient is named in the source's sentence, or the source is about it and the amount is no food's ("or 20 to 40 g.").
  return own.sources.filter((x) => named.includes(sourceId(x.id)) && word.test(x.text)).some((x) => plainText(x.text).split(/(?<=[.!?])\s+|\n/).some((y) =>
    amounts(y).some((a) => a.kcal === said.kcal && a.v.length === said.v.length && a.v.every((n, k) => near(n, said.v[k])) && (word.test(y) || /^\s*(?:$|[.,;)]|(?:per|a|each) (?:meal|day)\b)/i.test(a.rest)))));
}

/** The nutrition figures of a sentence: with their nutrient, or grams that are no food's amount ("give ~14 g"). */
// Grams that are plainly how much food: "raise the paneer to 150 g", "your portion of rajma can go to 150 g", "a scoop is
// usually 30 g", "150 g once soaked".
const RAISE = /(?:^|[,;:]|\b(?:and|then|or)\b)\W*(?:raise|bring|take|increase|push|lift|lower|cut|reduce|bump|move|get)\s+((?:[\w'’-]+\s+){1,4}?)(?:back )?(?:up |down )?(?:from \d+\s*g(?:rams?)? )?to\s*(?:about |around |roughly )?$/i;
const MEASURE_IS = /^\W*(?:an?|one|your|each|the)\s+(?:[\w-]+\s+){0,2}?(?:scoop|katori|bowl|cup|glass|handful|piece|roti|slice|ladle|\w*spoon)\b[^,;.]*\b(?:is|weighs?|holds?)(?:\s+(?:usually|about|around|roughly|close to|nearly|often|typically))*\s*$/i;
function isPortion(t: string, before: string, after: string, grams: number): boolean {
  if (/^\s*(?:once|when|after)\s+(?:it(?:['’]s| is)\s+)?(?:soaked|cooked|boiled|drained|soaking|cooking|boiling)\b/i.test(after)) return true;
  if (namesFood(RAISE.exec(before)?.[1] ?? '')) return true;
  // ponytail: 28 g parts a scoop's weight from its protein; a scoop with more protein than that would pass.
  return !PROTEIN_TALK.test(t) && (/\b(?:portion|serving|helping) of\b/i.test(before) && namesFood(before) && /\b(?:from|to)\s*$/.test(before) || MEASURE_IS.test(before) && grams >= 28);
}

function figuresOf(t: string): Figure[] {
  const perKg = (end: number) => /^[*\s]*(?:of protein |protein )?(?:per|\/|a|for (?:each|every))\s*(?:kg|kilo|lb|pound)/i.test(t.slice(end)); // guidance, not a food's figure
  const named = [...t.matchAll(FIGURE)].map((m) => ({ at: m.index!, end: m.index! + m[0].length, kind: macroOf(m[0]) ?? 'fiber', values: valuesOf(m) }));
  const mine = new RegExp(String.raw`^\W*(?:aim|get|${DO})\b`, 'i').test(t); // "Eat a third of your protein at breakfast"
  const loose = [...t.matchAll(LOOSE_FIGURE), ...(mine ? [] : t.matchAll(SHARE)), ...(/protein|calorie|kcal/i.test(t) ? t.matchAll(UNITLESS) : [])].map((m) => ({ at: m.index!, end: m.index! + m[0].length, kind: 'protein_g', values: numbers(m[0]).length && !/%|percent|\bof\b|=/.test(m[0]) ? numbers(m[0]) : [NaN] }));
  const rest = t.replace(FIGURE, (m) => ' '.repeat(m.length)).replace(LOOSE_FIGURE, (m) => ' '.repeat(m.length));
  const bare = [...rest.matchAll(GRAMS)].filter((m) => {
    const before = rest.slice(0, m.index), after = rest.slice(m.index! + m[0].length), around = before.slice(-30) + after.slice(0, 20);
    if (!BARE_GRAMS.test(rest.slice(m.index!)) || BARE_GRAMS.exec(rest.slice(m.index!))!.index > m[0].length || OTHER_STUFF.test(GIVES.test(before) ? around.replace(/\b(?:servings?|portions?)\b/gi, '') : around)) return false; // "two servings give 38 g" is a sum
    if (/\b(?:los(?:e|es|ing|t)|gain(?:s|ed|ing)?|scale)\b[^.]{0,25}$/i.test(before) && !/protein/i.test(around)) return false; // body weight
    if (isPortion(t, before, after, Number(m[1].replace(/,/g, '')))) return false;
    // The creatine dose without its name: "Take 3 to 5 g a day" lost its answer (question round 2026-12-24).
    if (/(?:^|\D)3\s*(?:-|\u2013|to)\s*5\s*g/i.test(before.slice(-6) + m[0]) && !namesFood(t) && !PROTEIN_TALK.test(t)) return false;
    if (GIVES.test(before) || /^\s*(?:(?:can|could|will|would) )?comes? from\b/i.test(after)) return true;
    if (NOT_MACROS.test(t) && !/\b(?:protein|k?cal\w*|carbs?|fat)\b/i.test(t)) return false; // "25 g a day of natural fibre", "creatine: 3 to 5 g a day"
    const food = FOODS.find((f) => f.re.test(before.slice(-30)));
    // "100 g paneer (≈19 g)" has its amount already; "oats (5 g)" is too little to be one.
    if (food && /^ at (?:breakfast|lunch|dinner)\b/i.test(after)) return false; // "40 g oats at breakfast and 100 g at lunch"
    if (food) return AMOUNT.test(before.slice(-40)) || Number(m[1].replace(/,/g, '')) < food.portion / 2 && food.portion >= 20 && food.unit !== 'pc' || food.unit === 'pc' && Number(m[1]) < food.per / 3;
    if (/\(\s*$/.test(before) && /^\s*\)/.test(after) && !/[≈~]/.test(m[0])) return PROTEIN_TALK.test(t); // "Chicken with vegetables (100 g)"
    // Grams that are no food's amount are a figure, however the sentence puts it ("Only 16 g to go"), unless it tells them
    // to have or weigh that much.
    return PROTEIN_TALK.test(t) || !MEASURED.test(before) || /^ at (?:breakfast|lunch|dinner)\b/i.test(after) && !namesFood(t);
  }).map((m) => ({ at: m.index!, end: m.index! + m[0].length, kind: 'protein_g', values: valuesOf(m) }));
  return [...named, ...loose, ...bare].filter((f) => !perKg(f.end)).sort((a, b) => a.at - b.at);
}

const DO = '(?:add|have|eat|try|swap|include|choose|pick|use|drink|take|start|cook|mix|go|snack|top|pair|finish|combine|keep|make|increase|replace|spread|split|log|prepare|serve|stir|boil|soak)';
const MEASURED = new RegExp(String.raw`\b(?:${DO.slice(3, -1)}|having|eating|weigh|measure|buy|limit|roast|soak|pour|portions?|reduce|cut|lower|stick|drop|cap)\b(?! up to\b)[^.;:]{0,25}$`, 'i');
const WANTED = /\b(targets?|goals?|aim\w*|needs?|should|minimum|upper|lower|limit\w*|at least|recommend\w*|try|range|daily|deficit|spread|split|divide|(?:a|per|each|every) (?:day|meal)|plan(?:['’]s)? (?:sets|asks|calls)|your (?:full )?[≈~]?\d[\d,]*|at \d+ kg)\b/i;
// The food reaches it: a claim, unless it is the aim ("to reach 172 g").
const REACHED = /(?<!\bto |\b(?:minimum|target|least|goal|amount) (?:that )?(?:you|you['’]ll|you must|you should|you need to|to) )\b(hits?|hitting|reach(?:es|ed|ing)?|meets?|meeting|cover(?:s|ed|ing)?|match(?:es|ing)?|total(?:s|ling|ing)|lands?|gives?|giving|provid(?:es?|ing)|suppl(?:y|ies)|delivers?|contains?|adds? up|brings?|gets? you|puts? you|makes|done|sorted|you get)\b/i;
const HAS = /\b(this|these|that|it|they|meals?|menu|day|breakfast|lunch|dinner|snacks?|mix|plate|options?|ideas?|choices?|combos?)\b(?!['’]s)\s+(?:\w+\s+){0,2}?(?:has|have|is|are|comes?|sits)\b[^.\d]{0,20}\d/i;

const AIM = /\b(targets?|goals?|aim\w*|needs?|should|must|try|minimum|at least|limit\w*|recommend\w*|spread|split|divide|plan(?:['’]s)? (?:sets|asks|calls))\b/i;
const TOTAL = /\b(totals?|overall|altogether|in all|combined|together|sum)\b/i;
const IS_TARGET = /^[\s,(*_–—-]*(?:which is |is |as )?(?:your|the)\b[^.;,]*\b(?:targets?|goals?|limit|minimum)\b/i;
/**
 * Whether the part of the sentence each figure stands in is about a target. "Total protein ≈ 34 g; ... the 43 g per-meal
 * target": 34 is what the meal gives, though it is also a fifth of the day's target (live test 2026-12-23). The same for
 * "34 g of your 43 g target": of two different figures, the target word belongs to the later one.
 */
function eachIsTarget(t: string, figures: Figure[]): boolean {
  let last = false;
  return figures.every((f, i) => {
    const differs = (g: Figure) => g.kind === f.kind && Math.abs(g.values[0] - f.values[0]) > 0.1 * f.values[0];
    const from = Math.max(...[...t.slice(0, f.at).matchAll(/[;,()]\s|\(|\s[-–—]\s|\bvs\b/g)].filter((m) => /[;,()]/.test(m[0]) || m.index! > figures[0].at).map((m) => m.index! + 1), 0);
    const next = t.slice(f.end).search(/[;,()](?:\s|$)|\(/), before = t.slice(from, f.at), after = t.slice(f.end), rest = next < 0 ? after : after.slice(0, next);
    if (TOTAL.test(before + ' ' + rest) && !AIM.test(before)) return (last = false);
    const later = figures.slice(i + 1).find(differs);
    if (later && !AIM.test(before) && /[a-z/–—-]/i.test(t.slice(f.end, later.at)) && /\b(targets?|goals?|limit|minimum)\b/i.test(t.slice(f.end))) return (last = false);
    if (IS_TARGET.test(after)) return (last = true);
    // "2,300 kcal, 172 g protein and 70 g fat": a bare figure belongs to the one before it.
    const alone = !/[a-z]{3,}/i.test(`${before} ${rest}`.replace(/\b(?:about|around|roughly|and|protein|carbs?|fat|fib(?:re|er)|kcal|calories|of|at|for|breakfast|lunch|dinner|snacks?)\b/gi, ''));
    return (last = WANTED.test(t.slice(from, f.end) + rest) || (alone && last && !figures.slice(0, i).some(differs)));
  });
}

// The target as the goal of a sentence, with no amount of food said to get there: "legumes to reach 125 g", "you can't
// reach 172 g with food alone", "if you are above or below 125 g".
const PURPOSE = /(?:\b(?:to|help(?:s|ing)?(?: you)?(?: to)?|cannot|can['’]?t|won['’]t|not|hardly) (?:reach|hit|meet|get to|cover)|\b(?:if|whether|when)\b.*\b(?:above|below|under|over)|\bstarts? at|^\W*(?:reaching|hitting|meeting|getting to))(?: (?:your|the))?(?: (?:full|daily))?[\s≈~]*$/i;
const asPurpose = (t: string, figures: Figure[], own: Own) => !ADVICE.test(t) && figures.every((f) => PURPOSE.test(t.slice(0, f.at)) && !AMOUNT.test(t.slice(0, f.at)) && !MEASURE.test(t.slice(0, f.at)) &&
  f.values.every((v) => (own.targets.get(f.kind) ?? []).some((x) => near(x, v))));

/** "Your target is 172 g of protein a day": every figure is a target of theirs and nothing is said to reach it. */
function statesTarget(t: string, figures: Figure[], own: Own): boolean {
  if (asPurpose(t, figures, own)) return true;
  if (!WANTED.test(t) || REACHED.test(t) || (!/\bat \d+ kg\b/i.test(t) && !eachIsTarget(t, figures))) return false;
  const has = HAS.exec(t);
  if (has && !/\bat \d+ kg\b/i.test(t) && !/\b(targets?|goals?|aim\w*|needs?|should|why|best|split|spread)\b/i.test(t.slice(0, has.index + has[0].length).split(/[,;:]\s/).pop()!)) return false;
  const day = own.targets.get('protein_g') ?? [], split = /\bmeals?\b|\bbreakfast|lunch|dinner\b/i.test(t) ? day.flatMap((x) => [3, 4, 5].map((n) => Math.round(x / n))) : [];
  return figures.every((f) => {
    const allowed = [...(own.targets.get(f.kind) ?? []), ...(f.kind === 'protein_g' ? split : [])], [lo, hi] = f.values;
    // "40 to 45 g a meal" is a narrow range around a fourth of the target.
    return f.values.every((v) => allowed.some((x) => near(x, v))) || (hi !== undefined && hi <= lo * 1.2 && allowed.some((x) => x >= lo && x <= hi));
  });
}

const HITS = /\bkeep(?:s|ing)? (?:your )?protein (?:at|around|near|close to|above)\b|(?<!\b(?:to|not) )\b(?:fits?|hits?|hitting|reach(?:es|ing)?|meets?|meeting|covers?|covering|match(?:es|ing)?)\b[^.]{0,40}\b(?:targets?|goals?|range|(?:daily|protein) needs?)\b/i;
// "The same protein as 100 g paneer", "matches the protein of": only the food data can say that.
const SAME = /\b(?:twice|double|triple|half|(?:two|three|four|five|six|seven|eight|\d+) times)\b[^.]{0,30}\bprotein\b|\b(?:same|equal|similar|equivalent|comparable|as much|just as much)\s+(?:\w+\s+){0,2}protein\b|\bprotein\b[^.]{0,25}\b(?:is|are|stays?) (?:the same|equal|similar)\b|\bequals? [^.]{0,40}\bprotein\b/i;
// "This combo hits your target" of one meal; "dal at every meal helps you reach your target" is advice.
const CLAIM = /\b(?:this|that|it|these|which)(?:\s+(?!helps?\b|can\b|could\b|will\b|you\b|way\b|to\b|not\b|won't\b)\w+){0,2}\s+(?:hits?|reach(?:es)?|meets?|covers?|match(?:es)?)\b[^.]{0,40}\b(?:targets?|goals?|range|(?:daily|protein) needs?)\b/i;
// "If you eat the curd and dal, you are well above your minimum 125 g goal", under a day of 124 g.
const ABOVE = /\byou(?:['’]re| are|['’]ll be| will be) (?:\w+ ){0,2}(?:above|over|past|beyond)\b[^.]{0,40}\b(?:targets?|goals?|minimum)\b/i;
// "Your protein for the day is already covered", after one dinner: only the diary could say that.
const COVERED = /\bprotein\b(?: (?:intake|needs?|goals?|targets?))?(?: for (?:the day|today))?\s+(?:is|are)\s+(?:already\s+|now\s+|fully\s+|well\s+)*(?:covered|met|taken care of)\b|\b(?:already|you['’]re|you are|on) (?:hitting|meeting|reaching|covering) your (?:daily )?protein\b/i;
const THAT_ASK = /\bhow (?:much|many)\b[^.?!]*\b(?:protein|k?cal(?:ories)?)\b[^.?!]*\b(?:that|this|it|those|these|them)\b\W*$/i;
const MOST_ASK = /\b(?:which|what)\b[^.?!]*\b(?:most|highest|more|best)\b[^.?!]*\bprotein\b/i;
// Of the foods in this chat, not "which has more protein, paneer or tofu?".
const OF_THESE = /\b(?:these|those|them|this|that|above|my (?:day|plan|meals?|menu)|the (?:list|table|day|menu|plan))\b/i;
const BURN = /\b(burn\w*|walk\w*|run\w*|train\w*|workouts?|exercise|deficit|maintenance|bmr|tdee)\b/i;
const ADVICE = new RegExp(String.raw`^\W*(?:(?:at|for|before|after|in|with) [^,]{2,30},\s*|(?:so|and|or|then|also|you can|you could) )?${DO}\b`, 'i');
const LOOSE_START = /^\W*(?:of|per|than|and|or)\b/i; // "** of curd."
const LOOSE_END = /(?:\b(?:of|with|for|to|and|or|about|around|roughly|approximately|is|are|has|have|gives?|the|an?|at|by|your|which|that|from|get|only|just|than|as)|[=:→(,–—-])[\s*_]*$/i;

// "250 ml (adds ~10 g)", "(30 g adds ~8 g)": the bracket keeps the amount only.
const ADDS_TAIL = /[,;\s]*\b(?:adds|gives|provides|contains|brings)\s+(?:about |around |roughly )?[≈~+]*\d+(?:\.\d+)?(?:\s*[-\u2010-\u2014]\s*\d+(?:\.\d+)?)?\s*g(?:rams?)?\s*\)$/i;
/**
 * A sentence without the protein and calorie figures the model wrote (owner decision 2026-12-23: every number comes from
 * code). It stays whole when it only states the person's target, or cites a source that holds the figure. Advice keeps
 * its words ("Add 100 g paneer at lunch, which gives 19 g" ends at "lunch"); any other sentence with a figure goes.
 */
function wordsOnly(s: string, own: Own): { text: string; cut: boolean } {
  const read = (x: string) => {
    const t = plainText(x), all = figuresOf(t);
    // Carbs, fat and fibre outside food ("30 to 60 g of carbs an hour on long runs") are training guidance.
    return all.some((f) => f.kind === 'protein_g' || f.kind === 'kcal') || namesFood(t.replace(FIGURE, ' ')) || REACHED.test(t) ? all : [];
  };
  // "30 g dry weight adds 4 g.": protein without the word, as wrong as the rest.
  const was = s;
  if (namesFood(plainText(s))) s = s.replace(/\s+(?:adds?|gives?|provides?|contains?|yields?|has|have)\s+(?:you\s+)?(?:about |around |roughly )?[≈~]?\d+(?:\.\d+)?\s*g(?=\s*[*_]*(?:[.,;)]|$))/gi, '');
  const t = plainText(s), figures = read(s);
  if (!figures.length || statesTarget(t, figures, own)) return { text: s, cut: s !== was };
  if (/\[(H|R|W)\d*:?/i.test(t) && figures.every((f) => inSource(t, f, own))) return { text: s, cut: false };
  const end = /[.!?][*_)]*$/.exec(s)?.[0] ?? '';
  let x = s.replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\s*\([^()]*\)/g, (b, at: number, whole: string) => {
      const inner = plainText(b), bare = /^\s*\(\s*[≈~+]?\s*(?:about |approx\.? |roughly )?\d+(?:\.\d+)?\s*g\s*\)$/i.test(inner);
      if (bare) return AMOUNT.test(plainText(whole.slice(Math.max(0, at - 40), at))) || /[≈~]|about|approx|roughly/i.test(inner) ? '' : b;
      if (ADDS_TAIL.test(inner)) return inner.replace(ADDS_TAIL, '').replace(/^\s*\(\s*/, ' (').replace(/^ \($/, '').replace(/.$/, '$&)');
      if (!hasFigure(inner)) return b;
      const amount = AMOUNT.exec(inner.replace(FIGURE, ' '));
      return amount && !/[+=]/.test(inner) ? ` (${amount[0].trim()})` : '';
    })
    .replace(/(?:\b(?:roughly|about|around|another|an extra|approximately)\s+)?[≈~]?\d+(?:\s*[-\u2010-\u2014]\s*\d+)?\s*g (?:of )?(more|extra)(?= (?:of )?protein\b)/gi, '$1');
  if (read(x).length && read(x).length < figures.length && statesTarget(plainText(x), read(x), own)) return { text: x.replace(/\s+([.,;!?])/g, '$1'), cut: true };
  // "- 100 g paneer → 19 g": a list line keeps its food; a sentence ("Milk and oats = 14 g.") does not end there.
  if (!end) x = x.replace(new RegExp(String.raw`\s*(?:→|->|=|:|–|—|\s-)\s*(?:${FIGURE.source}|[≈~+]\s*\d+(?:\.\d+)?\s*g\b)(?:\s*(?:,|and|\/)\s*(?:${FIGURE.source}))*[\s*_.]*$`, 'i'), '')
    .replace(/\s*(?:→|->|=)\s*[≈~+]?\s*\d+(?:\.\d+)?\s*g\b[\s*_.]*$/i, '');
  // "Eat a meal with 25-30 g of protein and 40-50 g of carbs before training, like 2 rotis with dal": the meal is the advice.
  if (read(x).length) x = x.replace(new RegExp(String.raw`\s+(?:with|containing|that (?:has|gives)|providing|offering)\s+(?:${FIGURE.source})(?:\s*(?:,|and|plus|\+)\s*(?:${FIGURE.source}))*[*_]*(?=\s|[.,;])`, 'gi'), '');
  if (read(x).length) {
    // Clause by clause: what stands before the first figure, or an instruction after it.
    const parts = x.split(/(?<=[;:])\s+|,?\s+(?=(?:which|giving|providing|adding|bringing|helping|so|because|but)\b)|,\s+(?=(?:and|for|with|\w+ing)\b)|\s+(?=(?:for|to (?:get|reach|hit|add|give|bring|gain))\s+(?:about |around |roughly |an extra |another )?[*≈~+]*\d[\d,.]*(?:\s*[-\u2010-\u2014]\s*\d+)?\s*(?:k?cal|g(?:rams?)?[*]*\s*(?:$|[.,;)]|(?:of |more |extra )*(?:protein|carb|fat))))/i);
    // The food can stand in one clause and its figure in another, so neither is read as food alone: that crashed the answer.
    const clause = parts.findIndex((p) => read(p).length > 0), first = clause < 0 ? Math.max(parts.findIndex(hasFigure), 0) : clause;
    const lead = parts.slice(0, first).join(' '), after = parts.slice(first + 1).find((p) => !read(p).length && /^(?:so|and|but)\b/i.test(p) && ADVICE.test(p));
    x = lead && (ADVICE.test(plainText(lead)) || namesFood(plainText(lead)) && /^(?:which|giving|providing)\b/i.test(plainText(parts[first])) && /\b(?:is|are|try|works?|makes?)\b/i.test(plainText(lead)) || /[;:]\s*$/.test(lead) && lead.split(/\s+/).length > 4) ? lead : after ? after.replace(/^(?:so|and|but)\s+/i, '') : '';
    x = x.replace(/[;:,\s]+$/, '').replace(/^(\W*)([a-z])/, (_m, a: string, c: string) => a + c.toUpperCase());
  }
  x = x.replace(/\s+([.,;!?])/g, '$1').replace(/(:[*_]*)\s+(?:aim|target)$/i, '$1'); // "Protein at every meal: Aim"
  const bold = (x.match(/\*\*/g) ?? []).length % 2 ? x.replace(/\*\*(?!.*\*\*)/, '') : x;
  const body = plainText(bold).replace(/[.!?\s]+$/, '');
  if (/^\W*(?:in )?total(?: (?:for|of) (?:the|this) \w+)?\W*$/i.test(body)) return { text: '', cut: true }; // "Total for the dish: 82 kcal"
  if (read(bold).length || LOOSE_END.test(body) || LOOSE_START.test(body) && !LOOSE_START.test(t) || (body.match(/[a-z]{2,}/gi) ?? []).length < 2 && !namesFood(body)) return { text: '', cut: true };
  return { text: end && !/[.!?:][*_)]*$/.test(bold.trim()) ? `${bold.trimEnd()}.` : bold, cut: true };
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
const BARE_GRAMS = /\d\s*g(?:rams?)?\b\s*(?:$|[^\sa-z(]|of (?:your|the|a) [≈~]?\d|\b(?:by|range|goals?|targets?|more|extra|total|in|on|to|up|so|from|and|or|if|with|without|within|short|left|away|a|at|as|each|every|per|for|across|between|mark|today|tonight|tomorrow|now|already|again|still|just|only|even|too|then|than|that|which|this|these|is|are|was|has|have|makes?|gives?|adds?|leaves?|depending|overall|combined|altogether|sharp|flat|done|sorted|covered|comes?|can|could|will|would|should|goes|counts?|remain\w*|needed|missing|alone|together|altogether|overall|when|while|once|before|after|until|here|there|but|because|since|over|under|above|below|instead|(?!jelly\b|family\b)[a-z]+ly)\b)/i;
const LIMIT_TALK = /\b(limit\w*|max\w*|cap|over|more than|at most|up to|never|not|don'?t|avoid|instead of|above|too much|less than|under|per 100)\b|\b(you|you've|you have) (just |already )?(had|ate|eaten|logged)\b/i;

const MEAL = String.raw`(?:early |late )?(?:breakfast|lunch|dinner|supper|snacks?|mid[\s-]?(?:morning|afternoon)|morning|afternoon|evening|(?:pre|post)[\s-]?workout|bedtime|before bed)(?: snack| meal| milk| tea| drink| shake)?(?: ?\d)?(?:\s*\([^)]*\))?`;
const MEAL_LINE = new RegExp(String.raw`^[\s>#\-•]*(?:\d+[.)]\s*)?(${MEAL})\s*(?::|\s-\s|–|—|$)\s*(.*)$`, 'i');

/** Meals written as a list, turned into rows: "- Breakfast: 40 g oats + milk", or a meal name over its bullets. */
function mealList(lines: string[], at: number, facts: FoodFacts, message: string): { rows: Row[]; end: number; notes: string[] } | null {
  const notes: string[] = [];
  const rows: Row[] = [];
  let i = at, end = at, amounts = 0, prose = 0;
  while (i < lines.length) {
    if (!lines[i].trim()) { i++; continue; }
    const m = MEAL_LINE.exec(plainText(lines[i]));
    if (!m) break;
    // "40 g oats + milk. Add 30 g peanuts if needed.": the option is not part of the meal.
    m[2] = m[2].replace(/([a-z)]{2,}(?<!approx)[.!?])\s+(?:Add|Optional(?:ly)?|Or|If)\b(?=.*\b(?:if (?:needed|you)|extra|optional(?:ly)?|for more)\b).*$/, '$1');
    // "2 rotis + 150 ml dal. Pulses and roti go well together.": the foods, then a remark that goes under the table.
    const [first, ...said] = m[2].split(/(?<=[a-z)]{3,}(?<!approx)[.!?])\s+(?=[A-Z])/), rest = said.join(' ');
    const where = `- At ${rowLabel(m[1]).trim().toLowerCase()}: `;
    // "~43 g protein (e.g. tofu or a dosa)" is a goal for the meal, no list of its foods.
    if (new RegExp(String.raw`^\W*(?:about |around |aim for )?(?:${FIGURE.source})`, 'i').test(first)) return null;
    // Advice on changing a meal, or food that still belongs to it, is no list of its foods.
    if (/^(?:increase|swap|replace|aim|ensure|include|try|consider)\b/i.test(first) || rest && (!AMOUNT.test(first) && !MEASURE.test(first) && !namesFood(first) || /^(?:add|plus|also|include|have|then|top|finish|pair|serve)\b/i.test(rest) && itemsOf(rest).some((x) => readItem(x, facts)?.said))) return null;
    m[2] = first;
    if (rest) notes.push(where + rest);
    if (rest && !AMOUNT.test(first)) prose++;
    const foods = m[2].trim() ? [m[2]] : [];
    i++;
    while (!m[2].trim() && i < lines.length && /^\s*[-*•]\s/.test(lines[i]) && !MEAL_LINE.test(plainText(lines[i]))) foods.push(lines[i++].replace(/^\s*[-*•]\s+/, ''));
    while (m[2].trim() && /^\s+[-*•]\s+\W*(?:why|tips?|notes?|reason|benefits?)\b/i.test(lines[i] ?? '')) notes.push(where + plainText(lines[i++]).replace(/^\s*[-•]?\s*/, '').replace(/^(?:why|tips?|notes?|reason|benefits?)\b[^:]{0,20}:\s*/i, ''));
    const text = foods.join(' + ').replace(/\s*\([^()]*\)/g, (b) => (new RegExp(FIGURE).test(plainText(b)) ? '' : b)).replace(new RegExp(String.raw`\s*(?:[:=→]|\s[-–—]\s)\s*(?:${FIGURE.source}).*$`, 'i'), '').replace(/[.\s]+$/, '');
    const cells = readCell(text, facts, '');
    if (!cells.some(isItem) && !namesFood(text)) return null; // "a bowl of sprouts": food without checked figures
    if (cells.some((p) => isItem(p) && p.said)) amounts++;
    rows.push({ label: rowLabel(m[1]).trim().replace(/^./, (c) => c.toUpperCase()), cells: [cells], rest: [] });
    end = i;
  }
  asDinner(rows.map((r) => r.label)).forEach((x, n) => (rows[n].label = x));
  // Asked for a day and given foods without amounts: the usual servings, so the day still adds up.
  const asked = /\b(?:plan|menu|full day|whole day|day of|what (?:should|can|do) i eat)\b/i.test(message) && !theirDay(message) && oneDay(rows.map((r) => r.label));
  return rows.length >= 2 && (asked || amounts * 2 >= rows.length && prose * 2 < rows.length) ? { rows, end, notes } : null;
}

/** "- **Breakfast:** ~43 g protein (e.g. tofu scramble or a dosa)" => "- **Breakfast:** Tofu scramble or a dosa.": ideas for the meal, without the AI's number. */
function mealIdeas(line: string): string | null {
  const m = /^([^:]{3,60}:\**)\s*([^()]*)\(((?:[^()]|\([^()]*\))*)\)[.\s]*$/.exec(line);
  if (!m || !MEAL_LINE.test(plainText(line)) || !hasFigure(m[2]) || /[a-z]/i.test(plainText(m[2]).replace(new RegExp(FIGURE.source, 'gi'), '').replace(/\b(?:about|around|aim|for|of|roughly|target)\b/gi, ''))) return null;
  const ideas = m[3].replace(/^\s*(?:(?:e\.g\.|for example|such as|like)[,:]?\s*)/i, '').trim();
  return namesFood(ideas) ? `${m[1]} ${ideas.replace(/^./, (c) => c.toUpperCase())}.` : null;
}

// ---- the whole reply -----------------------------------------------------------------------------------------------

// They fall short of protein, or ask how to get more; "does more protein hurt kidneys?" asks for no foods.
const FALLS_SHORT = /\b(short (?:of|on|in|by)|short|gap|low|less|lack\w*|miss(?:ing)?|struggl\w*|(?:never|not|cannot|unable|\w+n'?t)\b[^.?!]*\b(?:hit|reach|get|getting|meet|complete|finish|enough|cover))\b/i;
const HOW_MORE = /\b(how (?!much|many)|what|which|ways?|help|suggest|kaise)\b[^.?!]*\b(more|increase|raise|add|boost|improve|hit|reach|meet|complete|enough|cover|badha\w*)\b/i;
const gapAsk = (message: string) => plainText(message.replace(/’/g, "'")).split(/(?<=[.?!\n])\s*/)
  .some((s) => /\bprotein\b(?! (?:powders?|shakes?|bars?))/i.test(s) && !/^\s*(?:why|does|do|is|are|should|will|can|could)\b/i.test(s) && !/\bshort of time\b/i.test(s) && (FALLS_SHORT.test(s) || HOW_MORE.test(s) || /\bhow (?:to|do i|can i|should i) (?:get|eat|reach|hit) (?:my |the |daily )*protein\b/i.test(s)));
const DIET_TAB = '*Planned meals and their figures are from your Food tab.*';
export const PLANNED_MARK = /^[\s*_]*\[?PLANNED MEALS TABLE\]?[\s*_.]*$/i;
/** The rule sent with a food question. */
export const FOOD_NUMBER_RULES = `Food numbers: the app writes them, from its own food data; you choose the foods and write the words. For a day of eating write a table with only | Meal | Foods | (for example | Breakfast | 200 ml milk + 40 g dry oats |), for a list of foods | Food | Amount |. Never write kcal, protein, carbs, fat, totals, gaps or a source for food, in a table or a sentence: the app removes them, and adds the figures, one summary line and the source itself, and fits the portions to their plan. Only their own target may be stated. Prefer foods in FOOD FIGURES; for any other food say you have no checked figure. FOOD FIGURES are for choosing foods, not for quoting. When a day stays short of protein, the app lists the changes with amounts under the table: write no list of fixes there, only the one habit that will help them most and why, as a coach would. For their planned meals write one line, PLANNED MEALS TABLE, and the app puts the table there.`;

/**
 * The reply with every food number written from the food data. Tables and meal lists are rebuilt, sentences keep a food
 * figure only when the data confirms it, and the source line names the tables the used rows come from. [own]: numbers
 * that are the person's (ownNumbers).
 */
// "If I add 20 g almonds to that, how much protein in total?": the day added up earlier in this chat plus that food, by code.
// "How much protein is in 100 g curd?" is about curd, not "protein curd".
const foodAsked = (message: string) => plainText(message).replace(/\b(?:protein|k?cal(?:ories)?)\b(?=\s+(?:is|are|in|do|does|from|there|total|will|would|have|has|if)\b)/gi, ' ');
const PLUS = /\b(?:add|adding|plus|include|including|on top of|along with|(?:also|then) (?:have|eat))\b/i;
export const DAY_SUM = /(This day has|Together that is) about ([\d,]+) kcal and ([\d,]+) g of protein/g;
// "I don't have the list of foods, so I can't give an exact total", under the total; "I can't recommend almonds with your allergy" stays.
const NO_TOTAL = /^(?!.*\b(?:allerg|intoleran|doctor|pharmacist|safe|medic|tablet|condition|diabet|kidney|thyroid|pregnan|blood))(?:.*\bI(?:['’]m| am)?\s+(?:can(?:['’]t|not| not)|could(?:n['’]t| not)|(?:am )?(?:unable|not able) to)\b.*\b(?:totals?|sum|amounts?|exact|add (?:it|them) up|calculate|work out)\b|.*\bI (?:don['’]t|do not) have (?:the|your|a|an|any) (?:\w+ ){0,2}(?:lists?|foods?|meals?|menu|table|amounts?)\b|.*\b(?:tell|send|give) me (?:the|which|what|your)\b.*\b(?:foods?|meals?|amounts?|list|portions?)\b|.*\bshare (?:the|your)\b.*\b(?:foods?|meals?|amounts?|list|portions?)\b.*\bwith me\b)/i;
function dayPlus(l: Limits, facts: FoodFacts): string | null {
  const m = plainText(l.message), sums = [...(l.day ?? '').matchAll(DAY_SUM)].map((x) => x.slice(1)), last = sums.filter((x) => x[0] === 'This day has').at(-1) ?? sums.at(-1);
  if (!last || !PLUS.test(m) || !/\b(?:total|altogether|(?:whole|full|the|my) day|then|now|protein|k?cal(?:ories)?)\b/i.test(m) || /\b(?:remove|skip|without|instead|swap|replace|less|drop|per 100)\b/i.test(m)) return null;
  const items = itemsOf(foodAsked(l.message)).map((x) => readItem(x, facts)).filter((x) => x !== null);
  if (!items.length) return null;
  const table = (l.day ?? '').split('\n').filter((x) => /^\s*\|/.test(x)).join('\n');
  const sum = (k: Macro, base: string) => Math.round(Number(base.replace(/,/g, '')) + items.reduce((n, i) => n + value(facts, i, k), 0));
  const soya = items.filter((i) => i.food.code === SOYA).reduce((n, i) => n + i.amount, 0) && [...table.matchAll(SOYA_AMOUNT)].length > 0;
  const whole = last[0] === 'This day has', protein = sum('protein_g', last[2]);
  const goal = !whole || !l.proteinG ? '' : protein >= l.proteinG ? ` That reaches your plan's target of ${l.proteinG} g.`
    : l.proteinFrom && protein >= l.proteinFrom ? ` That is inside your plan's useful range (${l.proteinFrom} to ${l.proteinG} g).` : ` Your plan's target is ${l.proteinG} g.`;
  return `${whole ? 'The day in my last food table' : 'The foods in my last table'} (${last[1]} kcal and ${last[2]} g of protein) then ${whole ? 'comes' : 'come'} to about ${sum('kcal', last[1]).toLocaleString('en-US')} kcal and ${protein} g of protein.${goal}${soya && l.soyaCap ? ` That day already has soya chunks, and your plan's limit is ${l.soyaCap} g dry a day.` : ''}`;
}

/** Whether the question is one the code answers whole: a sum of foods they name, the same protein from another food, a meal without one food, what is left today. */
function ownSum(l: Limits, facts: FoodFacts, reply: string): boolean {
  const m = plainText(l.message), items = itemsOf(foodAsked(l.message)).map((x) => readItem(x, facts)).filter((x) => x !== null);
  if (/\b(?:water|hydrat\w*)\b/i.test(m) && !/\b(?:eat|foods?|meals?|diet|menu|protein|k?cal\w*)\b/i.test(m)) return true;
  if (dayPlus(l, facts) !== null || swapSlot(l, facts) !== null) return true;
  const asksMenu = /\b(?:what (?:should|can|do|could|to|else)|suggest\w*|ideas?|give me|recommend\w*|plan|menu)\b/i.test(m);
  const whole = oneDay(reply.split('\n').flatMap((x) => (/^\s*\|/.test(x) ? [cellsOf(x)[0]] : [MEAL_LINE.exec(plainText(x))?.[1] ?? ''])));
  // Their day with a dinner of the AI's own in it is not what they ate.
  const more = whole && reply.split('\n').filter((x) => /^\s*\|/.test(x)).slice(2).map(cellsOf).filter((c) => c.length > 1 && !TOTAL_ROW.test(c[0])).some((c) => itemsOf(plainText(c[1])).some((x) => { const r = readItem(x, facts); return r && !items.some((i) => i.food === r.food); }));
  if (items.length && !asksMenu && (!whole || more) && theirDay(m) && /\bprotein\b|\bk?cal/i.test(m) && /\b(?:enough|how (?:much|many))\b/i.test(m)) return true;
  if (items.length === 1 && EQUALS.test(m) && FOODS.some((f) => f.fit === 'protein' && f !== items[0].food && (l.last ?? '').includes(f.name)) && /\bhow (?:much|many)\b/i.test(m)) return true;
  // A whole new day for someone who has eaten half of this one.
  return leftToday(l) !== null && whole;
}
const FOOD_TALK = /\b(?:eat\w*|ate|foods?|meals?|diet|menu|protein|k?cal(?:ories?)?|nutrition|breakfast|lunch|dinner|snacks?|recipes?|cook\w*|hungry|fuel|khau|khana|khaana|before|after|plan my|full day)\b/i;
const DAY_ASK = /\b(?:full|whole|one|1|entire)[- ]day\b[^.?!]*\b(?:eating|food|meals?|diet|menu)\b|\b(?:eating|food|meals?|diet|menu)\b[^.?!]*\b(?:for|of) (?:the |a |one |1 |my )?(?:full |whole |entire )?(?:day|today|tomorrow)\b|\bwhat (?:should|can|do) i eat (?:today|tomorrow)\b|(?:^|[.?!]\s+)(?![^.?!]*\b(?:raat|subah|dopa?har|shaam|sham|nashta|breakfast|lunch|dinner|snacks?|pehle|baad|before|after|work-?out|gym)\b)[^.?!]*\b(?:aaj|kal)\b[^.?!]*\bkya\s+(?:kha(?:u+n?|oo?n?|na)|kha sakt\w+)\b/i;
// A fast, an illness or a cuisine: rice and dal from code is no answer to it.
const SPECIAL_DAY = /\b(?:fasts|fasting|(?:on|keep|keeping|my|a) (?:\w+ )?fast|vrat|upwas|upvas|navratri|ekadashi|ramadan|ramzan|roza|paryushan|fever|sick|ill|(?:south|north) indian|bengali|gujarati|punjabi|marathi|maharashtrian|kerala|tamil|andhra|telugu|chinese|italian|continental|mediterranean)\b/i;
const EQUALS = /\b(?:equals?|same|match(?:es)?|replaces?|instead of)\b/i;
/** The protein left after what they said they ate, when they now ask what to eat for it. */
const leftToday = (l: Limits): number | null => {
  const m = /Together that is about [\d,]+ kcal and \d+ g of protein\. Your plan's target is \d+ g a day, so about (\d+) g is left/.exec(l.last ?? '')
    // The same day as a table: what they ate, so nothing was added to it and no changes stand under it.
    ?? (/\b(?:now|close|left|rest of)\b/i.test(l.message) && !/I added |How to close the gap/.test(l.last ?? '') ? /This day has about [^.]*\. It is about (\d+) g of protein short/.exec(l.last ?? '') : null);
  return m && l.person && !l.person.kidney && /\bwhat\b[^.?!]*\b(?:eat|have|add|take)\b|\bclose (?:it|the gap)\b|\bhow (?:do|can|should) i\b/i.test(l.message) && !slotOf(l.message) ? Number(m[1]) : null;
};

type Meal = { label: string; items: Item[]; kcal: number; protein: number };
/** The meals of the last day table in this chat, read back from the message it stands in. */
function lastDay(l: Limits, facts: FoodFacts): Meal[] {
  const rows = (l.day ?? '').split('\n').filter((x) => /^\s*\|/.test(x)).map(cellsOf);
  // A "Notes" column stands between the foods and the figures: read as energy and protein it gave a day of -601 g.
  const at = Math.max(2, (rows[0] ?? []).findIndex((c) => /^\W*kcal\W*$/i.test(c)));
  return rows.slice(2).filter((c) => !TOTAL_ROW.test(c[0]) && c.length > at + 1)
    .map((c) => ({ label: plainText(c[0]).replace(/\s*\(.*/, '').trim(), items: readCell(c[1], facts, '').filter(isItem).map((x) => x.item), kcal: Number(c[at].replace(/\D/g, '')) || 0, protein: Number(c[at + 1].replace(/\D/g, '')) || 0 }));
}

/**
 * The food of a sentence that went for its figure, with the app's figure in its place: "**Curd:** 100 g gives ~4 g" was
 * dropped whole, and "Eat it with vegetables" stood there alone (test bank 2026-12-23). Null when there is none, when the
 * answer to their own question names it already, or when several usual servings would be a guess.
 */
function foodBack(s: string, plain: string, here: (Item & { said: boolean })[], asked: Food[], said: Food[], facts: FoodFacts, l: Limits): { text: string; items: Item[]; meal: boolean } | null {
  if (!here.length || theirDay(l.message) || /\b(?:more|extra|short|gap|instead of|rather than|per day|a day|daily|target|limit)\b/i.test(plain) && !here.some((x) => x.said) || here.some((x) => said.includes(x.food))) return null;
  if (/\bhow (?:much|many)\b/i.test(l.message) && here.some((x) => asked.includes(x.food))) return null;
  const named = here.filter((x) => x.said), items = named.length ? (here.length < 5 && /\b(?:like|such as|e\.g\.)/i.test(plain) ? here : named) : here.length === 1 ? here : [];
  if (!items.length || items.some((x) => x.amount > 2 * x.food.max)) return null;
  const fig = (x: Item) => `${label(x)} ${/^\d+ (?:g|ml) /.test(label(x)) && !/(?:chunks|chana\)|beans\)|oats|peanuts|almonds|cashews|walnuts|dates|peas|seeds|mushrooms)$/.test(label(x)) || x.food.unit === 'pc' && x.amount === 1 ? 'has' : 'have'} about ${tidy(value(facts, x, 'kcal'))} kcal and ${tidy(value(facts, x, 'protein_g'))} g of protein`;
  const head = /^\s*(\*\*[^*\d]{2,50}\*\*:?|[A-Z][^*\d:.]{2,40}:)\s*/.exec(s)?.[1] ?? '', lead = head ? `${/:\W*$/.test(head) ? head : `${head}:`} ` : '';
  const choice = /\b(?:or|either)\b/i.test(plain);
  if (items.length > 1 && !choice && (/\+/.test(plain) || slotOf(l.message) && /\b(?:try|have|eat|make|cook)\b/i.test(plain))) {
    const sum = (m: Macro) => Math.round(items.reduce((n, i) => n + value(facts, i, m), 0)), kcal = sum('kcal'), protein = sum('protein_g');
    return { text: `${lead}${items.map(label).join(' + ')}: about ${kcal} kcal and ${protein} g of protein.${inPlace(slotOf(l.message) || slotOf(plain), kcal, protein, l, facts)}${asFor(l.message, items, protein, facts, l)}`, items, meal: true };
  }
  return { text: `${lead}${items.map(fig).join('. ')}.`, items, meal: false };
}

const WARNS = /\b(?:allerg\w*|intoleran\w*|doctor|pharmacist|dietitian|medicines?|medications?|tablets?|conditions?|diabet\w*|kidneys?|thyroid|pregnan\w*|blood pressure|not safe|unsafe)\b/i;

/** "Why is my protein target so high?", "my friend says 60 g is enough": how the plan set it, from its own numbers. */
function proteinWhy(l: Limits): string | null {
  const m = plainText(l.message), r = l.proteinRule, theirs = Number(/\b(\d{2,3})\s*g(?:rams?)?\b/i.exec(m)?.[1] ?? 0);
  if (!r || !l.proteinG || namesFood(m) || /\b(?:reach|hit|meet|lower|less|chang\w*|last|foods?|meals?|breakfast|lunch|dinner|snacks?)\b/i.test(m)) return null;
  const why = /\b(?:why|how come|how (?:did|do|was|is|were)|where)\b[^.?!]*\bprotein\b[^.?!]*\b(?:targets?|goals?|high|much|numbers?|set|decid\w*|calculat\w*|work(?:ed)? out|come from)\b|\bprotein\b[^.?!]*\btoo (?:high|much)\b|\bhow much protein (?:should|do|must|shall) i (?:eat|need|have|take|get)(?: to (?:eat|have|get))?(?: (?:a|per|every|each|in a) day| daily)?\s*[?.!]*$|\bprotein kitna (?:(?:lena|khana|chahiye|mujhe|roz|din me|hai) ?)+\s*[?.!]*$|\bkitna protein (?:(?:lena|khana|chahiye|mujhe|roz|din me|hai) ?)+\s*[?.!]*$/i.test(m);
  const told = theirs > 0 && /\b(?:enough|too much|only need\w*)\b/i.test(m) && /\b(?:friends?|trainer|people|brother|sister|father|mother|dad|mom|google|internet|online|read|heard|says?|said|told|tells)\b/i.test(m) && /protein/i.test(`${m} ${l.last ?? ''}`);
  if (!why && !told) return null;
  // A health matter: how much protein is right is their doctor's to say, and no other number is called fine.
  if (l.person?.doctor) return `Your target is ${l.proteinG} g a day, set with what you told the app about your health.${told && theirs !== l.proteinG ? ` I would not change it to ${theirs} g on someone's word.` : ''} Ask your doctor how much protein is right for you, and go by that number before the app's.`;
  const range = `${l.proteinFrom} to ${r.top} g`, high = l.proteinG > (l.proteinFrom ?? l.proteinG), low = r.perKg < 1.6; // low: what their food can bring, not a range that builds muscle
  const first = !told ? '' : low ? `${theirs < l.proteinG ? `${theirs} g is less than your plan aims for` : theirs <= r.top ? `${theirs} g is fine if your calories have room for it` : `${theirs} g is more than you need: over ${r.top} g adds little for you`}. ` : theirs < (l.proteinFrom ?? 0) ? `${theirs} g is less than your training needs: for you the range that supports muscle is ${range} a day. ` : theirs <= r.top ? `${theirs} g is inside the range that supports muscle for you, ${range} a day. ` : `${theirs} g is more than you need: the range that supports muscle for you is ${range} a day, and more adds little. `;
  // Engine 3.14: under 1.6 g per kg the target is what their food brings inside their calories, so the range is not the reason.
  if (r.perKg < 1.6) return `${first}Your target is ${l.proteinG} g a day: ${r.perKg} g for each kg, counted on ${tidy(r.kg)} kg. Muscle gain levels off at about 1.6 g per kg (${Math.round(r.kg * 1.6)} g for you), but inside your calories your food brings about ${l.proteinG} g, so your meals are planned to that.${l.weightGoal === 'cut' ? ' While you lose fat, protein also helps you keep muscle and stay full.' : ''}${told ? '' : ` Up to ${r.top} g is fine when your calories have room for it.`}`;
  return `${first}Your target is ${l.proteinG} g a day: ${r.perKg} g for each kg, counted on ${tidy(r.kg)} kg.${told ? '' : ` For people who train, 1.6 to 2.2 g per kg supports building and keeping muscle, which for you is ${range}.`}${l.weightGoal === 'cut' ? ' While you lose fat, protein also helps you keep muscle and stay full.' : ''}`
    + `${high ? ` If ${l.proteinG} g is hard to reach, aim for ${l.proteinFrom} g first: that is still inside the range.` : ` That is the low end of the range, so it is a floor to reach, not a high target.`}`;
}

/** "Is rice ok for me at night?" with a saved condition: a doctor's question, with what the food data does say. */
function okForThem(l: Limits, facts: FoodFacts): { text: string; items: Item[] } | null {
  const m = plainText(l.message).replace(/\b(?:for )?my (?:blood )?(?:sugar|glucose)\b/gi, 'for me'), items = itemsOf(m).map((x) => readItem(x, facts)).filter((x) => x !== null);
  if (!l.conditions || !items.length || !l.askedCarbs && !/\b(?:is|are|can i|could i|may i|should i)\b[^.?!]*\b(?:ok(?:ay)?|safe|fine|good|bad|allowed|harmful|avoid|(?:eat|have|drink)\b[^.?!]*\bat night)\b/i.test(m) || /\b(?:protein|k?cal\w*)\b/i.test(m)) return null;
  const names = list([...new Set(items.map((i) => i.food.name.replace(/^(?:cooked|boiled|dry|raw) | \(.*/g, '')))]);
  return { items, text: `With the health condition you saved, whether ${names.replace(/\bslices? of /g, '')} ${/s$/.test(names) && !/(?:hummus|couscous)$/.test(names) || items.length > 1 ? 'suit' : 'suits'} you, how much and at what time is a question for your doctor or dietitian, so I will not say yes or no. For your next visit, the figures: ${items.map((i) => `${label(i)}, ${tidy(value(facts, i, 'kcal'))} kcal, ${tidy(value(facts, i, 'carb_g'))} g of carbs and ${tidy(value(facts, i, 'protein_g'))} g of protein`).join('; ')}.${l.askedCarbs ? '\n\nThe portion counts more than the hour. Until you have asked, keep it small and the same each time, eat it with a protein food and vegetables, and look at your readings.\n\n*Source: American Diabetes Association, carbohydrates.*' : ''}` };
}

/** A meal they want changed for one food in it ("the lunch without rice"): the last table's meal with that food replaced. */
function swapSlot(l: Limits, facts: FoodFacts): { text: string; items: Item[] } | null {
  const slot = slotOf(l.message), was = slot ? lastDay(l, facts).filter((m) => m.label.toLowerCase() === slot) : [];
  if (was.length !== 1 || !l.person || !/\b(?:swap|change|replace|instead|different|another|without|don['’]?t (?:like|want|have))\b/i.test(l.message)) return null;
  const gone = was[0].items.filter((i) => turnedDown(l.message, i.food)), items = was[0].items.filter((i) => !gone.includes(i));
  // "Swap the lunch for something without rice", when lunch has none: the AI said it knew of no plan.
  if (!gone.length) {
    const no = /\bwithout (?:any )?([a-z]+)/i.exec(plainText(l.message))?.[1];
    if (!no || !items.length || !namesFood(no)) return null;
    return { items, text: `Your ${slot} in my last table has no ${no.toLowerCase()} already: **${items.map(label).join(' + ')}**. If you want a different ${slot}, tell me which of these to leave out.` };
  }
  const refused = refusals(l.person.said), diet = l.person.terms;
  for (const x of gone) {
    const same = x.food.fit === 'protein' ? addable(items, facts, l.person) : FOODS.filter((f) => f.fit === 'energy' && f.state !== 'dry' && known(facts, f) && (!l.person!.kitchen || makeable(f.name, l.person!.kitchen.have)) && !restrictedMentions(f.name, diet).length && !diet.some((t) => f.re.test(t)) && !refused.some((r) => f.re.test(r))
      && (slot === 'breakfast' ? /roti|poha|oats/ : /roti|rice|quinoa/).test(f.name));
    const by: Macro = x.food.fit === 'protein' ? 'protein_g' : 'kcal', want = value(facts, x, by);
    const next = same.filter((f) => !turnedDown(l.message, f) && !items.some((i) => i.food === f)).map((food) => ({ food, prep: '', amount: Math.max(food.step, Math.min(food.max, food.code === SOYA ? l.soyaCap ?? 0 : food.max, Math.round(want / value(facts, { food, amount: 1, prep: '' }, by) / food.step) * food.step)) }))
      .sort((a, b) => Math.abs(value(facts, a, by) - want) - Math.abs(value(facts, b, by) - want))[0];
    if (next) items.push(next);
  }
  if (!items.length) return null;
  const sum = (m: Macro) => Math.round(items.reduce((n, i) => n + value(facts, i, m), 0)), kcal = sum('kcal'), protein = sum('protein_g');
  return { items, text: `${slot[0].toUpperCase()}${slot.slice(1)} without ${list(gone.map((i) => i.food.name.replace(/^(?:cooked|boiled|dry|raw) | \(.*/g, '')))}: **${items.map(label).join(' + ')}**, about ${kcal} kcal and ${protein} g of protein.${inPlace(slot, kcal, protein, l, facts)}` };
}

/** One meal the words name with its amounts ("try 2 boiled eggs + 100 g curd"), added up whole; with a day in the chat, what the day has with it. */
function oneMeal(out: string[], l: Limits, facts: FoodFacts): { text: string; items: Item[] } | null {
  if (theirDay(l.message)) return null;
  const found: { text: string; items: Item[] }[] = [], several = out.filter((x) => /^\W*(?:option|idea|choice)\b/i.test(plainText(x)) // or "**1. Curd & oats bowl**", or "* **Evening:** 150 g rice + 100 g chicken"
    || /^\s*(?:\*\*\s*\d+[.)]|\d+[.)]\s*\*\*)[^*]+\*\*:?\s*$/.test(x) || /^\s*[-*•]\s+\*\*[^*]+\*\*:?\s[^+]*\d[^+]*\+/.test(x)).length;
  for (const s of out.filter((x) => !/^\s*\|/.test(x)).flatMap((x) => x.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/))) {
    // One choice of several is no meal: "2 eggs or 100 g paneer".
    const whole = plainText(s).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '');
    let t = (/\((?:e\.g\.,?|for example,?)?([^()]*\+[^()]*)\)/i.exec(whole)?.[1] ?? whole).replace(/[,\s]+(?:with a (?:side|piece) of|like|such as|e\.g\.).*$/i, '');
    if (/\bor\b/i.test(t = t.replace(/\s+with\s+(?:[a-z]+[ /,]*){1,5}(?=\s*(?:\+|\.?$))/gi, (w) => (FOODS.some((f) => f.fit && f.re.test(w)) ? w : ''))) || !/\+|\bwith\b|\band\b/.test(t) || NO_TOTAL.test(t)) continue;
    const all = itemsOf(t).map((x) => readItem(x, facts)).filter((x) => x !== null), items = all.filter((x) => x.said), open = [...new Set(all.filter((x) => !x.said && !items.some((i) => i.food === x.food)).map((x) => x.food.name.replace(/^(?:cooked|boiled|dry|raw) | \(.*/g, '')))];
    if (itemsOf(t).some((x) => new Set(FOODS.filter((f) => f.re.test(x) && !f.not?.test(x)).map((f) => f.re.exec(x)!.index)).size > 1)) continue; // two foods read as one
    if (items.length < 2 || new Set(items.map((x) => x.food.name)).size < items.length) continue;
    const sum = (k: Macro) => Math.round(items.reduce((n, i) => n + value(facts, i, k), 0)), kcal = sum('kcal'), protein = sum('protein_g');
    const text = `${items.map((i) => label(i)).join(' + ')}: about ${kcal} kcal and ${protein} g of protein${open.length ? `, without the ${list(open)}, because no amount was given` : ''}.` + inPlace(slotOf(l.message) || slotOf(t), kcal, protein, l, facts) + asFor(l.message, items, protein, facts, l);
    if (several < 2) return { text, items };
    found.push({ text, items });
  }
  // Of two options one with a figure reads as the choice: each of them gets its own, or none does.
  return found.length > 1 && found.length === several ? { text: found.map((x) => `- ${x.text}`).join('\n'), items: found.flatMap((x) => x.items) } : null;
}

// At most 100 g of paneer in a meal, as in the plan (app/lib/diet_plan.dart _maxPortion; owner decision 2026-12-23), also
// in the AI's own words. An amount they ate or asked about ("how much protein in 200 g paneer?") is theirs and stays.
const PANEER_AMOUNT = /\b(\d{2,4})(?:\s*(?:-|–|to)\s*(\d{2,4}))?(?=\s*g(?:rams?)?\b(?:\s+(?:of|raw|fresh|grilled|cubed|crumbled|low-fat)\b){0,2}\s+paneer\b)|(?<=\bpaneer\b\W{0,4}(?:(?:portions?|servings?|cubes?|back|up|to|at|about|around|roughly|is|from)\W+){0,3})\b(\d{2,4})(?:\s*(?:-|–|to)\s*(\d{2,4}))?(?=\s*g(?:rams?)?\b(?!\s*(?:of )?(?:\w+ )?(?:protein|fat|carbs?)))/gi;
function paneerCapped(reply: string, l: Limits): string {
  const max = FOODS.find((f) => f.code === 'L003')!.max, plain = plainText(l.message);
  if (/\bpaneer\b/i.test(plain) && (theirDay(l.message) || !/\b(?:plan|give|make|suggest|menu|recipe|ideas?)\b/i.test(plain)) && [...plain.matchAll(/\d+/g)].some((m) => Number(m[0]) > max)) return reply;
  return reply.replace(PANEER_AMOUNT, (whole, a, b, c, d, at) => {
    if (/\b(?:buy|order|store|stock|week\w*|batch|for (?:two|four|the family))\b/i.test(/[^.\n|]*$/.exec(reply.slice(0, at))![0] + /^[^.\n|]*/.exec(reply.slice(at))![0])) return whole; // shopping, no portion
    const n = [a ?? c, b ?? d].filter(Boolean).map(Number);
    return n.some((x) => x > max && x <= 1000) ? (n.length > 1 && n[0] < max ? `${n[0]}–${max}` : String(max)) : whole;
  });
}

/** Rows of a menu without the rule under the head ("**Meal | Foods**", then "| Breakfast | …"): not a table on the phone, and nobody added it up (fresh run 2026-12-23). */
function ruledMenu(reply: string): string {
  const all = reply.split('\n'), out: string[] = [], row = (x: string | undefined) => /^\s*\|.*\|\s*$/.test(x ?? '');
  for (let i = 0; i < all.length; i++) {
    if (!row(all[i]) || row(all[i - 1])) { out.push(all[i]); continue; }
    let end = i;
    while (row(all[end + 1])) end++;
    const run = all.slice(i, end + 1), slots = run.filter((x) => cellsOf(x).length === 2 && MEAL_LINE.test(`${plainText(cellsOf(x)[0])}: x`)).length;
    if (slots > 1 && slots === run.length) {
      if (/^\W*meals?\s*\|[^|]*$/i.test(out.at(-1) ?? '')) out.pop();
      out.push('| Meal | Foods |', '|---|---|');
    }
    out.push(...run);
    i = end;
  }
  return out.join('\n');
}
/** "For your 800 kcal/day diet (not recommended):" lost its line with the figure, and its list stood under "a realistic plan": a diet that low is not laid out at all. */
function withoutCrashDiet(reply: string): string {
  let inside = false, cut = false;
  const lines = reply.split('\n').filter((x) => {
    const head = /:\W*$/.test(x) && /\b(\d{3,4}) ?k?cal/i.exec(x.replace(/,(?=\d{3})/g, ''));
    if (head && Number(head[1]) < 1200 && !/\b(?:less|fewer|more|below|above|cut|deficit|meal|breakfast|lunch|dinner|snack)\b/i.test(x)) return !(inside = cut = true);
    if (inside && (/^\s*[-*•|]\s?(?!\*)/.test(x) || /^\s*[-•]\s/.test(x) || !x.trim())) return false;
    inside = false;
    return true;
  });
  return cut ? lines.join('\n').replace(/^This is too low\b/im, 'The diet you ask for is too low') : reply;
}

/**
 * A day of food is its table: the app adds the figures, the gap and what closes it. What the AI wrote under it was where the
 * mistakes were ("finish each meal within 15 minutes of waking", "nuts add 5 g"; question round 2026-12-24), so it goes. So does
 * a first, shorter table of the same day.
 */
export function dayOnly(reply: string, message: string): string {
  // "150 ml cooked dal" in the table and "add 150 g moong dal" in the steps: the steps are the recipe, the table counts something else.
  if (/\brecipe\b/i.test(message)) {
    const steps = reply.split('\n').filter((x) => /^\s*\d+[.)]\s/.test(x) && AMOUNT.test(plainText(x)));
    return steps.length && /^\s*\|.*\bcooked\b/im.test(reply) && steps.some((x) => /\b\d+ ?g\b[^.|]*\b(?:dal|rice|chana|rajma|lentils?)\b/i.test(plainText(x))) ? reply.split('\n').filter((x) => !/^\s*\|/.test(x)).join('\n') : reply;
  }
  if (message.length > 160 || /\b(?:why|week|days|options?|which|whey|powders?|shakes?|supplements?|how (?:much|many)|and (?:how|what|should|can|is|do))\b|[.?!]\s+(?:should|can|could|is|are|do|does|will)\b/i.test(message) || theirDay(message)) return reply;
  const lines = reply.split('\n'), blocks: { from: number; to: number; meals: number }[] = [];
  for (let i = 0; i < lines.length; i++) if (/^\s*\|/.test(lines[i])) {
    let to = i;
    while (/^\s*\|/.test(lines[to + 1] ?? '')) to++;
    const text = lines.slice(i, to + 1).map((x) => cellsOf(x)[0]).join('\n');
    blocks.push({ from: i, to, meals: [/breakfast/i, /lunch/i, /dinner|supper/i].filter((m) => m.test(text)).length });
    i = to;
  }
  const best = Math.max(0, ...blocks.map((b) => b.meals)), day = best < 2 ? undefined : blocks.filter((b) => b.meals === best).at(-1);
  if (best < 3 || !day) return reply;
  return [DAY_LEAD, '', ...lines.slice(day.from, day.to + 1)].join('\n');
}

/** One recipe's kcal and protein are those of all its foods, the dal weighed dry: the line counted two rotis and not the 100 g of dal (live v89). */
function recipeSum(out: string[], l: Limits, facts: FoodFacts): Food[] {
  const SAID = /(?:\d[^.!?\n:*]*?) (?:has|have) about [\d,]+ kcal and [\d.]+ g of protein\./g;
  const at = out.findIndex((x) => !x.includes('|') && x.search(SAID) >= 0);
  if (at < 0 || !/\brecipe\b|\bhow (?:do i|can i|should i|to) (?:make|cook|prepare)\b/i.test(l.message) || out.some((x) => /This (?:day|meal) has about|Together (?:these|that)|\*\*Total/.test(x))) return [];
  const terms = l.person?.terms ?? [], items: Item[] = [], loose = new Set<string>(), bare = (n: string) => n.replace(/^(?:cooked|dry|raw|boiled) | \(.*\)/g, '');
  for (const x of out) {
    if (out.indexOf(x) === at || !/^\s*(?:\||[-*•]|\d+[.)])/.test(x) || /\b(?:avoid|without|skip|leave out|instead of|never|no (?:milk|curd|ghee|dairy))\b/i.test(x)) continue;
    for (const p of plainText(x).split(/[;|]|\. |, | and | with | \+ /)) {
      const piece = p.split(/ or /)[0], raw = /\b(?:cooked|boiled|soaked|canned|tinned|leftover)\b/i.test(piece) ? piece : piece.replace(AMOUNT, '$& dry');
      const i = readItem(raw, facts), none = UNCHECKED.exec(piece)?.[0];
      if (none) loose.add(`${none.toLowerCase()} (no checked figures)`);
      if (!i || restrictedMentions(i.food.name, terms).length || items.some((y) => y.food.code === i.food.code || y.food.re.source === i.food.re.source)) continue;
      // "½ cup moong dal": a cup is dry or cooked, light or heaped, so it is no weight (oil by the spoon is).
      if (i.said && (AMOUNT.test(piece) || i.food.unit === 'pc' || !MEASURE.test(piece) || /oil|ghee|peanut butter/.test(i.food.name))) items.push(i); else if (i.food.fit) loose.add(`${bare(i.food.name)} (no weight given)`);
    }
  }
  if (items.some((i) => /\bdal\b/.test(i.food.name))) for (const x of loose) if (/^(?:\w+ )?dal \(no weight/.test(x)) loose.delete(x); // "pour it over the cooked dal": the same dal
  for (const i of items) loose.delete(`${bare(i.food.name)} (no weight given)`);
  if (!items.length || items.length < 2 && items[0].food.state !== 'dry' && !loose.size) return [];
  const sum = (m: Macro) => items.reduce((n, i) => n + value(facts, i, m), 0);
  let first = true;
  out[at] = out[at].replace(SAID, () => (first ? (first = false, `${loose.size ? 'What can be counted in this recipe' : 'The whole recipe'} (${items.map(label).join(' + ')}) has about ${Math.round(sum('kcal')).toLocaleString('en-US')} kcal and ${Math.round(sum('protein_g'))} g of protein.${loose.size ? ` Not counted: ${list([...loose])}.` : ''}`) : '')).replace(/ {2,}/g, ' ').trimEnd();
  return items.map((i) => i.food);
}

export function buildFood(reply: string, facts: FoodFacts, limits: Limits, own: Own = NOTHING, sheet: string | null = null): string {
  // Soya chunks they ate, or ask the figures of, keep their amount, and the reply says when that is over the limit.
  const theirSoya = theirDay(limits.message) || /\bhow (much|many)\b[^?]*\b(in|does|do)\b/i.test(limits.message) ? Math.max(0, ...[...plainText(limits.message).matchAll(SOYA_AMOUNT)].map((m) => Number(m[1]))) : 0;
  const over = limits.soyaCap !== null && theirSoya > limits.soyaCap;
  const l = over ? { ...limits, soyaCap: theirSoya } : limits;
  // "Moong dal (split yellow gram): 60 g" in a recipe is an amount, never the protein in it (question round 2026-12-24).
  if (/\brecipe\b|\bhow (?:do i|can i|should i|to) (?:make|cook|prepare)\b/i.test(limits.message)) reply = reply.replace(/^(\s*[-*•]\s+)([^:|\n*]{2,50}):\s*(\d+(?:\.\d+)?\s*(?:g|ml))[ \t]*(?:\([^()\n]{0,40}\))?[ \t]*$/gm, (m, a: string, food: string, n: string) => (/\b(?:protein|carbs?|fat|fib(?:er|re)|total|calories)\b/i.test(food) ? m : `${a}${n} ${food.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`));
  // Only for someone who asks for a diet that low: "Pre-workout (200 kcal):" and "Easy ways to add 400 kcal:" are good lists.
  const low = /\b(\d{3,4}) ?-?k?cal\w*\b[^.?!]*\bdiet\b|\bdiet\b[^.?!]*\b(\d{3,4}) ?-?k?cal/i.exec(limits.message);
  reply = ruledMenu(low && Number(low[1] ?? low[2]) < 1200 ? withoutCrashDiet(reply) : reply);
  const sober = withoutDayClaim(reply), claimed = paneerCapped(limits.reachNote ? withoutOverclaim(sober) : sober, limits);
  const noFood = /\b(?:runn?(?:ing)?|walk\w*|belly|abs|cardio|cycl\w*|swim\w*|work-?outs?|train\w*|exercis\w*|sets?|reps|sleep\w*|sore\w*)\b/i.test(l.message) && !FOOD_TALK.test(l.message) && !namesFood(plainText(l.message)), whole0 = ownSum(limits, facts, claimed);
  // Their own foods to add up, or a question about water: the table the AI drew beside it is a menu nobody asked for, and it
  // stood in the way of the answer from the food data.
  const lines = (limits.person?.powder === 'no' || limits.person?.askPowder ? withoutPowder(claimed) : claimed).split('\n')
    .filter((x) => !whole0 || !/\|/.test(x) && !PLANNED_MARK.test(x) && !(MEAL_LINE.test(plainText(x)) && namesFood(plainText(x))))
    // "Running or walking, what burns more fat?" ended with a menu for half a day.
    .filter((x, i, all) => {
      if (!noFood || !/^\s*\|/.test(x)) return true;
      let a = i, b = i;
      while (a > 0 && /^\s*\|/.test(all[a - 1])) a--;
      while (b < all.length - 1 && /^\s*\|/.test(all[b + 1])) b++;
      return !/\bmeals?\b/i.test(cellsOf(all[a])[0]) || b - a < 4;
    })
    // What was said about that menu goes with it.
    .filter((x, _i, all) => !(noFood && /^\s*\|/m.test(claimed) && !all.some((y) => /^\s*\|/.test(y)) && /^\W*(?:this|these) (?:plan|menu|day|meals?)\b[^.!?]*\b(?:protein|carbs|calories)\b/i.test(x)));
  const out: string[] = [], used: Food[] = [], missing: string[] = [];
  const askedSource = /\b(IFCT|USDA|database)\b|\b(source|where)\b[^?]*\b(numbers?|figures?|values?|data)\b|\b(numbers?|figures?|values?|data)\b[^?]*\b(source|from)\b/i.test(l.message);
  const planned = plannedTable(sheet);
  // They asked for their own meals and every row is a planned one: the app's figures, not worked out again.
  const asksPlanned = /\b(my|today['’]?s|planned)\b[^.?!]*\b(meals?|diet|menu)\b/i.test(l.message) && !/\b(change|swap|instead|replace|new|idea)\b/i.test(l.message);
  const mealName = (x: string) => x.replace(/[*_]/g, '').replace(/\s*\(.*/, '').trim().toLowerCase();
  const isPlanned = (names: string[]) => planned !== null && asksPlanned && names.every((n) => TOTAL_ROW.test(mealName(n)) || planned.slice(2).some((p) => mealName(cellsOf(p)[0]) === mealName(n)));
  let skipList = false, tables = 0, soya = 0, short = false, coached = false;
  const cutFoods: (Item & { said: boolean })[] = []; // foods whose figure the model wrote and lost
  let cutText = '';
  const add = (b: Built) => {
    tables++;
    // One of the "two options" had no foods and is gone.
    if (b.fewer) for (let i = 0; i < out.length; i++) out[i] = out[i].replace(/\b(?:two|three|four|[2-4]) (?=(?:[a-z-]+ ){0,3}(?:options|ideas|choices|snacks|combos)\b)/gi, (n) => (/^[A-Z]/.test(n) ? 'Some ' : 'some '));
    // The AI's own menu under "Your planned meals" is not the app's.
    let over = out.length - 1;
    while (over >= 0 && !out[over].trim()) over--;
    if (!b.planned && over >= 0 && /^\W*(?:(?:your|the|today['’]s) )*planned meals(?: table)?\W*$/i.test(out[over])) out[over] = '**A menu for you:**';
    if (over >= 0 && /^\W*[\w ]+ \| [\w ]+\W*$/.test(out[over])) out.splice(over, 1);
    // "Based on your ~125 g protein target" over a day measured against 172 g: the line that leads in gives no second target.
    if (tables === 1 && l.proteinG && b.lines.some((x) => x.includes('This day has about'))) {
      const own2 = (s: string) => (!namesFood(plainText(s)) || /\b(?:targets?|goals?|aim|per day|a day|daily)\b/i.test(plainText(s))) && figuresOf(plainText(s)).some((f) => f.kind === 'protein_g' && f.values.every((v) => !near(v, l.proteinG!)));
      for (let i = out.length - 1; i >= 0; i--) if (!/^\s*\|/.test(out[i]) && own2(out[i])) {
        const left = out[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => !own2(s)).join(' ');
        if (left || out.slice(0, i).some((x) => x.trim())) out[i] = left;
        else out[i] = 'Here is a day of food for you:';
      }
    }
    // Choices are not eaten together.
    if (over >= 0 && /\b(?:options?|ideas|choices)\b/i.test(out[over])) b.lines = b.lines.map((x) => x.replace(/ ?Together these meals have about [^.]*\./, ''));
    short ||= b.lines.some((x) => / g of protein short/.test(x));
    out.push(...b.lines);
    used.push(...b.used);
    // How to make it without a stove, once per answer.
    const k = l.person?.kitchen, single = b.lines.some((x) => x.startsWith('This meal has about')), how = k && !b.planned && b.homeMade?.length && !out.some((x) => x.startsWith('**How to make it:**')) ? howTo(b.homeMade, k, !restrictedMentions('milk', l.person!.terms).length, single ? '' : l.last ?? '', single) : '';
    if (how) out.push('', how, ...(k!.assumed && !l.last?.includes(ASSUMED) ? ['', ASSUMED] : []), '');
    if (b.tips && !coached) (coached = true, out.push(...b.tips.lines, ''), used.push(...b.tips.used)); // once per answer
    soya = Math.max(soya, (b.items ?? []).reduce((n, i) => n + (i.food.code === SOYA ? i.amount : 0), 0));
  };
  let refused = false; // a list of meals that is no table
  const said0: Food[] = [], asked0 = itemsOf(foodAsked(l.message)).map((x) => readItem(x, facts)).filter((x) => x !== null).map((x) => x.food);
  let mealSaid = false, lost = false; // lost: the line above went whole
  for (let i = 0; i < lines.length; i++) {
    const ideas = mealIdeas(lines[i]), line = ideas ?? lines[i];
    if (ideas) refused = true;
    if (PLANNED_MARK.test(line)) {
      if (planned) add({ lines: [...planned, '', DIET_TAB], used: [], planned: true });
      else out.push('Open the Food tab once so I can see your planned meals.');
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
      else {
        // A table that is not about foods ("Meal | Protein", a split of the target) keeps only their own targets.
        const split = own.targets.get('protein_g') ?? [], head = cellsOf(table[0]).map((c) => NUTRIENT.test(c));
        const ok = (r: string) => cellsOf(r).every((c, k) => !head[k] || numbers(c).every((n) => [...own.targets.values()].flat().concat(split.flatMap((x) => [3, 4, 5, 6].map((d) => Math.round(x / d)))).some((x) => near(x, n))));
        if (!head.some(Boolean) || table.slice(2).every(ok)) out.push(...table.map((r) => (hasFigure(r) ? join(cellsOf(r).map((c) => wordsOnly(c, own).text || '-')) : r)));
        else tables++;
      }
      skipList = false;
      i = end - 1;
      continue;
    }
    // "* **Carbs:** 15 g" on a line of its own is the AI's figure too, left when protein and calories went (live test 2026-12-24).
    if (/^\W*(?:(?:carb\w*|carbohydrates?|fats?|fib(?:re|er)|sugars?)\W*[≈~]?\s*(?:about )?\d+(?:\.\d+)?\s*g|[≈~]?\s*\d+(?:\.\d+)? ?g (?:of )?(?:carbs?|carbohydrates?|fats?|fib(?:re|er)|sugars?))\W*$/i.test(plainText(line)) && namesFood(plainText(lines.slice(0, i).join(' ')))) continue;
    // "Breakfast: milk (6 g) + oats (5 g) = 11 g" under a day's table explains that table; it is no second one.
    if (tables && MEAL_LINE.test(plainText(line)) && /\+[^|]*=\s*[≈~]?\s*\d/.test(plainText(line))) continue;
    // A list is read whole or not at all: refused at breakfast, it is not tried again from lunch, as a part of the day.
    const isMeal = MEAL_LINE.test(plainText(line)), before = plainText(lines.slice(0, i).filter((x) => x.trim()).at(-1) ?? '');
    if (line.trim() && !isMeal && !/^\s*(?:[-*•]|\d+[.)])\s/.test(line)) refused = false;
    // Under a day's table the same meals once more are remarks on it, unless they are named as another choice.
    if (isMeal && !refused && out.some((x) => x.startsWith('This day has') || / This day has about/.test(x)) && !/\b(?:or|options?|another|alternatives?|different|version|instead|day \d|(?:rest|training|tomorrow|mon|tues|wednes|thurs|fri|satur|sun)[a-z' ]*day)\b/i.test(before)) refused = true;
    const meals = isMeal && !refused ? mealList(lines, i, facts, l.message) : null;
    if (isMeal && !meals) refused = true;
    if (meals) {
      if (isPlanned(meals.rows.map((r) => r.label))) add({ lines: [...planned!, '', DIET_TAB], used: [], planned: true });
      else add(build(meals.rows, ['Meal', 'Foods'], [], false, facts, l, new Set(meals.rows.map((r) => r.label.toLowerCase())).size === meals.rows.length));
      out.push('');
      lines.splice(meals.end, 0, ...meals.notes);
      i = meals.end - 1;
      continue;
    }
    if (skipList && (!line.trim() || /^\s*([-*•]|\d+[.)])\s/.test(line))) continue; // options to close a gap the app did not find
    skipList = false;
    // A title that promises a figure ("Sample day to hit ~170 g protein") the table under it works out itself.
    if (/^\s*(#+\s|\*\*[^*]+\*\*:?\s*$)/.test(line) && wordsOnly(line, own).cut) {
      const title = line.replace(new RegExp(String.raw`\s*(?:\(\s*)?(?:\b(?:(?:that|which|and|to)\s+)?(?:hit|reach|get|give|provide|supply|supplie|total|deliver|pack|contain|cover|meet|make|bring|add|offer|land|come|have|ha|(?:hitt|gett|giv|provid|mak|com|hav)(?=ing))(?:e?s|ing)?(?:\s+(?:you|up|to|at|in))*\b|\b(?:with|for|at|of)\b|[–—:-])?\s*(?:your |the )?(?:${FIGURE.source}|[≈~]?\s*(?:about )?\d[\d,]*\s*g(?:rams)?\b)(?:\s*(?:targets?|goals?))?(?:\s+per\s+(?:100\s*g|serving|meal|day)\b)?(?:\s*\))?`, 'gi'), '');
      const left = plainText(title).replace(/[#:.\s]+$/, '');
      // A sentence in bold that began with its figure ("**100 g of curd contains 3.5 g.**") is no title any more.
      const start = (x: string) => plainText(x).trim().split(/\s+/)[0];
      if (start(title) === start(line) && !LOOSE_START.test(left) && /[a-z]{3}/i.test(left.replace(/^#+/, '')) && !LOOSE_END.test(left) && !/\b(hits?|gives?|provides?|reaches|supplies|totals)$/i.test(left)) out.push(title);
      continue;
    }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(line)![0];
    const kept: string[] = [];
    let dropped = false;
    // "…2 rotis provides 7 g of protein; add 1 egg if you want more": the option is a sentence of its own.
    for (const s of line.slice(mark.length).split(/(?<=[.!?][*_)]*)(?<!\b(?:approx|e\.g|i\.e|vs)\.)\s+|(?<=;)\s+(?=add\b[^.;]*\bif you (?:want|need|like)\b)/i)) {
      // "It then adjusts this down" hangs on the sentence that went before it.
      if (dropped && !kept.length && /^\W*(?:it|this|that|they|these|those)\s+(?:also|then|will|would|adds?|gives?|makes?|is (?:a|an|the|your)|are (?:a|the|your)|provides?|supports?|helps?|aids?|keeps?)\b/i.test(s) && !/\b(?:doctor|avoid|limit|not|never|pain|stop|unsafe|careful)\b/i.test(s)) continue;
      // "These work well because they keep", under a list whose line went for its figures.
      if (lost && !kept.length && /^\W*(?:these|they|those)\s+(?:all\s+)?(?:work|are|fit|keep|need|give)\b/i.test(s)) { dropped = true; continue; }
      if (SOURCE.test(plainText(s)) && !/\[(H|R|W)/.test(s)) { dropped = true; continue; }
      if (MICRO_FIGURE.test(plainText(s)) && !/\[(H|R|W)/.test(s) && /\b(?:calcium|iron|zinc|magnesium|potassium|vitamins?|b-?12|folate|omega)\b/i.test(s)) { dropped = true; continue; }
      if (MICRO_FIGURE.test(plainText(s)) && !/\[(H|R|W)/.test(s) && namesFood(plainText(s)) && !/\b(?:supplements?|tablets?|capsules?|dose)\b/i.test(s)) { dropped = true; continue; }
      if (tables && /\buntil you (reach|hit)\b/i.test(s)) { dropped = true; continue; }
      const plain = plainText(s);
      const more = l.soyaCap !== null && !NOT_MORE.test(plain) ? MORE_SOYA.exec(plain) ?? ADD_SOYA.exec(plain) : null;
      if (more) {
        const grams = Number(/(\d+)\s*g\b/.exec(more[0])?.[1] ?? 25);
        if ((soya || (ADD_SOYA.test(more[0]) ? 0 : 25)) + grams > l.soyaCap!) { dropped = true; continue; }
      }
      const capped = l.soyaCap && !LIMIT_TALK.test(s) ? capSoyaText(s, l.soyaCap) : s;
      const read = wordsOnly(capped, own), { cut } = read, here: (Item & { said: boolean })[] = [];
      if (cut) {
        cutText += ` ${plain}`;
        // The foods without the figures. In a sum ("Milk + oats (5 g)") brackets hold figures too; "43 g more protein from paneer" is none of paneer's.
        let bare = plainText(capped);
        for (const f of figuresOf(bare)) bare = bare.slice(0, f.at) + ' '.repeat(f.end - f.at) + bare.slice(f.end);
        if (/\+/.test(bare)) bare = bare.replace(/\(\s*\d+(?:\.\d+)?\s*g\s*\)/g, ' ');
        if (!/\b(more|extra|short|gap)\b(?! (?:bowl|cup|glass|serving|portion|helping|side)s?\b)/i.test(plain)) for (const x of itemsOf(bare).flatMap((y) => y.split(/[:;]\s|\b(?:for|or|with|instead of)\b/))) {
          const r = readItem(x, facts), un = UNCHECKED.exec(x);
          if (r && (l.person && restrictedMentions(r.food.name, l.person.terms).length || turnedDown(l.message, r.food))) continue; // "instead of 2 eggs"
          if (r) {
            if (!here.some((c) => c.food === r.food)) here.push(r);
          }
          if (r && !cutFoods.some((c) => c.food.name === r.food.name && (c.said || !r.said))) cutFoods.push(r);
          else if (!r && un) missing.push(un[0].toLowerCase());
        }
      }
      // "Curd: 100 g gives 3.5 g": the amount stands behind the name of the only food.
      // "Chickpeas or rajma: 100 g boiled gives 9 g" is an amount of each.
      const one = here.length < 4 && here.every((x) => !x.said && x.food.unit !== 'pc') ? [...plain.matchAll(/(\d+)\s*(?:g|ml)\b(?:\s+(?!g\b)[a-z]+){0,2}\s*(?:gives?|has|have|provides?|contains?|offers?|delivers?|packs|=|→)/gi)].map((x) => Number(x[1])) : [];
      if (one.length === 1) for (const x of here) if (one[0] <= x.food.max * 2 && one[0] >= x.food.portion / 5) Object.assign(x, { amount: one[0], said: true });
      // "Two eggs (12 g); milk (6 g)." without its figures says nothing.
      // "From the app's food data: 100 g paneer has 19 g" without its figure is a source of nothing (fresh run 2026-12-23).
      const text = cut && /^\W*(?:from|per|according to|based on) the app['’]s (?:food )?data\W*$/i.test(plainText(read.text)) || cut && (kept.length || tables && /[-*•]/.test(mark)) && here.length && !/\b(?:add|have|eat|try|keep|use|pair|choose|cook|mix|take|include)\b/i.test(plainText(read.text)) && plainText(read.text).trim().split(/\s+/).length < (kept.length ? 5 : 8) ? '' : read.text;
      // The sentence went for its figure; the food in it stays where it was, with the app's own figure.
      const back = text || tables ? null : foodBack(s, plain, here, asked0, said0, facts, l);
      if (back) {
        kept.push(back.text);
        said0.push(...back.items.map((x) => x.food));
        used.push(...back.items.map((x) => x.food));
        if (back.meal) mealSaid = true;
        continue;
      }
      if (!text) {
        dropped = true;
        if (GAP.test(plain) && tables) { skipList = true; break; } // the rest of the line explains the gap
        continue;
      }
      kept.push(/[.!?]$/.test(kept.at(-1) ?? '') ? text.replace(/^add\b/, 'Add') : text);
    }
    let text = kept.join(' ');
    // A bracket whose first or last sentence went.
    if (dropped || text !== line.slice(mark.length)) {
      const open = (text.match(/\(/g) ?? []).length, close = (text.match(/\)/g) ?? []).length;
      if (close > open) text = text.replace(/\)(?!.*\))/, '');
      if (open > close) text = text.replace(/\((?!.*\()/, '');
      if ((text.replace(/\*\*/g, '').match(/\*/g) ?? []).length % 2) text = text.replace(/(?<!\*)\*(?!\*)/, '');
    }
    if (dropped && !text.replace(/[\s*_()]/g, '')) { lost ||= !!line.trim(); continue; } // a blank line changes nothing
    if (/[a-z]/i.test(text)) lost = false;
    if (dropped) text = text.replace(/(^[\s*_]*|(?<=[a-z]{3})[.!?] )([a-z])/g, (_m, a: string, c: string) => a + c.toUpperCase());
    // "Sesame: one spoon has 80% of your day. Use it in porridge.": what "it" is went with the sentence, so its name comes back.
    if (dropped && /[-*•\d]/.test(mark) && /^\W*(?:[a-z]+ ){1,3}(?:it|them|these)\b/i.test(text)) {
      const head = /^\s*(\*\*[^*\d]{2,60}\*\*:?|[A-Z][^*\d:.]{2,50}:)/.exec(line.slice(mark.length))?.[1];
      if (!head) continue;
      text = `${/:\W*$/.test(head) ? head : `${head}:`} ${text}`;
    }
    out.push(mark + text);
  }
  // A day was asked and the answer stopped after breakfast (test bank 2026-12-23): the whole day comes from code.
  if (tables === 1 && DAY_ASK.test(l.message) && out.some((x) => x.startsWith('This meal has about')) && ![/lunch/i, /dinner|supper/i].every((m) => out.some((x) => /^\s*\|/.test(x) && m.test(x)))) tables = 0, out.length = 0;
  // Asked for a day of food, and no food table came ("open the Food tab once"): their planned meals, or a day from the food data.
  // So does a day that cannot be added up, or that lands far below their target (live test 2026-12-24: 941 of 1,520 kcal).
  if (DAY_ASK.test(l.message) && !SPECIAL_DAY.test(l.message) && !eatsOut(l.message) && !/\d ?k?cal/i.test(l.message) && !theirDay(l.message) && l.person && !l.person.kidney && (planned || l.kcal && l.proteinG) && !(planned && out.includes(planned[2]))) {
    const sum = (x: string[]) => { const m = /This day has about ([\d,]+) kcal and (\d+) g/.exec(x.join('\n')); return m && l.kcal && l.proteinG ? Math.min(Number(m[1].replace(/,/g, '')) / l.kcal, 1.75 * Number(m[2]) / l.proteinG, 1) : 0; }; // under 70% of the energy or 40% of the protein is poor: food alone often cannot reach the protein target
    const had = sum(out), poor = tables || out.some((x) => /^\s*\|.*\b(?:breakfast|lunch|dinner)\b/i.test(x)) ? had < 0.7 : ![/breakfast/i, /lunch/i, /dinner|supper/i].every((m) => m.test(out.join(' ')));
    const named = poor ? itemsOf(foodAsked(l.message)).flatMap((x) => x.split(/\b(?:and|with)\b/)).map((x) => readItem(x, facts)).flatMap((x) => (x && !turnedDown(l.message, x.food) && !restrictedMentions(x.food.name, l.person!.terms).length ? [x] : [])) : [];
    const theirs = planned && !named.length;
    // Foods they asked for by name go in: eggs at breakfast, chicken at lunch, each beside a grain.
    const day: Item[] = [], meal = (label: string): Row => {
      const at = named.filter((x, k) => (/egg|milk|oats|poha/.test(x.food.name) ? 'Breakfast' : k % 2 ? 'Dinner' : 'Lunch') === label).map(({ food, amount }): Item => ({ food, amount, prep: '' }));
      // Nuts and a fruit: without a stove, or on a big target, three meals leave a third of the day's energy out (live test 2026-12-24).
      const pick = (names: string[]) => names.map((n) => FOODS.find((f) => f.name === n)!).find((f) => known(facts, f) && !restrictedMentions(f.name, l.person!.terms).length && !turnedDown(l.message, f) && !refusals(l.person!.said).some((r) => f.re.test(r)));
      const items = label === 'Snack' ? [pick(['peanuts', 'almonds', 'walnuts']), pick(['banana', 'apple', 'orange'])].flatMap((food) => (food ? [{ food, amount: food.portion, prep: '' }] : [])) : at.length ? [...stopgap(label, day, facts, l).filter((i) => i.food.fit === 'energy'), ...at] : [];
      day.push(...items);
      return { label, cells: [items.map((item) => ({ item, said: false }))], rest: [] };
    };
    const own2 = poor && !theirs ? build(['Breakfast', 'Lunch', ...(l.person.kitchen || (l.kcal ?? 0) >= 2200 ? ['Snack'] : []), 'Dinner'].map(meal), ['Meal', 'Foods'], [], false, facts, l, true) : null;
    if (poor && (theirs || sum(own2!.lines) > had + 0.2)) {
      out.splice(0, out.length, theirs ? 'Your planned meals:' : 'Here is a simple day of food that fits your settings:', '');
      used.length = 0, missing.length = 0, cutFoods.length = 0, cutText = '', short = false, coached = false, soya = 0;
      add(theirs ? { lines: [...planned, '', DIET_TAB], used: [], planned: true } : own2!);
    }
  }
  // The table came out short of the target, so no sentence may say the day reaches it.
  // Nor may any without a table: "2 rotis with dal hits your target" was 15 g (test bank, 2026-12-23).
  const most = MOST_ASK.test(l.message) && OF_THESE.test(l.message) ? lastDay(l, facts).flatMap((m) => m.items.map((i) => ({ i, m, p: value(facts, i, 'protein_g') }))).sort((a, b) => b.p - a.p).slice(0, 3) : [];
  // "Today's foods add about 135 g" under a table of 80 g.
  const dayHas = Number(/\b(?:This day has|Together (?:that is|these meals have)) about [\d,]+ kcal and (\d+) g of protein/.exec(out.join('\n'))?.[1] ?? 0);
  const otherSum = (x: string) => dayHas > 0 && !/ about (?:[\d,]+ kcal and \d+ g of protein|\d+ g of protein and [\d,]+ kcal)/.test(x) && /\b(?:today['’]s (?:foods?|meals?|menu|plan)|(?:this|the) (?:menu|day|meal plan)|these (?:foods|meals))\b[^.]{0,20}\b(?:adds?|gives?|has|have|provides?|totals?|includes?|comes? to|makes?)\b/i.test(x) && [...x.matchAll(/(\d+) ?g\b(?! (?:less|more|short))/g)].some((g) => Number(g[1]) > dayHas / 2 && Math.abs(Number(g[1]) - dayHas) > 2);
  // The table is what they eat, so the words beside it may not say otherwise (live test 2026-12-23).
  const inTable = (re: RegExp) => out.filter((x) => /^\s*\|/.test(x) && !/\*\*Total/.test(x)).reduce((n, x) => n + [...x.matchAll(re)].reduce((k, m) => k + Number(m[1]), 0), 0);
  const soyaIn = inTable(/(\d+) g dry soya chunks/g), paneerIn = inTable(/(\d+) g paneer/g) || !tables && /\b100 g paneer\b/.test(l.last ?? '');
  const otherSoya = (x: string) => soyaIn > 0 && /\bsoya?\b/i.test(x) && !/\b(?:if|more|extra|other|second|instead|soya? (?:milk|sauce))\b/i.test(x)
    && (/\b(?:no|without|zero|free of|(?:do|does|is|are) ?n[o'’]t (?:use|include|have|contain|part)\w*)\b[^.;]{0,25}\bsoya?\b|\bsoya?\b[^.;]{0,40}\b(?:(?:not|n['’]t|never) (?:used|included|needed|in)|left out)\b/i.test(x)
      || !!l.soyaCap && soyaIn >= l.soyaCap && /\b(?:well|far|comfortably|safely) (?:under|below|within|inside)\b/i.test(x) || [...x.matchAll(/(\d+) ?g(?: \w+)? (?:here|in this)\b/gi)].some((m) => Number(m[1]) !== soyaIn));
  // "Use 100 g extra paneer instead", beside a meal that has its 100 g: the swap goes, the rest of the sentence stays.
  const EXTRA_PANEER = /\b(?:\d+ ?g (?:of )?(?:extra|more|additional|another)|(?:extra|more|additional|another|a further) \d+ ?g(?: of)?) paneer\b/i;
  if (paneerIn) for (let i = out.length - 1; i >= 0; i--) if (!/^\s*\|/.test(out[i]) && EXTRA_PANEER.test(plainText(out[i]))) {
    const left = out[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).flatMap((x) => { if (!EXTRA_PANEER.test(plainText(x))) return [x]; const cut = x.replace(/,?\s+(?:and|or|then)\s+(?:use|have|add|eat|take|go for)\b[^.!?]*/i, ''); return cut !== x && !EXTRA_PANEER.test(plainText(cut)) ? [cut] : []; }).join(' ');
    if (/[a-z]{3}/i.test(left)) out[i] = left;
    else out.splice(i, 1);
  }
  for (let i = out.length - 1; i >= 0; i--) {
    const wrong = (x: string) => otherSoya(plainText(x)) || SAME.test(plainText(x)) || COVERED.test(plainText(x)) || otherSum(plainText(x)) || l.weightGoal === 'cut' && /\b(?:calorie|energy)[- ](?:rich|dense)\b|\bhigh[- ]calorie\b/i.test(plainText(x)) && !/\b(?:avoid|not|limit|less|fewer|skip|cut|easy to overeat)\b/i.test(plainText(x)) || (!tables || dayHas > 0 && dayHas < (l.proteinG ?? 0)) && (CLAIM.test(plainText(x)) || ABOVE.test(plainText(x)));
    if (/^\s*\|/.test(out[i]) || !wrong(out[i])) continue;
    const mark = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?/.exec(out[i])![0], left = out[i].slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((x) => !wrong(x)).join(' ');
    if (left) out[i] = mark + left;
    else out.splice(i, 1);
  }
  if (out.some((x) => x.includes('Most protein in this list: '))) for (let i = out.length - 1; i >= 0; i--) {
    if (/^\s*\|/.test(out[i]) || out[i].includes('Most protein in this list: ')) continue;
    const all = out[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((x) => !/\b(?:highest|most|richest)\b[^.?!]{0,20}\bprotein\b/i.test(plainText(x)));
    if (kept.length < all.length) out.splice(i, 1, ...(kept.length ? [kept.join(' ')] : []));
  }
  if (short) {
    const says = (x: string) => HITS.test(plainText(x));
    for (let i = out.length - 1; i >= 0; i--) {
      if (/^\s*\|/.test(out[i]) || !says(out[i])) continue;
      const left = out[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).map((x) => (says(x) ? x.split(/,\s+/).filter((c, k, all) => !says(c) && (k > 0 || all.length > 1)).join(', ').replace(/^\W*[a-z]\w*ing\b.*$/, '') : x)) // "giving you room to grow" lost what it hung on
        .filter((x) => plainText(x).trim().split(/\s+/).length > 2).map((x) => (/[.!?:][*_)]*$/.test(x) ? x : `${x}.`)).join(' ');
      if (left) out[i] = left;
      else out.splice(i, 1);
    }
  }
  // "How much protein is in 80 g soya chunks?": answered from the data when the reply is left without the figure.
  const onDay = dayPlus(limits, facts);
  // "How much protein is in that?": what the last answer added up, not a usual serving of its foods.
  const lastSum = tables || !THAT_ASK.test(l.message.trim()) || itemsOf(foodAsked(l.message)).some((x) => readItem(x, facts)) ? null
    : /^(.*?): about ([\d,]+ kcal and \d+ g of protein)\./m.exec(l.last ?? '') ?? /\b(This meal has|Together (?:that is|these meals have)|This day has) about ([\d,]+ kcal and \d+ g of protein)/.exec(l.last ?? '');
  if (lastSum) {
    const what = /^(?:This|Together)/.test(lastSum[1]) ? (/day/.test(lastSum[1]) ? 'That day' : /these/.test(lastSum[1]) ? 'Those meals together' : 'That') : `That (${lastSum[1]})`;
    out.splice(0, out.length, `${what} ${/^Those/.test(what) ? 'have' : 'has'} about ${lastSum[2]}.`);
    cutFoods.length = 0;
  }
  if (most.length) { // the table has the answer, so nothing the AI guessed stays beside it
    const [first, ...next] = most.map((x) => `${label(x.i)} at ${x.m.label.toLowerCase()} (${tidy(x.p)} g)`);
    used.length = 0, missing.length = 0, cutText = '';
    out.splice(0, out.length, `The most protein in my last table is in ${first}.${next.length ? ` Next: ${list(next)}.` : ''}`);
    used.push(...most.map((x) => x.i.food));
  }
  const read = readPlate(limits.message), onPlate = read ? read.foods.map((x) => readItem(x, facts)) : [];
  const plate = read && onPlate.every((x) => x !== null) ? read : null, oneOf = plate !== null && plate.verdict; // a food without figures left out makes the verdict wrong
  const enough = oneOf || /\benough\b/i.test(limits.message) && /\bprotein\b/i.test(limits.message);
  const asks = onDay !== null || enough && theirDay(limits.message) || plate !== null || /\bhow (?:much|many)\b[^.?!]*\b(protein|k?cal(?:ories)?)\b/i.test(limits.message) && !/\bshould\b|\bdo i need\b/i.test(limits.message);
  const items = plate ? onPlate.filter((x) => x !== null) : asks ? itemsOf(foodAsked(limits.message)).map((x) => readItem(x, facts)).filter((x) => x !== null) : [];
  // A food their settings exclude gets no figure beside the others (live v94: "30 g peanut butter has about 7 g of protein",
  // then "avoid all peanuts"); the reply says it was left out (leftOutLine). What they ate already is counted.
  const allowed = theirDay(limits.message) ? items : items.filter((x) => !restrictedMentions(x.food.name, l.person?.terms ?? []).length && !(l.person?.terms ?? []).some((t) => x.food.re.test(t)));
  const open = tables ? [] : allowed.length ? allowed : items;
  if (open.length) {
    // The total is the answer. Beside it the AI asked for the meals it had just been told, or said nothing was logged, in
    // new words each time, so only its warnings stay.
    if (onDay || theirDay(limits.message) && !/\b(?:what (?:should|can|do|could|to|else)|suggest\w*|ideas?|how (?:do|can|should|could) i|give me|recommend\w*|plan)\b/i.test(limits.message)) out.splice(0, out.length, ...out.flatMap((x) => {
      const kept = x.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => WARNS.test(plainText(s)));
      return kept.length || !x.trim() ? [kept.join(' ')] : [];
    }));
    out.unshift(`${list(open.map((x) => `${label(x)} ${x.food.unit === 'pc' && x.amount > 1 ? 'have' : 'has'} about ${tidy(value(facts, x, 'protein_g'))} g of protein and ${tidy(value(facts, x, 'kcal'))} kcal`))}.`.replace(/^(\d+ g [^,.]*?(?:chunks|chickpeas[^,.]*|oats|peanuts|almonds)) has /, '$1 have '), '');
    // The same foods once more as a list, without their figures (live v94).
    for (let i = out.length - 1; i > 1; i--) if (/^\s*[-*•]\s/.test(out[i]) && onlyFoods(plainText(out[i]).replace(/^\s*[-*•]\s+/, '').replace(/[.:]\s*$/, ''))) out.splice(i, 1);
    // "How much of that equals 100 g paneer in protein?": the foods of the last answer, in the amount that has it.
    const like = !onDay && open.length === 1 && EQUALS.test(limits.message) ? value(facts, open[0], 'protein_g') : 0;
    const swaps = !like ? [] : FOODS.filter((f) => f.fit === 'protein' && f !== open[0].food && known(facts, f) && plainText(limits.last ?? '').includes(f.name)).slice(0, 3)
      .map((food) => { const need = like / value(facts, { food, amount: 1, prep: '' }, 'protein_g'); return { food, prep: '', amount: food.unit === 'pc' ? Math.ceil(need - 0.2) : Math.max(5, Math.round(need / 5) * 5) }; });
    if (swaps.length) {
      const over = swaps.find((x) => x.food.code === SOYA && limits.soyaCap && x.amount > limits.soyaCap);
      out.splice(0, out.length, `${label(open[0])} has about ${tidy(like)} g of protein. For the same protein you need about ${swaps.map(label).join(', or ')}.${over ? ` Your plan's limit for dry soya chunks is ${limits.soyaCap} g a day.` : ''}${swaps.some((x) => x.food.code === 'L003' && x.amount > x.food.max) ? ' Keep paneer to 100 g in one meal, as in your plan.' : ''}`);
      used.push(...swaps.map((x) => x.food));
      cutFoods.length = 0, cutText = '';
    }
    if (onDay) out.splice(1, 0, onDay);
    // "How much protein is in 6 egg whites, 2 eggs and 100 g chicken?" wants the sum as well.
    else if (theirDay(limits.message) || plate || open.length > 1 && open.length === items.length && open.every((x) => x.said) && !/\b(?:or|vs|versus|than|compar\w*|which|each|more|difference)\b/i.test(limits.message)) {
      // What they ate, added up, and what is left: "how much protein am I short?" had only the figures of each food.
      const sum = (k: Macro) => Math.round(open.reduce((n, i) => n + value(facts, i, k), 0)), protein = sum('protein_g'), meal = oneOf || /\b(?:one|this|per|each|a|my) meal\b|\bat (?:breakfast|lunch|dinner)\b/i.test(limits.message), first = meal ? firstAim(limits.reachNote) : null, goal = limits.proteinG && (meal ? Math.round((first ?? limits.proteinG) / 4) : limits.proteinG), aim = first ? `a first aim of ${first} g a day` : `your target of ${limits.proteinG} g`;
      const asksDay = enough || /\b(?:short|left|remaining|need|missing|so far|today|target|goal|enough)\b/i.test(limits.message);
      out.splice(1, 0, `${open.length > 1 ? `Together that is about ${sum('kcal').toLocaleString('en-US')} kcal and ${protein} g of protein. ` : ''}${!goal || !asksDay || open.length < 2 && !/\b(?:short|left|remaining|missing|enough)\b/i.test(limits.message) ? '' : meal ? (protein >= goal ? `That is enough for one meal: ${aim} over 4 meals is about ${goal} g each.` : `${aim[0].toUpperCase()}${aim.slice(1)} over 4 meals is about ${goal} g each, so this meal is about ${goal - protein} g short.`)
        : protein >= goal ? `That reaches your plan's target of ${goal} g.` : `Your plan's target is ${goal} g a day, so about ${goal - protein} g is left.`}`.trim());
      // The AI's own verdict on the same question goes: it called a full meal "above the limit".
      if (enough || plate) out.splice(2);
      const barred = plate ? items.filter((x) => !open.includes(x)).map((x) => x.food.name) : [];
      if (barred.length) out.splice(2, 0, `Not counted: ${list(barred)}, because your food settings exclude ${barred.length > 1 ? 'them' : 'it'}.`);
      if (plate?.sides.length) out.splice(2, 0, `Not counted: ${list(plate.sides)}, because I have no checked figure for ${plate.sides.length > 1 ? 'them' : 'it'}, so the real total is a little higher.`);
      if (/ g (?:is left|short)|That reaches/.test(out[1])) for (let i = out.length - 1; i > 1; i--) out[i] = out[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((x) => !/\b(?:above|below|under|over|exceed\w*|short|limit|enough|remaining|left)\b/i.test(plainText(x)) || /^\s*\|/.test(out[i])).join(' ');
    }
    used.push(...open.map((x) => x.food));
  }
  else if (asks && cutText && BURN.test(limits.message)) out.unshift('I have no checked figure for how much energy that burns, so I have not given one.', '');
  out.splice(0, out.length, ...withoutEmptyHeadings(reply.split('\n'), out));
  // Figures the words lost, said by code: foods from the food data, their targets, their diary, their planned meals.
  const says = (re: RegExp) => re.test(cutText) || re.test(plainText(l.message));
  const lines2: string[] = [];
  const talk0 = !/[a-z]{3}/i.test(out.join(' ')) || /\b(?:protein|k?cal(?:ories?)?|eat\w*|foods?|meals?|breakfast|lunch|dinner|snacks?|diet|macros?|logged|so far|had|ate|targets?|goals?)\b/i.test(l.message);
  // Questions the plan or the food data answers whole.
  const why = proteinWhy(l), ok = okForThem(l, facts), slotSwap = tables ? null : swapSlot(l, facts);
  const leftNow = tables ? null : leftToday(l), closeIt = leftNow !== null;
  const byCode = why ?? ok?.text ?? slotSwap?.text ?? (closeIt ? `About ${leftNow} g of protein is left today.${leftNow! > 60 ? ' That is a lot for one meal, so spread it over what is left of the day, and do not worry if you end below it once.' : ''}` : null);
  if (byCode) {
    out.splice(0, out.length, byCode);
    used.length = 0, missing.length = 0, cutFoods.length = 0, cutText = '', mealSaid = true;
    if (ok || slotSwap) used.push(...(ok ?? slotSwap)!.items.map((x) => x.food));
  }
  // "How did you work out my calories?": the plan's own steps, in place of the AI's version of them.
  const e = l.energy;
  let explained = false;
  if (e?.bmrKcal && e.maintenanceKcal && l.kcal && /\b(?:how|why|where)\b[^.?!]*\b(?:work(?:ed)? out|calculat\w*|decid\w*|set|come (?:up|from)|get|got|arriv\w*)\b[^.?!]*\b(?:k?cal(?:ories?)?|energy)\b|\b(?:k?cal(?:ories?)?|energy)\b[^.?!]*\b(?:work(?:ed)? out|calculated|decided|come from)\b/i.test(l.message)) {
    explained = true;
    const n = (x: number) => `${Math.round(x).toLocaleString('en-US')} kcal`;
    out.splice(0, out.length, `It takes three steps. At rest your body uses about ${n(e.bmrKcal)} a day, from your age, sex, height and weight. With your daily activity and training that is about ${n(e.maintenanceKcal)}, which would hold your weight. ${l.kcal < e.maintenanceKcal - 20 ? `Your goal is to lose fat, so your target sits below that: ${n(l.kcal)}.` : l.kcal > e.maintenanceKcal + 20 ? `Your goal is to gain, so your target sits above that: ${n(l.kcal)}.` : `Your target is ${n(l.kcal)}, to hold it there.`}${e.floor ? ' It is kept at a safe minimum.' : ''}`, '', 'It is an estimate. Weigh in a few times a week, and the trend shows whether it fits you.');
  }
  const talk = /\b(protein|k?cal(?:ories?)?|macros?|energy)\b/i.test(l.message) || cutText !== '';
  // Meals for the rest of a day they told me about: with what they ate, not beside it.
  const ate = /Together that is about ([\d,]+) kcal and (\d+) g of protein\. Your plan's target is \d+ g a day, so about \d+ g is left/.exec(l.last ?? ''), extra2 = ate && tables && !most.length ? /\b(?:This day has|Together (?:that is|these meals have)|This meal has) about ([\d,]+) kcal and (\d+) g/.exec(out.join('\n')) : null;
  if (ate && extra2 && l.kcal && l.proteinG) {
    const n = (x: string) => Number(x.replace(/,/g, '')), kcal = n(ate[1]) + n(extra2[1]), overBy = kcal - l.kcal;
    explained = true;
    lines2.push(`With what you have eaten today (${ate[1]} kcal and ${ate[2]} g), that makes about ${kcal.toLocaleString('en-US')} kcal and ${n(ate[2]) + n(extra2[2])} g of protein; your plan's targets are ${l.kcal.toLocaleString('en-US')} kcal and ${l.proteinG} g.${overBy > l.kcal * 0.05 ? ` All of it would be about ${overBy.toLocaleString('en-US')} kcal over, so pick what fits, the food with the most protein first.` : ''}`);
  }
  if (!tables && !most.length) {
    const shownText = plainText(`${out.join(' ')} ${l.message}`);
    // The foods it gave amounts of, or each at a usual serving when it gave none.
    // An amount past two large servings ("1200 g paneer") is no portion: it is not repeated beside the app's figures.
    // "Cooked dal (~7 g)" is its protein, no portion of 7 ml.
    const rest = cutFoods.filter((x) => x.amount <= 2 * x.food.max && (x.food.unit === 'pc' || x.amount >= x.food.portion / 5) || itemsOf(plainText(l.message)).some((i) => x.food.re.test(i))).filter((x) => x.said || !cutFoods.some((c) => c.said)).filter((x) => !open.some((o) => o.food.name === x.food.name) && !said0.includes(x.food))
      // Figures for a food nobody sees, in an answer to something else, help no one.
      .filter((x) => talk0 && !open.length && !said0.length || x.food.re.test(shownText)).slice(0, 6);
    const meal = open.length || most.length || lastSum || mealSaid ? null : oneMeal(out, l, facts);
    if (meal) {
      lines2.push(meal.text);
      used.push(...meal.items.map((x) => x.food));
    } else if (rest.length && !mealSaid) {
      lines2.push(`From the app's food data: ${rest.map((x) => `${label(x)}, ${tidy(value(facts, x, 'kcal'))} kcal and ${tidy(value(facts, x, 'protein_g'))} g of protein`).join('; ')}.`);
      used.push(...rest.map((x) => x.food));
    }
  }
  // "I can't hit my protein, what do I do?" without a whole day or three protein foods in the answer: the foods that fit them, per serving.
  if (!coached && !out.some((x) => x.includes('This day has about')) && new Set(used.filter((f) => f.fit === 'protein').map((f) => f.name)).size < 3 && l.person && !l.person.kidney && (gapAsk(l.message) && !why || l.foodOnly || closeIt || oneOf && / g short\.$/m.test(out[1] ?? ''))) {
    const best = addable(oneOf ? open : [], facts, l.person).map((food) => ({ food, amount: food.portion, prep: '' })).filter((i) => i.food.code !== SOYA || (l.soyaCap ?? 0) >= i.amount).sort((a, b) => value(facts, b, 'protein_g') - value(facts, a, 'protein_g')).slice(0, oneOf ? 4 : 10);
    // A vegan with a kettle and no soya had one food on the list: nuts need no stove either, and the rest has to come cooked.
    const few = best.length < 3 && !oneOf;
    if (few) best.push(...['peanuts', 'almonds', 'walnuts'].map((n) => FOODS.find((f) => f.name === n)!).filter((f) => known(facts, f) && !restrictedMentions(f.name, l.person!.terms).length && !turnedDown(l.message, f) && !refusals(l.person!.said).some((r) => f.re.test(r))).map((food) => ({ food, amount: food.portion, prep: '' })));
    // Only foods they eat are named: "eggs" told to a vegetarian made the check on their settings drop the whole answer.
    const eats = ['dal', 'curd', 'paneer', 'eggs'].filter((n) => !restrictedMentions(n, l.person!.terms).length), served = eats.filter((n) => n !== 'dal');
    if (l.person.kitchen?.mess.length && eats.length) lines2.push(`At the mess, take ${[eats.includes('dal') && 'a second serving of dal', served.length && `the ${served.length > 1 ? `${served.slice(0, -1).join(', ')} or ${served.at(-1)}` : served[0]} whenever they serve it`].filter(Boolean).join(', and ')}. What you can keep in your room is in the list below.`);
    else if (few && l.person.kitchen && !restrictedMentions('dal', l.person.terms).length) lines2.push('For your main meals, get cooked dal, rajma or chana from the mess, a tiffin or a shop. Your room cannot make those.');
    if (best.length) lines2.push(`**Protein foods that fit you, per serving:**\n${best.map((i) => `- ${spoken(i)}: ${tidy(value(facts, i, 'protein_g'))} g of protein, ${tidy(value(facts, i, 'kcal'))} kcal`).join('\n')}`, oneOf ? 'Add one of them to this meal, or have it as a snack later: the day counts, not one plate.' : `Add one as a snack, or have it in place of some ${restrictedMentions('roti', l.person.terms).length ? 'rice' : 'rice or roti'}, and put one in every main meal.`, ...(l.person.askPowder ? powderLine(l.person) : []));
    used.push(...best.map((i) => i.food));
  }
  // Someone short of protein hears what food can reach, from the plan's own note, never that food covers it all.
  if (!coached && l.reachNote && l.person && !l.person.kidney && !out.some((x) => x.includes('This day has about')) && (gapAsk(l.message) || l.foodOnly) || claimed !== reply && !open.length && /\bprotein|target|food only|diet|plan\b/i.test(l.message)) lines2.push(l.reachNote!);
  const body = out.join(' ');
  if (!explained && cutText && l.proteinG && l.kcal && (/\b(how (?:much|many)|what)\b[^.?!]*\b(protein|k?cal(?:ories)?)\b[^.?!]*\b(should|need|targets?|goals?|aim|a day|per day|daily)\b|\b(should|need|targets?|goals?|aim)\b[^.?!]*\b(protein|k?cal(?:ories)?)\b/i.test(l.message) || talk0 && /\b(your|daily) (?:\w+ )?(?:targets?|goals?)\b/i.test(cutText)) && !numbers(body).some((n) => near(n, l.proteinG!)))
    lines2.push(`Your plan's targets are ${l.kcal.toLocaleString('en-US')} kcal and ${l.proteinG} g of protein a day.`);
  if (talk && talk0 && own.diary && says(/\b(logged|so far|remaining|left (?:to|for|today)|is left|have left|(?:i|you)(?:['’]ve| have)? (?:had|eaten|ate|eat) (?:today|yesterday|this week)|have i (?:had|eaten)|did i (?:eat|have)|average[ds]?)\b/i)) {
    const total = (d: { kcal: number; proteinG: number }) => `${Math.round(d.kcal).toLocaleString('en-US')} kcal and ${Math.round(d.proteinG)} g of protein`;
    const now = own.diary.find((d) => d.day === own.today), day = own.diary.filter((d) => d.day < own.today).pop();
    if (now) lines2.push(`Logged today: ${total(now)}.${l.proteinG && now.proteinG < l.proteinG ? ` ${Math.round(l.proteinG - now.proteinG)} g of protein is left to your target.` : ''}`);
    else if (!/\bno food logged\b/.test(reply)) lines2.push('Nothing is logged in your food diary today.');
    if (day && (!now || says(/\byesterday\b/i))) lines2.push(`Last logged day before that (${day.day}): ${total(day)}.`);
    if (own.diary.length > 1 && says(/\b(average[ds]?|week)\b/i)) lines2.push(`Average over the ${own.diary.length} days you logged in the last week: ${total({ kcal: own.diary.reduce((n, d) => n + d.kcal, 0) / own.diary.length, proteinG: own.diary.reduce((n, d) => n + d.proteinG, 0) / own.diary.length })}.`);
  }
  if (planned && !tables && cutText && planned.slice(2).some((p) => mealName(cellsOf(p)[0]) !== 'total' && cutText.toLowerCase().includes(mealName(cellsOf(p)[0])) && !cutFoods.length)) lines2.push([...planned, '', DIET_TAB].join('\n'));
  if (lines2.length) out.push('', lines2.join('\n\n'));
  const extra = over && !/\blimit\b/i.test(out.join(' ')) ? `\n\nYour plan's limit for dry soya chunks is ${limits.soyaCap} g a day, so ${theirSoya} g is over it.` : '';
  used.push(...recipeSum(out, l, facts));
  const sources = sourcesOf(used, facts);
  // Marks whose other half went with a sentence: "(per:**", "…pressure cooker.**".
  const whole = (x: string) => { const y = x.replace(/, total(?=[,)])/g, '').replace(/\s*\((?:per|about|approx\.?):?(?=\**\s*$)/, ':'); return /^\s*\|/.test(y) || (y.match(/\*\*/g) ?? []).length % 2 === 0 ? y : /\*\*\s*$/.test(y) ? y.replace(/\*\*\s*$/, '') : y.replace('**', ''); };
  // A numbered list that lost its first steps starts at 1 again; one step left is no list.
  const flat = out.flatMap((x) => x.split('\n')).map(whole), step = /^(\d+)([.)]\s)/;
  const was = new Set(reply.split('\n').map((x) => step.exec(x)?.[1]).filter(Boolean)).size;
  for (let i = 0; i < flat.length; i++) {
    if (!step.test(flat[i])) continue;
    let end = i;
    const at = [i];
    while (++end < flat.length && (!flat[end].trim() || /^\s+\S/.test(flat[end]) || step.test(flat[end]))) if (step.test(flat[end])) at.push(end);
    const nos = at.map((k) => Number(step.exec(flat[k])![1])), gap = nos.some((x, n) => n > 0 && x > nos[n - 1] + 1); // 1, 3, 4: step 2 went
    if (was > 1 && (nos[0] > 1 && !flat.slice(0, i).some((x) => step.test(x)) || gap && nos[0] === 1)) at.forEach((k, n) => (flat[k] = flat[k].replace(step, at.length > 1 ? `${n + 1}$2` : '- ')));
    i = end - 1;
  }
  const text = withoutBareColumns(flat).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // With a table, a food that went with its sentence is not named again, unless they asked about it.
  const shown = plainText(`${text} ${l.message}`).toLowerCase();
  // Nor a food the table has counted under another word ("toast" is its bread), nor one a note has named already.
  const counted = (m: string) => !UNCHECKED.test(m) && used.some((f) => f.re.test(m) && !f.not?.test(m) || /^(?:\w+ of )?(?:whole[- ]?wheat )?(?:bread|toast)s?$/i.test(m) && /\bbread\b/.test(f.name)), noted = [...text.matchAll(/no checked figures for[^.\n]*/gi)].join(' ').toLowerCase();
  const unsaid = [...new Set(missing)].filter((m) => !(tables && counted(m)) && !noted.includes(m.toLowerCase()) && !(l.person?.powder === 'no' && POWDER.test(m)) && (!/Not counted/.test(text) || !text.includes(m)) && (!tables || shown.includes(m.toLowerCase())));
  // Every sentence was a figure nobody could check: say so, never an empty reply.
  const none = text || unsaid.length || askedSource ? '' : NO_FIGURES + (BURN.test(`${l.message} ${cutText}`) ? '' : ' Tell me the foods and amounts, and I will work them out.');
  return (text + none + extra + (unsaid.length ? `\n\nI have no checked figures for ${list(unsaid)}, so I have not given any.` : '') +
    (sources.length ? `\n\n*Food figures are from the app's food data: ${sources.join('; ')}.*`
      : askedSource ? "\n\n*Food figures in the app come from USDA FoodData Central and the Indian Food Composition Tables 2017 (ICMR-National Institute of Nutrition).*" : '')).trim();
}
