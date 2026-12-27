// Two replies the live coach (v75) gave a throwaway test account on 2026-12-23, word for word, and the rows of
// public.foods the checks read (USDA FDC and IFCT 2017, per 100 g). Synthetic account, nothing personal.
export const LIVE_FOODS = [
  "**You need about 172 g of protein per day** (your plan’s upper target), which works out to roughly 43 g per meal across four meals. The minimum you must hit is 125 g, so aiming for the top end gives you a safety margin for any missed meals.",
  "",
  "**Why:** Your plan calculates protein from your body‑weight, activity level and the muscle‑building goal (see the “protein” field). Hitting the upper target supports muscle repair and the weekly weight‑loss aim while keeping you in a calorie‑controlled range (2 300 kcal).",
  "",
  "### Indian vegetarian protein sources (per typical serving)",
  "",
  "| Food (cooked) | Approx. protein | Typical serving size |",
  "|---------------|----------------|----------------------|",
  "| Paneer (cottage cheese) | 18 g | 100 g |",
  "| Tofu (firm) | 12 g | 100 g |",
  "| Soy chunks (dry) | 52 g | 100 g (note: max 50 g dry per day in your plan) |",
  "| Lentils / dal (toor, moong, masoor) | 9 g | 1 cup cooked (≈200 g) |",
  "| Chickpeas / chana (cooked) | 8 g | 1 cup cooked |",
  "| Greek‑style thick curd (hung curd) | 10 g | 150 g |",
  "| Milk (full‑fat) | 3.2 g | 250 ml |",
  "| Sprouted moong beans | 7 g | 1 cup |",
  "| Quinoa (cooked) | 4.5 g | 1 cup |",
  "| Peanut butter | 7 g | 2 tbsp (30 g) |",
  "| Almonds | 6 g | 30 g |",
  "| Seitan (wheat gluten) | 25 g | 100 g |",
  "",
  "*Values are from Indian Food Composition Tables (Handbook: Vegetarian and vegan protein, Levlofit's own guidance, no source claimed).*",
  "",
  "### Sample day to hit ~170 g protein (vegetarian, medium budget)",
  "",
  "| Meal | Foods (portion) | Protein |",
  "|------|-----------------|---------|",
  "| Breakfast | 200 ml milk + 2 tbsp peanut butter + 2 slices whole‑grain toast | 20 g |",
  "| Mid‑morning | 150 g hung curd + 30 g almonds | 22 g |",
  "| Lunch | 150 g paneer tikka + 1 cup dal + 1 cup quinoa | 45 g |",
  "| Evening snack | 100 g tofu stir‑fry + 1 cup sprouted moong | 25 g |",
  "| Dinner | 100 g soy chunks (dry, rehydrated) curry + 1 cup chickpeas + 1 cup brown rice | 60 g |",
  "| **Total** |  | **172 g** |",
  "",
  "**Next step:** Log your meals for a day in the Diet tab so we can see how the actual protein distribution looks and adjust portions if needed. This also helps the app track whether you stay within the 50 g dry soy limit.",
].join('\n');

export const LIVE_SORE = [
  "Your chest soreness sounds like typical delayed‑onset muscle soreness, so you can train today **as long as the pain is only achy and not sharp or worsening**. Keep the load lighter (about 60 % of the weight you used yesterday) and stop immediately if you feel any stabbing pain.",
  "",
  "**Quick plan for today**",
  "",
  "| Exercise | Target | Sets × Reps | Rest |",
  "|----------|--------|------------|------|",
  "| Warm‑up: band pull‑apart + light push‑ups | activation | 2 × 15 | – |",
  "| Bench press (light) | 60 % of yesterday’s load | 3 × 8 | 90 s |",
  "| Incline dumbbell press | moderate | 3 × 10 | 90 s |",
  "| Chest‑focused cable fly or dumbbell fly | stretch / pump | 2 × 12‑15 | 60 s |",
  "| Push‑up finisher (body‑weight) | fatigue | 2 × max | 60 s |",
  "",
  "**Coaching cues**",
  "",
  "1. **Brace** your core and keep shoulder blades retracted on every press.",
  "2. **Control the eccentric** (lowering) phase – 3 seconds down.",
  "3. Leave 1–2 reps in the tank on the last set of each move (RIR ≈ 2).",
  "4. If any rep feels painful, drop the weight or switch to a dumbbell variation.",
  "",
  "If the soreness persists into tomorrow or you notice sharp pain, skip chest work and focus on a lower‑body or back session instead, and consider a gentle stretch/foam‑roll routine.",
  "",
  "*Next step*: Log today’s session in the Workout tab so the app can track your effort and recovery.",
  "",
  "**Due check‑in** – How did the chest feel after today’s lighter workout? You can also answer on the Today card.",
].join('\n');

// The v76 reply to the same question on 2026-12-23, word for word, and the memory suggestion it made.
export const LIVE_V76 = [
  "**You need about 172 g of protein each day** – that’s the target your plan set (protein G = 172) and it already reflects your body‑weight, activity level and the goal to cut while preserving muscle.",
  "",
  "### Vegetarian Indian foods that hit the target",
  "(Amounts are approximate, based on the IFCT 2017 values in your plan. All portions are doable with a stove/pressure‑cooker and a “plenty” cooking window.)",
  "",
  "| Meal | Food (portion) | Protein (g) |",
  "|------|----------------|-------------|",
  "| Breakfast | 250 ml milk + 40 g dry oats (prepared as oatmeal) | 8 + 5 = 13 |",
  "| Mid‑morning | 100 g paneer (grilled or sautéed) | 19 |",
  "| Lunch | 150 g cooked dal (lentils) + 150 g cooked rice + 1 roti (30 g flour) | 7 + 4 + 4 = 15 |",
  "| Afternoon snack | 30 g peanuts | 8 |",
  "| Pre‑workout | 50 g dry soya chunks (max allowed) cooked as “soya mince” + 1 roti | 26 + 4 = 30 |",
  "| Post‑workout | 200 ml curd (plain) + 30 g almonds | 7 + 6 = 13 |",
  "| Dinner | 150 g cooked quinoa + 150 g boiled chickpeas + 1 roti | 7 + 9 + 4 = 20 |",
  "| Evening snack | 100 g paneer (cottage‑cheese cubes) | 19 |",
  "| **Total** |  | **137 g** |",
  "",
  "You still need **≈35 g** more protein. Add any of the following (choose one to keep the day simple):",
  "",
  "* **Another 100 g paneer** (≈19 g) + **30 g peanuts** (≈8 g) + **1 roti** (≈4 g) → +31 g",
  "* **200 ml milk** (≈8 g) + **30 g almonds** (≈6 g) + **1 roti** (≈4 g) → +18 g (pair with a small extra portion of dal or quinoa).",
  "",
  "Adjust the final snack or increase the dal/quinoa portions until you reach the 172 g mark. Keep the daily **soya‑chunks dry weight ≤ 50 g** as your plan limits.",
  "",
  "**Next step:** Log today’s meals in the Diet tab so the app can track whether you hit the 172 g target and suggest tiny tweaks for future days.",
].join('\n');
export const LIVE_V76_NOTE = "NOTE: schedule: ** aim to spread protein ≈ 43 g across four meals (your plan’s “proteinPerMeal” guideline) to support muscle‑protein synthesis throughout the day.";

// Two v78 answers of 2026-12-23: the text around the tables is word for word; the tables are as the model most likely
// sent them, before the app wrote the figures.
export const LIVE_V78_DAY = "**How to hit the target with a vegetarian kitchen**\n\n1. **Breakfast:** 200 ml milk + 40 g dry oats + 30 g peanuts\n2. **Mid-morning snack:** 100 g paneer\n3. **Lunch:** 150 ml cooked dal + 2 rotis + 100 g boiled chickpeas\n4. **Afternoon snack:** 50 g dry soya chunks + 20 g almonds\n5. **Dinner:** 150 g cooked quinoa + 100 g boiled rajma + 1 roti\n6. **Evening milk:** 200 ml milk: 6 g protein.\n\nTotal ≈ 111 g; add another 25 g by increasing paneer to 150 g or adding a second serving of soy‑chunks (still ≤ 50 g dry). This brings you to the 125‑172 g range, and you can push toward the 172 g goal by modestly enlarging the paneer or dal portions.\n\n**Next step:** Log today’s meals in the Diet tab.";
export const LIVE_V78_DIABETES = "**Breakfast for diabetes (vegetarian, protein‑rich, balanced carbs)**\n\n| Meal | Foods |\n| --- | --- |\n| Breakfast | 200 ml milk + 40 g dry oats + 1 apple + 10 g almonds |\n\n*Why it works*: The milk + oats give ~14 g protein, helping meet the ~43 g per meal target while providing slowly digestible carbs. Adding a fruit supplies fiber and a modest glycaemic load, and almonds add healthy fat and a bit more protein to blunt post‑meal glucose spikes.\n\n**Next step**: Prepare the oats with milk on the stove (about 5 min), stir in chopped almonds, and serve with the apple on the side.\n\n*Note*: This breakfast follows your vegetarian diet and stays within the daily limit of 50 g dry soya chunks (none used). If you notice any blood‑sugar spikes, adjust the fruit portion or add a bit more protein (e.g., extra paneer cubes).";

// The v79 breakfast of 2026-12-23; the table without the app's figures, and the end of the "helping" line, are rebuilt.
export const LIVE_V79_BREAKFAST = "| Meal | Foods |\n| --- | --- |\n| Breakfast | 200 ml milk + 40 g dry oats + 25 g dry soya chunks + 1 apple |\n\n- **Why it works**: Milk + oats (5 g) + soya chunks (13 g) give ~14 g protein right away; the rest of your daily protein will come from the other meals. The apple adds fibre and a modest carb load, helping to keep blood sugar steady.\n*Your plan isn’t customized for diabetes, so you may want to review the overall carbohydrate distribution with a dietitian.*";

// Live v80 (2026-12-23): sentences word for word, tables without the app's figures and portions rebuilt.
export const LIVE_V80_DAY = "**Your daily protein target is 172 g** (the upper end of your plan’s range 125-172 g).\n\n| Meal | Foods |\n| --- | --- |\n| Breakfast | 200 ml milk + 40 g dry oats + 20 g almonds |\n| Mid-morning | 2 rotis (30 g flour each) + 150 ml cooked dal |\n| Lunch | 150 g cooked brown rice + 100 g paneer + 150 g mixed veg |\n| Snack | 30 g peanuts + 1 banana |\n| Dinner | 150 g cooked quinoa + 100 g boiled chickpeas (chana) + 150 g veg |\n| Evening | 100 g curd + 50 g dry soya chunks |\n\nThis menu totals roughly **172 g protein** (you can verify in the app’s Diet tab).\n\n**Next step:** Log a full day of meals in the Diet tab so the app can show you exactly where you stand against the 172 g target and adjust portions if needed.";
export const LIVE_V80_BREAKFAST = "| Meal | Foods |\n| --- | --- |\n| Breakfast | 200 ml milk + 40 g dry oats + 30 g peanuts + 1 roti (30 g flour) + 100 g boiled chickpeas (chana) |\n\n- **Portion note**: This breakfast supplies roughly 43 g protein, matching the “each of 4 meals” target in your plan.\n\nIf you feel light-headed before training, a small extra fruit is fine.";

// The live v81 replies (2026-12-23), figure columns written by the app taken off again.
export const LIVE_V81_DAY = "**You need about 172 g of protein per day** (your plan’s upper target; the minimum you’ll hit is 125 g).\n\n**Indian vegetarian foods that hit those numbers** (portion sizes are the standard amounts in the Food Figures table):\n\n| Food |\n| --- |\n| 200 g paneer |\n| 50 g dry soya chunks |\n| 400 ml milk |\n| 200 g curd |\n| 300 ml cooked dal |\n| 150 g boiled chickpeas (chana) |\n| 150 g boiled rajma (kidney beans) |\n| 4 rotis (30 g flour each) |\n| 30 g peanuts |\n| 20 g almonds |\n| 150 g cooked quinoa |\n| 150 g cooked brown rice |\n| 200 g spinach (palak) |\n\n**How to combine them:**\n| Meal | Foods |\n| --- | --- |\n| Breakfast | 300 ml milk + 50 g dry oats + 10 g almonds |\n| Mid-morning snack | 30 g peanuts |\n| Lunch | paneer curry (150 g) + 2 rotis (30 g flour each) + 300 ml cooked dal |\n| Afternoon snack | 150 g curd + 1 roti (30 g flour) |\n| Dinner | 200 g boiled chickpeas (chana) + 150 g cooked quinoa + 1 roti (30 g flour) |\n| Evening snack (if needed) | 50 g dry soya chunks |\n\n\n**Next step:** Log your meals in the Diet tab for a few days so the app can show you exactly where you stand against the protein goal and suggest tweaks automatically.";
export const LIVE_V81_BREAKFAST = "**Breakfast ideas that fit your vegetarian plan and hit the protein goal**\n\n| Meal | Foods |\n| --- | --- |\n| Breakfast | 200 ml milk + 40 g dry oats + 30 g peanuts + 1 apple |\n| Breakfast | 2 rotis (30 g flour each) + paneer bhurji (100 g paneer) + cucumber salad (50 g) |\n| Breakfast | 150 ml cooked dal + 150 g cooked brown rice + 30 g dry soya chunks + 75 g spinach (palak) |\n\n**Why these work**\n- Each option provides roughly 20–25 g protein, matching the “least per meal” target (Food Figures: milk 6 g, oats 5 g, peanuts 8 g, paneer 19 g, roti 8 g, dal 7 g, soya chunks 13 g).\n- The carbohydrate portions are moderate and paired with protein and healthy fats.\n- All items are vegetarian, use only the stove/pressure‑cooker you have, and fit a “plenty” cook‑time window.\n\n**Next step**\nLog one of these breakfasts in the Diet tab so the app can track how close you are to the 2 ,300 kcal and 172 g protein targets.\n\n*Note: the plan isn’t customized for diabetes; please confirm any major changes with your doctor or a registered dietitian.*";
// Coach-chat v82, 2026-12-23, saved diabetes. The app cut the points under the two headings, so those are written again here.
export const LIVE_V82_BREAKFAST = "A good option is a high‑protein, moderate‑carb plate that includes dairy, legumes and a small amount of healthy fat.\n\n**Sample breakfast (fits your kitchen and budget):**\n\n| Meal | Foods | kcal | P (g) | C (g) | F (g) |\n|---|---|---|---|---|---|\n| Breakfast | 200 ml milk + 40 g dry oats + 30 g peanuts + 150 ml cooked dal + 1 roti (30 g flour) | 640 | 34 | 66 | 24 |\n\n*Total protein ≈ 34 g; add a small scoop of whey‑free plant protein shake (if you ever decide to use one) to reach the 43 g per‑meal target.*\n\n**Why it works**\n- Oats and dal release glucose slowly and keep blood sugar steady.\n- Peanuts slow the glucose rise after the meal.\n\n**Common mistakes**\n- Fruit juice alone, which spikes blood sugar.\n- Skipping breakfast, which can upset glucose control.\n\nIf you notice any unusual spikes, discuss them with your doctor or a registered dietitian.";

export const FOOD_ROWS = [
  {"code": "A010", "source": "ifct2017", "kcal": 321, "protein_g": 7.16, "carb_g": 66.82, "fat_g": 1.92},
  {"code": "A011", "source": "ifct2017", "kcal": 354, "protein_g": 7.44, "carb_g": 76.75, "fat_g": 1.14},
  {"code": "D061", "source": "ifct2017", "kcal": 81, "protein_g": 7.25, "carb_g": 11.88, "fat_g": 0.13},
  {"code": "E017", "source": "ifct2017", "kcal": 320, "protein_g": 2.45, "carb_g": 74.91, "fat_g": 0.35},
  {"code": "E030", "source": "ifct2017", "kcal": 72, "protein_g": 2.74, "carb_g": 14.01, "fat_g": 0.15},
  {"code": "E042", "source": "ifct2017", "kcal": 59, "protein_g": 0.41, "carb_g": 12.75, "fat_g": 0.49},
  {"code": "F013", "source": "ifct2017", "kcal": 109, "protein_g": 1.33, "carb_g": 24.25, "fat_g": 0.26},
  {"code": "FDC168409", "source": "usda_fdc", "kcal": 15, "protein_g": 0.65, "carb_g": 3.13, "fat_g": 0.11},
  {"code": "FDC168462", "source": "usda_fdc", "kcal": 23, "protein_g": 2.86, "carb_g": 1.43, "fat_g": 0.39},
  {"code": "FDC168878", "source": "usda_fdc", "kcal": 130, "protein_g": 2.69, "carb_g": 27.77, "fat_g": 0.28},
  {"code": "FDC168893", "source": "usda_fdc", "kcal": 340, "protein_g": 13.21, "carb_g": 61.27, "fat_g": 2.5},
  {"code": "FDC168917", "source": "usda_fdc", "kcal": 120, "protein_g": 4.4, "carb_g": 18.5, "fat_g": 1.92},
  {"code": "FDC168933", "source": "usda_fdc", "kcal": 360, "protein_g": 12.68, "carb_g": 68.93, "fat_g": 1.05},
  {"code": "FDC168943", "source": "usda_fdc", "kcal": 359, "protein_g": 8.43, "carb_g": 70.04, "fat_g": 3.34},
  {"code": "FDC169076", "source": "usda_fdc", "kcal": 388, "protein_g": 9.5, "carb_g": 65.3, "fat_g": 6.3},
  {"code": "FDC169097", "source": "usda_fdc", "kcal": 47, "protein_g": 0.94, "carb_g": 9.35, "fat_g": 0.12},
  {"code": "FDC169260", "source": "usda_fdc", "kcal": 33, "protein_g": 1.93, "carb_g": 4.25, "fat_g": 0.19},
  {"code": "FDC169702", "source": "usda_fdc", "kcal": 378, "protein_g": 11.02, "carb_g": 64.35, "fat_g": 4.22},
  {"code": "FDC169704", "source": "usda_fdc", "kcal": 123, "protein_g": 2.74, "carb_g": 23.98, "fat_g": 0.97},
  {"code": "FDC169756", "source": "usda_fdc", "kcal": 365, "protein_g": 7.13, "carb_g": 78.65, "fat_g": 0.66},
  {"code": "FDC169926", "source": "usda_fdc", "kcal": 43, "protein_g": 0.47, "carb_g": 9.12, "fat_g": 0.26},
  {"code": "FDC169975", "source": "usda_fdc", "kcal": 25, "protein_g": 1.28, "carb_g": 3.3, "fat_g": 0.1},
  {"code": "FDC169986", "source": "usda_fdc", "kcal": 25, "protein_g": 1.92, "carb_g": 2.97, "fat_g": 0.28},
  {"code": "FDC170393", "source": "usda_fdc", "kcal": 41, "protein_g": 0.93, "carb_g": 6.78, "fat_g": 0.24},
  {"code": "FDC170440", "source": "usda_fdc", "kcal": 86, "protein_g": 1.71, "carb_g": 18.21, "fat_g": 0.1},
  {"code": "FDC170457", "source": "usda_fdc", "kcal": 18, "protein_g": 0.88, "carb_g": 2.69, "fat_g": 0.2},
  {"code": "FDC170688", "source": "usda_fdc", "kcal": 342, "protein_g": 12.29, "carb_g": 63.37, "fat_g": 1.33},
  {"code": "FDC171025", "source": "usda_fdc", "kcal": 884, "protein_g": 0.0, "carb_g": 0.0, "fat_g": 100.0},
  {"code": "FDC171077", "source": "usda_fdc", "kcal": 120, "protein_g": 22.5, "carb_g": 0.0, "fat_g": 2.62},
  {"code": "FDC171265", "source": "usda_fdc", "kcal": 61, "protein_g": 3.15, "carb_g": 4.8, "fat_g": 3.25},
  {"code": "FDC171284", "source": "usda_fdc", "kcal": 61, "protein_g": 3.47, "carb_g": 4.66, "fat_g": 3.25},
  {"code": "FDC171477", "source": "usda_fdc", "kcal": 165, "protein_g": 31.02, "carb_g": 0.0, "fat_g": 3.57},
  {"code": "FDC2707427", "source": "usda_fdc", "kcal": 145, "protein_g": 8.6, "carb_g": 11.67, "fat_g": 4.31},
  {"code": "FDC2707713", "source": "usda_fdc", "kcal": 299, "protein_g": 7.85, "carb_g": 36.43, "fat_g": 9.2},
  {"code": "FDC2707715", "source": "usda_fdc", "kcal": 326, "protein_g": 6.36, "carb_g": 35.75, "fat_g": 13.2},
  {"code": "FDC2707613", "source": "usda_fdc", "kcal": 311, "protein_g": 11.09, "carb_g": 45.03, "fat_g": 7.28},
  {"code": "FDC2708346", "source": "usda_fdc", "kcal": 128, "protein_g": 6.36, "carb_g": 19.18, "fat_g": 0.35},
  {"code": "FDC2708347", "source": "usda_fdc", "kcal": 210, "protein_g": 5.7, "carb_g": 35.24, "fat_g": 4.05},
  {"code": "FDC2709129", "source": "usda_fdc", "kcal": 184, "protein_g": 5.46, "carb_g": 28.6, "fat_g": 4.27},
  {"code": "FDC2709128", "source": "usda_fdc", "kcal": 87, "protein_g": 1.98, "carb_g": 12.51, "fat_g": 2.64},
  {"code": "FDC2708985", "source": "usda_fdc", "kcal": 109, "protein_g": 1.93, "carb_g": 16.71, "fat_g": 3.2},
  {"code": "FDC2706538", "source": "usda_fdc", "kcal": 104, "protein_g": 7.15, "carb_g": 12.45, "fat_g": 2.38},
  {"code": "FDC2706437", "source": "usda_fdc", "kcal": 107, "protein_g": 6.48, "carb_g": 5.14, "fat_g": 6.48},
  {"code": "FDC2706460", "source": "usda_fdc", "kcal": 93, "protein_g": 4.94, "carb_g": 5.25, "fat_g": 5.42},
  {"code": "FDC2710067", "source": "usda_fdc", "kcal": 86, "protein_g": 1.6, "carb_g": 7.01, "fat_g": 5.27},
  {"code": "FDC2707431", "source": "usda_fdc", "kcal": 111, "protein_g": 3.68, "carb_g": 8.93, "fat_g": 5.65},
  {"code": "FDC2708730", "source": "usda_fdc", "kcal": 310, "protein_g": 5.14, "carb_g": 31.36, "fat_g": 17.47},
  {"code": "FDC2710066", "source": "usda_fdc", "kcal": 125, "protein_g": 4.92, "carb_g": 13.04, "fat_g": 4.77},
  {"code": "FDC171688", "source": "usda_fdc", "kcal": 52, "protein_g": 0.26, "carb_g": 11.41, "fat_g": 0.17},
  {"code": "FDC172337", "source": "usda_fdc", "kcal": 884, "protein_g": 0.0, "carb_g": 0.0, "fat_g": 100.0},
  {"code": "FDC172430", "source": "usda_fdc", "kcal": 567, "protein_g": 25.8, "carb_g": 7.63, "fat_g": 49.24},
  {"code": "FDC172436", "source": "usda_fdc", "kcal": 343, "protein_g": 21.7, "carb_g": 47.78, "fat_g": 1.49},
  {"code": "FDC173044", "source": "usda_fdc", "kcal": 68, "protein_g": 2.55, "carb_g": 8.92, "fat_g": 0.95},
  {"code": "FDC173424", "source": "usda_fdc", "kcal": 155, "protein_g": 12.58, "carb_g": 1.12, "fat_g": 10.61},
  {"code": "FDC173744", "source": "usda_fdc", "kcal": 337, "protein_g": 22.53, "carb_g": 46.09, "fat_g": 1.06},
  {"code": "FDC173756", "source": "usda_fdc", "kcal": 378, "protein_g": 20.47, "carb_g": 50.75, "fat_g": 6.04},
  {"code": "FDC173757", "source": "usda_fdc", "kcal": 164, "protein_g": 8.86, "carb_g": 19.82, "fat_g": 2.59},
  {"code": "FDC173904", "source": "usda_fdc", "kcal": 379, "protein_g": 13.15, "carb_g": 57.6, "fat_g": 6.52},
  {"code": "FDC173944", "source": "usda_fdc", "kcal": 89, "protein_g": 1.09, "carb_g": 20.24, "fat_g": 0.33},
  {"code": "FDC174256", "source": "usda_fdc", "kcal": 347, "protein_g": 23.86, "carb_g": 46.32, "fat_g": 1.15},
  {"code": "FDC174275", "source": "usda_fdc", "kcal": 327, "protein_g": 51.46, "carb_g": 16.42, "fat_g": 1.22},
  {"code": "FDC174284", "source": "usda_fdc", "kcal": 358, "protein_g": 23.91, "carb_g": 52.3, "fat_g": 2.17},
  {"code": "FDC174288", "source": "usda_fdc", "kcal": 387, "protein_g": 22.39, "carb_g": 47.02, "fat_g": 6.69},
  {"code": "FDC174648", "source": "usda_fdc", "kcal": 384, "protein_g": 5.9, "carb_g": 85.31, "fat_g": 0.91},
  {"code": "FDC175194", "source": "usda_fdc", "kcal": 127, "protein_g": 8.67, "carb_g": 15.4, "fat_g": 0.5},
  {"code": "H001", "source": "ifct2017", "kcal": 609, "protein_g": 18.41, "carb_g": 3.04, "fat_g": 58.49},
  {"code": "H005", "source": "ifct2017", "kcal": 583, "protein_g": 18.78, "carb_g": 25.46, "fat_g": 45.2},
  {"code": "H011", "source": "ifct2017", "kcal": 520, "protein_g": 21.7, "carb_g": 10.83, "fat_g": 43.05},
  {"code": "H018", "source": "ifct2017", "kcal": 539, "protein_g": 23.35, "carb_g": 15.82, "fat_g": 42.49},
  {"code": "H020", "source": "ifct2017", "kcal": 586, "protein_g": 23.53, "carb_g": 6.85, "fat_g": 51.85},
  {"code": "H021", "source": "ifct2017", "kcal": 671, "protein_g": 14.92, "carb_g": 10.14, "fat_g": 64.27},
  {"code": "J001", "source": "ifct2017", "kcal": 27, "protein_g": 3.68, "carb_g": 1.98, "fat_g": 0.42},
  {"code": "L003", "source": "ifct2017", "kcal": 258, "protein_g": 18.86, "carb_g": 12.41, "fat_g": 14.78},
  {"code": "S006", "source": "ifct2017", "kcal": 102, "protein_g": 19.71, "carb_g": 0.0, "fat_g": 2.39},
  {"code": "T013", "source": "ifct2017", "kcal": 900, "protein_g": 0.0, "carb_g": 0.0, "fat_g": 100.0},
];

/** The laptop's own AI, 2026-12-23, to someone always short of protein who wants no powder. */
export const LOCAL_SHORT_OF_PROTEIN = `You are already eating enough protein if you hit your target, but since you want to avoid **Whey or plant protein powder**, you can get your 172 g/day from whole foods alone. Your plan sets your protein at 172 g; with food first, you need about 43 g per meal across four meals to reach it safely without powders.

Here is how to change your day using only vegetarian whole foods:
*   **Breakfast:** 200 ml milk (6 g) + 40 g dry oats (5 g) + 1 large bowl of curd or paneer sabzi (aim for ~18 g from 100 g paneer or 300 g curd).
*   **Lunch:** 150 g cooked dal (7 g) or rajma/chana (9 g each) + 2 rotis (8 g) + a side of salad. Add 100 g paneer (19 g) to the sabzi if you want a boost.
*   **Snack:** 30 g roasted chana (6 g) or almonds/walnuts, plus fruits like banana or guava which add small amounts but help volume.
*   **Dinner:** 150 g cooked brown rice (4.1 g) + 2 rotis (8 g) + a thick vegetable curry with extra paneer or soya chunks (note: limit soya to 50 g dry total per day).

**Reason:** Plant proteins from dal, rajma, chana, milk, and paneer are sufficient; the app's plan counts these in your daily total without needing a shake. Common mistake is skipping snacks or eating only rice/roti with thin curries, which drops protein below 125 g.`;

/** The same question a second time: its own protein amounts hide in "(adds ~10 g)". */
export const LOCAL_ADDS_GRAMS = `It is completely fine to skip protein powder; you can absolutely meet your target without it. Your plan shows you need about **172 g** of protein daily on average, and food alone provides plenty of options for a vegetarian diet like yours. Since you said you are "always short," the biggest fix isn't adding a shake but increasing the portion sizes of your staple foods—specifically milk, paneer, dal, and pulses—at every meal.

Here is how to change your eating pattern to hit that number without supplements:

1.  **Add protein to every meal:** Aim for roughly **40–50 g** of protein per day from just one extra serving if you are struggling, but realistically, you need to stack them up.
    *   **Breakfast:** Increase milk from a small glass to **250 ml** (adds ~10 g). Add roasted chana or peanuts to your toast/porridge (30 g adds ~8 g).
    *   **Lunch/Dinner:** Ensure you have a large bowl of dal (**150–200 g cooked**, adds 9–14 g) and/or beans like rajma or chana. If you eat paneer, add an extra **50–70 g** (adds ~12–15 g).
    *   **Snacks:** This is your secret weapon. Add **30 g peanuts**, a cup of buttermilk (**curd**), or a handful of roasted chana between meals.
2.  **Check your current intake:** Open the **Diet** tab in the app and log every single bite for one day to see exactly where the gap is. Often, people underestimate small snacks like milk or nuts which add up quickly.

**Why this works:** The ISSN position stand confirms that daily total protein matters more than timing, and whole foods can easily provide 1.4–2.0 g/kg if portions are large enough. Your plan sets a floor of **20 g** per meal; aim to hit the higher end of your range (closer to **43 g**) at each of your four meals plus snacks.`;
