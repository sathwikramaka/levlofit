"""Run: python -I data/fdc/test_build_foods_fdc.py  (synthetic FDC rows only; no real data needed)"""
import csv
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import build_foods_fdc as b  # noqa: E402


def release(folder, foods, nutrients):
    with open(folder / "food.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["fdc_id", "data_type", "description"])
        w.writerows(foods)
    with open(folder / "food_nutrient.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "fdc_id", "nutrient_id", "amount"])
        w.writerows([(i, *n) for i, n in enumerate(nutrients)])


MAP = [
    {"planner_code": "B013", "levlofit_name": "Masoor dal", "tags": "", "fdc_description": "Lentils, pink or red, raw", "match": "exact", "disclosure": ""},
    {"planner_code": "B021", "levlofit_name": "Toor", "tags": "", "fdc_description": "Pigeon peas", "match": "close", "disclosure": "Whole, not split."},
    {"planner_code": "L003", "levlofit_name": "Paneer", "tags": "dairy", "fdc_description": "", "match": "none", "disclosure": "No record."},
]


class Build(unittest.TestCase):
    def run_build(self, foods, nutrients, mapping=MAP):
        with tempfile.TemporaryDirectory() as d:
            release(Path(d), foods, nutrients)
            return b.build(mapping, *b.read_release([d]))

    def test_values_provenance_and_exclusions(self):
        rows, missing = self.run_build(
            [(1, "sr_legacy_food", "Lentils, pink or red, raw"), (2, "foundation_food", "Pigeon peas"), (3, "branded_food", "Lentils, pink or red, raw")],
            [(1, 1008, 358), (1, 1003, 23.9), (1, 1004, 2.17), (1, 1005, 63.1), (1, 1089, 7.39),
             (2, 2047, 343), (2, 1003, 21.7), (2, 1004, 1.49), (2, 1005, 62.8)])
        self.assertEqual(missing, ["L003"], "a 'none' row is reported, never filled")
        lentil, toor = rows
        self.assertEqual((lentil["code"], lentil["kcal"], lentil["iron_mg"], lentil["fiber_g"], lentil["carb_g"]), ("FDC1", 358, 7.39, None, None),
                         "no fibre value: available carbohydrate unknown, not the by-difference total")
        self.assertIsNone(lentil["note"])
        self.assertEqual((toor["kcal"], toor["kcal_estimated"], toor["note"]), (343, False, "Whole, not split."))
        sql = b.to_sql(rows, missing)
        self.assertIn("'usda_fdc'", sql)
        self.assertIn("Planner foods without a licensed record (left out, never filled): L003", sql)
        self.assertNotIn("branded", sql, "branded records are never used")

    def test_carbohydrate_is_available_carbohydrate(self):
        rows, _ = self.run_build([(1, "sr_legacy_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Pigeon peas")],
                                 [(1, 1005, 63.1), (1, 1079, 10.8), (2, 1005, 3), (2, 1079, 5)])
        self.assertAlmostEqual(rows[0]["carb_g"], 52.3)
        self.assertEqual(rows[1]["carb_g"], 0.0, "never negative")

    def test_energy_is_estimated_only_from_complete_macros(self):
        rows, _ = self.run_build([(1, "sr_legacy_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Pigeon peas")],
                                 [(1, 1003, 10), (1, 1004, 1), (1, 1005, 20), (2, 1003, 10)])
        self.assertEqual((rows[0]["kcal"], rows[0]["kcal_estimated"]), (129, True))
        self.assertIsNone(rows[1]["kcal"], "no energy and incomplete macros: missing, not zero")

    def test_a_record_without_any_values_stops_the_build(self):
        with self.assertRaises(SystemExit):
            self.run_build([(1, "sr_legacy_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Pigeon peas")],
                           [(1, 1003, 10)])

    def test_old_nutrient_numbers_in_the_survey_release_are_read(self):
        rows, _ = self.run_build([(1, "survey_fndds_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Pigeon peas")],
                                 [(1, 208, 299), (1, 203, 7.85), (1, 204, 9.2), (1, 205, 46.13), (1, 291, 9.7), (1, 303, 2.2), (2, 1008, 343)])
        r = rows[0]
        self.assertEqual((r["kcal"], r["protein_g"], r["fat_g"], round(r["carb_g"], 2), r["iron_mg"]), (299, 7.85, 9.2, 36.43, 2.2))
        b.require_macros(rows[:1])
        with self.assertRaises(SystemExit):
            b.require_macros(rows)

    def test_the_dishes_come_back_complete_and_without_beef_or_pork(self):
        rows = b.read_map(b.DISHES[0])
        self.assertEqual(len(rows), 16)
        self.assertFalse({r["planner_code"] for r in rows} & {r["planner_code"] for r in b.read_map(b.COOKED[0])})
        for r in rows:
            self.assertFalse({"beef", "pork", "meat"} & set(r["tags"].split(";")), r["planner_code"])
        root = Path(__file__).resolve().parents[2] / "supabase/migrations"
        codes = lambda f: set(re.findall(r"'(FDC\d+)'", (root / f).read_text(encoding="utf-8")))
        self.assertEqual(codes("20261222600000_foods_fdc_dishes.sql"), codes("20261222500000_remove_empty_fdc_dishes.sql"))

    def test_the_everyday_foods_have_the_same_figures_as_the_coach(self):
        root = Path(__file__).resolve().parents[2]
        sql = (root / "supabase/migrations/20261225200000_foods_fdc_everyday.sql").read_text(encoding="utf-8")
        coach = (root / "supabase/functions/_shared/food-facts.ts").read_text(encoding="utf-8")
        rows = b.read_map(b.EVERYDAY[0])
        self.assertEqual(sql.count("\n('FDC"), len(rows))
        for r in rows:
            m = re.search(r"\('(FDC\d+)', '" + re.escape(r["levlofit_name"]) + r"',.*?::text\[\], ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+), [\d.]+, false, false", sql)
            c = re.search(rf"code: '{m[1]}'.*?kcal: ([\d.]+), protein_g: ([\d.]+), carb_g: ([\d.]+), fat_g: ([\d.]+)", coach)
            kcal, protein, fat, carb = map(float, m.groups()[1:])
            self.assertEqual((kcal, protein, carb, fat), tuple(map(float, c.groups())), r["levlofit_name"])

    def test_a_description_must_match_exactly_once(self):
        with self.assertRaises(SystemExit):
            self.run_build([(1, "sr_legacy_food", "Lentils, raw")], [])
        with self.assertRaises(SystemExit):
            self.run_build([(1, "sr_legacy_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Lentils, pink or red, raw"),
                            (3, "sr_legacy_food", "Pigeon peas")], [])

    def test_the_same_name_in_both_releases_takes_sr_legacy(self):
        rows, _ = self.run_build([(1, "foundation_food", "Lentils, pink or red, raw"), (2, "sr_legacy_food", "Lentils, pink or red, raw"),
                                  (3, "sr_legacy_food", "Pigeon peas")], [(2, 1008, 358), (3, 1008, 343)])
        self.assertEqual((rows[0]["code"], rows[0]["kcal"]), ("FDC2", 358))

    def test_the_real_map_is_well_formed(self):
        rows = b.read_map()
        self.assertEqual(len({r["planner_code"] for r in rows}), len(rows))
        for r in rows:
            if r["match"] == "close":
                self.assertTrue(r["disclosure"].strip(), r["planner_code"])
        sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
        planner = (Path(__file__).resolve().parents[2] / "app/lib/diet_plan.dart").read_text(encoding="utf-8")
        for r in rows:
            self.assertIn(f"'{r['planner_code']}': (", planner, f"{r['planner_code']} is a planner food")

    def test_the_breakfast_map_is_well_formed_and_new(self):
        rows = b.read_map(b.BREAKFAST[0])
        first = {r["fdc_description"] for r in b.read_map()}
        planner = (Path(__file__).resolve().parents[2] / "app/lib/diet_plan.dart").read_text(encoding="utf-8")
        for r in rows:
            self.assertNotEqual(r["match"], "none", r["planner_code"])
            self.assertNotIn(r["fdc_description"], first, "a food is built by one migration only")
            self.assertIn(f"'{r['planner_code']}': 'FDC", planner, f"{r['planner_code']} is mapped in plannerFdcCodes")


if __name__ == "__main__":
    unittest.main()
