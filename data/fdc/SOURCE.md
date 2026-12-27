# USDA FoodData Central: provenance

- Licence: public domain, CC0 1.0 Universal ("USDA FoodData Central data are in the public domain and they are not
  copyrighted"; fdc.nal.usda.gov/api-guide/, checked 2026-10-24). USDA asks users to name FoodData Central as the source.
- Citation: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2018 (SR Legacy).
  fdc.nal.usda.gov.
- Downloaded 2026-10-24 with the owner's approval, into a scratch folder outside the repository (not committed):

| File | Bytes | SHA-256 |
|---|---|---|
| FoodData_Central_sr_legacy_food_csv_2018-04.zip | 6,074,592 | b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0 |
| FoodData_Central_foundation_food_csv_2026-04-30.zip | 3,825,741 | 70457ee9d9342f43bda2010318c85f04210c689fdeb9cd2da4c513b0e8dbc655 |

- Built with `python -I data/build_foods_fdc.py <sr folder> <foundation folder>` into
  supabase/migrations/20261025200000_foods_usda_fdc.sql. All 28 rows come from SR Legacy. Three names (cauliflower,
  cucumber, whole milk) also occur in the Foundation release, and the builder takes the SR Legacy record so that
  every value comes from one dataset.
- 2026-11-29 (owner approval in chat): SR Legacy again (same SHA-256 as above) and FoodData_Central_survey_food_csv_2024-10-31.zip
  (FNDDS, 3,325,692 bytes, SHA-256 5ccc25ec2777a8982fbb61378a42f415316173eb11e48c9a8ba4cb19f5a4f29c), scratch folder outside the
  repository. Built with `python -I data/build_foods_fdc.py --cooked <sr folder> <survey folder>` into
  supabase/migrations/20261129200000_foods_fdc_cooked.sql: 13 cooked staples from SR Legacy and 16 Indian dishes from FNDDS
  survey recipes (map and disclosures in cooked_map.csv). Diary only (suggestible false). INDB (Indian Nutrient Databank) was
  considered and left out: no licence found for its data or code (checked 2026-11-29).
- 2026-12-22 (owner request in chat): the same survey zip downloaded again (same SHA-256). The 16 dishes went live empty on
  2026-12-02 because the survey release writes the old nutrient numbers (208) where the other releases write ids (1008);
  the builder now reads both. Built with `python -I data/build_foods_fdc.py --dishes <survey folder>` from dishes_map.csv into
  supabase/migrations/20261222600000_foods_fdc_dishes.sql. Tags and disclosures were checked against the recipes in
  input_food.csv: dairy added to dal, samosa and the vegetable, lentil and fish curries; shellfish added to fish curry.
  cooked_map.csv now holds only the 13 staples, so do not re-run `--cooked` over the applied 20261129200000.
- 2026-12-25: six foods the coach already had figures for but the diary search did not: firm tofu, hung curd (as plain Greek
  yogurt), peanut butter, white bread, whole wheat bread and egg white. SR Legacy again (same SHA-256 as above). Built with
  `python -I data/build_foods_fdc.py --everyday <sr folder>` from everyday_map.csv into
  supabase/migrations/20261225200000_foods_fdc_everyday.sql. Diary only (suggestible false). Bread carries the soy and dairy tags
  as a caution, because many loaves hold them.
- 2026-12-27 (owner request in chat: a diet as a dietitian would build it): 42 more foods from the same SR Legacy release, 24 for the
  meal planner and 18 for the diary, and vitamin A (nutrient 1106, µg RAE) and B12 (1178) for the rows that were already in, plus
  the home recipes. Built with `node data/build_foods_fdc.mjs <sr folder>` from staples_map.csv into
  supabase/migrations/20261227100000_foods_fdc_staples.sql (Node, because no Python is installed here; the same derivations as below).
  Close matches, each said in its map row: paneer as queso fresco (sodium left out, as home paneer has no salt), rohu as carp, idli
  and dosa from urad dal and rice, poha as rice. Prawns were left out (no fibre value). Ragi has no USDA record.
- Derivations, all in the builder:
  - carb_g = carbohydrate by difference (1005) minus total dietary fibre (1079). This is available carbohydrate, the
    same meaning as the IFCT column (CHOAVLDF).
  - Energy is nutrient 1008.
  - Nothing else is changed. A USDA 0 is a measured value and is kept.
- The match decisions (exact, close with disclosure, none) and their reasons are in planner_map.csv.
- Known effect: USDA lists more energy per 100 g for dry pulses than IFCT (chickpeas 378 vs 287 kcal). With IFCT
  hidden, a 1760 kcal, 140 g protein, lactose-free eggitarian profile no longer meets its targets: 0 of 7 days, against
  7 of 7 on IFCT. The planner reports those days as not meeting target and does not alter values.

## Levlofit home recipes for the 16 Indian dishes (2026-12-22)

- Owner request 2026-12-22: the FNDDS survey recipes are American versions (a shop roti with 9 g fat, curries low in
  protein). INDB was checked again and left out: its GitHub data has no licence file, most of its values are IFCT 2017
  (hidden in Levlofit, ICMR-NIN reserves all rights), and it does not correct for cooking (potato samosa 577 kcal and
  59 g fat per 100 g, pakoras about 670 kcal).
- Each dish is now a Levlofit home recipe: `home_recipes.csv` (name, tags, cooked weight, serving, note) and
  `home_recipe_ingredients.csv` (SR Legacy description and grams). `data/build_home_recipes.py <SR Legacy folder>`
  sums the ingredient values per 100 g of the cooked dish into
  `supabase/migrations/20261222700000_foods_home_recipes.sql`, source `levlofit_recipe` (already in food_sources,
  release allowed). The rows keep their FDC codes so diary entries still link.
- Choices (Levlofit defaults, change the CSVs to adjust): roti with no ghee; paratha 15 g oil per 100 g atta; dal 8 g
  oil per 100 g dry toor; curries 25 g oil per 500 g chicken or fish; fried snacks count only the oil they take up
  (samosa 60 g per 480 g batch, pakora 40 g per 300 g); rohu as SR Legacy carp; salt included, spices left out;
  sunflower oil unless the dish uses mustard oil or ghee.
- Test preview with rounded SR values (data/fdc/test_build_home_recipes.py): roti 272 kcal, 2.0 g fat per 100 g;
  chicken curry 117 kcal, 14.0 g protein; samosa 267 kcal, 15.9 g fat; dal 71 kcal, 3.7 g protein.

## Curd and sattu in the meal planner (2026-12-22)

- Curd: the planner code `curd` reads FDC 171284 (Yogurt, plain, whole milk), already in
  20261129200000_foods_fdc_cooked.sql. No new data.
- Sattu: USDA has no sattu record. The planner's `dish:sattu` takes the values of USDA chickpea flour (besan, FDC 174288),
  the same seed milled; roasting mostly removes water, so real sattu is slightly richer per gram. Disclosed in
  app/lib/diet_plan.dart (dishRecipes). No new data.
