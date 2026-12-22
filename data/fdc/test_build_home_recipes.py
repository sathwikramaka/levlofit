"""Run: python -I data/fdc/test_build_home_recipes.py  (synthetic SR Legacy rows only; no real data needed)

The FIXTURE values are rounded SR Legacy figures typed in for these tests, not the real release: the real values come
only from the laptop build. They show the recipes give sensible numbers before anything is built."""
import csv
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import build_home_recipes as h  # noqa: E402

# description: (kcal 1008, protein 1003, fat 1004, carb by difference 1005, fibre 1079 or None, sodium 1093)
FIXTURE = {
    "Pigeon peas (red gram), mature seeds, raw": (343, 21.7, 1.49, 62.78, 15.0, 17),
    "Tomatoes, red, ripe, raw, year round average": (18, 0.88, 0.2, 3.89, 1.2, 5),
    "Onions, raw": (40, 1.1, 0.1, 9.34, 1.7, 4),
    "Oil, sunflower, linoleic, (approx. 65%)": (884, 0, 100, 0, None, 0),
    "Oil, mustard": (884, 0, 100, 0, None, 0),
    "Salt, table": (0, 0, 0, 0, 0, 38758),
    "Wheat flour, whole-grain (Includes foods for USDA's Food Distribution Program)": (340, 13.21, 2.5, 71.97, 10.7, 2),
    "Wheat flour, white, all-purpose, unenriched": (364, 10.33, 0.98, 76.31, 2.7, 2),
    "Yogurt, plain, whole milk": (61, 3.47, 3.25, 4.66, 0, 46),
    "Butter oil, anhydrous": (876, 0.28, 99.48, 0, None, 2),
    "Rice, white, long-grain, regular, raw, unenriched": (365, 7.13, 0.66, 79.95, 1.3, 5),
    "Mungo beans, mature seeds, raw": (341, 25.21, 1.64, 58.99, 18.3, 38),
    "Potatoes, boiled, cooked without skin, flesh, without salt": (86, 1.71, 0.1, 20.01, 2.0, 5),
    "Semolina, unenriched": (360, 12.68, 1.05, 72.83, 3.9, 1),
    "Carrots, raw": (41, 0.93, 0.24, 9.58, 2.8, 69),
    "Peas, green, raw": (81, 5.42, 0.4, 14.45, 5.1, 5),
    "Cauliflower, raw": (25, 1.92, 0.28, 4.97, 2.0, 30),
    "Chicken, broilers or fryers, meat only, raw": (119, 21.39, 3.08, 0, None, 77),
    "Fish, carp, raw": (127, 17.83, 5.6, 0, None, 49),
    "Chickpea flour (besan)": (387, 22.39, 6.69, 57.82, 10.8, 64),
}
CODES = {"FDC2706437", "FDC2706460", "FDC2706538", "FDC2707427", "FDC2707431", "FDC2707613", "FDC2707713", "FDC2707715",
         "FDC2708346", "FDC2708347", "FDC2708730", "FDC2708985", "FDC2709128", "FDC2709129", "FDC2710066", "FDC2710067"}


def release(folder, fixture=FIXTURE, extra=()):
    with open(folder / "food.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["fdc_id", "data_type", "description"])
        for i, d in enumerate(fixture):
            w.writerow([1000 + i, "sr_legacy_food", d])
        for row in extra:
            w.writerow(row)
    with open(folder / "food_nutrient.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "fdc_id", "nutrient_id", "amount"])
        n = 0
        for i, vals in enumerate(fixture.values()):
            for nid, x in zip((1008, 1003, 1004, 1005, 1079, 1093), vals):
                if x is not None:
                    w.writerow([n, 1000 + i, nid, x])
                    n += 1


def built(dishes=None, ingredients=None, **kw):
    with tempfile.TemporaryDirectory() as d:
        release(Path(d), **kw)
        return h.build(dishes or h.read_csv(h.DISHES), ingredients or h.read_csv(h.INGREDIENTS), *h.read_sr(d))


class Recipes(unittest.TestCase):
    def test_the_16_dishes_keep_their_codes(self):
        dishes = h.read_csv(h.DISHES)
        self.assertEqual({d["code"] for d in dishes}, CODES)
        self.assertEqual(len(dishes), 16)
        ing = h.read_csv(h.INGREDIENTS)
        for d in dishes:
            self.assertTrue([i for i in ing if i["planner_code"] == d["planner_code"]], d["name"])
            self.assertGreater(float(d["yield_g"]), 0)
        self.assertEqual({i["planner_code"] for i in ing}, {d["planner_code"] for d in dishes})
        for i in ing:
            self.assertIsNone(h.BANNED.search(i["fdc_description"]), i)
            self.assertIn(i["fdc_description"], FIXTURE, "every ingredient has a fixture row")

    def test_values_are_home_cooking_not_restaurant(self):
        rows = {r["planner_code"]: r for r in built()}
        def check(code, kcal, protein=None, fat=None):
            r = rows[code]
            self.assertTrue(kcal[0] <= r["kcal"] <= kcal[1], f"{r['name']} {r['kcal']} kcal")
            if protein:
                self.assertTrue(protein[0] <= r["protein_g"] <= protein[1], f"{r['name']} protein {r['protein_g']}")
            if fat:
                self.assertTrue(fat[0] <= r["fat_g"] <= fat[1], f"{r['name']} fat {r['fat_g']}")
        check("C020", (55, 85), protein=(3, 5))            # dal
        check("C021", (240, 300), fat=(1.5, 2.5))          # roti: no 9 g fat
        check("C022", (330, 360), fat=(11, 13))            # paratha
        check("C024", (130, 150), fat=(0, 1))              # idli
        check("C030", (100, 140), protein=(12, 16))        # chicken curry: real protein
        check("C031", (95, 130), protein=(10, 14))         # fish curry
        check("C034", (250, 330), fat=(14, 20))            # samosa, not 577 kcal
        check("C035", (240, 300), fat=(12, 16))            # pakora
        for r in rows.values():
            self.assertIsNotNone(r["sodium_mg"], r["name"])
            self.assertTrue(0 < r["sodium_mg"] < 1100, f"{r['name']} sodium {r['sodium_mg']}")
            self.assertAlmostEqual(r["kcal"], round(r["kcal"]))

    def test_sums_per_100_g_of_the_cooked_dish(self):
        dish = [{"planner_code": "T1", "code": "FDCX", "name": "Test", "tags": "gluten;wheat", "yield_g": "200",
                 "serving": "1", "note": "Test."}]
        ing = [{"planner_code": "T1", "fdc_description": "Wheat flour, white, all-purpose, unenriched", "grams": "100"},
               {"planner_code": "T1", "fdc_description": "Oil, sunflower, linoleic, (approx. 65%)", "grams": "4"}]
        r = built(dish, ing)[0]
        self.assertEqual(r["kcal"], round((364 + 884 * 0.04) / 2))
        self.assertAlmostEqual(r["fat_g"], (0.98 + 4) / 2)
        self.assertAlmostEqual(r["carb_g"], (76.31 - 2.7) / 2, msg="available carbohydrate; oil without fibre counts 0")
        self.assertEqual(r["tags"], ["gluten", "wheat"])
        self.assertIsNone(r["calcium_mg"], "flour is most of the dish and has no calcium value in the fixture")
        self.assertIn("FDC 1007", r["source_ref"])
        self.assertIn("(200 g from:", r["note"])

    def test_stops_on_a_missing_or_banned_ingredient(self):
        dish = [{"planner_code": "T1", "code": "FDCX", "name": "Test", "tags": "", "yield_g": "100", "serving": "1", "note": "."}]
        with self.assertRaises(SystemExit) as e:
            built(dish, [{"planner_code": "T1", "fdc_description": "Onion, raw", "grams": "10"}])
        self.assertIn("Onions, raw", str(e.exception), "names the nearest record")
        with self.assertRaises(SystemExit):
            built(dish, [{"planner_code": "T1", "fdc_description": "Pork, fresh, loin, raw", "grams": "10"}],
                  extra=[(9, "sr_legacy_food", "Pork, fresh, loin, raw")])
        with self.assertRaises(SystemExit):
            built(dish, [{"planner_code": "T1", "fdc_description": "Onions, raw", "grams": "10"}],
                  extra=[(9, "sr_legacy_food", "Onions, raw")])  # two records with one name

    def test_sql_upserts_by_code_as_levlofit_recipe(self):
        sql = h.to_sql(built())
        self.assertIn("on conflict (code) do update set", sql)
        self.assertIn("source = excluded.source", sql)
        self.assertEqual(sql.count("'levlofit_recipe'"), 16)
        self.assertEqual(sql.count("'Levlofit home recipes'"), 16)
        data = "\n".join(l for l in sql.splitlines() if not l.startswith("--"))
        self.assertNotRegex(data.lower(), r"\b(beef|pork|gelatin)\b")
        for c in CODES:
            self.assertIn(f"'{c}'", sql)


if __name__ == "__main__":
    unittest.main()
