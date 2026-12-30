// A day of Indian meals with grams for every food, built by rules over USDA FoodData Central values (IFCT 2017 only
// where the database still allows it; see plannerFoods): breakfast, lunch, snack and dinner templates, foods filtered by diet, allergies and budget,
// rotated by weekday, then portions solved so the day lands on the plan's energy and protein.
// Cooking oil: ICMR-NIN Dietary Guidelines for Indians (2024) limit visible fat to 20-50 g a day depending on energy
// and activity, not more than 27-30 g at 2000 kcal (p.72); its "My Plate" lists 27 g fats and oils at 2000 kcal (p.24).
// Scaling 27 g per 2000 kcal and keeping it within 20 to 30 g a day are Levlofit's own rules within that range.
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter/foundation.dart' show compute, visibleForTesting;

/// [fatKnown] is false when the food table has no usable fat value: [fat] then reads 0 for the planner's sums,
/// but no fat percentage is ever shown for a day that includes the food.
/// [micros]: per 100 g, in the order of [microKeys]; null where the source has no value, never counted as 0.
typedef Food = ({String code, String name, List<String> tags, double kcal, double protein, double carb, double fat, double fiber, bool fatKnown, List<double?> micros});

/// The minerals and vitamins a planned day is checked for (foods table columns).
const microKeys = ['calcium_mg', 'iron_mg', 'zinc_mg', 'magnesium_mg', 'vitamin_c_mg', 'folate_ug', 'vitamin_a_ug', 'vitamin_b12_ug'];

/// What an adult needs a day, in the order of [microKeys]: ICMR-NIN 2020, average requirement ("enough" for half of healthy
/// people, and the value it advises for planning one person's meals) and recommended allowance (covers nearly everyone).
const microNeeds = {
  'male': (enough: [800.0, 11.0, 14.0, 370.0, 65.0, 250.0, 460.0, 2.0], full: [1000.0, 19.0, 17.0, 440.0, 80.0, 300.0, 1000.0, 2.2]),
  'female': (enough: [800.0, 15.0, 11.0, 310.0, 55.0, 180.0, 390.0, 2.0], full: [1000.0, 29.0, 13.0, 370.0, 65.0, 220.0, 840.0, 2.2]),
};

/// The needs for [sex]; when it is unknown, the higher value of the two.
({List<double> enough, List<double> full}) needsOf(String? sex) =>
    microNeeds[sex] ??
    (
      enough: [for (var i = 0; i < microKeys.length; i++) math.max(microNeeds['male']!.enough[i], microNeeds['female']!.enough[i])],
      full: [for (var i = 0; i < microKeys.length; i++) math.max(microNeeds['male']!.full[i], microNeeds['female']!.full[i])],
    );

/// WHO 2023: at least 25 g of fibre a day. The upper line is Levlofit's own: past it a day of dal, beans and greens gets hard to eat.
const fiberFloor = 25.0, fiberComfort = 45.0;

Food foodFromRow(Map<String, dynamic> r) {
  double? parse(Object? v) => v == null ? null : (v is num ? v.toDouble() : double.tryParse('$v'));
  double n(Object? v) => parse(v) ?? 0;
  return (
    code: r['code'] as String,
    name: r['name'] as String,
    tags: ((r['tags'] as List?) ?? const []).cast<String>(),
    kcal: n(r['kcal']),
    protein: n(r['protein_g']),
    carb: n(r['carb_g']),
    fat: n(r['fat_g']),
    fiber: n(r['fiber_g']),
    fatKnown: parse(r['fat_g']) != null,
    micros: [for (final k in microKeys) parse(r[k])],
  );
}

/// Display name, cost tier (1 budget, 2 mid, 3 premium) and how it is weighed.
const _catalogue = <String, (String, int, String)>{
  'A011': ('Poha (flattened rice)', 1, 'dry'),
  'A010': ('Finger millet (ragi) flour', 1, 'dry'),
  'A019': ('Whole-wheat flour (for roti)', 1, 'dry'),
  'A015': ('Rice', 1, 'raw'),
  'A005': ('Sorghum (jowar) flour', 1, 'dry'),
  'A003': ('Pearl millet (bajra) flour', 1, 'dry'),
  'B021': ('Toor dal (split pigeon peas)', 1, 'dry'),
  'B010': ('Moong dal (split mung beans)', 1, 'dry'),
  'B013': ('Masoor dal (red lentils)', 1, 'dry'),
  'B020': ('Kidney beans (rajma)', 1, 'dry'),
  'B002': ('Black chickpeas (kala chana)', 1, 'dry'),
  'X001': ('Soya chunks', 1, 'dry'),
  'H012': ('Peanuts', 1, 'raw'),
  'L002': ('Cow milk', 1, 'ml'),
  // Owner request 2026-12-22 (his own coach prompt): curd and sattu as cheap no-cook protein.
  'curd': ('Curd (dahi)', 1, 'raw'),
  'M004': ('Eggs, boiled', 1, 'egg'),
  'L003': ('Paneer (Indian cottage cheese)', 2, 'raw'),
  'N003': ('Chicken breast', 2, 'raw'),
  'S006': ('Rohu fish', 2, 'raw'),
  'E012': ('Banana', 1, 'raw'),
  'E049': ('Papaya', 1, 'raw'),
  'E028': ('Guava', 1, 'raw'),
  'E001': ('Apple', 2, 'raw'),
  'E047': ('Orange', 2, 'raw'),
  'D036': ('Cauliflower', 1, 'raw'),
  'D056': ('Okra (bhindi)', 1, 'raw'),
  'C015': ('Cabbage', 1, 'raw'),
  'C033': ('Spinach', 1, 'raw'),
  'F002': ('Carrot', 1, 'raw'),
  'D043': ('Cucumber salad', 1, 'raw'),
  'D076': ('Tomato', 1, 'raw'),
  // More of what people cook (owner request 2026-12-27), USDA values from data/fdc/staples_map.csv.
  'B005': ('Lobia (black-eyed peas)', 1, 'dry'),
  'tofu': ('Tofu', 2, 'raw'),
  'hungcurd': ('Hung curd', 1, 'raw'),
  'lauki': ('Bottle gourd (lauki)', 1, 'raw'),
  'turai': ('Sponge gourd (turai)', 1, 'raw'),
  'karela': ('Bitter gourd (karela)', 1, 'raw'),
  'brinjal': ('Brinjal (baingan)', 1, 'raw'),
  'beans': ('French beans', 1, 'raw'),
  'peas': ('Green peas (matar)', 1, 'raw'),
  'capsicum': ('Capsicum (shimla mirch)', 1, 'raw'),
  'pumpkin': ('Pumpkin (kaddu)', 1, 'raw'),
  'mushroom': ('Mushrooms', 2, 'raw'),
  'sarson': ('Mustard greens (sarson)', 1, 'raw'),
  'beetroot': ('Beetroot salad', 1, 'raw'),
  'sweetpotato': ('Sweet potato', 1, 'raw'),
  'mango': ('Mango', 2, 'raw'),
  'pomegranate': ('Pomegranate', 2, 'raw'),
  'dates': ('Dates (khajoor)', 2, 'raw'),
  'bread': ('Whole wheat bread', 1, 'raw'),
  'sesame': ('Sesame seeds (til)', 1, 'raw'),
  'flax': ('Flaxseed (alsi)', 1, 'raw'),
  'pumpkinseed': ('Pumpkin seeds', 2, 'raw'),
  'almonds': ('Almonds', 2, 'raw'),
  'T012': ('Sunflower oil', 1, 'oil'),
  'T006': ('Mustard oil', 1, 'oil'),
  // Breakfast cereals (owner request 2026-11-03), USDA values (data/fdc/breakfast_map.csv), weighed dry.
  'oats': ('Rolled oats', 1, 'dry'),
  'cornflakes': ('Corn flakes', 2, 'raw'), // eaten as bought
  'muesli': ('Muesli', 2, 'raw'),
  // Dishes (dishRecipes): budget tier, weighed as the dry mix.
  'dish:idli': ('Idli (steamed rice cakes)', 1, 'dry'),
  'dish:dosa': ('Dosa (rice and lentil crepe)', 1, 'dry'),
  'dish:ragi-dosa': ('Ragi dosa (finger millet crepe)', 1, 'dry'),
  'dish:poha': ('Poha (flattened rice) with peanuts', 1, 'dry'),
  'dish:upma': ('Rava upma (savoury semolina)', 1, 'dry'),
  'dish:vermicelli': ('Savoury vermicelli', 1, 'dry'),
  'dish:besan-chilla': ('Besan chilla (gram flour pancake)', 1, 'dry'),
  'dish:moong-chilla': ('Moong dal chilla (lentil pancake)', 1, 'dry'),
  'dish:thepla': ('Thepla (spiced flatbread)', 1, 'dry'),
  'dish:sprouts': ('Sprouted mung salad', 1, 'dry'),
  'dish:daliya': ('Daliya (broken wheat porridge)', 1, 'dry'),
  'dish:sattu': ('Sattu drink (roasted gram flour)', 1, 'dry'),
};

/// Breakfast and snack dishes (owner request 2026-10-28: plans people actually eat; nobody wants roti and sabzi at
/// 8 am). Each dish is Levlofit's own dry-weight recipe of planner ingredients, so its values are the weighted sum of
/// those ingredients' stored values (oil is counted once for the day, as for every meal). Code -> (name, recipe as
/// ingredient code and share of the dry weight). Kitchen conventions, not lab analyses.
const dishRecipes = <String, (String, List<(String, double)>)>{
  'dish:idli': ('Idli (steamed rice cakes)', [('A015', 0.75), ('B003', 0.25)]),
  'dish:dosa': ('Dosa (rice and lentil crepe)', [('A015', 0.75), ('B003', 0.25)]),
  'dish:ragi-dosa': ('Ragi dosa (finger millet crepe)', [('A010', 0.75), ('B003', 0.25)]),
  'dish:poha': ('Poha (flattened rice) with peanuts', [('A011', 0.85), ('H012', 0.15)]),
  'dish:upma': ('Rava upma (savoury semolina)', [('A022', 1.0)]),
  'dish:vermicelli': ('Savoury vermicelli', [('A023', 1.0)]),
  'dish:besan-chilla': ('Besan chilla (gram flour pancake)', [('B001', 1.0)]),
  'dish:moong-chilla': ('Moong dal chilla (lentil pancake)', [('B010', 1.0)]),
  'dish:thepla': ('Thepla (spiced flatbread)', [('A019', 0.85), ('B001', 0.15)]),
  'dish:sprouts': ('Sprouted mung salad', [('B011', 1.0)]),
  'dish:daliya': ('Daliya (broken wheat porridge)', [('A021', 1.0)]),
  // Sattu is roasted Bengal gram (chana) flour, stirred into water or milk. USDA has no sattu record, so it takes the
  // values of USDA chickpea flour (besan, FDC 174288): the same seed, milled; roasting mostly removes water, so per
  // gram sattu is a little richer than these values. A Levlofit convention, disclosed here.
  'dish:sattu': ('Sattu drink (roasted gram flour)', [('B001', 1.0)]),
};

/// Ingredients only dishes use, read with the planner's foods.
const _dishOnlyCodes = ['A021', 'A022', 'A023', 'B001', 'B003', 'B011'];

/// [foods] plus every dish whose ingredients are all present: values per 100 g of the dry mix, tags the union of
/// the ingredients' tags (so diet and allergy filters see every ingredient).
Map<String, Food> withDishes(Map<String, Food> foods) => {
      ...foods,
      for (final MapEntry(key: code, value: (name, recipe)) in dishRecipes.entries)
        if (recipe.every((r) => foods.containsKey(r.$1)))
          code: (
            code: code,
            name: name,
            tags: {for (final r in recipe) ...foods[r.$1]!.tags}.toList(),
            kcal: recipe.fold(0.0, (t, r) => t + foods[r.$1]!.kcal * r.$2),
            protein: recipe.fold(0.0, (t, r) => t + foods[r.$1]!.protein * r.$2),
            carb: recipe.fold(0.0, (t, r) => t + foods[r.$1]!.carb * r.$2),
            fat: recipe.fold(0.0, (t, r) => t + foods[r.$1]!.fat * r.$2),
            fiber: recipe.fold(0.0, (t, r) => t + foods[r.$1]!.fiber * r.$2),
            fatKnown: recipe.every((r) => foods[r.$1]!.fatKnown),
            micros: [
              for (var i = 0; i < microKeys.length; i++)
                recipe.any((r) => foods[r.$1]!.micros.elementAtOrNull(i) == null) ? null : recipe.fold(0.0, (t, r) => t! + foods[r.$1]!.micros[i]! * r.$2),
            ],
          ),
    };

/// Most a single portion of a food should reach in one meal, so the solver never asks for a bowl of peanuts; dals,
/// rajma and chana stop at 2 katoris a meal.
const _maxPortion = {'hungcurd': 200.0, 'B005': 70.0, 'tofu': 150.0, 'bread': 60.0, 'dates': 45.0, 'almonds': 25.0, 'sesame': 10.0, 'flax': 10.0, 'pumpkinseed': 10.0, 'dish:sprouts': 60.0, 'dish:sattu': 60.0, 'curd': 150.0, 'oats': 80.0, 'cornflakes': 60.0, 'muesli': 80.0, 'H012': 40.0, 'B002': 70.0, 'B021': 60.0, 'B010': 60.0, 'B013': 60.0, 'B020': 70.0, 'L003': 100.0, 'M004': 100.0, 'N003': 225.0, 'S006': 225.0};

/// A normal helping of a staple in one meal (owner request 2026-12-26: nobody sits down to 7 rotis or 10 idlis): 4 rotis,
/// 3 bhakris, 450 g cooked rice, 6 idlis, 3 dosas, 4 chillas or theplas. A day is planned within these first, with the
/// slots marked extra making up the energy; only a day that cannot reach its targets that way uses the slots' own limits.
/// Levlofit's own rule of thumb, not a published limit.
const _helping = {'A015': 150.0, 'A019': 120.0, 'A005': 120.0, 'A003': 120.0, 'dish:idli': 90.0, 'dish:dosa': 105.0, 'dish:ragi-dosa': 105.0, 'dish:besan-chilla': 120.0, 'dish:moong-chilla': 120.0, 'dish:thepla': 120.0};

/// Planner food -> its USDA FoodData Central row (CC0; data/fdc/planner_map.csv, built by data/build_foods_fdc.py into
/// 20261025200000_foods_usda_fdc.sql; a test keeps the two in step). The planner uses these first. A food without a
/// USDA record (ragi A010) falls back to its IFCT row, which the database shows only where IFCT is allowed (local
/// development), so in a release it simply drops out.
const plannerFdcCodes = {
  'A015': 'FDC169756', 'A019': 'FDC168893', 'A005': 'FDC168943', 'A003': 'FDC169702', 'B013': 'FDC174284', 'B021': 'FDC172436',
  'B010': 'FDC174256', 'B020': 'FDC173744', 'B002': 'FDC173756', 'X001': 'FDC174275', 'H012': 'FDC172430', 'L002': 'FDC171265',
  'M004': 'FDC173424', 'N003': 'FDC171077', 'curd': 'FDC171284', 'E012': 'FDC173944', 'E049': 'FDC169926', 'E028': 'FDC173044', 'E001': 'FDC171688',
  'E047': 'FDC169097', 'D036': 'FDC169986', 'D056': 'FDC169260', 'C015': 'FDC169975', 'C033': 'FDC168462', 'F002': 'FDC170393',
  'D043': 'FDC168409', 'D076': 'FDC170457', 'T012': 'FDC171025', 'T006': 'FDC172337',
  // 20261103100000_foods_fdc_breakfast.sql (data/fdc/breakfast_map.csv): cereals, and dish ingredients that had only
  // IFCT rows, so upma, besan chilla, thepla, daliya and sprouts reach a release. Whole moong (B011, for sprouts) is
  // the same USDA record as B010.
  'oats': 'FDC173904', 'cornflakes': 'FDC174648', 'muesli': 'FDC169076', 'A021': 'FDC170688', 'A022': 'FDC168933',
  'B001': 'FDC174288', 'B011': 'FDC174256',
  // 20261227100000_foods_fdc_staples.sql (data/fdc/staples_map.csv): foods a release lacked, and more variety. Poha is rice,
  // parboiled and pressed flat, so it reads the rice record.
  'A011': 'FDC169756', 'B003': 'FDC174259', 'A023': 'FDC168927', 'L003': 'FDC172223', 'S006': 'FDC171952', 'B005': 'FDC173758', 'tofu': 'FDC172448', 'hungcurd': 'FDC171304',
  'lauki': 'FDC169232', 'turai': 'FDC168414', 'karela': 'FDC168393', 'brinjal': 'FDC169228', 'beans': 'FDC169961', 'peas': 'FDC170419',
  'capsicum': 'FDC170427', 'pumpkin': 'FDC168448', 'mushroom': 'FDC169251', 'sarson': 'FDC169256', 'beetroot': 'FDC169145', 'sweetpotato': 'FDC168482',
  'mango': 'FDC169910', 'pomegranate': 'FDC169134', 'dates': 'FDC168191', 'bread': 'FDC172688', 'sesame': 'FDC170150', 'flax': 'FDC169414',
  'pumpkinseed': 'FDC170556', 'almonds': 'FDC170567',
};

/// Every food the planner may use (planner codes and their USDA rows), for one database read.
final plannerCodes = [..._catalogue.keys.where((c) => !c.startsWith('dish:')), ..._dishOnlyCodes, ...plannerFdcCodes.values];

/// Database rows keyed by planner code: the USDA row when it is visible, else the planner code's own row. The planner's
/// rules (portions, soya cap, display names) stay keyed by planner code.
Map<String, Food> plannerFoods(Iterable<Map<String, dynamic>> rows) {
  final byCode = {for (final r in rows) r['code'] as String: r};
  return withDishes({
    for (final k in [..._catalogue.keys, ..._dishOnlyCodes])
      if (byCode[plannerFdcCodes[k]] ?? byCode[k] case final r?) k: foodFromRow({...r, 'code': k}),
  });
}

/// Everyday staples by region (owner request 2026-10-27): Levlofit's own grouping of the planner's grains, dals and
/// fish, used as a preference in the weekday rotation, never as a rule. 'any' (or null) mixes all regions.
/// How the protein target was worked out, for the Fuel card. Plan engine 3.8 counts protein on the weight at BMI 30
/// for the person's height when their BMI is 30 or more (Weijs 2025), and stores that weight as proteinWeightKg (null on
/// full body weight); older plans and anyone under BMI 30 show plain g per kg.
String proteinBasis(Map<String, dynamic> nutrition) {
  final perKg = nutrition['proteinPerKg'];
  final ref = nutrition['proteinWeightKg'] as num?;
  // Engine 3.9: the useful range, 1.6 to 2.2 g per kg (Morton 2018); older plans have none.
  final range = nutrition['proteinRangeG'];
  final upTo = range is List && range.length == 2 && (range[1] as num) > (nutrition['proteinG'] as num? ?? 0) ? ', range ${range[0]} to ${range[1]} g' : '';
  if (ref == null) return '$perKg g per kg$upTo';
  return '$perKg g per kg of ${ref % 1 == 0 ? ref.toInt() : ref} kg (BMI 30 weight)$upTo';
}

// ---- energy working (plan engine 3.5) ---------------------------------------------------------------------------

const _activityNames = {'sedentary': 'mostly sitting', 'light': 'light', 'active': 'on your feet', 'very_active': 'very active'};
String _kcal(num v) => '${v.round()} kcal';

/// The plan engine's energy working as display rows (label, how, value): BMR, the activity factor and what set it,
/// estimated maintenance (TDEE), the goal adjustment and the daily target. Every number is read from the stored plan,
/// never recalculated here. Null for a plan built before engine 3.5, which stored only the target.
List<(String, String, String)>? energyWorking(Map<String, dynamic> nutrition) {
  final e = nutrition['energy'];
  if (e is! Map || e['maintenanceKcal'] is! num || e['activity'] is! Map || e['goalFactor'] is! num || nutrition['energyKcal'] is! num) return null;
  final a = e['activity'] as Map;
  final f = (e['goalFactor'] as num).toDouble();
  final pct = ((f - 1).abs() * 100).round();
  return [
    if (nutrition['bmrKcal'] is num) ('BMR', 'Mifflin-St Jeor, at rest', _kcal(nutrition['bmrKcal'] as num)),
    (
      'Activity factor',
      a['from'] == 'daily_activity' ? 'set by your day: ${_activityNames[a['dailyActivity']] ?? a['dailyActivity']}' : 'set by ${a['trainingDaysPerWeek']} training days a week',
      '× ${a['factor']}',
    ),
    ('Maintenance (TDEE)', 'estimated: BMR × activity factor', _kcal(e['maintenanceKcal'] as num)),
    if (e['goalAddKcal'] case final num add) ('Goal adjustment', 'extra food to gain weight', '+ ${_kcal(add)}')
    else ('Goal adjustment', f == 1 ? 'none: you eat at maintenance' : f < 1 ? '$pct % below maintenance' : '$pct % above maintenance', '× $f'),
    (
      'Your daily target',
      switch (e['floor']) { 'bmr' => 'raised to your BMR', 'cut_minimum' => 'raised to the minimum for a cut', _ => e['goalAddKcal'] is num ? 'maintenance + extra food' : 'maintenance × goal adjustment' },
      _kcal(nutrition['energyKcal'] as num),
    ),
  ];
}

// ---- kitchen equipment, mess meals and cooking time ----------------------------------------------------------------

/// dietary_profiles.kitchen_equipment, as onboarding and Protocol offer it: (value, title).
const kitchenEquipmentOptions = [
  ('stove', 'Gas stove'),
  ('induction', 'Induction cooktop'),
  ('pressure_cooker', 'Pressure cooker'),
  ('kettle', 'Electric kettle (hot water)'),
  ('multi_kettle', 'Multi-purpose electric kettle (boils and cooks)'),
  ('blender', 'Blender or mixer'),
  ('microwave', 'Microwave'),
  ('fridge', 'Refrigerator'),
];

/// dietary_profiles.mess_meals: meals that come from a hostel or PG mess. Meal index in the planner: 0 to 3.
const messMealOptions = [('breakfast', 'Breakfast'), ('lunch', 'Lunch'), ('snack', 'Evening snack'), ('dinner', 'Dinner')];

/// dietary_profiles.cook_time: (value, title, what it changes).
const cookTimeOptions = [
  ('plenty', 'I can plan ahead', 'Soaked pulses and batters such as idli and dosa are fine'),
  ('short', 'About 30 minutes, nothing ahead', 'No soaking or fermented batters'),
  ('minimal', 'Under 10 minutes', 'Only foods that need no cooking, a kettle or a microwave'),
];

/// The equipment a person has. The saved list when they answered it; otherwise their older kitchen answer
/// (full = stove and pressure cooker, stove_only = stove, no_stove = nothing), so an unchanged account plans as before.
/// 'none' means no personal cooking equipment. Someone who eats from a mess ([mess]) and never answered has none either:
/// a hostel room has no stove unless they say so (owner decision 2026-12-23).
Set<String> equipmentOf(String? kitchen, [List<Object?>? saved, String? custom, List<Object?>? mess]) {
  final list = {...?saved?.whereType<String>()};
  final base = list.isNotEmpty
      ? (list..remove('none'))
      : switch (kitchen) { 'no_stove' => <String>{}, 'stove_only' => {'stove'}, _ => (mess ?? const []).isNotEmpty ? <String>{} : {'stove', 'pressure_cooker'} };
  return {...base, ...customEquipment(custom).used.values};
}

/// Custom equipment words the planner understands, and what they count as. Anything else is kept for Levlofit AI but
/// never assumed by the planner (owner rule: never plan with equipment the person may not have).
const _customWords = {
  'rice cooker': 'multi_kettle', 'electric cooker': 'multi_kettle', 'egg boiler': 'multi_kettle', 'multi-purpose kettle': 'multi_kettle',
  'hot plate': 'induction', 'hotplate': 'induction', 'induction': 'induction', 'electric stove': 'induction',
  'gas stove': 'stove', 'stove': 'stove', 'burner': 'stove', 'pressure cooker': 'pressure_cooker',
  'kettle': 'kettle', 'microwave': 'microwave', 'blender': 'blender', 'mixer': 'blender', 'grinder': 'blender',
  'fridge': 'fridge', 'refrigerator': 'fridge',
};

/// The person's own equipment list (dietary_profiles.kitchen_other, items separated by commas or semicolons): items the
/// planner uses, with what they count as, and the rest, which it does not use.
({Map<String, String> used, List<String> unused}) customEquipment(String? custom) {
  final items = (custom ?? '').split(RegExp(r'[,;\n]')).map((s) => s.trim()).where((s) => s.isNotEmpty).toList();
  final used = <String, String>{}, unused = <String>[];
  for (final item in items) {
    final low = item.toLowerCase();
    final hit = _customWords.entries.where((e) => low.contains(e.key)).firstOrNull;
    if (hit == null) {
      unused.add(item);
    } else {
      used[item] = hit.value;
    }
  }
  return (used: used, unused: unused);
}

/// One line under the custom equipment box: what the planner will and will not use.
String? customEquipmentNote(String? custom) {
  final c = customEquipment(custom);
  if (c.used.isEmpty && c.unused.isEmpty) return null;
  final names = {for (final (k, t) in kitchenEquipmentOptions) k: t.toLowerCase()};
  return [
    if (c.used.isNotEmpty) 'Used for meals: ${c.used.entries.map((e) => '${e.key} (as ${names[e.value]})').join(', ')}.',
    if (c.unused.isNotEmpty) 'Not used for planning (kept for Levlofit AI): ${c.unused.join(', ')}.',
  ].join(' ');
}

const _heat = [{'stove'}, {'induction'}];
const _pressure = [{'stove', 'pressure_cooker'}, {'induction', 'pressure_cooker'}];
const _noCook = [<String>{}];

/// Ways each planner food can be made at home; any one is enough. Levlofit kitchen conventions, not tested recipes:
/// a kettle soaks poha and soya chunks in boiling water; a multi-purpose kettle also boils eggs and cooks rice and
/// quick dals; a microwave cooks rice, vegetables, soya chunks and poha. Foods not listed need a stove or induction.
const _makeWith = <String, List<Set<String>>>{
  'L002': _noCook, 'H012': _noCook, 'L003': _noCook, 'D043': _noCook, // milk, peanuts, paneer, cucumber salad
  'E012': _noCook, 'E049': _noCook, 'E028': _noCook, 'E001': _noCook, 'E047': _noCook, // fruit
  'dish:sprouts': _noCook, // sprouted at home over a day; nothing is cooked
  'curd': _noCook, 'dish:sattu': _noCook, // curd as bought or set at home; sattu stirred into water or milk
  'cornflakes': _noCook, 'muesli': _noCook, // a bowl with milk
  'tofu': _noCook, 'hungcurd': _noCook, 'mango': _noCook, 'pomegranate': _noCook, 'dates': _noCook, 'bread': _noCook, 'sesame': _noCook, 'flax': _noCook, 'pumpkinseed': _noCook, 'almonds': _noCook,
  // Oats soften in just-boiled water or milk, or soaked overnight with nothing at all (2026-12-22, the no-cook day).
  'oats': [{'stove'}, {'induction'}, {'microwave'}, {'kettle'}, {'multi_kettle'}, <String>{}],
  'B021': _pressure, 'B020': _pressure, 'B002': _pressure, 'B005': _pressure, // toor dal, kidney beans, black chickpeas, lobia
  'A015': [{'stove'}, {'induction'}, {'microwave'}, {'multi_kettle'}], // rice
  'B010': [{'stove'}, {'induction'}, {'multi_kettle'}], 'B013': [{'stove'}, {'induction'}, {'multi_kettle'}], // moong, masoor dal
  'M004': [{'stove'}, {'induction'}, {'multi_kettle'}], // boiled eggs
  'X001': [{'stove'}, {'induction'}, {'microwave'}, {'multi_kettle'}, {'kettle'}], // soya chunks
  'dish:poha': [{'stove'}, {'induction'}, {'microwave'}, {'kettle'}, {'multi_kettle'}], // poha soaks in hot water
  'D036': [{'stove'}, {'induction'}, {'microwave'}], 'D056': [{'stove'}, {'induction'}, {'microwave'}],
  'C015': [{'stove'}, {'induction'}, {'microwave'}], 'C033': [{'stove'}, {'induction'}, {'microwave'}],
  'F002': [{'stove'}, {'induction'}, {'microwave'}], 'D076': [{'stove'}, {'induction'}, {'microwave'}],
  'lauki': [{'stove'}, {'induction'}, {'microwave'}], 'beans': [{'stove'}, {'induction'}, {'microwave'}], 'peas': [{'stove'}, {'induction'}, {'microwave'}],
  'pumpkin': [{'stove'}, {'induction'}, {'microwave'}], 'beetroot': [{'stove'}, {'induction'}, {'microwave'}], 'sweetpotato': [{'stove'}, {'induction'}, {'microwave'}],
};

/// Made the day before: soaked pulses, sprouts and fermented batters.
const _ahead = {'B020', 'B002', 'B005', 'dish:sprouts', 'dish:idli', 'dish:dosa', 'dish:ragi-dosa', 'dish:moong-chilla'};
const _quick = {'kettle', 'microwave'}; // the only equipment a 'minimal' cooking time uses

/// Whether [code] can be made at home with [have] in the time the person has.
bool canMake(String code, Set<String> have, {String? cookTime}) {
  if ((cookTime == 'short' || cookTime == 'minimal') && _ahead.contains(code)) return false;
  return (_makeWith[code] ?? _heat).any((way) => have.containsAll(way) && (cookTime != 'minimal' || way.every(_quick.contains)));
}

/// The older dietary_profiles.kitchen value that matches [have], so older readers stay consistent.
String legacyKitchen(Set<String> have) {
  final heat = have.contains('stove') || have.contains('induction');
  return heat && have.contains('pressure_cooker') ? 'full' : heat ? 'stove_only' : 'no_stove';
}

/// The saved list for [have]: sorted, or ['none'] for no personal cooking equipment.
List<String> equipmentList(Set<String> have) => have.isEmpty ? const ['none'] : ([...have]..sort());

/// Older entry point (B6): whether the old kitchen answer can make [code].
bool fitsKitchen(String code, {String? kitchen, String? cookTime}) => canMake(code, equipmentOf(kitchen), cookTime: cookTime);

/// The planner's foods the person can make at home with the old kitchen answer (every meal made at home).
Map<String, Food> foodsForKitchen(Map<String, Food> foods, {String? kitchen, String? cookTime}) =>
    {for (final e in foods.entries) if (fitsKitchen(e.key, kitchen: kitchen, cookTime: cookTime)) e.key: e.value};

/// Per planner meal (0 breakfast, 1 lunch, 2 evening snack, 3 dinner), the foods it may use: a mess meal any food a
/// mess kitchen serves (everything), a meal made at home only what [have] and [cookTime] allow. Null when nothing
/// is restricted, so an unchanged full kitchen plans exactly as before.
Map<int, Set<String>>? mealCodes(Iterable<String> codes, {required Set<String> have, String? cookTime, List<String> messMeals = const []}) {
  final home = {for (final c in codes) if (canMake(c, have, cookTime: cookTime)) c};
  if (home.length == codes.toSet().length) return null;
  return {
    for (final (i, (key, _)) in messMealOptions.indexed)
      if (!messMeals.contains(key)) i: home,
    beforeIndex: home, // carried from the room, never from the mess
  };
}

/// Mess foods to ask for when a mess meal is short on protein, only those the person can eat (diet, allergies,
/// own exclusions): "dal, soya chunks or chicken".
String messProteinHint(Set<String> excluded, [List<String> custom = const []]) {
  const options = [('dal', <String>[]), ('paneer', ['dairy']), ('curd', ['dairy']), ('eggs', ['egg']), ('chicken', ['poultry']), ('fish', ['fish']), ('soya chunks', ['soy'])];
  final ok = [
    for (final (name, tags) in options)
      if (!tags.any(excluded.contains) && !custom.any((c) => c.trim().isNotEmpty && name.contains(c.trim().toLowerCase()))) name,
  ];
  if (ok.length == 1) return ok.single;
  return '${ok.sublist(0, ok.length - 1).join(', ')} or ${ok.last}';
}

/// The line above the meal plan when the kitchen, cooking time or mess narrows it; null when nothing does.
String? kitchenNote(Set<String> have, String? cookTime, [List<String> messMeals = const []]) {
  final full = have.containsAll(['stove', 'pressure_cooker']) || have.containsAll(['induction', 'pressure_cooker']);
  final kit = have.isEmpty
      ? 'no cooking equipment'
      : full
      ? null
      : 'your ${[for (final (k, t) in kitchenEquipmentOptions) if (have.contains(k)) t.toLowerCase()].join(', ')}';
  final mess = [for (final (k, t) in messMealOptions) if (messMeals.contains(k)) t.toLowerCase()];
  final parts = [
    ?kit,
    if (cookTime == 'short') 'about 30 minutes a meal with nothing made ahead',
    if (cookTime == 'minimal') 'under 10 minutes a meal',
  ];
  final home = parts.isEmpty ? null : 'Meals you make are planned for ${parts.join(' and ')}.';
  final fromMess = mess.isEmpty ? null : 'Your ${mess.join(', ')} ${mess.length == 1 ? 'comes' : 'come'} from the mess: pick the closest items there.';
  return home == null && fromMess == null ? null : '${[?home, ?fromMess].join(' ')} Change it in Your plan.';
}

/// How to make a home meal with a kettle, multi-purpose kettle, microwave or blender, when that is what the person
/// has instead of a stove; null when they have a stove or induction, or nothing applies.
String? prepNote(PlanMeal m, Set<String> have) {
  if (have.contains('stove') || have.contains('induction')) return null;
  final codes = {for (final i in m.items) i.code};
  final tips = [
    if (have.contains('kettle') || have.contains('multi_kettle'))
      if (codes.contains('dish:poha')) 'Poha: cover with just-boiled water from the kettle for 3 to 4 minutes, drain, add lemon, salt and peanuts.',
    if (have.contains('kettle') || have.contains('multi_kettle') || have.contains('microwave'))
      // A plain kettle is for water only, so hot milk needs one of the other two.
      if (codes.contains('oats')) 'Oats: stir into just-boiled water${have.contains('multi_kettle') || have.contains('microwave') ? ' or hot milk' : ''}, cover for 3 to 4 minutes.',
    if (have.contains('kettle') || have.contains('multi_kettle') || have.contains('microwave'))
      if (codes.contains('X001')) 'Soya chunks: soak in boiling water for 10 minutes, squeeze out the water, then season.',
    if (!have.contains('kettle') && !have.contains('multi_kettle') && !have.contains('microwave'))
      if (codes.contains('oats')) 'Oats: soak overnight in milk, curd or water in a covered bowl, then eat cold with the fruit.',
    if (codes.contains('dish:sattu')) 'Sattu: stir into a glass of water with lemon and a pinch of salt and roasted jeera, or into milk. No cooking.',
    if (have.contains('multi_kettle') && codes.intersection({'A015', 'B010', 'B013', 'M004'}).isNotEmpty)
      'Rice, dal and eggs cook in the multi-purpose kettle: follow its manual for water and time.',
    if (have.contains('microwave') && codes.intersection({'A015', 'D036', 'D056', 'C015', 'C033', 'F002', 'D076'}).isNotEmpty)
      'Rice and vegetables cook in a microwave-safe bowl with a little water, covered, stirring halfway.',
    if (have.contains('blender') && codes.contains('L002') && codes.any((c) => c.startsWith('E')))
      'With a blender, the milk and fruit make a smoothie.',
  ];
  return tips.isEmpty ? null : tips.join(' ');
}

// ---- pre- and post-workout meals ----------------------------------------------------------------------------------

/// When a session usually starts for each profiles.training_time, in hours (Levlofit conventions).
const trainingHour = {'early_morning': 6.0, 'morning': 10.0, 'midday': 13.0, 'evening': 18.0, 'night': 20.5};

double _hourOf(String time) {
  final m = RegExp(r'^(\d+)(?::(\d+))? (am|pm)$').firstMatch(time);
  if (m == null) return -1;
  final h = int.parse(m.group(1)!) % 12 + (m.group(3) == 'pm' ? 12 : 0);
  return h + int.parse(m.group(2) ?? '0') / 60;
}

String _clock(double hour) {
  final h = hour.floor(), min = ((hour - h) * 60).round();
  return '${h % 12 == 0 ? 12 : h % 12}${min == 0 ? '' : ':${min.toString().padLeft(2, '0')}'} ${h < 12 ? 'am' : 'pm'}';
}

typedef WorkoutDay = ({List<PlanMeal> meals, int? pre, int? post, String note});

/// A training day's meals with the pre- and post-workout meals marked (owner request 2026-10-29). These are the
/// day's planned meals, never extra food: the meal 1 to 3 hours before the session is the pre-workout meal and the
/// first meal up to 4 hours after it the post-workout one. When no meal falls before an early session, a piece of
/// fruit from the day's plan moves to just before it (same food, same totals). The Handbook's meal-timing chapter
/// (Kerksick 2017) is the basis: when daily calories and protein are met, exact timing matters little.
WorkoutDay workoutDay(List<PlanMeal> meals, String? trainingTime) {
  const why = 'They are part of your planned food, not extra. When your daily calories and protein are met, exact timing matters little.';
  // No fixed time ("It varies", or an older plan): mark the meals for the most common session, and say so.
  final known = trainingHour.containsKey(trainingTime);
  final start = trainingHour[trainingTime] ?? trainingHour['evening']!;
  final list = [...meals]..sort((a, b) => _hourOf(a.time).compareTo(_hourOf(b.time)));
  int? pre = list.indexWhere((m) => m.name == beforeName);
  if (pre < 0) pre = list.lastIndexWhere((m) => _hourOf(m.time) >= start - 3 && _hourOf(m.time) <= start - 1);
  if (pre < 0) {
    pre = null;
    // Fruit nearest before the session, else the first fruit of the day.
    final fruitAt = [for (final (i, m) in list.indexed) if (m.items.any((it) => it.code.startsWith('E'))) i];
    if (fruitAt.isNotEmpty) {
      final before = fruitAt.where((i) => _hourOf(list[i].time) < start).toList();
      final from = before.isNotEmpty ? before.last : fruitAt.first;
      final fruit = list[from].items.firstWhere((it) => it.code.startsWith('E'));
      list[from] = (name: list[from].name, time: list[from].time, items: [...list[from].items]..remove(fruit));
      if (list[from].items.isEmpty) list.removeAt(from);
      final meal = (name: beforeName, time: _clock(start - 0.75), items: [fruit]);
      final at = list.indexWhere((m) => _hourOf(m.time) > start - 0.75);
      list.insert(at < 0 ? list.length : at, meal);
      pre = list.indexOf(meal);
    }
  }
  var post = list.indexWhere((m) => _hourOf(m.time) >= start + 1 && _hourOf(m.time) <= start + 4);
  final late = post < 0;
  if (late) post = list.length - 1; // a late session: the last meal of the day, eaten after training
  // A protein shake belongs after the session: for an evening session the snack it is planned into comes before it.
  if (pre != null && pre != post) {
    final shakes = list[pre].items.where((it) => it.unit == 'scoop').toList();
    if (shakes.isNotEmpty) {
      list[pre] = (name: list[pre].name, time: list[pre].time, items: list[pre].items.where((it) => it.unit != 'scoop').toList());
      list[post] = (name: list[post].name, time: list[post].time, items: [...shakes, ...list[post].items]);
    }
  }
  final when = _clock(start);
  final note = '${known ? 'Training around $when' : 'Your training time varies, so this assumes about $when (set a time in Your plan for a better fit)'}: '
      '${pre == null ? '' : '${list[pre].name} is your pre-workout meal and '}'
      '${list[post].name} your post-workout meal${late ? ' (eat it after training)' : ''}. $why';
  return (meals: list, pre: pre, post: post, note: note);
}

const cuisineRegions = ['any', 'north', 'south', 'east', 'west'];

/// dietary_profiles.cuisine_region holds 'any' or several regions joined by commas ("north,south", migration
/// 20261029600000): people often eat from more than one. The planner prefers the staples of every listed region.
Set<String> regionsOf(String? value) => {for (final r in (value ?? 'any').split(',')) if (regionStaples.containsKey(r)) r};

/// The stored value after tapping [region]: Mixed clears the list, a region is added or removed.
String toggleRegion(String? value, String region) {
  if (region == 'any') return 'any';
  final s = regionsOf(value);
  if (!s.remove(region)) s.add(region);
  return s.isEmpty ? 'any' : [for (final r in cuisineRegions) if (s.contains(r)) r].join(',');
}

bool regionSelected(String? value, String region) => region == 'any' ? regionsOf(value).isEmpty : regionsOf(value).contains(region);
const regionStaples = <String, Set<String>>{
  'north': {'A019', 'A003', 'B020', 'B002', 'L003', 'dish:besan-chilla', 'dish:moong-chilla', 'dish:poha', 'dish:thepla', 'dish:sattu', 'sarson'},
  'south': {'A015', 'A010', 'B021', 'B010', 'beans', 'brinjal', 'dish:idli', 'dish:dosa', 'dish:ragi-dosa', 'dish:upma', 'curd'},
  'east': {'A015', 'A011', 'B013', 'S006', 'dish:poha', 'dish:vermicelli', 'dish:upma', 'dish:sattu'},
  'west': {'A005', 'A003', 'A011', 'B010', 'B021', 'dish:poha', 'dish:thepla', 'dish:besan-chilla', 'dish:upma'},
};

enum _Scale { protein, energy, fixed }

/// [prefer]: rotate among the first n allowed codes when any of them fit the diet (lean proteins first).
/// [floor]: the smallest portion the planner may trim to when a day runs over its energy target.
/// [dense]: a top-up slot that takes the most protein-dense allowed food and starts empty.
typedef _Slot = ({List<String> codes, double base, double min, double max, double floor, double step, _Scale scale, int prefer, bool dense});

_Slot _s(List<String> codes, double base, double min, double max, _Scale scale, {double step = 5, int prefer = 99, double? floor, bool dense = false}) =>
    (codes: codes, base: base, min: min, max: max, floor: floor ?? min, step: step, scale: scale, prefer: prefer, dense: dense);

typedef _Template = (String, String, List<_Slot>, double);

// Meal templates: (name, usual time, slots, share of the day's oil).
final _meals = <_Template>[
  ('Breakfast', '8 am', [
    // A breakfast dish, rotated through the week (never roti and sabzi at 8 am).
    // Packaged cereals (oats, corn flakes, muesli) and daliya sit among the cooked dishes (owner request 2026-11-03, confirmed 2026-12-29).
    _s(['dish:poha', 'oats', 'dish:idli', 'dish:besan-chilla', 'cornflakes', 'dish:upma', 'dish:dosa', 'muesli', 'dish:moong-chilla',
        'dish:daliya', 'dish:thepla', 'dish:ragi-dosa', 'dish:vermicelli', ..._breakfastFallback], 60, 30, 150, _Scale.energy, floor: 20),
    // Eggs or paneer bhurji only when the day needs the protein; the breakfast dish and milk come first.
    _s(['M004', 'L003', 'curd', 'dish:sattu', 'tofu'], 0, 0, 150, _Scale.protein, floor: 0, dense: true),
    _s(['L002'], 200, 200, 200, _Scale.fixed, step: 200, floor: 200),
    _s(['E012', 'E049', 'E028', 'E001'], 120, 120, 120, _Scale.fixed, floor: 120),
    _seeds,
    _s(['H012'], 0, 0, 40, _Scale.energy, floor: 0), // a handful of peanuts, only on a high-energy day
  ], 0.2),
  ('Lunch', '1 pm', [
    // One grain at lunch, rice or roti or bhakri, as the region eats it (owner request 2026-10-28: not both).
    _s(['A015', 'A019', 'A005', 'dish:sattu'], 100, 50, 200, _Scale.energy, floor: 20),
    _s(['B021', 'B010', 'B013', 'B020', 'B002', 'B005', 'dish:sprouts'], 40, 30, 90, _Scale.protein),
    _s(['D036', 'D056', 'C015', 'F002', 'C033', 'beans', 'lauki', 'brinjal', 'pumpkin', 'turai', 'karela', 'capsicum'], 150, 150, 150, _Scale.fixed),
    _s(['D043', 'beetroot'], 100, 100, 100, _Scale.fixed),
    // Protein at lunch too, only when the day needs it: a high target cannot all sit on the dinner plate.
    _s(['M004', 'L003', 'N003', 'S006', 'tofu', 'hungcurd'], 0, 0, 150, _Scale.protein, floor: 0, dense: true),
    // A katori of curd with lunch: calcium, and an everyday habit. Left out, never halved, on a tight day.
    _s(['curd'], 100, 100, 100, _Scale.fixed, step: 100, floor: 0),
  ], 0.4),
  ('Evening snack', '5 pm', [
    // Slot max 150 g for a bowl of curd; every other snack keeps its own cap (_maxPortion: 60 g sprouts as before).
    _s(['dish:sprouts', 'B002', 'H012', 'dish:sattu', 'curd', 'hungcurd', 'almonds'], 30, 20, 150, _Scale.protein),
    _s(['E028', 'E047', 'E012', 'E049', 'pomegranate', 'mango'], 120, 120, 120, _Scale.fixed, floor: 120),
    _s(['L002'], 200, 200, 200, _Scale.fixed, step: 200, floor: 0), // a glass of milk or chaas for those who take dairy; left out, never halved, on a tight day
    _s(['muesli', 'oats', 'dish:sattu'], 0, 0, 80, _Scale.energy, floor: 0), // a bowl beside the snack, only on a high-energy day
  ], 0.0),
  ('Dinner', '8 pm', [
    _s(['A019', 'A005', 'A003', 'dish:sattu', 'H012'], 60, 30, 180, _Scale.energy, floor: 20),
    _s(['N003', 'S006', 'L003', 'M004', 'tofu', 'X001', 'B020', 'B005', 'B013', 'B002', 'dish:sprouts'], 100, 25, 220, _Scale.protein, prefer: 5),
    _s(['C033', 'D076', 'C015', 'D036', 'D056', 'beans', 'peas', 'lauki', 'capsicum', 'mushroom', 'sarson', 'pumpkin', 'brinjal', 'curd'], 150, 150, 150, _Scale.fixed),
    // Used only when the day is still short of protein: the densest food the person can eat, within its caps, as a
    // second dinner dish (a katori of dal or soya curry), never as a 5 pm curry.
    _s(['X001', 'L003', 'B013', 'B010', 'B021'], 0, 0, 100, _Scale.protein, floor: 0, dense: true), // no eggs: the slot above has them
    _s(['A015'], 0, 0, 100, _Scale.energy, floor: 0), // rice beside the rotis, only on a high-energy day
  ], 0.4),
];

/// A tablespoon of roasted seeds with breakfast: zinc, calcium, magnesium and good fats. Left out on a tight day.
final _seeds = _s(['sesame', 'pumpkinseed', 'flax'], 10, 10, 10, _Scale.fixed, step: 10, floor: 0);

/// The meal the plan adds before an early or a midday session, after the four of every day so their places never move.
const beforeName = 'Before training', beforeIndex = 4;

/// The evening snack of someone who trains after it, planned as the pre-workout meal: easy carbohydrate, a little protein,
/// little fat and fibre (Handbook, the meal-timing chapter; Kerksick 2017). The amounts are Levlofit's own rule.
final _preSnack = [
  _s(['E012', 'mango', 'E001', 'E047'], 120, 120, 120, _Scale.fixed, floor: 120),
  _s(['bread', 'cornflakes', 'oats', 'dates'], 40, 30, 60, _Scale.energy, floor: 30),
  _s(['L002'], 200, 200, 200, _Scale.fixed, step: 200, floor: 0),
];

/// The same on a day under [_smallDay] kcal, where the bread may be left out: the fruit is enough.
const _smallDay = 1600;
final _smallCarb = _s(['bread', 'cornflakes', 'oats', 'dates'], 40, 30, 60, _Scale.energy, floor: 0);

/// The day's templates. [training]: a profiles.training_time on a training day, null on a rest day. Every training day has
/// a pre-workout meal, and no meal falls into the session or right before it (owner request 2026-12-27).
List<_Template> _templates(String? training) {
  if (training == null) return _meals;
  _Template at(int i, {String? time, List<_Slot>? slots}) => (_meals[i].$1, time ?? _meals[i].$2, slots ?? _meals[i].$3, _meals[i].$4);
  final before = _clock(trainingHour[training] == 13 ? 12 : (trainingHour[training] ?? 18) - 0.75);
  return switch (training) {
    // Half asleep: a fruit is enough, and breakfast follows. It is breakfast's own fruit, eaten first.
    'early_morning' => [at(0, slots: [for (final s in _meals[0].$3) if (s.codes.first != 'E012') s]), ..._meals.skip(1), (beforeName, before, [_preSnack[0]], 0.0)],
    // Breakfast two hours before is the pre-workout meal: no nuts, seeds or heavy extra in it.
    'morning' => [at(0, slots: [for (final s in _meals[0].$3) if (!identical(s, _seeds) && s.codes.first != 'H012') s]), ..._meals.skip(1)],
    'midday' => [at(0), at(1, time: '2:30 pm'), at(2, time: '6 pm', slots: [for (final s in _meals[2].$3) if (s.codes.first != 'E028') s]), at(3, time: '8:30 pm'), (beforeName, before, [_preSnack[0], _preSnack[1]], 0.0)],
    'night' => [at(0), at(1), at(2, time: '7 pm', slots: _preSnack), at(3, time: '9:45 pm')],
    _ => [at(0), at(1), at(2, slots: _preSnack), at(3)],
  };
}

/// Monthly food budget, asked with the diet type (onboarding, protocol, Build my plate) (owner request 2026-10-28:
/// a month, not a day, plus the person's own amount as 'custom'). The bands are [budgetTier]'s daily cut-offs times
/// 30. (dietary_profiles.budget_tier, title, what it adds)
const budgetOptions = [
  ('low', 'Under Rs 4,500 a month', 'Dals, grains, eggs, milk and seasonal vegetables and fruit'),
  ('medium', 'Rs 4,500 to 9,000 a month', 'Adds paneer, tofu, chicken, fish, almonds and more fruit'),
  ('high', 'Over Rs 9,000 a month', 'Every food in the planner'),
];

/// The foods under a budget, without those this way of eating leaves out: no chicken offered to a vegetarian (new-user walk 2026-12-29).
String budgetFoods(String foods, String? diet) => foods
    .replaceAll(RegExp(switch (diet) { 'vegan' => r'(?:paneer|chicken|fish|eggs|milk)(?:, | (?=and ))', 'vegetarian' => r'(?:chicken|fish|eggs), ', 'eggitarian' => r'(?:chicken|fish), ', _ => r'(?!)' }), '');

/// The database keeps the person's own budget per day (budget_max_inr, 0 to 10,000); people enter it per month.
int dailyFromMonthly(int monthly) => (monthly / 30).round().clamp(0, 10000);
int monthlyFromDaily(int daily) => daily * 30;

/// "Rs 6,000 a month", with Indian digit grouping for thousands and lakhs.
String rupeesAMonth(int monthly) {
  final s = '$monthly';
  final last3 = s.length <= 3 ? s : s.substring(s.length - 3);
  var rest = s.length <= 3 ? '' : s.substring(0, s.length - 3);
  final groups = <String>[];
  while (rest.length > 2) {
    groups.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  if (rest.isNotEmpty) groups.insert(0, rest);
  return 'Rs ${[...groups, last3].join(',')} a month';
}

/// Regional cuisine for the meal plan (dietary_profiles.cuisine_region, title, typical dishes).
const regionOptions = [
  ('north', 'North Indian', 'Roti, dal, paneer, chilla'),
  ('south', 'South Indian', 'Idli, dosa, rice, dal'),
  ('east', 'East Indian', 'Rice, fish, poha'),
  ('west', 'West Indian', 'Thepla, poha, bhakri'),
  ('any', 'Mixed', 'A bit of every region'),
];

/// "North Indian + South Indian", or Mixed.
String regionLabel(String? value) {
  final s = regionsOf(value);
  return s.isEmpty ? 'Mixed' : [for (final (k, title, _) in regionOptions) if (s.contains(k)) title].join(' + ');
}

/// Budget tier from the protocol: low, medium, high, or the user's own rupee range. For a custom range the
/// tier follows its upper end (under ₹150 a day budget foods only, under ₹300 adds paneer, chicken, fish
/// and pricier fruit). These bands are a Levlofit rule of thumb, not a published price list.
int budgetTier(String? tier, int? maxInr) => switch (tier) {
      'low' => 1,
      'high' => 3,
      'custom' => maxInr == null ? 2 : (maxInr < 150 ? 1 : (maxInr < 300 ? 2 : 3)),
      _ => 2,
    };

/// ICMR-NIN 2024: 27 g fats and oils at 2000 kcal ("My Plate", p.24); visible fat 20-50 g a day by energy and
/// activity (p.72). Scaling with energy and the 20 to 30 g a day range are Levlofit's own rules within that.
double oilGrams(double kcal) => (27 * kcal / 2000).clamp(20.0, 30.0).roundToDouble();

/// Software acceptance checks for a planned day: energy within ±5% of the plan's target and at least 90% of its
/// protein. They decide whether the app may say a day meets the targets; they are not medical advice.
const kcalTolerance = 0.05;
const minProteinShare = 0.90;

/// A plan from before engine 3.14, whose protein target could ask for more than the person's food brings.
bool oldProteinRule(Object? engineVersion) => olderEngine(engineVersion, 14);

/// A plan from before engine 3.15 with two or more strength goals: one of them waits, or has days of its own, where a new plan
/// trains them in the same sessions. A doctor's hold keeps one goal in every plan.
bool separateGoals(Map<String, dynamic> plan) =>
    olderEngine(plan['engineVersion'], 15) && plan['medicalHold'] != true && ((plan['goals'] as List?) ?? const []).where((g) => (g as Map)['kind'] == 'strength').length > 1;

/// Whether [engineVersion] is a known version before 3.[minor].
bool olderEngine(Object? engineVersion, int minor) {
  final v = [for (final x in '$engineVersion'.split('.')) int.tryParse(x) ?? -1];
  return v.length > 1 && v[0] >= 0 && (v[0] < 3 || v[0] == 3 && v[1] < minor);
}

/// Total fat at or under 30% of energy for adults: WHO guideline on total fat intake (2023) and ICMR-NIN Dietary
/// Guidelines for Indians (2024). Used only for a guidance message; it never changes the plan or its pass flag.
const maxFatEnergyShare = 0.30;

/// The guidance shown for a day's fat, separate from the energy and protein checks. [share] is the share of energy
/// from fat (9 kcal per g over the day's energy), or null when it cannot be shown; [unknown] names the planned
/// foods whose fat value is missing, in which case no percentage is given.
List<String> fatGuidance(double? share, List<String> unknown) => [
      if (unknown.isNotEmpty)
        'Fat: not shown for this day, because the fat value is missing for ${unknown.join(', ')}.'
      else if (share != null && share > maxFatEnergyShare)
        'Fat: ${fatShareText(share)} of this day\'s energy comes from fat, above the 30% or less that WHO (2023) and '
            'ICMR-NIN (2024) advise for adults. This is general guidance, not a diagnosis.',
    ];

/// A fat share for display, to one decimal ("about 30.5%"). A share above the 30% limit that would still read
/// "30.0%" at that precision is shown as "just over 30%", so a value over the limit never reads as within it.
String fatShareText(double share) {
  final tenths = (share * 1000).round() / 10;
  if (share > maxFatEnergyShare && tenths <= maxFatEnergyShare * 100) return 'just over ${(maxFatEnergyShare * 100).round()}%';
  return 'about ${tenths.toStringAsFixed(1)}%';
}

typedef PlanItem = ({String code, String name, double grams, String unit, double kcal, double protein, double carb, double fat, double fiber});
typedef PlanMeal = ({String name, String time, List<PlanItem> items});

/// Whether the day meets the targets, and if not, why and what the person could change. Never a silent miss.
/// [proteinCeiling]: when computed, the most protein any day the planner can show reaches within the energy limit
/// (+5%): one allowed food per template slot, portions in the planner's kitchen steps between each slot's floor and
/// cap, the soya limit and the budget tier (see [templateProteinCeiling]). It is a limit of Levlofit's planning
/// rules and food list, not a nutritional maximum. Null when the day passed without needing the search.
/// [hitStepLimit]: the portion adjustment stopped at its step limit, so no claim about smallest or largest portions
/// is made from it.
/// [fatEnergyShare]: share of the day's energy from fat (0 to 1), or null when a planned food's fat is unknown.
/// [guidance]: messages that inform without affecting [feasible] (see [fatGuidance]).
typedef DayCheck = ({
  bool feasible,
  double kcalDeviation,
  double proteinShare,
  double? proteinCeiling,
  bool hitStepLimit,
  List<String> issues,
  List<String> options,
  double? fatEnergyShare,
  List<String> guidance,
});
/// Whether a day's food lands on its targets, by the planner's own tolerances.
bool dayOnTarget({required double eatenKcal, required double eatenProtein, required double kcal, required double protein}) =>
    ((eatenKcal - kcal) / kcal).abs() <= kcalTolerance && eatenProtein / protein >= minProteinShare;

/// The weekday the next swap takes a meal from, [now] being the one shown and [own] the day itself. Goes round: first
/// every meal of the week that keeps the day on its targets, then the others, then the day's own meal again.
int nextSwap({required int now, required int own, required String Function(int) title, required bool Function(int) fits}) {
  final seen = {'', title(own)};
  final others = [for (var k = 1; k < 7; k++) (own + k) % 7].where((d) => seen.add(title(d))).toList();
  final round = [own, ...others.where(fits), ...others.where((d) => !fits(d))];
  return round[(round.indexWhere((d) => title(d) == title(now)) + 1) % round.length];
}

typedef DayPlan = ({List<PlanMeal> meals, double kcal, double protein, double carb, double fat, double fiber, DayCheck check});

PlanItem _item(Food f, double g) {
  final (label, _, unit) = _catalogue[f.code] ?? (f.name, 1, 'raw');
  final k = g / 100;
  return (code: f.code, name: label, grams: g, unit: unit, kcal: f.kcal * k, protein: f.protein * k, carb: f.carb * k, fat: f.fat * k, fiber: f.fiber * k);
}

typedef _Pick = (int, _Slot, Food); // meal index, slot, food

/// How many plates a day is chosen from.
const _plates = 40;
/// The second round, for tight days (much protein, little energy), tries plates up to this one before tofu may repeat in a day.
const _repeatsFrom = 240;

/// Foods nobody minds every day; the others should not come twice a day or two days running.
const _everyDay = {'L002', 'curd', 'hungcurd', 'A015', 'A019', 'sesame', 'flax', 'pumpkinseed', 'D043', 'T012', 'T006'};
const _nuts = {'H012', 'almonds', 'sesame', 'flax', 'pumpkinseed'};
const _mains = {'N003', 'S006', 'L003', 'M004', 'tofu', 'X001'};

/// Foods that count as the same one in a day: one leafy green, one moong.
String _family(String code) => switch (code) { 'C033' || 'sarson' => 'greens', 'B010' || 'dish:sprouts' || 'dish:moong-chilla' => 'moong', 'dish:besan-chilla' || 'dish:sattu' || 'B002' => 'chana', _ => code };

/// Cooking costs vitamin C and folate. Vegetables and pulses are planned raw or dry, so only half of theirs is counted: a
/// careful round figure of Levlofit's own, not a lab value.
double microKept(PlanItem i, String key) =>
    key == 'calcium_mg' && i.code == 'C033' ? 0.2 : // spinach: the body takes in about a fifth of what it does from milk (Heaney 1988)
    (key == 'vitamin_c_mg' || key == 'folate_ug') && const {'VEGETABLE', 'DAL', 'GRAIN', 'BREAKFAST DISH'}.contains(itemRole(i)) && i.code != 'bread' ? 0.5 : 1;

/// What [meals] give, in the order of [microKeys]. [per100] is a food's values per 100 g; a missing value adds nothing.
List<double> dayMicros(List<PlanMeal> meals, List<double?>? Function(String code) per100) {
  final got = List.filled(microKeys.length, 0.0);
  for (final i in meals.expand((m) => m.items)) {
    final v = per100(i.code);
    if (v == null) continue;
    for (final (k, x) in v.indexed) {
      if (x != null) got[k] += x * i.grams / 100 * microKept(i, microKeys[k]);
    }
  }
  return got;
}

/// One whole boiled egg is counted as 50 g (a Levlofit kitchen convention), so egg portions move in whole eggs.
double _stepFor(String code, _Slot s) => code == 'M004' ? 50 : (_wholePieces.contains(code) ? _servings[code]!.$1 : (_stepOf[code] ?? s.step));

/// Kitchen steps: 25 g raw rice (about 75 g cooked), half a bowl of dal.
const _stepOf = {'hungcurd': 50.0, 'L003': 25.0, 'N003': 25.0, 'S006': 25.0, 'B005': 17.5, 'bread': 30.0, 'dates': 15.0, 'tofu': 25.0, 'oats': 10.0, 'cornflakes': 10.0, 'muesli': 10.0, 'dish:daliya': 20.0, 'A015': 25.0, 'B021': 15.0, 'B010': 15.0, 'B013': 15.0, 'B020': 17.5, 'B002': 17.5, 'dish:poha': 30.0, 'dish:upma': 25.0, 'dish:vermicelli': 25.0, 'dish:sprouts': 20.0, 'dish:sattu': 10.0, 'curd': 50.0};

/// The smallest portion a plate shows of a food (owner request 2026-10-28: nobody eats 20 g of rice): 50 g raw
/// rice, two rotis or bhakris, one katori of dal, a plate of poha, two idlis, 50 g paneer, 75 g chicken or fish. Slots that start empty
/// (floor 0) may still leave the food out altogether.
const _minServing = {
  'A015': 50.0, 'A019': 60.0, 'A005': 40.0, 'A003': 40.0, 'B021': 30.0, 'B010': 30.0, 'B013': 30.0, 'B020': 35.0, 'B002': 35.0, 'H012': 20.0,
  'oats': 30.0, 'cornflakes': 30.0, 'muesli': 40.0, 'dish:daliya': 40.0, 'dish:poha': 60.0, 'dish:upma': 50.0, 'dish:vermicelli': 50.0, 'dish:idli': 30.0, 'dish:sprouts': 40.0,
  'dish:sattu': 20.0, 'curd': 100.0, 'B005': 35.0, 'hungcurd': 100.0, 'tofu': 75.0, 'bread': 30.0, 'dates': 30.0, 'almonds': 15.0,
  'L003': 50.0, 'N003': 75.0, 'S006': 75.0,
};

/// Lowest portion of [code] in slot [s]: the slot's floor, raised to the food's smallest real serving, on its steps.
double _floorFor(String code, _Slot s) {
  if (s.floor <= 0) return 0;
  final step = _stepFor(code, s);
  return (math.max(s.floor, _minServing[code] ?? 0) / step).ceil() * step;
}

/// The meals of [day] with its swaps ([swaps]: meal -> the weekday it comes from). A swapped meal keeps its foods; its
/// portions move by kitchen steps, inside the planner's servings and limits, until the day is back on its targets.
List<PlanMeal> swappedMeals(List<DayPlan> days, int day, Map<int, int> swaps, {required double kcal, required double protein}) {
  final meals = [for (final (mi, m) in days[day].meals.indexed) days[swaps[mi] ?? day].meals.where((x) => x.name == m.name).map((x) => (name: x.name, time: m.time, items: x.items)).firstOrNull ?? m];
  double sum(double Function(PlanItem) f) => meals.expand((m) => m.items).fold(0.0, (s, i) => s + f(i));
  bool onTarget() => dayOnTarget(eatenKcal: sum((i) => i.kcal), eatenProtein: sum((i) => i.protein), kcal: kcal, protein: protein);
  for (var turn = 0; turn < 60 && !onTarget(); turn++) {
    final dayKcal = sum((i) => i.kcal), dayProtein = sum((i) => i.protein);
    final up = dayKcal < kcal;
    (int, int, double)? best; // meal, item, new grams
    var gap = (dayKcal - kcal).abs();
    for (final mi in swaps.keys.where((mi) => mi < meals.length)) {
      final slots = _slotsOf(meals[mi].name);
      for (final (ii, i) in meals[mi].items.indexed) {
        final slot = i.unit == 'oil' || i.unit == 'scoop' || i.grams <= 0 ? null : slots.where((s) => s.codes.contains(i.code) && i.grams <= _capFor(i.code, s)).firstOrNull;
        if (slot == null || (up && i.code == 'X001')) continue; // soya stays under the day's own limit
        final step = _stepFor(i.code, slot);
        var g = i.grams + (up ? step : -step);
        if (g < math.max(_floorFor(i.code, slot), _minServing[i.code] ?? step)) {
          if (slot.floor > 0) continue;
          g = 0; // an extra that may be left out, never a spoonful of it
        }
        // A swap grows a staple to a normal helping, and past it only where the day already was.
        if (g > _capFor(i.code, slot, helping: up && i.grams <= _capFor(i.code, slot, helping: 1) ? 1 : double.infinity)) continue;
        final change = g / i.grams - 1;
        final left = (dayKcal + i.kcal * change - kcal).abs();
        if (left >= gap || (!up && (dayProtein + i.protein * change) / protein < minProteinShare)) continue;
        gap = left;
        best = (mi, ii, g);
      }
    }
    if (best == null) break;
    final (mi, ii, g) = best;
    final m = meals[mi], i = m.items[ii], k = g / i.grams;
    final PlanItem item = (code: i.code, name: i.name, grams: g, unit: i.unit, kcal: i.kcal * k, protein: i.protein * k, carb: i.carb * k, fat: i.fat * k, fiber: i.fiber * k);
    meals[mi] = (name: m.name, time: m.time, items: [for (final (n, x) in m.items.indexed) if (n != ii) x else if (g > 0) item]);
  }
  return meals;
}

/// Every slot a meal of this name has, on any kind of day.
Iterable<_Slot> _slotsOf(String meal) => [null, 'evening', 'midday', 'early_morning'].expand((t) => _templates(t)).where((x) => x.$1 == meal).expand((x) => x.$3);

/// A meal the person changed, or already ate, by its name. The rest of the day is planned around these.
typedef Rebalanced = ({List<PlanMeal> meals, Set<String> moved, bool onTarget});

/// The day again after [fixed] meals were set by the person: the meals not in [fixed] or [eaten] take up the difference, so
/// energy and protein land on target, and win back the fibre, vitamins and minerals the changed meal took away. Their portions move first; only when that is not enough do their foods change. A day
/// that cannot be brought back keeps the plan's normal meals: nobody is asked to skip food to make up for a big lunch.
/// [scoops]: the shakes the week was planned around, on top of [r]'s targets; every shake stays in its meal.
Rebalanced rebalanceDay(WeekRequest r, int day, List<PlanMeal> planned, Map<String, PlanMeal> fixed, {Set<String> eaten = const {}, List<DayPlan> before = const [], int scoops = 0}) {
  List<PlanItem> shakes(PlanMeal m) => [for (final i in m.items) if (i.unit == 'scoop') i];
  PlanMeal withShakes(PlanMeal m, PlanMeal own) => (name: own.name, time: own.time, items: [...shakes(own), for (final i in m.items) if (i.unit != 'scoop') i]);
  final now = [for (final m in planned) fixed[m.name] == null ? m : withShakes(fixed[m.name]!, m)];
  final wantKcal = r.kcal + scoops * scoopKcal, wantProtein = r.protein + scoops * scoopProtein;
  final held = {...fixed.keys, ...eaten};
  double sum(Iterable<PlanMeal> ms, double Function(PlanItem) f) => ms.expand((m) => m.items).fold(0.0, (s, i) => s + f(i));
  // How far a day is off its targets; 1 is the edge of what counts as on target.
  double miss(List<PlanMeal> ms) => math.max((sum(ms, (i) => i.kcal) / wantKcal - 1).abs() / kcalTolerance, (1 - sum(ms, (i) => i.protein) / wantProtein) / (1 - minProteinShare));
  Rebalanced done(List<PlanMeal> ms) => (
        meals: ms,
        moved: {for (final (i, m) in ms.indexed) if (!held.contains(m.name) && mealSummary(m) != mealSummary(now[i])) m.name},
        onTarget: miss(ms) <= 1,
      );
  // What the plan covered and the changed day no longer does, as shares of enough: fibre first, then the vitamins and minerals.
  final need = needsOf(r.sex).enough;
  List<double> covered(List<PlanMeal> ms) => [sum(ms, (i) => i.fiber) / fiberFloor, for (final (i, g) in dayMicros(ms, (c) => r.foods[c]?.micros).indexed) g / need[i]];
  final had = [for (final x in covered(planned)) math.min(1.0, x)];
  double lost(List<PlanMeal> ms) => [for (final (i, x) in covered(ms).indexed) math.max(0.0, had[i] - x)].fold(0.0, (a, b) => a + b);
  // Energy and protein come before all else; within their range the lost nutrients decide.
  double cost(List<PlanMeal> ms) => (miss(ms) > 1 ? 100 * miss(ms) : 0.02 * math.max(miss(ms), 0.5)) + lost(ms);
  if (miss(now) <= 1 && lost(now) < 0.005) return done(now);

  // 1. The same foods, a kitchen step more or less at a time, for as long as that brings the day closer.
  final ms = [...now];
  for (var turn = 0; turn < 80; turn++) {
    var least = cost(ms) - 1e-9;
    List<PlanItem>? change;
    var at = -1;
    if (miss(ms) <= 0.5 && lost(ms) < 0.005) break;
    for (final (mi, m) in ms.indexed) {
      if (held.contains(m.name)) continue;
      final slots = _slotsOf(m.name);
      for (final (ii, i) in m.items.indexed) {
        final food = r.foods[i.code], slot = food == null || i.unit == 'oil' ? null : slots.where((s) => s.codes.contains(i.code) && i.grams <= _capFor(i.code, s)).firstOrNull;
        if (slot == null || i.code == 'X001') continue;
        final step = _stepFor(i.code, slot);
        for (final g in [i.grams + step, i.grams - step]) {
          if (g > _capFor(i.code, slot, helping: 1) || g < math.max(math.max(_floorFor(i.code, slot), _minServing[i.code] ?? step), step)) continue;
          final items = [...m.items]..[ii] = _item(food!, g);
          final x = cost([...ms]..[mi] = (name: m.name, time: m.time, items: items));
          if (x < least) (least, change, at) = (x, items, mi);
        }
      }
    }
    if (change == null) break;
    ms[at] = (name: ms[at].name, time: ms[at].time, items: change);
  }
  if (miss(ms) <= 1 && lost(ms) < 0.1) return done(ms);

  // 2. Other foods in the meals still open, for what the held ones leave.
  final kept = [for (final m in now) if (held.contains(m.name)) m];
  final templates = _templates(r.trainingOn(day));
  final skip = {for (final (i, t) in templates.indexed) if (held.contains(t.$1)) i};
  final openShakes = [for (final m in now) if (!held.contains(m.name)) (name: m.name, time: m.time, items: shakes(m))];
  final kcal = wantKcal - sum([...kept, ...openShakes], (i) => i.kcal), protein = wantProtein - sum([...kept, ...openShakes], (i) => i.protein);
  if (skip.length < templates.length && kcal > 250) {
    final soya = kept.expand((m) => m.items).where((i) => i.code == 'X001').fold(0.0, (s, i) => s + i.grams);
    final rest = planDay(
      foods: r.foods, kcal: kcal, protein: math.max(protein, 5), excluded: r.excluded, custom: r.custom, tier: r.tier, day: day, soyaCapG: math.max(0, r.soyaCapG - soya),
      region: r.region, mealCodes: r.mealCodes, training: r.trainingOn(day), before: before, enough: needsOf(r.sex).enough, skip: skip, had: kept, oilKcalOf: wantKcal, eatMore: r.eatMore,
    );
    final again = [for (final m in now) held.contains(m.name) ? m : rest.meals.where((x) => x.name == m.name).map((x) => withShakes(x, m)).firstOrNull ?? m];
    // The vegetables and fruit of the plan stay when they serve as well: only what has to change changes.
    bool green(PlanItem i) => const {'VEGETABLE', 'SALAD', 'FRUIT'}.contains(itemRole(i));
    final same = [
      for (final (i, m) in again.indexed)
        held.contains(m.name) ? m : (name: m.name, time: m.time, items: [for (final x in m.items) if (!green(x)) x, for (final x in now[i].items) if (green(x)) x]),
    ];
    final other = cost(same) <= cost(again) ? same : again;
    if (cost(other) < cost(ms)) return done(other);
  }
  return done(cost(ms) < cost(now) ? ms : now);
}

/// Foods to have instead of [code] in the same meal: what its slots hold, that this person can eat, make and afford, each
/// in the amount nearest to what the food it replaces gave (protein for a protein food, energy for the rest).
List<PlanItem> alternatives(WeekRequest r, String meal, PlanItem now) {
  final mi = _templates(null).indexWhere((t) => t.$1 == meal), okAt = _mealCheck(
      (c) => _allowed(r.foods, c, tier: r.tier, excluded: r.excluded, custom: r.custom, soyaCapG: r.soyaCapG), r.mealCodes);
  final out = <String, PlanItem>{};
  for (final slot in _slotsOf(meal).where((s) => s.codes.contains(now.code))) {
    for (final c in slot.codes) {
      if (c == now.code || out.containsKey(c) || !okAt(mi < 0 ? beforeIndex : mi, c)) continue;
      final f = r.foods[c]!, byProtein = slot.scale == _Scale.protein;
      final per = byProtein ? f.protein : f.kcal, want = byProtein ? now.protein : now.kcal;
      final step = _stepFor(c, slot), cap = [_capFor(c, slot, helping: 1), if (c == 'X001') r.soyaCapG].reduce(math.min), low = math.max(_minServing[c] ?? step, step);
      final g = slot.scale == _Scale.fixed || per <= 0 ? slot.base : (want / per * 100 / step).round() * step;
      out[c] = _item(f, g.clamp(math.min(low, cap), cap).toDouble());
    }
  }
  return out.values.toList();
}

/// A normal helping of [f] as a plate item: 2 rotis, a bowl of dal, a katori of curd.
PlanItem oneServing(Food f) => _item(f, _minServing[f.code] ?? _servings[f.code]?.$1 ?? (f.code == 'L003' ? 50 : 100));

/// What someone may have cooked instead: every planner food their diet and allergies allow, whatever it costs.
List<PlanItem> cookable(WeekRequest r) => [
      for (final c in _catalogue.keys)
        if (itemRole(_blank(c)) != 'OIL' && _allowed(r.foods, c, tier: 9, excluded: r.excluded, custom: r.custom, soyaCapG: r.soyaCapG)) oneServing(r.foods[c]!),
    ]..sort((a, b) => foodName(a).compareTo(foodName(b)));
PlanItem _blank(String code) => (code: code, name: '', grams: 0, unit: '', kcal: 0, protein: 0, carb: 0, fat: 0, fiber: 0);

/// A food from the big food table on the plate: its own name and weight, no household serving.
const ownUnit = 'own';
PlanItem ownItem({required String code, required String name, required double grams, required double kcal, required double protein, required double carb, required double fat, required double fiber}) {
  final k = grams / 100;
  return (code: code, name: name, grams: grams, unit: ownUnit, kcal: kcal * k, protein: protein * k, carb: carb * k, fat: fat * k, fiber: fiber * k);
}

/// The three foods this person can eat that bring most of nutrient [k] (index of [microKeys]) in one normal helping; a food
/// with less than a twelfth of the need is no help and is left out.
List<PlanItem> richIn(WeekRequest r, int k) {
  double brings(PlanItem i) => (r.foods[i.code]?.micros[k] ?? 0) * i.grams / 100 * microKept(i, microKeys[k]);
  // Spinach holds calcium the body hardly takes in (Heaney 1988: 5% against 28% from milk), so it is never the calcium tip.
  return (cookable(r).where((i) => !(i.code == 'C033' && microKeys[k] == 'calcium_mg') && (_catalogue[i.code]?.$2 ?? 1) <= r.tier && brings(i) >= needsOf(r.sex).enough[k] / 12).toList()..sort((a, b) => brings(b).compareTo(brings(a)))).take(3).toList();
}

/// One kitchen step up or down for a food on the plate: a roti, half a bowl of dal, 25 g of rice.
double kitchenStep(PlanItem i) => i.unit == ownUnit ? 25 : i.unit == 'ml' ? 50 : i.unit == 'scoop' ? scoopGrams : _stepOf[i.code] ?? (_servings[i.code] == null ? 25 : _servings[i.code]!.$1 / (i.code.startsWith('E') || _wholePieces.contains(i.code) || i.code == 'M004' ? 1 : 2));

/// [i] in another amount.
PlanItem inGrams(PlanItem i, double g) {
  final k = g / i.grams;
  return (code: i.code, name: i.name, grams: g, unit: i.unit, kcal: i.kcal * k, protein: i.protein * k, carb: i.carb * k, fat: i.fat * k, fiber: i.fiber * k);
}

/// Foods served as whole pieces (rotis, bhakris, idlis, dosas, chillas, theplas): portions move one piece at a time,
/// so a plan never says "½ roti".
const _wholePieces = {'A019', 'A005', 'A003', 'A010', 'dish:idli', 'dish:dosa', 'dish:ragi-dosa', 'dish:besan-chilla', 'dish:moong-chilla', 'dish:thepla'};

/// Largest portion of [code] in slot [s]: fixed slots stop at their usual amount, others at the slot or food cap.
/// [helping]: also within so many normal helpings of the food ([_helping]).
double _capFor(String code, _Slot s, {double helping = double.infinity}) =>
    s.scale == _Scale.fixed ? s.base : [s.max, _maxPortion[code] ?? double.infinity, (_helping[code] ?? double.infinity) * helping].reduce(math.min);

/// A slot that starts empty and only makes up energy the staples leave open (a richer snack, a handful of peanuts).
bool _isExtra(_Slot s) => s.scale == _Scale.energy && s.base == 0;

/// Breakfast foods used only when no breakfast dish can be made (no cooking at home, or under 10 minutes without a
/// kettle): sprouted mung or roasted peanuts with the milk and fruit, so breakfast is never fruit alone.
const _breakfastFallback = ['dish:sprouts', 'H012'];

/// No-cook meals (owner request 2026-12-22): foods added to a meal's slots that are used only when that meal is made
/// at home with no way to cook a grain (no stove, induction, microwave or multi-purpose kettle), so a day without
/// cooking still has real meals: overnight oats with curd or sattu at breakfast; sattu, sprouts and curd at lunch;
/// sattu or peanuts, sprouts and curd at dinner. Kitchens that can cook plan exactly as before.
const _noCookOnly = <int, Set<String>>{
  0: {'curd', 'dish:sattu'},
  1: {'dish:sattu', 'dish:sprouts'},
  3: {'dish:sattu', 'H012', 'dish:sprouts', 'curd'},
};
const _grainStaples = {'A015', 'A019', 'A005', 'A003'};

/// Whether meal [mi] is made at home with no way to cook a grain.
bool noCookMeal(Map<int, Set<String>>? mealCodes, int mi) => mealCodes?[mi] != null && !mealCodes![mi]!.any(_grainStaples.contains);

/// The planner's per-meal check: [ok] (diet, allergies, budget), the meal's kitchen or mess limits, the breakfast
/// fallback only when no breakfast dish passes, and the no-cook foods only in meals that cannot cook.
bool Function(int, String) _mealCheck(bool Function(String) ok, Map<int, Set<String>>? mealCodes, [Set<int> skip = const {}]) {
  bool base(int mi, String c) => ok(c) && (mealCodes?[mi]?.contains(c) ?? true) && (!(_noCookOnly[mi]?.contains(c) ?? false) || noCookMeal(mealCodes, mi));
  // Only when the kitchen limits breakfast (mealCodes[0]); an unlimited kitchen plans exactly as before.
  final dishOk = mealCodes?[0] == null || _meals[0].$3[0].codes.where((c) => !_breakfastFallback.contains(c)).any((c) => base(0, c));
  return (mi, c) => !skip.contains(mi) && (mi == 0 && _breakfastFallback.contains(c) ? !dishOk && base(0, c) : base(mi, c));
}

/// Whether a food may be planned: present in the food table, within budget, not excluded by a tag or by the
/// person's own exclusion words (matched against the IFCT name and the planner's label), and soya allowed.
bool _allowed(Map<String, Food> foods, String code, {required int tier, required Set<String> excluded, required List<String> custom, required double soyaCapG}) {
  final f = foods[code];
  final entry = _catalogue[code];
  if (f == null || entry == null) return false;
  if (entry.$2 > tier) return false;
  if (code == 'X001' && soyaCapG <= 0) return false;
  if (code == 'cornflakes' && excluded.contains('dairy')) return false; // eaten with milk; muesli is dairy-tagged itself
  if (f.tags.any(excluded.contains)) return false;
  final text = '${f.name} ${entry.$1}'.toLowerCase();
  return !custom.any((c) => c.trim().isNotEmpty && text.contains(c.trim().toLowerCase()));
}

/// The cooking oil: the first of sunflower or mustard oil the person has not excluded by tag or by their own
/// exclusion words. No oil at all when both are excluded; an excluded oil is never used as a stand-in.
Food? _oilFor(Map<String, Food> foods, Set<String> excluded, List<String> custom) =>
    ['T012', 'T006'].where((c) => _allowed(foods, c, tier: 3, excluded: excluded, custom: custom, soyaCapG: 0)).map((c) => foods[c]!).firstOrNull;

/// Oil grams as shown per meal (rounded per meal), summed over the day.
double _oilShown(List<_Template> meals, double oilG, [bool Function(int meal)? cooks]) =>
    meals.indexed.fold(0.0, (s, e) => s + (e.$2.$4 > 0 && (cooks?.call(e.$1) ?? true) ? (oilG * e.$2.$4).roundToDouble() : 0.0));

typedef _Layer = ({int meal, _Slot slot, List<(Food, double)> options});

/// Every portion the planner can show, slot by slot: each allowed food from the slot's floor to its cap in that
/// food's kitchen steps (soya never above the day's limit). Slots with no allowed food drop out, as in planDay.
List<_Layer> _layers(List<_Template> meals, Map<String, Food> foods, bool Function(int meal, String code) okAt, double soyaCapG) => [
      for (final (mi, (_, _, slots, _)) in meals.indexed)
        for (final slot in slots)
          if (!_isExtra(slot) && slot.codes.any((c) => okAt(mi, c)))
            (
              meal: mi,
              slot: slot,
              options: [
                for (final code in slot.codes.where((c) => okAt(mi, c)))
                  // Soya starts at one step: when the day limit is split between slots, a shown portion can sit
                  // below the slot floor, and every portion the planner can show must be in the search.
                  for (var g = slot.floor <= 0 ? 0.0 : (code == 'X001' ? 5.0 : _floorFor(code, slot));
                      g <= _capFor(code, slot) + 1e-9 && (code != 'X001' || g <= soyaCapG + 1e-9);
                      g += _stepFor(code, slot))
                    // Either none of a food or at least its smallest real serving, never 5 g paneer.
                    if (g <= 0 || g >= (_minServing[code] ?? 0) - 1e-9) (foods[code]!, g),
              ],
            ),
    ];

typedef _Grid = ({double ceiling, List<_Pick> picks, List<double> grams, bool found});

/// Which kind of food a slot holds, for varying searched days: the top-up, a meal's main protein, the snack,
/// the lunch dal, a staple, fruit, or vegetables (milk and salad have a single food, so they never vary).
String _group(_Slot s) => s.dense
    ? 'topup'
    : switch (s.scale) {
        _Scale.energy => 'staples',
        _Scale.protein => s.codes.contains('H012') ? 'snack' : (s.codes.first == 'B021' ? 'dal' : 'main'),
        _Scale.fixed => s.codes.first.startsWith('E') ? 'fruit' : 'veg',
      };

/// The order in which a searched day gives up the weekday's own food, one slot at a time, to stay within the
/// checks: least valued variety first (main protein, then vegetables, fruit, staples, snack; later meals before
/// earlier ones within a kind), so the dal rotates longest, then the snack, staples, fruit and vegetables.
const _releaseOrder = ['main', 'veg', 'fruit', 'staples', 'snack', 'dal'];

/// Exhaustive search over every day the planner can show (dynamic programming over energy and soya): the most
/// protein for each energy total, with each food's energy rounded down so the result is an upper bound for real
/// days. Returns that ceiling and, for choosing a plan, the day whose energy is closest to [targetFoodKcal] among
/// those that reach [wantProtein] (or the most protein when none do). Protein per state is exact; energy per state
/// is rounded down by under 1 kcal per slot, so a day is preferred only when its energy stays inside
/// [lowFoodKcal, budget] even after that rounding. Deterministic: ties keep the first option.
_Grid _gridSearch(List<_Layer> layers,
    {required double budgetKcal, required double soyaCapG, required double targetFoodKcal, required double wantProtein, double lowFoodKcal = 0}) {
  final b = budgetKcal.floor();
  if (b < 0 || layers.isEmpty) return (ceiling: 0, picks: const [], grams: const [], found: false);
  final ns = soyaCapG > 0 ? (soyaCapG / 5).floor() + 1 : 1;
  final size = (b + 1) * ns;
  var val = Float64List(size)..fillRange(0, size, double.negativeInfinity);
  val[0] = 0;
  final choice = <Int32List>[], prev = <Int32List>[];
  for (final layer in layers) {
    final next = Float64List(size)..fillRange(0, size, double.negativeInfinity);
    final ch = Int32List(size), pv = Int32List(size);
    final ok = [for (final (f, g) in layer.options) (f.kcal * g / 100).floor()];
    final op = [for (final (f, g) in layer.options) f.protein * g / 100];
    final os = [for (final (f, g) in layer.options) f.code == 'X001' ? (g / 5).round() : 0];
    for (var k = 0; k <= b; k++) {
      for (var s = 0; s < ns; s++) {
        final v = val[k * ns + s];
        if (v == double.negativeInfinity) continue;
        for (var o = 0; o < ok.length; o++) {
          final kk = k + ok[o], ss = s + os[o];
          if (kk > b || ss >= ns) continue;
          final at = kk * ns + ss, p = v + op[o];
          if (p > next[at]) {
            next[at] = p;
            ch[at] = o;
            pv[at] = k * ns + s;
          }
        }
      }
    }
    val = next;
    choice.add(ch);
    prev.add(pv);
  }
  var ceiling = double.negativeInfinity, best = -1, bestScore = double.infinity;
  final n = layers.length; // the real energy of a state lies in [k, k + n)
  for (var at = 0; at < size; at++) {
    final v = val[at];
    if (v == double.negativeInfinity) continue;
    if (v > ceiling) ceiling = v;
    // Prefer, in order: protein reached with energy safely inside the band; protein reached; the most protein inside the
    // band; neither. Within the others, energy closest to the target, then more protein. (Until 2026-12-27 a day that could
    // not reach its protein got the energy closest to the target instead: 42 g where 60 was possible.)
    final k = at ~/ ns;
    final reach = v >= wantProtein;
    final safe = k >= lowFoodKcal && k + n <= b;
    final group = reach && safe ? 0 : (reach ? 1 : (safe ? 2 : 3));
    final off = (k - (targetFoodKcal - n / 2)).abs();
    final score = group * 1e9 + (group == 2 ? off - v * 1e4 : off * 1000 - v);
    if (score < bestScore) {
      bestScore = score;
      best = at;
    }
  }
  if (best < 0) return (ceiling: 0, picks: const [], grams: const [], found: false);
  final picks = <_Pick>[], grams = <double>[];
  var at = best;
  for (var li = layers.length - 1; li >= 0; li--) {
    final (food, g) = layers[li].options[choice[li][at]];
    picks.add((layers[li].meal, layers[li].slot, food));
    grams.add(g);
    at = prev[li][at];
  }
  return (ceiling: ceiling, picks: picks.reversed.toList(), grams: grams.reversed.toList(), found: true);
}

/// The most protein (g) any day the planner can show reaches within the energy limit (target +5%), for these foods
/// and settings: one allowed food per template slot, portions in kitchen steps between each slot's floor and cap,
/// the soya limit and the budget tier, plus the day's oil. A limit of Levlofit's food list and planning rules,
/// not a nutritional maximum: other foods or meal patterns could give more.
double templateProteinCeiling({
  required Map<String, Food> foods,
  required double kcal,
  required Set<String> excluded,
  List<String> custom = const [],
  int tier = 2,
  double soyaCapG = 50,
  Map<int, Set<String>>? mealCodes,
}) {
  final okAt = _mealCheck((c) => _allowed(foods, c, tier: tier, excluded: excluded, custom: custom, soyaCapG: soyaCapG), mealCodes);
  final oil = _oilFor(foods, excluded, custom);
  final oilKcal = oil == null ? 0.0 : oil.kcal * _oilShown(_meals, oilGrams(kcal), (mi) => mealCodes?[mi]?.contains(oil.code) ?? true) / 100;
  final layers = _layers(_meals, foods, okAt, soyaCapG);
  return _gridSearch(layers, budgetKcal: kcal * (1 + kcalTolerance) - oilKcal, soyaCapG: soyaCapG, targetFoodKcal: kcal - oilKcal, wantProtein: double.infinity).ceiling;
}

/// Builds one day. [day] (0 = Monday) rotates the foods so the week has variety.
/// [excluded] holds the plan's excluded food tags; [custom] free-text exclusions; [soyaCapG] the plan's soya limit.
/// [proteinPowder]: the plan's supplement advice includes protein powder, so the check may point to it.
/// Only foods that pass the diet, allergy, exclusion and budget filters are used, with their stored nutrition
/// values. [helping]: how many normal helpings of a staple one
/// meal may hold; the day is tried with 1, then a little more, and last with the slots' own limits.
/// When both targets cannot be met, the day is the closest one found and [DayPlan.check] says so.
/// [training]: the training time on a training day ([_templates]). [before]: the days already planned this week, so foods do
/// not come back every day. [enough]: average needs in the order of [microKeys]. [skip]: meals (template index) already eaten
/// or set by the person; then [kcal], [protein] and [soyaCapG] are what is left, [had] holds what those meals gave, and
/// [oilKcalOf] is the whole day's energy, which sets the oil.
DayPlan planDay({
  required Map<String, Food> foods,
  required double kcal,
  required double protein,
  required Set<String> excluded,
  List<String> custom = const [],
  int tier = 2,
  int day = 0,
  double soyaCapG = 50,
  bool proteinPowder = false,
  String? region,
  Map<int, Set<String>>? mealCodes,
  double helping = 1,
  String? training,
  List<DayPlan> before = const [],
  List<double>? enough,
  Set<int> skip = const {},
  List<PlanMeal> had = const [],
  double? oilKcalOf,
  List<String> eatMore = const [],
}) {
  final wanted = [for (final f in eatMore) f.split('|')];
  bool isWanted(String code) => wanted.any((w) => w.any((foods[code]?.name ?? '').toLowerCase().contains));
  final templates = [
    for (final t in _templates(training))
      (oilKcalOf ?? kcal) >= _smallDay ? t : (t.$1, t.$2, [for (final s in t.$3) identical(s, _preSnack[1]) ? _smallCarb : s], t.$4),
  ];
  final regional = {for (final r in regionsOf(region)) ...regionStaples[r]!};
  bool allowed(String code, int maxTier) => _allowed(foods, code, tier: maxTier, excluded: excluded, custom: custom, soyaCapG: soyaCapG);
  bool ok(String code) => allowed(code, tier);
  // Kitchen and mess (mealCodes): a meal the person makes uses only foods their equipment can make; null = any.
  final anyMeal = _mealCheck(ok, mealCodes, skip);
  // Whole eggs in one meal a day, another meal each day, so two eggs (_maxPortion) is the most a day can hold: a day without
  // dairy and soya once reached eight (2026-12-27).
  final eggMeals = had.any((m) => m.items.any((i) => i.code == 'M004')) ? const <int>[] : [for (var mi = 0; mi < templates.length; mi++) if (templates[mi].$3.any((s) => s.codes.contains('M004')) && anyMeal(mi, 'M004')) mi];
  var eggMeal = eggMeals.isEmpty ? -1 : eggMeals[day % eggMeals.length];
  int? tofuMeal; // the search below first allows tofu in this meal alone
  bool okAt(int mi, String c) => anyMeal(mi, c) && (c != 'M004' || mi == eggMeal) && (c != 'tofu' || tofuMeal == null || mi == tofuMeal);
  double density(Food f) => f.kcal <= 0 ? 0 : f.protein / f.kcal;

  DayCheck check(double k, double p, bool hasFood, {double? ceiling, bool hitStepLimit = false, double? fatShare, List<String> fatUnknown = const []}) {
    final dev = kcal > 0 ? (k - kcal) / kcal : 0.0;
    final share = protein > 0 ? p / protein : 1.0;
    return (
      feasible: hasFood && dev.abs() <= kcalTolerance && share >= minProteinShare,
      kcalDeviation: dev,
      proteinShare: share,
      proteinCeiling: ceiling,
      hitStepLimit: hitStepLimit,
      issues: const <String>[],
      options: const <String>[],
      fatEnergyShare: fatShare,
      guidance: hasFood ? fatGuidance(fatShare, fatUnknown) : const <String>[],
    );
  }

  // Two quick ways to fill the slots: the weekday rotation (variety first), and the most protein-dense allowed
  // food in each protein slot. If neither passes, an exhaustive search over the templates takes over below.
  List<_Pick> choose({required bool denseProtein}) {
    final picks = <_Pick>[];
    for (final (mi, (_, _, slots, _)) in templates.indexed) {
      for (final (si, slot) in slots.indexed) {
        if (helping.isInfinite && _isExtra(slot)) continue;
        // Another food than the meal already has, never two rows of sattu; an extra is left out before it repeats one.
        final open = slot.codes.where((c) => okAt(mi, c)).toList();
        final fresh = [for (final c in open) if (!picks.any((p) => p.$1 == mi && p.$3.code == c)) c];
        final all = fresh.isEmpty && !_isExtra(slot) ? open : fresh;
        if (all.isEmpty) continue; // a vegan breakfast has no milk
        if (slot.dense || (denseProtein && slot.scale == _Scale.protein)) {
          // Soya shares one daily limit, so a second soya slot would add almost nothing: take the next best.
          final soyaTaken = picks.any((p) => p.$3.code == 'X001');
          final pool = soyaTaken && all.length > 1 ? all.where((c) => c != 'X001').toList() : all;
          final best = pool.reduce((a, b) => density(foods[b]!) > density(foods[a]!) ? b : a);
          picks.add((mi, slot, foods[best]!));
          continue;
        }
        final preferred = slot.codes.take(slot.prefer).where(all.contains).toList();
        final local = (preferred.isEmpty ? all : preferred).where(regional.contains).toList();
        final pool = local.isNotEmpty ? local : (preferred.isEmpty ? all : preferred);
        picks.add((mi, slot, foods[pool[(day + si + mi) % pool.length]]!));
      }
    }
    return picks;
  }

  final oil = _oilFor(foods, excluded, custom);
  final oilG = oil == null ? 0.0 : oilGrams(oilKcalOf ?? kcal);
  bool cooks(int mi) => oil != null && !skip.contains(mi) && (mealCodes?[mi]?.contains(oil.code) ?? true);
  final oilKcal = oil == null ? 0.0 : oil.kcal * _oilShown(templates, oilG, cooks) / 100;
  final oilFat = oil == null ? 0.0 : oil.fat * _oilShown(templates, oilG, cooks) / 100;

  // Portions in kitchen steps (soya rounded down so the day limit holds, eggs in whole eggs), totals from what is shown.
  DayPlan assemble(List<_Pick> picks, List<double> grams, {double? ceiling, bool hitStepLimit = false}) {
    final meals = <PlanMeal>[];
    for (final (mi, (name, time, _, oilShare)) in templates.indexed) {
      final items = <PlanItem>[
        for (final (i, p) in picks.indexed)
          if (p.$1 == mi && grams[i] >= _stepFor(p.$3.code, p.$2) / 2)
            _item(
              p.$3,
              p.$3.code == 'X001'
                  ? (grams[i] / 5).floor() * 5.0
                  : math.max(_stepFor(p.$3.code, p.$2), (grams[i] / _stepFor(p.$3.code, p.$2)).round() * _stepFor(p.$3.code, p.$2)),
            ),
        if (oil != null && oilShare > 0 && cooks(mi)) _item(oil, (oilG * oilShare).roundToDouble()),
      ]..removeWhere((it) => it.grams <= 0);
      // Two slots can end on the same food where little else is allowed: one row with both, as it is eaten.
      for (var i = items.length - 1; i > 0; i--) {
        final first = items.indexWhere((it) => it.code == items[i].code);
        if (first < i) items[first] = _item(foods[items[i].code] ?? oil!, items[first].grams + items.removeAt(i).grams);
      }
      if (items.isNotEmpty) meals.add((name: name, time: time, items: items));
    }
    double sum(double Function(PlanItem) f) => meals.fold(0.0, (s, m) => s + m.items.fold(0.0, (a, it) => a + f(it)));
    final k = sum((i) => i.kcal), pr = sum((i) => i.protein), fat = sum((i) => i.fat);
    // Fat is shown only when every food on the day has a known fat value; a missing value never counts as zero.
    final unknown = <String>{for (final m in meals) for (final it in m.items) if (!(foods[it.code]?.fatKnown ?? true)) it.name}.toList();
    return (
      meals: meals,
      kcal: k,
      protein: pr,
      carb: sum((i) => i.carb),
      fat: fat,
      fiber: sum((i) => i.fiber),
      check: check(k, pr, picks.isNotEmpty,
          ceiling: ceiling, hitStepLimit: hitStepLimit, fatShare: unknown.isEmpty && k > 0 ? 9 * fat / k : null, fatUnknown: unknown),
    );
  }

  DayPlan build(List<_Pick> picks) {
    final grams = [for (final p in picks) p.$2.base];
    double soyaElsewhere(int i) => [for (final (j, p) in picks.indexed) if (j != i && p.$3.code == 'X001') grams[j]].fold(0.0, (s, g) => s + g);
    double maxFor(int i) {
      final code = picks[i].$3.code;
      final cap = code == 'X001' ? math.max(0.0, soyaCapG - soyaElsewhere(i)) : (_maxPortion[code] ?? double.infinity);
      return math.min(_capFor(code, picks[i].$2, helping: helping), cap);
    }
    // Every food keeps its own portion limit in an energy slot too (14-day audit: a cooking kitchen could get 140 g of
    // oats at one breakfast). Staples without a limit (rice, roti, poha) still scale to their slot's limit.
    double energyMax(int i) => maxFor(i);

    double totalKcal() => oilKcal + [for (final (i, p) in picks.indexed) p.$3.kcal * grams[i] / 100].fold(0.0, (s, v) => s + v);
    double totalProtein() => [for (final (i, p) in picks.indexed) p.$3.protein * grams[i] / 100].fold(0.0, (s, v) => s + v);

    // 1. Proportional rounds: protein foods close the protein gap, staples then close the energy gap.
    //    Soya is split evenly here; the greedy steps below may then use whatever the day's limit leaves.
    final soyaShare = soyaCapG / math.max(1, picks.where((p) => p.$3.code == 'X001').length);
    for (var round = 0; round < 8; round++) {
      final pIdx = [for (final (i, p) in picks.indexed) if (p.$2.scale == _Scale.protein && !p.$2.dense) i];
      final fromP = pIdx.fold(0.0, (s, i) => s + picks[i].$3.protein * grams[i] / 100);
      if (fromP > 0) {
        final f = (1 + (protein - totalProtein()) / fromP).clamp(0.5, 2.0);
        for (final i in pIdx) {
          final hi = picks[i].$3.code == 'X001' ? math.min(picks[i].$2.max, soyaShare) : maxFor(i);
          grams[i] = (grams[i] * f).clamp(math.min(math.max(picks[i].$2.min, _floorFor(picks[i].$3.code, picks[i].$2)), hi), hi);
        }
      }
      final eIdx = [for (final (i, p) in picks.indexed) if (p.$2.scale == _Scale.energy) i];
      final fromE = eIdx.fold(0.0, (s, i) => s + picks[i].$3.kcal * grams[i] / 100);
      if (fromE > 0) {
        final f = (1 + (kcal - totalKcal()) / fromE).clamp(0.5, 2.0);
        for (final i in eIdx) {
          grams[i] = (grams[i] * f).clamp(math.min(math.max(picks[i].$2.min, _floorFor(picks[i].$3.code, picks[i].$2)), energyMax(i)), energyMax(i));
        }
      }
    }

    // 2. Greedy trade-offs in kitchen steps, aiming inside the acceptance band so rounding cannot push a day out:
    //    raise protein with the densest foods, pay for it by trimming less protein-dense portions, then settle
    //    energy. Every portion stays between its slot's floor and cap, and soya within the day's limit.
    // Aim at the full protein target (the pass flag still allows 90%, so a day that cannot reach it is reported, not hidden).
    final kLo = kcal * (1 - 0.03), kHi = kcal * (1 + 0.03), pMin = protein;
    int? pickBy(bool Function(int) can, double Function(int) key, {bool lowest = false}) {
      int? best;
      for (var i = 0; i < picks.length; i++) {
        if (!can(i)) continue;
        if (best == null || (lowest ? key(i) < key(best) : key(i) > key(best))) best = i;
      }
      return best;
    }

    double stepOf(int i) => _stepFor(picks[i].$3.code, picks[i].$2);
    bool canTrim(int i) => grams[i] - stepOf(i) >= (picks[i].$3.code == 'X001' ? picks[i].$2.floor : _floorFor(picks[i].$3.code, picks[i].$2)) - 1e-9;
    double d(int i) => density(picks[i].$3);
    var moves = 3000; // hard bound: the loops always end; reaching it is reported in the check
    for (var pass = 0; pass < 4 && moves > 0; pass++) {
      while (totalProtein() < pMin && moves-- > 0) {
        final up = pickBy((i) => picks[i].$2.scale == _Scale.protein && grams[i] + stepOf(i) <= maxFor(i) + 1e-9, d);
        if (up == null) break;
        grams[up] += stepOf(up);
        // Pay for the extra energy with less protein-dense food, never with an equally dense one.
        while (totalKcal() > kHi && moves-- > 0) {
          final down = pickBy((i) => i != up && canTrim(i) && d(i) < d(up), d, lowest: true);
          if (down == null) break;
          grams[down] -= stepOf(down);
        }
        if (totalKcal() > kHi) {
          grams[up] -= stepOf(up); // no room left to pay for more protein
          break;
        }
      }
      while (totalKcal() > kHi && moves-- > 0) {
        // Trim the least protein-dense portion whose removal keeps protein on target; failing that, the least
        // dense portion of all. Energy is the plan's first number: a protein shortfall is reported, not hidden.
        final keep = pickBy((i) => canTrim(i) && totalProtein() - picks[i].$3.protein * stepOf(i) / 100 >= pMin, d, lowest: true);
        final down = keep ?? pickBy(canTrim, d, lowest: true);
        if (down == null) break;
        grams[down] -= stepOf(down);
      }
      while (totalKcal() < kLo && moves-- > 0) {
        final up = pickBy((i) => picks[i].$2.scale == _Scale.energy && grams[i] + stepOf(i) <= energyMax(i), (i) => _isExtra(picks[i].$2) ? i - 1000.0 : -i.toDouble()) ?? // extras last
            pickBy((i) => picks[i].$2.scale == _Scale.fixed && grams[i] + stepOf(i) <= picks[i].$2.base, (i) => -i.toDouble()) ??
            pickBy((i) => picks[i].$2.scale == _Scale.protein && !picks[i].$2.dense && grams[i] + stepOf(i) <= maxFor(i), d);
        if (up == null) break;
        grams[up] += stepOf(up);
      }
      // Fat: keep the day at or under 30% of energy (WHO 2023, ICMR-NIN 2024) where portions allow. Trim the portion
      // with the highest share of its energy from fat (paneer, eggs, peanuts, milk) while protein stays at 95% or
      // more, then refill energy from the staples, which are low in fat.
      double totalFat() => [for (final (i, p) in picks.indexed) p.$3.fat * grams[i] / 100].fold(oilFat, (s, v) => s + v);
      double fatRatio(int i) => picks[i].$3.kcal <= 0 ? 0 : 9 * picks[i].$3.fat / picks[i].$3.kcal;
      while (9 * totalFat() > maxFatEnergyShare * totalKcal() && moves-- > 0) {
        final down = pickBy(
            (i) => canTrim(i) && fatRatio(i) > maxFatEnergyShare && totalProtein() - picks[i].$3.protein * stepOf(i) / 100 >= protein * 0.95,
            fatRatio);
        if (down == null) break;
        grams[down] -= stepOf(down);
        while (totalKcal() < kLo && moves-- > 0) {
          final up = pickBy((i) => picks[i].$2.scale == _Scale.energy && fatRatio(i) <= maxFatEnergyShare && grams[i] + stepOf(i) <= energyMax(i), (i) => -fatRatio(i) - (_isExtra(picks[i].$2) ? 10 : 0));
          if (up == null) break;
          grams[up] += stepOf(up);
        }
      }
    }
    // A slot that may start empty (floor 0) can settle below the food's smallest real serving: nobody cooks 5 g paneer
    // or half a bowl of dal on the side. Under half a serving is left out, otherwise it becomes one serving.
    for (final (i, p) in picks.indexed) {
      final least = _minServing[p.$3.code];
      if (least != null && grams[i] > 0 && grams[i] < least) grams[i] = grams[i] < least / 2 ? 0 : math.min(least, maxFor(i));
    }
    return assemble(picks, grams, hitStepLimit: moves <= 0);
  }

  // Over 30% of energy from fat: swap the fattiest protein-slot food for the leanest allowed one in the same slot,
  // one slot at a time, keeping a swap only when the day still passes and its fat share drops.
  bool fatty(DayPlan d) => (d.check.fatEnergyShare ?? 0) > maxFatEnergyShare;
  double fatRatioOf(Food f) => f.kcal <= 0 ? 0 : 9 * f.fat / f.kcal;
  DayPlan leaner(List<_Pick> picks, DayPlan day) {
    var best = day, bestPicks = picks;
    for (var round = 0; round < 3 && fatty(best); round++) {
      DayPlan? next;
      List<_Pick>? nextPicks;
      for (final (i, p) in bestPicks.indexed) {
        if (p.$2.scale != _Scale.protein || fatRatioOf(p.$3) <= maxFatEnergyShare) continue;
        final soyaElsewhere = bestPicks.indexed.any((e) => e.$1 != i && e.$2.$3.code == 'X001');
        bool there(String c) => bestPicks.any((e) => e.$1 == p.$1 && e.$3.code == c);
        final options = p.$2.codes.where((c) => okAt(p.$1, c) && !there(c) && !(c == 'X001' && soyaElsewhere)).map((c) => foods[c]!).toList()
          ..sort((a, b) => fatRatioOf(a).compareTo(fatRatioOf(b)));
        if (options.isEmpty || fatRatioOf(options.first) >= fatRatioOf(p.$3)) continue;
        final tried = [...bestPicks]..[i] = (p.$1, p.$2, options.first);
        final d = build(tried);
        if (d.check.feasible && (d.check.fatEnergyShare ?? 1) < (next?.check.fatEnergyShare ?? best.check.fatEnergyShare ?? 1)) {
          next = d;
          nextPicks = tried;
        }
      }
      if (next == null) break;
      best = next;
      bestPicks = nextPicks!;
    }
    return best;
  }

  // First the way a dietitian plans: a few dozen sensible plates for the day, and the one that feeds this person best. The
  // older search below stays for the days no such plate reaches the targets.
  if (helping < 1.5) {
    final recent = [for (final d in before.reversed.take(3)) {for (final m in d.meals) for (final i in m.items) i.code}];
    final soyaDays = before.where((d) => d.meals.any((m) => m.items.any((i) => i.code == 'X001'))).length;
    double gramsOf(Set<String> codes, Iterable<PlanMeal> ms) => ms.expand((m) => m.items).where((i) => codes.contains(i.code)).fold(0.0, (t, i) => t + i.grams);
    final eggsSoFar = gramsOf(const {'M004'}, before.expand((d) => d.meals)) / 50;
    final others = _mains.any((c) => c != 'tofu' && c != 'X001' && ok(c)); // eggs, paneer, chicken or fish
    int eggsAt(int n) => eggMeals.isEmpty ? -1 : eggMeals[(day + (n < _plates ? 0 : n)) % eggMeals.length]; // a tight day tries them in every meal
    List<_Pick> plate(int n) {
      eggMeal = eggsAt(n);
      final rnd = math.Random(day * 1000 + n), picks = <_Pick>[], used = {for (final m in had) for (final i in m.items) _family(i.code)};
      List<String> keep(List<String> from, bool Function(String) test) {
        final left = from.where(test).toList();
        return left.isEmpty ? from : left;
      }

      for (final (mi, (_, _, slots, _)) in templates.indexed) {
        for (final slot in slots) {
          final open = [for (final c in slot.codes) if (okAt(mi, c) && !picks.any((p) => p.$1 == mi && p.$3.code == c)) c];
          if (open.isEmpty) continue;
          if (open.first == 'curd' && slot.scale == _Scale.fixed && picks.any((p) => p.$1 == mi && p.$3.code == 'hungcurd')) continue; // one curd a meal
          var pool = keep(open, (c) => _everyDay.contains(c) || !used.contains(_family(c)));
          // Tofu once a day: with milk out it won every meal, 425 g a day for an egg eater (new-user walk 2026-12-30). An extra protein
          // slot stays empty before it repeats tofu; twice for a vegan (more pulses instead take fibre past 60 g) and in the last round.
          if (picks.where((p) => p.$3.code == 'tofu').length >= (n < _repeatsFrom && others ? 1 : 2)) {
            pool = pool.where((c) => c != 'tofu').toList();
            if (pool.isEmpty) continue;
          }
          final main = picks.any((p) => p.$1 == mi && _mains.contains(p.$3.code));
          if (slot.dense && main) pool = keep(pool, (c) => !_mains.contains(c)); // one main a meal; beside it a dal
          if (n < _plates) pool = keep(pool, (c) => c != 'X001' || (soyaDays < 3 && !recent.take(1).any((d) => d.contains(c))));
          if (regional.isNotEmpty && rnd.nextDouble() < 0.6) pool = keep(pool, regional.contains);
          if (wanted.isNotEmpty && rnd.nextDouble() < 0.4) pool = keep(pool, isWanted);
          final tight = n >= _plates && slot.scale == _Scale.protein;
          if (rnd.nextDouble() < 0.8 && !tight) pool = keep(pool, (c) => _everyDay.contains(c) || !recent.take(1).any((d) => d.contains(c)));
          // A tight day (much protein, little energy) needs the leaner sources: a third of the plates, and all of the second
          // round, pick among those.
          final lean = n >= _plates ? slot.scale != _Scale.fixed || !slot.codes.first.startsWith('E') : n % 3 == 2 && slot.scale == _Scale.protein;
          if (lean) pool = (pool.toList()..sort((a, b) => density(foods[b]!).compareTo(density(foods[a]!)))).take(tight ? 1 + rnd.nextInt(3) : slot.scale == _Scale.protein ? 3 : 4).toList();
          final code = pool[rnd.nextInt(pool.length)];
          used.add(_family(code));
          picks.add((mi, slot, foods[code]!));
        }
      }
      return picks;
    }

    final need = enough ?? needsOf(null).enough;
    double score(DayPlan d) {
      final all = [...had, ...d.meals], got = dayMicros(all, (c) => foods[c]?.micros);
      var s = 5 * math.max(0.0, 1 - d.check.proteinShare) + 6 * d.check.kcalDeviation.abs();
      for (final (i, g) in got.indexed) {
        s += 4 * math.max(0.0, 1 - g / need[i]);
      }
      final fiber = all.expand((m) => m.items).fold(0.0, (t, i) => t + i.fiber);
      s += math.max(0.0, fiber - fiberComfort) / 8 + math.max(0.0, fiberFloor - fiber) / 5;
      if (skip.isEmpty) {
        for (final m in d.meals.where((m) => const {'Breakfast', 'Lunch', 'Dinner'}.contains(m.name))) {
          final share = m.items.fold(0.0, (t, i) => t + i.protein) / math.max(1, d.protein);
          s += math.max(0.0, 0.18 - share) * 6 + math.max(0.0, share - 0.42) * 6; // protein spread over the day
        }
      }
      for (final m in d.meals) {
        final pulses = m.items.where((i) => itemRole(i) == 'DAL' || i.code == 'X001' || i.code == 'dish:sprouts').length;
        s += 0.6 * math.max(0, pulses - 1) + 0.8 * math.max(0, m.items.where((i) => _mains.contains(i.code)).length - 1);
      }
      final codes = {for (final m in d.meals) for (final i in m.items) if (!_everyDay.contains(i.code)) i.code};
      for (final (i, r) in recent.indexed) {
        s += codes.where(r.contains).length * (i == 0 ? 0.3 : 0.1);
      }
      // What they said they could eat more of counts for as much as it takes to win a close day, never over a target.
      // Eggs stop counting once the week holds about one a day.
      final eggsFull = eggsSoFar + gramsOf(const {'M004'}, all) / 50 > before.length + 2;
      final names = [for (final m in all) for (final i in m.items) if (i.code != 'M004' || !eggsFull) (foods[i.code]?.name ?? '').toLowerCase()];
      s -= 2.0 * wanted.where((w) => names.any((n) => w.any(n.contains))).length;
      if (codes.contains('X001')) s += 0.5 + 0.4 * soyaDays;
      s += 0.8 * math.max(0, d.meals.where((m) => m.items.any((i) => i.code == 'tofu')).length - (others ? 1 : 2));
      // About one whole egg a day over the week, and a handful of nuts or seeds a day (docs/content/NUTRITION_AND_COACHING_EVIDENCE.md).
      s += 0.5 * math.max(0.0, eggsSoFar + gramsOf(const {'M004'}, all) / 50 - (before.length + 1));
      s += 0.6 * math.max(0.0, 1 - gramsOf(_nuts, all) / 30);
      final fat = d.check.fatEnergyShare ?? 0;
      return s + (fat > maxFatEnergyShare ? 2 + (fat - maxFatEnergyShare) * 40 : 0);
    }

    (DayPlan, List<_Pick>, double, int)? best;
    // Soya every day only for someone nothing else can feed: that is the second round.
    for (var n = 0; n < _repeatsFrom + _plates && (best == null || (n != _plates && n != _repeatsFrom)); n++) { // each round is finished, and its best day taken
      final picks = plate(n), d = build(picks);
      if (!d.check.feasible) continue;
      final s = score(d);
      if (best == null || s < best.$3) best = (d, picks, s, n);
    }
    eggMeal = eggsAt(best?.$4 ?? 0);
    if (best != null) return fatty(best.$1) ? leaner(best.$2, best.$1) : best.$1;
  }

  // The rotation first, then the protein-dense variant: both keep the planner's usual portions and variety.
  final rotationPicks = choose(denseProtein: false);
  final rotation = build(rotationPicks);
  if (rotation.check.feasible) return fatty(rotation) ? leaner(rotationPicks, rotation) : rotation;
  final densePicks = choose(denseProtein: true);
  final dense = build(densePicks);
  if (dense.check.feasible) return fatty(dense) ? leaner(densePicks, dense) : dense;

  if (helping.isFinite) {
    return planDay(
        foods: foods, kcal: kcal, protein: protein, excluded: excluded, custom: custom, tier: tier, day: day, soyaCapG: soyaCapG, proteinPowder: proteinPowder, region: region, mealCodes: mealCodes, training: training, before: before, enough: enough, skip: skip, had: had, oilKcalOf: oilKcalOf, eatMore: eatMore,
        helping: helping < 1.5 ? helping + 0.25 : double.infinity);
  }

  // Neither passed: search every day the planner can show. Its best day is used when it passes; its protein
  // ceiling makes any impossibility statement exact for the planner's rules.
  // The eggs move to another meal when the day misses its protein with them in this one.
  var layers = const <_Layer>[];
  _Grid grid = (ceiling: 0, picks: const [], grams: const [], found: false);
  for (final (tofu, m) in [for (final t in [3, 1, 0, null]) for (final m in [eggMeal, ...eggMeals.where((m) => m != eggMeal)]) (t, m)]) {
    tofuMeal = tofu;
    eggMeal = m;
    final l = _layers(templates, foods, okAt, soyaCapG);
    final g = _gridSearch(l,
        budgetKcal: kcal * (1 + kcalTolerance) - oilKcal,
        soyaCapG: soyaCapG,
        targetFoodKcal: kcal - oilKcal,
        lowFoodKcal: kcal * (1 - kcalTolerance) - oilKcal,
        wantProtein: protein * minProteinShare + 1e-6);
    if (layers.isEmpty || g.ceiling > grid.ceiling) (layers, grid) = (l, g);
    if (grid.ceiling >= protein * minProteinShare) break;
  }
  // Null when no template day fits within the energy limit at all: then there is no protein figure to give.
  final ceiling = grid.found ? grid.ceiling : null;
  var searched = grid.found ? assemble(grid.picks, grid.grams, ceiling: ceiling) : null;
  // A very small day whose smallest portions do not fit: the closest day above the limit, never one far over it.
  for (var tol = 0.1; searched == null && tol < 0.35; tol += 0.05) {
    final g = _gridSearch(layers, budgetKcal: kcal * (1 + tol) - oilKcal, soyaCapG: soyaCapG, targetFoodKcal: kcal - oilKcal, wantProtein: protein * minProteinShare);
    if (g.found) searched = assemble(g.picks, g.grams, ceiling: null);
  }
  if (searched != null && grid.found && searched.check.kcalDeviation.abs() > kcalTolerance) {
    // It reaches the protein only by passing the energy limit: the most protein inside the limit instead.
    final g = _gridSearch(layers, budgetKcal: kcal * (1 + kcalTolerance) - oilKcal, soyaCapG: soyaCapG, targetFoodKcal: kcal - oilKcal, lowFoodKcal: kcal * (1 - kcalTolerance) - oilKcal, wantProtein: double.infinity);
    if (g.found) searched = assemble(g.picks, g.grams, ceiling: ceiling);
  }
  if (searched != null && searched.check.feasible) {
    // A passing day exists. Vary the week: keep this weekday's rotation food in every slot, freeing slots one
    // at a time (least valued variety first) only while no passing day keeps them. The first passing day
    // wins; the fully free search above is the last resort. The top-up slot is always free.
    String? weekdayFood(_Layer l) {
      final si = templates[l.meal].$3.indexOf(l.slot);
      // No-cook foods count only in a meal that cannot cook, so a cooking kitchen rotates exactly as before.
      bool fits(String c) => ok(c) && (!(_noCookOnly[l.meal]?.contains(c) ?? false) || noCookMeal(mealCodes, l.meal));
      final all = l.slot.codes.where(fits).toList();
      if (all.isEmpty) return null;
      final preferred = l.slot.codes.take(l.slot.prefer).where(fits).toList();
      final pool = preferred.isEmpty ? all : preferred;
      return pool[(day + si + l.meal) % pool.length];
    }

    // Slots that can vary, in release order; the top-up and single-food slots are never restricted.
    final varying = [
      for (var i = 0; i < layers.length; i++)
        if (_group(layers[i].slot) != 'topup' && layers[i].options.map((o) => o.$1.code).toSet().length > 1) i,
    ]..sort((a, b) {
        final byKind = _releaseOrder.indexOf(_group(layers[a].slot)).compareTo(_releaseOrder.indexOf(_group(layers[b].slot)));
        return byKind != 0 ? byKind : layers[b].meal.compareTo(layers[a].meal);
      });
    for (var free = 0; free < varying.length; free++) {
      final freed = varying.take(free).toSet();
      final restricted = [
        for (final (i, l) in layers.indexed)
          if (!varying.contains(i) || freed.contains(i))
            l
          else
            (meal: l.meal, slot: l.slot, options: l.options.where((o) => o.$1.code == weekdayFood(l)).toList()),
      ];
      if (restricted.any((l) => l.options.isEmpty)) continue;
      final g = _gridSearch(restricted,
          budgetKcal: kcal * (1 + kcalTolerance) - oilKcal,
          soyaCapG: soyaCapG,
          targetFoodKcal: kcal - oilKcal,
          lowFoodKcal: kcal * (1 - kcalTolerance) - oilKcal,
          wantProtein: protein * minProteinShare + 1e-6);
      if (!g.found) continue;
      final varied = assemble(g.picks, g.grams, ceiling: ceiling);
      if (varied.check.feasible) return varied;
    }
    return searched;
  }

  double miss(DayPlan p) => math.max(p.check.kcalDeviation.abs() / kcalTolerance, (minProteinShare - p.check.proteinShare) / (1 - minProteinShare));
  // A day inside the energy target comes before one that brings more protein by going over it.
  final all = [rotation, dense, ?searched], inside = [for (final p in all) if (p.check.kcalDeviation.abs() <= kcalTolerance) p];
  final best = (inside.isEmpty ? all : inside).reduce((a, b) => miss(b) < miss(a) ? b : a);

  // Energy limits of the templates themselves: verified sums of every slot's smallest and largest allowed portion,
  // so "even the smallest/largest portions" is said only when it is true for every day the planner can show.
  final minKcal = oilKcal + layers.fold(0.0, (s, l) => s + l.options.map((o) => o.$1.kcal * o.$2 / 100).reduce(math.min));
  final maxKcal = oilKcal + layers.fold(0.0, (s, l) => s + l.options.map((o) => o.$1.kcal * o.$2 / 100).reduce(math.max));

  // Explain the miss, scoped to the planner, and offer only changes that respect the person's settings.
  final c = best.check;
  const scope = 'Levlofit\'s food list, meal templates, portion limits and your budget';
  final issues = <String>[
    if (layers.isEmpty) 'None of the planner\'s foods fit your diet, allergies, exclusions and budget together.',
    if (c.proteinShare < minProteinShare && layers.isNotEmpty)
      ceiling == null
          ? 'Protein: this day reaches ${best.protein.round()} g of your ${protein.round()} g target (${(c.proteinShare * 100).round()}%). '
              'No day built from $scope stays within your energy limit, so the planner has no protein figure to compare.'
          : 'Protein: this day reaches ${best.protein.round()} g of your ${protein.round()} g target (${(c.proteinShare * 100).round()}%). '
              'Within your energy target, no day built from $scope reaches more than about ${ceiling.round()} g.',
    if (c.kcalDeviation > kcalTolerance)
      minKcal > kcal * (1 + kcalTolerance)
          ? 'Energy: even the smallest portions $scope allow add up to about ${minKcal.round()} kcal, more than 5% above your ${kcal.round()} kcal target.'
          : 'Energy: ${best.kcal.round()} kcal, ${(c.kcalDeviation * 100).round()}% above your ${kcal.round()} kcal target.',
    if (c.kcalDeviation < -kcalTolerance)
      maxKcal < kcal * (1 - kcalTolerance)
          ? 'Energy: even the largest portions $scope allow add up to about ${maxKcal.round()} kcal, more than 5% below your ${kcal.round()} kcal target.'
          : 'Energy: ${best.kcal.round()} kcal, ${(-c.kcalDeviation * 100).round()}% below your ${kcal.round()} kcal target.',
    'Levlofit\'s planner could not build a day that meets both targets from $scope. These are limits of the planner, not of nutrition: other foods or meal patterns could do better.',
  ];
  final upgrade = tier >= 3 ? const <String>[] : [for (final code in _catalogue.keys) if (!ok(code) && allowed(code, 3) && density(foods[code]!) >= 0.08) _catalogue[code]!.$1];
  final options = <String>[
    if (c.proteinShare < minProteinShare && proteinPowder) 'The protein powder in your plan\'s supplement advice can cover the remaining ${(protein - best.protein).round()} g.',
    if (upgrade.isNotEmpty) 'A higher food budget in Your plan would add ${upgrade.join(', ')}.',
    'Your targets are general estimates from your profile, not medical advice. A registered dietitian can set targets that fit you.',
  ];
  return (
    meals: best.meals,
    kcal: best.kcal,
    protein: best.protein,
    carb: best.carb,
    fat: best.fat,
    fiber: best.fiber,
    check: (
      feasible: false,
      kcalDeviation: c.kcalDeviation,
      proteinShare: c.proteinShare,
      proteinCeiling: ceiling,
      hitStepLimit: c.hitStepLimit,
      issues: issues,
      options: options,
      fatEnergyShare: c.fatEnergyShare,
      guidance: c.guidance,
    ),
  );
}

/// How to measure an amount in the kitchen.
String amountLabel(PlanItem i) => switch (i.unit) {
      'ml' => '${i.grams.round()} ml',
      'egg' => '${(i.grams / 50).round()} ${(i.grams / 50).round() == 1 ? 'egg' : 'eggs'} (${i.grams.round()} g)',
      'oil' => '${i.grams.round()} g (about ${_count(i.grams / 5)} tsp)',
      'dry' => '${i.grams.round()} g dry',
      _ => '${i.grams.round()} g',
    };

/// Household servings (owner request 2026-10-28: plates a person recognises, not raw ingredients). Levlofit's own
/// approximate conversions, shown next to the exact grams: 1 roti = 30 g atta, 1 jowar or bajra bhakri = 40 g flour,
/// Household servings in plain units (owner request 2026-10-29: no katori or sabzi). Levlofit kitchen conventions, not
/// lab yields: 1 roti = 30 g flour; a 150 ml bowl of cooked dal = 30 g dry dal (kidney beans, chickpeas 35 g; soya
/// chunks 25 g); rice by weight, cooked about 3 x raw (owner request 2026-11-07: rice in grams, not ml); a 200 ml glass
/// of milk; 1 egg = 50 g; 1 tsp oil = 5 g; vegetables and salads by their raw weight; fruit by the piece.
typedef _Serving = (double per, String one, String many);
const _servings = <String, _Serving>{
  'A019': (30, 'roti (whole-wheat flatbread)', 'rotis (whole-wheat flatbreads)'),
  'A005': (40, 'jowar (sorghum) flatbread', 'jowar (sorghum) flatbreads'),
  'A003': (40, 'bajra (pearl millet) flatbread', 'bajra (pearl millet) flatbreads'),
  'A010': (30, 'ragi (finger millet) flatbread', 'ragi (finger millet) flatbreads'),
  'A011': (50, 'serving poha (50 g dry flattened rice)', 'servings poha (50 g dry flattened rice each)'),
  'B021': (30, 'bowl (150 ml) toor dal', 'bowls (150 ml each) toor dal'),
  'B010': (30, 'bowl (150 ml) moong dal', 'bowls (150 ml each) moong dal'),
  'B013': (30, 'bowl (150 ml) masoor dal', 'bowls (150 ml each) masoor dal'),
  'B020': (35, 'bowl (150 ml) kidney bean curry (rajma)', 'bowls (150 ml each) kidney bean curry (rajma)'),
  'B002': (35, 'bowl (150 ml) black chickpea curry (kala chana)', 'bowls (150 ml each) black chickpea curry (kala chana)'),
  'X001': (25, 'bowl (150 ml) soya chunk curry', 'bowls (150 ml each) soya chunk curry'),
  'L002': (200, 'glass (200 ml) milk', 'glasses (200 ml each) milk'),
  'M004': (50, 'egg, boiled or as a curry', 'eggs, boiled or as a curry'),
  'E012': (120, 'banana', 'bananas'),
  'E049': (120, 'serving papaya (120 g)', 'servings papaya (120 g each)'),
  'E028': (100, 'guava', 'guavas'),
  'E001': (150, 'apple', 'apples'),
  'E047': (130, 'orange', 'oranges'),
  'D036': (150, 'serving cooked cauliflower (150 g raw)', 'servings cooked cauliflower (150 g raw each)'),
  'D056': (150, 'serving cooked okra (150 g raw)', 'servings cooked okra (150 g raw each)'),
  'C015': (150, 'serving cooked cabbage (150 g raw)', 'servings cooked cabbage (150 g raw each)'),
  'C033': (150, 'serving cooked spinach (150 g raw)', 'servings cooked spinach (150 g raw each)'),
  'F002': (150, 'serving cooked carrots (150 g raw)', 'servings cooked carrots (150 g raw each)'),
  'D043': (100, 'serving cucumber salad (100 g)', 'servings cucumber salad (100 g each)'),
  'D076': (100, 'serving tomato salad (100 g)', 'servings tomato salad (100 g each)'),
  'dish:idli': (15, 'idli (steamed rice cake)', 'idlis (steamed rice cakes)'),
  'dish:dosa': (35, 'dosa (rice and lentil crepe)', 'dosas (rice and lentil crepes)'),
  'dish:ragi-dosa': (35, 'ragi dosa (finger millet crepe)', 'ragi dosas (finger millet crepes)'),
  'dish:poha': (60, 'serving poha (flattened rice) with peanuts (60 g dry)', 'servings poha (flattened rice) with peanuts (60 g dry each)'),
  'dish:upma': (50, 'serving rava upma, savoury semolina (50 g dry)', 'servings rava upma, savoury semolina (50 g dry each)'),
  'dish:vermicelli': (50, 'serving savoury vermicelli (50 g dry)', 'servings savoury vermicelli (50 g dry each)'),
  'dish:besan-chilla': (30, 'besan chilla (gram flour pancake)', 'besan chillas (gram flour pancakes)'),
  'dish:moong-chilla': (30, 'moong dal chilla (lentil pancake)', 'moong dal chillas (lentil pancakes)'),
  'dish:thepla': (30, 'thepla (spiced flatbread)', 'theplas (spiced flatbreads)'),
  'dish:sprouts': (40, 'serving sprouted mung salad (40 g dry)', 'servings sprouted mung salad (40 g dry each)'),
  'dish:daliya': (40, 'bowl daliya, broken wheat porridge (40 g dry)', 'bowls daliya, broken wheat porridge (40 g dry each)'),
  'dish:sattu': (30, 'glass sattu drink (30 g sattu)', 'glasses sattu drink (30 g sattu each)'),
  'curd': (100, 'katori curd (100 g)', 'katoris curd (100 g each)'),
  'hungcurd': (100, 'katori hung curd (100 g)', 'katoris hung curd (100 g each)'),
  'oats': (40, 'bowl oats porridge (40 g dry)', 'bowls oats porridge (40 g dry each)'),
  'cornflakes': (30, 'bowl corn flakes (30 g)', 'bowls corn flakes (30 g each)'),
  'muesli': (45, 'bowl muesli (45 g)', 'bowls muesli (45 g each)'),
  'B005': (35, 'bowl (150 ml) black-eyed pea curry (lobia)', 'bowls (150 ml each) black-eyed pea curry (lobia)'),
  'lauki': (150, 'serving cooked bottle gourd, lauki (150 g raw)', 'servings cooked bottle gourd, lauki (150 g raw each)'),
  'turai': (150, 'serving cooked sponge gourd, turai (150 g raw)', 'servings cooked sponge gourd, turai (150 g raw each)'),
  'karela': (150, 'serving cooked bitter gourd, karela (150 g raw)', 'servings cooked bitter gourd, karela (150 g raw each)'),
  'brinjal': (150, 'serving cooked brinjal (150 g raw)', 'servings cooked brinjal (150 g raw each)'),
  'beans': (150, 'serving cooked French beans (150 g raw)', 'servings cooked French beans (150 g raw each)'),
  'peas': (150, 'serving cooked green peas (150 g raw)', 'servings cooked green peas (150 g raw each)'),
  'capsicum': (150, 'serving cooked capsicum (150 g raw)', 'servings cooked capsicum (150 g raw each)'),
  'pumpkin': (150, 'serving cooked pumpkin (150 g raw)', 'servings cooked pumpkin (150 g raw each)'),
  'mushroom': (150, 'serving cooked mushrooms (150 g raw)', 'servings cooked mushrooms (150 g raw each)'),
  'sarson': (150, 'serving cooked mustard greens, sarson (150 g raw)', 'servings cooked mustard greens, sarson (150 g raw each)'),
  'beetroot': (100, 'serving beetroot salad (100 g)', 'servings beetroot salad (100 g each)'),
  'sweetpotato': (150, 'boiled sweet potato (150 g)', 'boiled sweet potatoes (150 g each)'),
  'mango': (120, 'serving mango (120 g)', 'servings mango (120 g each)'),
  'pomegranate': (120, 'serving pomegranate (120 g)', 'servings pomegranate (120 g each)'),
  'dates': (15, 'date', 'dates'),
  'bread': (30, 'slice whole wheat bread', 'slices whole wheat bread'),
  'sesame': (10, 'tablespoon roasted sesame seeds (til)', 'tablespoons roasted sesame seeds (til)'),
  'flax': (10, 'tablespoon ground flaxseed (alsi)', 'tablespoons ground flaxseed (alsi)'),
  'pumpkinseed': (10, 'tablespoon pumpkin seeds', 'tablespoons pumpkin seeds'),
  'T012': (5, 'tsp cooking oil', 'tsp cooking oil'),
  'T006': (5, 'tsp mustard oil', 'tsp mustard oil'),
};

/// A count rounded to the nearest half, as people say it: "1", "1½", "½".
String _count(double x) {
  final halves = (x * 2).round().clamp(1, 1000);
  final whole = halves ~/ 2;
  return halves.isOdd ? (whole == 0 ? '½' : '$whole½') : '$whole';
}

/// Foods weighed rather than counted, named as the dish that is cooked: "Paneer, scrambled or with vegetables (100 g paneer)".
const _dishes = {
  'L003': ('Paneer, scrambled or cooked with vegetables', 'paneer'),
  'N003': ('Chicken curry', 'raw boneless chicken'),
  'S006': ('Fish curry', 'raw rohu'),
  'tofu': ('Tofu, scrambled or cooked with vegetables', 'tofu'),
  'almonds': ('Almonds', 'almonds'),
  'H012': ('Roasted peanuts', 'peanuts'),
};

/// Rice is planned by its raw weight and eaten cooked. Levlofit kitchen convention, not a lab yield: cooked is about 3 x raw.
const riceCode = 'A015';
int _cookedRiceGrams(double raw) => (raw * 3 / 5).round() * 5;

/// The food itself without an amount: "kidney bean curry (rajma)".
String foodName(PlanItem i) => mealTitle((name: '', time: '', items: [i]));

/// What to put on the plate, e.g. "2 rotis (whole-wheat flatbreads)", "1 bowl (150 ml) moong dal",
/// "Chicken curry (150 g boneless chicken)".
String servingLabel(PlanItem i) {
  if (i.unit == ownUnit) return '${i.grams.round()} g ${i.name.toLowerCase()}';
  if (i.unit == 'scoop') {
    final n = (i.grams / scoopGrams).round();
    return '$n ${n == 1 ? 'scoop' : 'scoops'} ${powderName(i.code.replaceFirst('supp:', ''), plant: true).replaceFirst(' powder', '').toLowerCase()} in water';
  }
  if (i.code == riceCode) return '${_cookedRiceGrams(i.grams)} g cooked rice';
  final s = _servings[i.code];
  if (s == null) {
    final d = _dishes[i.code];
    if (d != null) return '${d.$1} (${i.grams.round()} g ${d.$2})';
    final name = i.name.replaceAll(RegExp(r'\s*\(.*\)'), '').toLowerCase();
    return '${i.grams.round()} g $name';
  }
  final n = i.grams / s.$1;
  final c = _count(n);
  return '$c ${c == '1' || c == '½' ? s.$2 : s.$3}';
}

/// The exact amount behind [servingLabel], shown small: "60 g wheat atta", "200 ml", "45 g batter mix".
String exactLabel(PlanItem i) => i.unit == 'scoop'
    ? '${i.grams.round()} g powder'
    : i.code.startsWith('dish:')
    ? '${i.grams.round()} g dry ${switch (i.code) { 'dish:sprouts' => 'moong', 'dish:daliya' => 'broken wheat', 'dish:sattu' => 'sattu', _ => 'mix' }}'
    : i.code == riceCode
    ? '${i.grams.round()} g raw rice'
    : switch (i.unit) {
      'ml' => '${i.grams.round()} ml',
      'egg' || ownUnit => '${i.grams.round()} g',
      'oil' => '${i.grams.round()} g ${i.name.toLowerCase()}',
      'dry' => () {
        final name = i.name.replaceAll(RegExp(r'\s*\(.*\)'), '').toLowerCase();
        return name.contains('flour') ? '${i.grams.round()} g $name' : '${i.grams.round()} g dry $name';
      }(),
      // Vegetables, chicken and fish are planned by raw weight, and cooking changes what they weigh.
      _ when i.code == 'N003' || i.code == 'S006' || itemRole(i) == 'VEGETABLE' => '${i.grams.round()} g raw',
      _ => '${i.grams.round()} g',
    };

/// What a plate item is for, shown as a small label: grain, dal, protein, vegetable, salad, fruit, dairy, snack, shake.
String itemRole(PlanItem i) => switch (i.code) {
      _ when i.unit == ownUnit => 'OWN FOOD',
      _ when i.unit == 'scoop' => 'SHAKE',
      _ when i.code.startsWith('dish:') => i.code == 'dish:sprouts' || i.code == 'dish:sattu' ? 'PROTEIN' : 'BREAKFAST DISH',
      'A015' || 'A019' || 'A005' || 'A003' || 'A010' || 'A011' || 'bread' => 'GRAIN',
      'sweetpotato' => 'CARBS',
      'oats' || 'cornflakes' || 'muesli' => 'BREAKFAST CEREAL',
      'B021' || 'B010' || 'B013' || 'B020' || 'B002' || 'B005' => 'DAL',
      'X001' || 'tofu' || 'L003' || 'N003' || 'S006' || 'M004' => 'PROTEIN',
      'D043' || 'D076' || 'beetroot' => 'SALAD',
      'L002' || 'curd' || 'hungcurd' => 'DAIRY',
      'H012' || 'almonds' => 'SNACK',
      'sesame' || 'flax' || 'pumpkinseed' => 'SEEDS',
      'mango' || 'pomegranate' || 'dates' => 'FRUIT',
      'T012' || 'T006' => 'OIL',
      _ when i.code.startsWith('E') => 'FRUIT',
      _ => 'VEGETABLE',
    };

/// A meal named as a plate, oil left out: "Roti (whole-wheat flatbread) + Kidney bean curry (rajma) + Cooked carrots".
String mealTitle(PlanMeal m) {
  String name(PlanItem i) {
    if (i.unit == ownUnit) return i.name;
    final d = _dishes[i.code];
    if (d != null) return d.$1;
    if (i.unit == 'scoop') return 'Protein shake';
    final one = _servings[i.code]?.$2 ?? i.name.toLowerCase();
    final bare = one
        .replaceFirst(RegExp(r'^(bowl \(150 ml\)|bowl|glass \(200 ml\)|serving cooked|serving|boiled|slice|tablespoon) '), '')
        .replaceFirst(RegExp(r' \((\d+ g|\d+ g raw|\d+ g dry|50 g dry flattened rice|60 g dry)\)$'), '');
    return bare[0].toUpperCase() + bare.substring(1);
  }

  return m.items.where((i) => i.unit != 'oil').map(name).toSet().join(' + ');
}

/// The day's food on the healthy plate (Harvard's Healthy Eating Plate, ICMR-NIN 2024), by weight: vegetables and fruit,
/// grains, protein foods. Milk, curd, oil and shakes sit beside the plate, so they are left out. Shares of 0 to 1.
({double vegFruit, double grains, double protein}) plateCheck(List<PlanMeal> meals) {
  var veg = 0.0, grain = 0.0, prot = 0.0;
  for (final i in [for (final m in meals) ...m.items]) {
    if (i.unit == 'oil' || i.unit == 'scoop' || i.unit == ownUnit) continue; // no telling which part of the plate an own food is
    switch (itemRole(i)) {
      case 'VEGETABLE' || 'SALAD' || 'FRUIT':
        veg += i.grams;
      case 'GRAIN' || 'CARBS' || 'BREAKFAST DISH' || 'BREAKFAST CEREAL':
        grain += i.grams;
      case 'DAIRY':
        break;
      default:
        prot += i.grams;
    }
  }
  final total = veg + grain + prot;
  return total <= 0 ? (vegFruit: 0.0, grains: 0.0, protein: 0.0) : (vegFruit: veg / total, grains: grain / total, protein: prot / total);
}

/// Diary rows (food table code, grams) for a planned meal the person ate: dishes as their recipe ingredients, each
/// planner code as the database row it was planned from ([rowCode], from the fetched rows). Shakes are left out:
/// powder is not in the food table, so it is logged from its own label.
List<(String, double)> diaryItems(PlanMeal m, String Function(String plannerCode) rowCode) => [
      for (final i in m.items)
        if (i.unit != 'scoop')
          if (dishRecipes[i.code] case (_, final recipe))
            for (final (code, share) in recipe) (rowCode(code), double.parse((i.grams * share).toStringAsFixed(1)))
          else
            (rowCode(i.code), double.parse(i.grams.toStringAsFixed(1))),
    ];

/// The database row each planner code was planned from: its USDA row when the rows hold it, else its own code.
Map<String, String> plannerRowCodes(Iterable<Map<String, dynamic>> rows) {
  final have = {for (final r in rows) r['code'] as String};
  return {for (final k in [..._catalogue.keys, ..._dishOnlyCodes]) k: have.contains(plannerFdcCodes[k]) ? plannerFdcCodes[k]! : k};
}

/// One line for the whole meal, oil left out: "2 rotis (whole-wheat flatbreads) + 1 bowl (150 ml) moong dal + ...".
String mealSummary(PlanMeal m) => m.items.where((i) => i.unit != 'oil').map(servingLabel).join(' + ');

/// The meal as a coach texts it, foods only: "rava upma, milk and banana". The amounts are on the Food tab.
String mealSpoken(PlanMeal m) {
  final foods = {
    for (final i in m.items)
      if (i.unit != 'oil')
        servingLabel(i)
            .replaceAll(RegExp(r'\s*\(.*?\)'), '')
            .split(',')
            .first
            .replaceFirst(RegExp(r'^[\d½]+ (g cooked |g |(bowl|katori|serving|glasse?|cup|plate|scoop|slice|tablespoon)s? )?'), '')
            .toLowerCase(),
  }.toList();
  return foods.length < 2 ? foods.join() : '${foods.take(foods.length - 1).join(', ')} and ${foods.last}';
}

/// Cooking oil for the whole day in teaspoons, shown once rather than per meal, as a dietitian writes it.
double dayOilGrams(DayPlan d) => d.meals.expand((m) => m.items).where((i) => i.unit == 'oil').fold(0.0, (s, i) => s + i.grams);

/// "Cooking oil for the day: 6 tsp (30 g). Switch between mustard, groundnut, rice bran and sunflower oil" — ICMR-NIN
/// 2024 advises using a mix of oils rather than one.
String dayOilLabel(DayPlan d) {
  final g = dayOilGrams(d);
  return 'Cooking oil for the whole day: ${_count(g / 5)} tsp (${g.round()} g). '
      'Switch between oils (mustard, groundnut, rice bran, sunflower) instead of using only one.';
}

/// The food library: only the everyday foods worth knowing for protein, fibre, good carbs and healthy fats.
/// (IFCT code, display name, group). Soya chunks values: USDA FoodData Central 174275 (defatted soy flour).
const libraryFoods = <(String, String, String)>[
  ('X001', 'Soya chunks', 'Protein'),
  ('N003', 'Chicken breast', 'Protein'),
  ('N001', 'Chicken leg', 'Protein'),
  ('M004', 'Egg, boiled', 'Protein'),
  ('M005', 'Egg white, boiled', 'Protein'),
  ('L003', 'Paneer', 'Protein'),
  ('L002', 'Cow milk', 'Protein'),
  ('S006', 'Rohu fish', 'Protein'),
  ('P084', 'Tuna', 'Protein'),
  ('P034', 'Mackerel (bangda)', 'Protein'),
  ('S008', 'Prawns', 'Protein'),
  ('O003', 'Mutton (goat leg)', 'Protein'),
  ('B013', 'Masoor dal', 'Protein'),
  ('B010', 'Moong dal', 'Protein'),
  ('B021', 'Toor dal', 'Protein'),
  ('B001', 'Chana dal', 'Protein'),
  ('B003', 'Urad dal', 'Protein'),
  ('B002', 'Kala chana', 'Fibre'),
  ('B020', 'Rajma', 'Fibre'),
  ('B011', 'Whole moong (sprouts)', 'Fibre'),
  ('B005', 'Lobia', 'Fibre'),
  ('B017', 'Dry peas (matar)', 'Fibre'),
  ('D061', 'Green peas', 'Fibre'),
  ('C033', 'Spinach (palak)', 'Fibre'),
  ('D036', 'Cauliflower', 'Fibre'),
  ('D056', 'Bhindi', 'Fibre'),
  ('C015', 'Cabbage', 'Fibre'),
  ('F002', 'Carrot', 'Fibre'),
  ('J001', 'Mushroom', 'Fibre'),
  ('E028', 'Guava', 'Fibre'),
  ('E051', 'Pear', 'Fibre'),
  ('E001', 'Apple', 'Fibre'),
  ('E049', 'Papaya', 'Fibre'),
  ('A019', 'Wheat atta (roti)', 'Carbs'),
  ('A015', 'White rice', 'Carbs'),
  ('A013', 'Brown rice', 'Carbs'),
  ('A010', 'Ragi', 'Carbs'),
  ('A005', 'Jowar', 'Carbs'),
  ('A003', 'Bajra', 'Carbs'),
  ('A011', 'Poha', 'Carbs'),
  ('A021', 'Dalia (broken wheat)', 'Carbs'),
  ('A004', 'Barley', 'Carbs'),
  ('A009', 'Quinoa', 'Carbs'),
  ('F013', 'Sweet potato', 'Carbs'),
  ('E012', 'Banana', 'Carbs'),
  ('E047', 'Orange', 'Carbs'),
  ('H001', 'Almonds', 'Fats'),
  ('H021', 'Walnuts', 'Fats'),
  ('H012', 'Peanuts', 'Fats'),
  ('H014', 'Flaxseeds (alsi)', 'Fats'),
  ('H011', 'Sesame (til)', 'Fats'),
  ('H020', 'Sunflower seeds', 'Fats'),
  ('H018', 'Pistachios', 'Fats'),
  ('T006', 'Mustard oil', 'Fats'),
  ('T005', 'Groundnut oil', 'Fats'),
  ('T013', 'Ghee', 'Fats'),
];

// ---- a week of days, computed once and cached ---------------------------------------------------------------

/// Everything that decides a week of meal plans. All plain data, so it can be sent to a background isolate.
class WeekRequest {
  const WeekRequest({
    required this.foods, required this.kcal, required this.protein, required this.excluded, required this.custom, required this.tier, required this.soyaCapG,
    required this.proteinPowder, required this.region, required this.mealCodes, required this.topUpScoop, this.powder, this.sex, this.trainingDays = const {}, this.trainingTime, this.eatMore = const [],
  });
  final List<String> eatMore; // foods they said they could eat more of, each as name words joined by "|"
  final Map<String, Food> foods;
  final double kcal, protein, soyaCapG;
  final Set<String> excluded;
  final List<String> custom;
  final int tier;
  final bool proteinPowder;
  final String? region;
  final Map<int, Set<String>>? mealCodes; // per meal index, the foods that meal may use (kitchen and mess); null = any
  final bool topUpScoop; // the person is open to protein powder and it is suitable: a short day may add one scoop
  final String? powder; // the kind of protein powder they use, for that scoop
  final String? sex; // sets the vitamin and mineral needs a day is chosen by
  final Set<int> trainingDays; // 0 = Monday; these days get a pre-workout meal
  final String? trainingTime;

  /// The training time of [day], null on a rest day.
  String? trainingOn(int day) => trainingDays.contains(day) ? trainingTime ?? 'varies' : null;
}

/// A key over every input that changes a week: each food's full values and whether its fat is known (name included, since exclusion words
/// match names), the targets, the excluded tags and exclusion words (order, case and spacing ignored, as the
/// planner ignores them), the budget tier, the soya limit and the protein-powder flag.
String weekKey(WeekRequest r) {
  final foods = (r.foods.keys.toList()..sort()).map((c) {
    final f = r.foods[c]!;
    return [c, f.name, (f.tags.toList()..sort()).join('+'), f.kcal, f.protein, f.carb, f.fat, f.fiber, f.fatKnown, f.micros.join('/')].join(':');
  }).join(',');
  final custom = r.custom.map((c) => c.trim().toLowerCase()).where((c) => c.isNotEmpty).toSet().toList()..sort();
  final meals = r.mealCodes == null ? 'any' : (r.mealCodes!.entries.toList()..sort((a, b) => a.key - b.key)).map((e) => '${e.key}:${(e.value.toList()..sort()).join('+')}').join(';');
  return [foods, r.kcal, r.protein, (r.excluded.toList()..sort()).join('+'), custom.join('+'), r.tier, r.soyaCapG, r.proteinPowder, r.region ?? 'any', meals, r.powder ?? '', r.topUpScoop, r.sex ?? '', (r.trainingDays.toList()..sort()).join('+'), r.trainingTime ?? '', r.eatMore.join('+')].join('|');
}

// ---- protein shake (Build my plate, whey step) ----------------------------------------------------------------

/// One scoop of protein powder as Levlofit counts it: 30 g giving 120 kcal, 24 g protein, 3 g carbohydrate and 1.5 g
/// fat. A typical label, not a brand's: the person's own tub label is the one to trust.
const scoopGrams = 30.0;
const scoopKcal = 120.0, scoopProtein = 24.0, scoopCarb = 3.0, scoopFat = 1.5;

/// Shakes a day to plan. Choosing protein powder means one a day unless Build my plate says otherwise (it clears the
/// choice when set to none); never by default with kidney disease or in pregnancy, where a doctor should decide.
int effectiveScoops({required int saved, required List<String> supplements, required List<String> conditions}) =>
    saved > 0 ? saved : (supplements.contains('protein_powder') && !conditions.contains('kidney') && !conditions.contains('pregnancy') ? 1 : 0);

typedef SupplementLine = ({String name, String how});

/// What the Diet tab lists under Supplements: the plan's own advice, what was chosen but not advised and why, and the
/// person's own additions, which Levlofit does not check or count.
List<SupplementLine> supplementLines({
  required List<Map<String, dynamic>> advice,
  required List<String> chosen,
  required List<String> own,
  required int scoops,
  required bool plant,
  String? powder,
}) {
  String named(String part) => (advice.where((a) => (a['name'] as String).contains(part)).firstOrNull?['how'] as String?) ?? '';
  final creatine = named('Creatine');
  final doctor = named('Ask your doctor');
  return [
    if (scoops > 0)
      (
        name: powderName(powder, plant: plant),
        how: '$scoops ${scoops == 1 ? 'scoop' : 'scoops'} a day, about ${(scoopGrams * scoops).round()} g, in water. It is already in your meals above, '
            'after training on training days. Check your tub\'s label. Change it in Build my plate.'
            '${powder == 'yeast' ? ' Yeast protein is new: only a small study backs it for muscle so far, so let food bring most of your protein.' : ''}',
      )
    else if (chosen.contains('protein_powder'))
      (name: 'Protein powder', how: 'Not planned because of the health condition you told Build my plate. Ask your doctor first.'),
    if (creatine.isNotEmpty)
      (name: 'Creatine monohydrate', how: creatine)
    else if (chosen.contains('creatine'))
      (name: 'Creatine', how: 'No dose in your plan: Levlofit suggests it for strength and hybrid goals, and not with a health condition flagged.'),
    if (doctor.isNotEmpty) (name: 'Ask your doctor first', how: doctor),
    for (final o in own)
      (name: o, how: 'Your own choice. Levlofit has not checked it or its dose and does not count it in your targets. Ask your doctor or pharmacist if you have a health condition or take medicines.'),
  ];
}

/// The line above the meals: whether the day is a training day, and which meals go around the session.
({String title, List<String> lines}) trainingSummary(WorkoutDay? w) {
  if (w == null) return (title: 'Rest day', lines: const ['No pre- or post-workout meal today. Eat your meals as usual.']);
  String of(int? i) => i == null ? 'none needed' : '${w.meals[i].name}, ${w.meals[i].time}';
  return (title: 'Training day', lines: ['Pre-workout: ${of(w.pre)}', 'Post-workout: ${of(w.post)}']);
}

/// [d], planned for the targets minus [scoops] shakes, with the shake added to the evening snack (after training for
/// most people) and the day's totals and checks recomputed against the full [kcal] and [protein] targets.
/// [plant]: dairy is excluded, so the shake is a plant protein.
/// The protein powder the person uses (dietary_profiles.protein_powder); without one, plant when dairy is excluded.
const powderNames = {
  'whey': 'Whey protein', 'plant': 'Plant protein powder', 'yeast': 'Yeast protein powder', 'soy': 'Soy protein powder',
  'pea': 'Pea protein powder', 'egg': 'Egg white protein powder',
};
String powderName(String? kind, {required bool plant}) => powderNames[kind] ?? powderNames[plant ? 'plant' : 'whey']!;

/// The powders asked about, most common first, with the food tags each one is made of; [powderChoices] leaves out what a
/// person cannot have. The same rule as plan-change.ts checkPlanChange.
const _powderTags = {'whey': ['dairy'], 'pea': <String>[], 'soy': ['soy'], 'yeast': <String>[], 'plant': <String>[], 'egg': ['egg']};
const powderShort = {'whey': 'Whey', 'pea': 'Pea', 'soy': 'Soy', 'yeast': 'Yeast', 'plant': 'Other plant', 'egg': 'Egg white'};
List<String> powderChoices(Set<String> excluded) => [for (final MapEntry(key: k, value: tags) in _powderTags.entries) if (!tags.any(excluded.contains)) k];

const _glutenTags = ['wheat', 'barley', 'rye', 'oats'];

/// The food tags a diet and its allergies keep out, before the plan engine has built its own list.
Set<String> foodTagsOut(String? diet, Iterable<String> restrictions) => {
      if (diet == 'vegan') ...['dairy', 'egg'],
      if (diet == 'vegetarian') 'egg',
      for (final r in restrictions) ...switch (r) { 'lactose' => const ['dairy'], 'gluten' => _glutenTags, _ => [r] },
    };

/// Words typed as an allergy that name a whole food group: the plan engine's OTHER_WORD_TAGS, kept the same by a test.
@visibleForTesting
const otherWordTags = <String, List<String>>{
  'milk': ['dairy'], 'dairy': ['dairy'], 'lactose': ['dairy'], 'whey': ['dairy'], 'paneer': ['dairy'], 'curd': ['dairy'], 'dahi': ['dairy'],
  'cheese': ['dairy'], 'ghee': ['dairy'], 'casein': ['dairy'],
  'egg': ['egg'], 'eggs': ['egg'],
  'peanut': ['peanut'], 'peanuts': ['peanut'], 'groundnut': ['peanut'], 'groundnuts': ['peanut'],
  'nut': ['tree_nut', 'peanut'], 'nuts': ['tree_nut', 'peanut'], 'tree nut': ['tree_nut'], 'tree nuts': ['tree_nut'],
  'soy': ['soy'], 'soya': ['soy'], 'tofu': ['soy'],
  'gluten': _glutenTags, 'coeliac': _glutenTags, 'celiac': _glutenTags, 'wheat': ['wheat'], 'oats': ['oats'], 'oat': ['oats'],
  'fish': ['fish'], 'prawn': ['shellfish'], 'prawns': ['shellfish'], 'shrimp': ['shellfish'], 'shellfish': ['shellfish'], 'crab': ['shellfish'],
  'chicken': ['poultry'], 'mutton': ['meat'], 'meat': ['meat'],
  'mungfali': ['peanut'], 'mungphali': ['peanut'], 'moongfali': ['peanut'], 'moongphali': ['peanut'], 'singdana': ['peanut'], 'shengdana': ['peanut'],
  'badam': ['tree_nut'], 'kaju': ['tree_nut'], 'akhrot': ['tree_nut'], 'pista': ['tree_nut'], 'doodh': ['dairy'], 'anda': ['egg'], 'ande': ['egg'],
  'gehun': ['wheat'], 'gehu': ['wheat'], 'maida': ['wheat'], 'machli': ['fish'], 'machhli': ['fish'], 'jhinga': ['shellfish'],
};

/// The food tags in words typed as an allergy: tagsFromWords in the plan engine, rule for rule.
Set<String> tagsFromWords(Iterable<String> words) {
  final out = <String>{};
  for (final w in words) {
    final text = ' ${w.toLowerCase().replaceAll(RegExp('[^a-z ]+'), ' ').replaceAll(RegExp(r'\b(coconut|soy|soya|almond|oat|rice|cashew|peanut) milk\b'), ' ')} ';
    final noTree = text.replaceAll(RegExp(' tree nuts? '), ' ');
    for (final MapEntry(key: word, value: tags) in otherWordTags.entries) {
      if ((word == 'nut' || word == 'nuts' ? noTree : text).contains(' $word ')) out.addAll(tags);
    }
  }
  return out;
}

/// A stored plan with the allergies saved now. A plan keeps the exclusions of the day it was built, so one built before
/// "coeliac" or "mungfali" was known, or before an allergy was added, would still plan that food. It only ever adds: a food
/// allowed again comes back when the plan is built again.
Map<String, dynamic> withAllergies(Map<String, dynamic> plan, {required Iterable<String> restrictions, required Iterable<String> other}) {
  final food = (plan['nutrition'] as Map).cast<String, dynamic>();
  List<String> all(String key, Iterable<String> more) => {...((food[key] as List?) ?? const []).cast<String>(), ...more}.toList();
  return {
    ...plan,
    'nutrition': {
      ...food,
      'excludedFoodTags': all('excludedFoodTags', {...foodTagsOut(null, restrictions), ...tagsFromWords(other)}),
      'customExclusions': all('customExclusions', [for (final o in other) o.trim().toLowerCase()]),
    },
  };
}

DayPlan addShake(DayPlan d, int scoops, {required double kcal, required double protein, required bool plant, String? powder}) {
  if (scoops <= 0) return d;
  final shake = (
    code: 'supp:${powderNames.containsKey(powder) ? powder : (plant ? 'plant' : 'whey')}',
    name: powderName(powder, plant: plant),
    grams: scoopGrams * scoops,
    unit: 'scoop',
    kcal: scoopKcal * scoops,
    protein: scoopProtein * scoops,
    carb: scoopCarb * scoops,
    fat: scoopFat * scoops,
    fiber: 0.0,
  );
  // A day whose snack came out empty still gets the shake it counts: the totals below include it.
  final hasSnack = d.meals.any((m) => m.name == 'Evening snack');
  final meals = [
    for (final m in d.meals) m.name == 'Evening snack' ? (name: m.name, time: m.time, items: [shake, ...m.items]) : m,
    if (!hasSnack) (name: 'Evening snack', time: '5 pm', items: [shake]),
  ];
  final k = d.kcal + shake.kcal, p = d.protein + shake.protein, fat = d.fat + shake.fat;
  final dev = kcal > 0 ? (k - kcal) / kcal : 0.0;
  final share = protein > 0 ? p / protein : 1.0;
  final fatShare = d.check.fatEnergyShare == null || k <= 0 ? null : 9 * fat / k;
  return (
    meals: meals,
    kcal: k,
    protein: p,
    carb: d.carb + shake.carb,
    fat: fat,
    fiber: d.fiber,
    check: (
      feasible: dev.abs() <= kcalTolerance && share >= minProteinShare,
      kcalDeviation: dev,
      proteinShare: share,
      proteinCeiling: d.check.proteinCeiling,
      hitStepLimit: d.check.hitStepLimit,
      issues: d.check.issues,
      options: d.check.options,
      fatEnergyShare: fatShare,
      guidance: fatShare == null ? d.check.guidance : fatGuidance(fatShare, const []),
    ),
  );
}

/// The seven days (index 0 = Monday) for one request. Top-level and pure, so it can run in a background isolate.
/// Each day is planned knowing the ones before it, so foods come round instead of coming back daily.
List<DayPlan> planWeek(WeekRequest r) {
  final days = <DayPlan>[];
  for (var day = 0; day < 7; day++) {
    days.add(_planOne(r, day, [...days]));
  }
  return days;
}

/// One day of [planWeek]. With [WeekRequest.topUpScoop], a day the foods cannot bring to the protein target is planned
/// again for the targets minus one scoop, and the scoop is added: the day still lands on its calorie target, and the
/// powder is used only where food falls short (as the plan's supplement advice says). Never without topUpScoop.
DayPlan _planOne(WeekRequest r, int day, List<DayPlan> before) {
  DayPlan plan(double kcal, double protein) => planDay(
        foods: r.foods,
        kcal: kcal,
        protein: protein,
        excluded: r.excluded,
        custom: r.custom,
        tier: r.tier,
        day: day,
        soyaCapG: r.soyaCapG,
        proteinPowder: r.proteinPowder,
        region: r.region,
        mealCodes: r.mealCodes,
        training: r.trainingOn(day),
        before: before,
        enough: needsOf(r.sex).enough,
        eatMore: r.eatMore,
      );
  final d = plan(r.kcal, r.protein);
  if (!r.topUpScoop || d.check.feasible) return d;
  final topped = addShake(plan(r.kcal - scoopKcal, r.protein - scoopProtein), 1, kcal: r.kcal, protein: r.protein, plant: r.excluded.contains('dairy'), powder: r.powder);
  return topped.check.proteinShare > d.check.proteinShare ? topped : d;
}

/// [planWeek] off the UI thread: Flutter's compute() uses a background isolate on mobile and desktop, and runs
/// the work in the same thread on the web, where isolates are not available.
Future<List<DayPlan>> planWeekInBackground(WeekRequest r) => compute(planWeek, r);

/// A small least-recently-used store of computed weeks, keyed by [weekKey].
class WeekCache {
  WeekCache({this.capacity = 8});
  final int capacity;
  final _weeks = <String, List<DayPlan>>{};

  int get length => _weeks.length;

  /// The cached week for [key], marking it most recently used; null when not cached.
  List<DayPlan>? get(String key) {
    final week = _weeks.remove(key);
    if (week != null) _weeks[key] = week;
    return week;
  }

  void put(String key, List<DayPlan> week) {
    _weeks.remove(key);
    _weeks[key] = week;
    while (_weeks.length > capacity) {
      _weeks.remove(_weeks.keys.first);
    }
  }

  /// The cached week, or [make]'s result stored under [key].
  List<DayPlan> getOrPut(String key, List<DayPlan> Function() make) {
    final hit = get(key);
    if (hit != null) return hit;
    final week = make();
    put(key, week);
    return week;
  }

  void clear() => _weeks.clear();
}

/// The body goal beside the training goals (owner request 2026-12-28: "not one day weight loss"): it has no day of its own. Null
/// when the weight is meant to stay where it is.
String? bodyGoalLine(Map<String, dynamic> plan) {
  final name = const {'cut': 'Lose fat', 'bulk': 'Gain muscle', 'gain': 'Gain weight', 'recomp': 'Lose fat, gain muscle'}[plan['weightGoal']];
  return name == null ? null : '$name: your food works on this every day, and every session helps. It has no day of its own.';
}
