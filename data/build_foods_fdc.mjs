// USDA FoodData Central (CC0) rows for the foods in data/fdc/staples_map.csv, and vitamins A and B12 for every USDA food and
// home recipe already in the table. Same rules as build_foods_fdc.py: carbohydrate is by difference minus fibre, a missing
// value stays null, a close match carries a disclosure, and nothing is guessed. `omit` leaves out a value that does not fit
// the Indian food (the salt of a salted cheese). Run: node data/build_foods_fdc.mjs <SR Legacy csv folder>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), MIGRATIONS = path.join(HERE, '../supabase/migrations');
const OUT = '20261227100000_foods_fdc_staples.sql';
const MACROS = { protein_g: 1003, fat_g: 1004, carb_g: 1005, fiber_g: 1079 };
const MICROS = { calcium_mg: 1087, iron_mg: 1089, zinc_mg: 1095, sodium_mg: 1093, potassium_mg: 1092, magnesium_mg: 1090, vitamin_c_mg: 1162, folate_ug: 1177, vitamin_a_ug: 1106, vitamin_b12_ug: 1178 };

export function parseCsv(text) {
  const rows = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { rows.at(-1).push(cell); cell = ''; if (c === '\n') rows.push([]); } else if (c !== '\r') cell += c;
  }
  if (cell || rows.at(-1).length) rows.at(-1).push(cell);
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const sql = (x) => (x == null ? 'null' : typeof x === 'number' ? String(Math.round(x * 100) / 100) : typeof x === 'boolean' ? String(x) : `'${String(x).replaceAll("'", "''")}'`);

/** One food's row per 100 g, from its map line and USDA values. */
export function foodRow(m, id, v) {
  if (!['exact', 'close'].includes(m.match)) throw new Error(`${m.planner_code}: unknown match ${m.match}`);
  if (m.match === 'close' && !m.disclosure.trim()) throw new Error(`${m.planner_code}: a close match needs a disclosure`);
  const r = { code: `FDC${id}`, name: m.levlofit_name, tags: m.tags.split(';').filter(Boolean), planner: m.use === 'planner', ref: id, note: m.disclosure.trim() || null, kcal: Math.round(v[1008]) };
  for (const [k, n] of Object.entries({ ...MACROS, ...MICROS })) r[k] = m.omit.split(';').includes(k) ? null : v[n] ?? null;
  r.carb_g = r.carb_g == null || r.fiber_g == null ? null : Math.max(0, r.carb_g - r.fiber_g);
  for (const k of ['kcal', ...Object.keys(MACROS)]) if (r[k] == null || Number.isNaN(r[k])) throw new Error(`${m.planner_code} ${m.levlofit_name}: no ${k}`);
  return r;
}

function main(folder) {
  const read = (f) => fs.readFileSync(path.join(folder, f), 'utf8'), byName = new Map(), values = new Map();
  for (const r of parseCsv(read('food.csv'))) if (r.data_type === 'sr_legacy_food') byName.set(r.description, [...(byName.get(r.description) ?? []), r.fdc_id]);
  const wanted = new Set(Object.values({ ...MACROS, ...MICROS }).concat(1008).map(String));
  for (const line of read('food_nutrient.csv').split('\n')) {
    const [, food, nutrient, amount] = line.split(',').map((x) => x.replaceAll('"', ''));
    if (wanted.has(nutrient) && amount !== '' && amount !== undefined) values.set(food, { ...values.get(food), [nutrient]: Number(amount) });
  }
  const idOf = (name) => { const ids = byName.get(name) ?? []; if (ids.length !== 1) throw new Error(`${ids.length} SR Legacy records named ${name}`); return ids[0]; };
  const map = (f) => parseCsv(fs.readFileSync(path.join(HERE, 'fdc', f), 'utf8'));
  const rows = map('staples_map.csv').map((m) => { const id = idOf(m.fdc_description); return foodRow(m, id, values.get(id)); });

  const vitamins = new Map(); // food code -> [vitamin A, vitamin B12]
  const before = fs.readdirSync(MIGRATIONS).filter((f) => f < OUT).map((f) => fs.readFileSync(path.join(MIGRATIONS, f), 'utf8')).join('\n');
  for (const [, code, ref] of before.matchAll(/^\('(FDC\d+)'.*'usda_fdc', '(\d+)'/gm)) {
    const v = values.get(ref);
    if (v && (v[1106] != null || v[1178] != null)) vitamins.set(code, [v[1106], v[1178]]);
  }
  const parts = map('home_recipe_ingredients.csv');
  for (const d of map('home_recipes.csv')) {
    // As in build_home_recipes.py: the sum over the ingredients, per 100 g of the cooked dish; a value any real part (over 5%) lacks stays null.
    const items = parts.filter((p) => p.planner_code === d.planner_code), total = items.reduce((s, p) => s + Number(p.grams), 0);
    vitamins.set(d.code, [1106, 1178].map((n) => {
      let sum = 0;
      for (const p of items) {
        const x = values.get(idOf(p.fdc_description))?.[n];
        if (x == null && Number(p.grams) / total > 0.05) return null;
        sum += ((x ?? 0) * Number(p.grams)) / Number(d.yield_g);
      }
      return sum;
    }));
  }

  const cols = ['kcal', ...Object.keys(MACROS)], micros = Object.keys(MICROS);
  const out = `-- Generated by data/build_foods_fdc.mjs from USDA FoodData Central (CC0 1.0). Do not edit.
-- Source: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. fdc.nal.usda.gov
-- Everyday Indian foods the meal planner lacked in a release (urad for idli and dosa, paneer, rohu, lobia, more vegetables,
-- fruit and seeds), foods for the diary, and vitamins A (as RAE) and B12 per 100 g. null = no value in the source, never 0.
alter table public.foods
  add column if not exists vitamin_a_ug numeric(9,2) check (vitamin_a_ug is null or vitamin_a_ug >= 0),
  add column if not exists vitamin_b12_ug numeric(9,2) check (vitamin_b12_ug is null or vitamin_b12_ug >= 0);
insert into public.foods (code, name, food_group, tags, ${cols.join(', ')}, suggestible, kcal_estimated, source, source_ref, ${micros.join(', ')}, source_note) values
${rows.map((r) => `(${[sql(r.code), sql(r.name), "'USDA FoodData Central'", `array[${r.tags.map(sql).join(',')}]::text[]`, ...cols.map((k) => sql(r[k])), sql(r.planner), 'false', "'usda_fdc'", sql(r.ref), ...micros.map((k) => sql(r[k])), sql(r.note)].join(', ')})`).join(',\n')}
on conflict (code) do nothing;
update public.foods f set vitamin_a_ug = v.a, vitamin_b12_ug = v.b12 from (values
${[...vitamins].sort().map(([c, [a, b]], i) => `(${sql(c)}, ${sql(a)}${i ? '' : '::numeric'}, ${sql(b)}${i ? '' : '::numeric'})`).join(',\n')}
) as v(code, a, b12) where f.code = v.code and f.source in ('usda_fdc', 'levlofit_recipe');
`;
  fs.writeFileSync(path.join(MIGRATIONS, OUT), out);
  console.log(`${rows.length} foods, ${vitamins.size} vitamin rows written to ${OUT}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv[2]);
