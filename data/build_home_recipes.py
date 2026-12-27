"""Build Levlofit's home-recipe values for the 16 Indian dishes (owner request 2026-12-22).

Run on a computer that holds the USDA SR Legacy CSV release (CC0 1.0), unzipped OUTSIDE the repository:
    python -I data/build_home_recipes.py <unzipped SR Legacy csv folder>
Writes supabase/migrations/20261222700000_foods_home_recipes.sql. Nothing is downloaded here.

Why: the 16 dishes first came from USDA's FNDDS survey recipes (American versions: shop roti with 9 g fat, curries low
in protein). INDB was checked and left out again on 2026-12-22: its data has no licence, most of its values are
IFCT 2017 (which Levlofit hides; ICMR-NIN reserves all rights) and it does not correct for cooking (fried snacks come
out near 600 kcal per 100 g). So each dish is a Levlofit home recipe (data/fdc/home_recipes.csv, ingredients in
data/fdc/home_recipe_ingredients.csv) summed from SR Legacy ingredient values: source 'levlofit_recipe', which
food_sources already allows ("ingredient-level sums of allowed sources").

Rules:
- Every ingredient description must exist exactly once in SR Legacy, or the build stops and prints the nearest names.
- No beef, pork, lard, bacon, ham or gelatin: an ingredient whose name has one of these stops the build.
- Per 100 g of the cooked dish = sum of (ingredient grams x value per 100 g / 100), divided by yield_g, times 100.
  yield_g is the cooked weight of the batch: water added and steam lost are counted only through it. Frying oil
  counts only the grams the food takes up, as written in the recipe. Spices under a few grams are left out.
- Energy is SR Legacy nutrient 1008. carb_g is available carbohydrate (carbohydrate by difference 1005 minus fibre
  1079), as in the other food rows; an ingredient with no fibre value counts as fibre 0 only when its carbohydrate is
  0.5 g or less (oil, salt, meat, fish), otherwise the build stops.
- A macronutrient missing for any ingredient stops the build. A micronutrient missing for an ingredient that is under
  5% of the raw ingredient weight counts as 0 (salt, oil); missing for a bigger one leaves that value null.
- The rows keep their codes (FDC2707427 and so on), so food_log and recipe_items still link. The migration upserts by
  code and can be run again. Diary only (suggestible false), as before.
"""
import csv
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_foods_fdc import MACROS, MICROS, sql_value  # noqa: E402

ROOT = HERE.parent
DISHES = HERE / "fdc/home_recipes.csv"
INGREDIENTS = HERE / "fdc/home_recipe_ingredients.csv"
OUT = ROOT / "supabase/migrations/20261222700000_foods_home_recipes.sql"
BANNED = re.compile(r"\b(beef|pork|lard|bacon|ham|gelatin|veal)\b", re.I)
SMALL_SHARE = 0.05


def read_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def read_sr(folder):
    """description -> list of (fdc_id) for SR Legacy foods, and fdc_id -> {nutrient_id: amount}."""
    folder = Path(folder)
    by_desc, values = {}, {}
    with open(folder / "food.csv", encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["data_type"] == "sr_legacy_food":
                by_desc.setdefault(r["description"], []).append(r["fdc_id"])
    wanted = {i for ids in by_desc.values() for i in ids}
    with open(folder / "food_nutrient.csv", encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            if r["fdc_id"] in wanted and r["amount"] not in ("", None):
                values.setdefault(r["fdc_id"], {})[int(r["nutrient_id"])] = float(r["amount"])
    return by_desc, values


def nearest(desc, by_desc, n=5):
    words = [w for w in desc.lower().replace(",", " ").split() if len(w) > 3]
    scored = sorted(by_desc, key=lambda d: -sum(w in d.lower() for w in words))
    return scored[:n]


def build(dishes, ingredients, by_desc, values):
    rows = []
    for d in dishes:
        items = [i for i in ingredients if i["planner_code"] == d["planner_code"]]
        if not items:
            raise SystemExit(f"{d['planner_code']}: no ingredients")
        raw_total = sum(float(i["grams"]) for i in items)
        yield_g = float(d["yield_g"])
        sums = {k: 0.0 for k in ["kcal", *MACROS, *MICROS]}
        nulls, refs = set(), []
        for i in items:
            desc, grams = i["fdc_description"], float(i["grams"])
            if BANNED.search(desc):
                raise SystemExit(f"{d['planner_code']}: {desc!r} is not allowed (no beef, pork or gelatin)")
            ids = by_desc.get(desc, [])
            if len(ids) != 1:
                raise SystemExit(f"{d['planner_code']}: {len(ids)} SR Legacy records named {desc!r} (need exactly 1). "
                                 f"Nearest names: {nearest(desc, by_desc)}")
            fid = ids[0]
            refs.append(fid)
            v = values.get(fid, {})
            if 1008 not in v:
                raise SystemExit(f"{d['planner_code']}: FDC {fid} ({desc!r}) has no energy value")
            for k, n in MACROS.items():
                if k == "carb_g" or (k == "fiber_g" and n not in v):
                    continue
                if n not in v:
                    raise SystemExit(f"{d['planner_code']}: FDC {fid} ({desc!r}) has no {k}")
            carb_diff = v.get(1005, 0.0)
            fibre = v.get(1079)
            if fibre is None:
                if carb_diff > 0.5:
                    raise SystemExit(f"{d['planner_code']}: FDC {fid} ({desc!r}) has carbohydrate but no fibre value")
                fibre = 0.0
            per = {"kcal": v[1008], "protein_g": v[1003], "fat_g": v[1004], "carb_g": max(0.0, carb_diff - fibre),
                   "fiber_g": fibre}
            for k, n in MICROS.items():
                if n in v:
                    per[k] = v[n]
                elif grams / raw_total < SMALL_SHARE:
                    per[k] = 0.0
                else:
                    nulls.add(k)
            for k, x in per.items():
                sums[k] += grams * x / 100
        row = {k: (None if k in nulls else sums[k] * 100 / yield_g) for k in sums}
        row["kcal"] = round(row["kcal"])
        for k, x in row.items():
            if x is not None and x < 0:
                raise SystemExit(f"{d['planner_code']}: negative {k}")
        recipe = "; ".join(f"{i['fdc_description']} {i['grams']} g" for i in items)
        row.update(code=d["code"], planner_code=d["planner_code"], name=d["name"],
                   tags=[t for t in d["tags"].split(";") if t],
                   source_ref="home recipe " + d["planner_code"] + ": FDC " + ",".join(refs),
                   note=f"{d['note']} Serving: {d['serving']}. Per 100 g of the cooked dish ({yield_g:g} g from: {recipe}).")
        rows.append(row)
    return rows


def to_sql(rows):
    cols = ["code", "name", "food_group", "tags", "kcal", "protein_g", "fat_g", "carb_g", "fiber_g", "suggestible",
            "kcal_estimated", "source", "source_ref", *MICROS, "source_note"]
    vals = []
    for r in rows:
        tags = "array[" + ",".join(sql_value(t) for t in r["tags"]) + "]::text[]"
        vals.append("(" + ", ".join([sql_value(r["code"]), sql_value(r["name"]), "'Levlofit home recipes'", tags,
                                      sql_value(r["kcal"]), *(sql_value(r[k]) for k in MACROS), "false", "false",
                                      "'levlofit_recipe'", sql_value(r["source_ref"]),
                                      *(sql_value(r[k]) for k in MICROS), sql_value(r["note"])]) + ")")
    update = ", ".join(f"{c} = excluded.{c}" for c in cols if c != "code")
    return "\n".join([
        "-- Generated by data/build_home_recipes.py: Levlofit home recipes for 16 Indian dishes, summed from USDA",
        "-- FoodData Central SR Legacy ingredient values (CC0 1.0). Do not edit; change data/fdc/home_recipes.csv and",
        "-- data/fdc/home_recipe_ingredients.csv and build again. Recipes are in each row's source_note.",
        "-- Upsert by code: the codes stay, so food_log and recipe_items keep linking; running it again changes nothing.",
        "-- No beef, pork or gelatin (the builder stops on them).",
        "alter table public.foods add column if not exists source_note text;",
        f"insert into public.foods ({', '.join(cols)}) values",
        ",\n".join(vals),
        f"on conflict (code) do update set {update};",
        "",
    ])


def main(argv):
    if len(argv) != 2:
        raise SystemExit(__doc__)
    rows = build(read_csv(DISHES), read_csv(INGREDIENTS), *read_sr(argv[1]))
    OUT.write_text(to_sql(rows), encoding="utf-8")
    for r in rows:
        print(f"{r['planner_code']} {r['name']}: {r['kcal']} kcal, protein {r['protein_g']:.1f} g, fat {r['fat_g']:.1f} g, "
              f"carb {r['carb_g']:.1f} g per 100 g")
    print(f"{len(rows)} dishes written to {OUT.name}")


if __name__ == "__main__":
    main(sys.argv)
