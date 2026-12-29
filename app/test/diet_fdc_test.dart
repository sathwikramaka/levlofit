import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_dietitian_test.dart' show releaseFoods;

// The planner on licensed data only: the USDA FoodData Central rows the migrations insert, with every IFCT row hidden (as in a release, food_sources.ifct2017.release_allowed = false).

/// The generated rows, read back from the migrations.
List<Map<String, dynamic>> _fdcRows() => [for (final r in releaseFoods()) if (plannerFdcCodes.values.contains(r['code'])) r];

void main() {
  final rows = _fdcRows();

  test('the planner map matches the generated USDA rows, one for one', () {
    expect(rows, hasLength(plannerFdcCodes.values.toSet().length));
    expect(plannerFdcCodes.values.toSet(), {for (final r in rows) r['code']});
    expect(plannerCodes, containsAll(plannerFdcCodes.values));
  });

  test('with IFCT hidden, the planner gets the USDA foods under its own codes and ragi, without a record, stays out', () {
    final foods = plannerFoods(rows);
    expect(foods.keys.where((k) => !k.startsWith('dish:')).toSet(), plannerFdcCodes.keys.toSet());
    expect(foods.keys.where((k) => k.startsWith('dish:')).toSet(),
        {'dish:moong-chilla', 'dish:upma', 'dish:besan-chilla', 'dish:thepla', 'dish:sprouts', 'dish:daliya', 'dish:sattu', 'dish:poha', 'dish:idli', 'dish:dosa', 'dish:vermicelli'},
        reason: 'the dishes made wholly of USDA foods; ragi dosa still needs IFCT');
    expect(foods['oats']!.kcal, 379, reason: 'rolled oats, FDC 173904');
    expect(foods['B011']!.kcal, foods['B010']!.kcal, reason: 'whole moong for sprouts is the same USDA record as moong');
    expect(foods.keys, isNot(contains('A010')));
    expect(foods['B020']!.code, 'B020', reason: 'planner rules stay keyed by planner code');
    expect(foods['B020']!.kcal, 337, reason: 'kidney beans, FDC 173744');
    expect(foods['X001']!.carb, closeTo(16.42, 0.01), reason: 'available carbohydrate, not the by-difference total');
  });

  test('a USDA row wins over the IFCT row where both are visible (local development)', () {
    final foods = plannerFoods([
      ...rows,
      {'code': 'B020', 'name': 'Rajma (IFCT)', 'tags': <String>[], 'kcal': 299, 'protein_g': 19.91, 'carb_g': 48.61, 'fat_g': 1.77, 'fiber_g': 16.57},
      {'code': 'L003', 'name': 'Paneer', 'tags': ['dairy'], 'kcal': 258, 'protein_g': 18.86, 'carb_g': 3.0, 'fat_g': 14.8, 'fiber_g': 0.0},
    ]);
    expect(foods['B020']!.kcal, 337);
    expect(foods['L003']!.kcal, 299, reason: 'fresh white cheese, FDC 172223');
  });

  test('breakfast cereals: a week offers them, and diet and gluten settings keep the wrong ones out', () {
    final foods = plannerFoods(rows);
    const cereals = {'oats', 'cornflakes', 'muesli', 'dish:daliya'};
    Set<String> breakfasts(Set<String> excluded, int tier) => {
          for (var day = 0; day < 7; day++)
            for (final it in planDay(foods: foods, kcal: 2000, protein: 90, excluded: excluded, tier: tier, day: day).meals.first.items) it.code,
        };
    expect(breakfasts({'beef', 'pork'}, 3).intersection(cereals), isNotEmpty, reason: 'a cereal breakfast appears in the week');
    expect(breakfasts({'beef', 'pork'}, 3), isNot(anyOf(contains('cornflakes'), contains('muesli'))), reason: 'with a stove, no packaged cereal (ICMR-NIN 2024)');
    expect(breakfasts({'beef', 'pork', 'dairy', 'egg', 'meat', 'poultry', 'fish', 'shellfish', 'honey'}, 3), isNot(anyOf(contains('cornflakes'), contains('muesli'))),
        reason: 'vegan: no corn flakes without milk, no muesli with milk solids');
    expect(breakfasts({'beef', 'pork', 'wheat', 'barley', 'rye', 'oats'}, 3).intersection(cereals), isEmpty, reason: 'gluten: no oats, corn flakes (malt), muesli or daliya');
    expect(breakfasts({'beef', 'pork'}, 1), isNot(anyOf(contains('cornflakes'), contains('muesli'))), reason: 'the lowest budget keeps to oats and daliya');
  });

  test('a budget names only foods the person eats', () {
    final low = budgetOptions[0].$3, medium = budgetOptions[1].$3;
    expect(budgetFoods(medium, 'vegetarian'), 'Adds paneer, tofu, almonds and more fruit');
    expect(budgetFoods(low, 'vegetarian'), 'Dals, grains, milk and seasonal vegetables and fruit');
    expect(budgetFoods(low, 'vegan'), 'Dals, grains, and seasonal vegetables and fruit');
    expect(budgetFoods(medium, 'non_vegetarian'), medium);
  });

  // Synthetic profiles with real plan-engine targets (as in diet_feasibility_test).
  const veg = {'beef', 'egg', 'fish', 'meat', 'pork', 'poultry', 'shellfish'};
  for (final (label, kcal, protein, tier, excluded) in [
    ('M25 maintain, non-veg, mid budget', 2300.0, 112.0, 2, {'beef', 'pork'}),
    ('M20 bulk, eggitarian, high budget', 2540.0, 104.0, 3, {'beef', 'fish', 'meat', 'pork', 'poultry', 'shellfish'}),
    ('M28 bulk, vegetarian, low budget', 2260.0, 96.0, 1, veg),
    ('F30 cut, vegetarian, sedentary, low budget', 1450.0, 110.0, 1, veg),
  ]) {
    test('$label: every day on USDA data is honest about meeting its targets and uses only allowed foods', () {
      final foods = plannerFoods(rows);
      for (var day = 0; day < 7; day++) {
        final d = planDay(foods: foods, kcal: kcal, protein: protein, excluded: excluded, tier: tier, day: day);
        final within = ((d.kcal - kcal) / kcal).abs() <= kcalTolerance && d.protein / protein >= minProteinShare;
        expect(d.check.feasible, within, reason: 'day $day: ${d.kcal.round()} kcal, ${d.protein.round()} g');
        for (final it in d.meals.expand((m) => m.items)) {
          expect(foods.containsKey(it.code), isTrue, reason: it.code);
          expect(foods[it.code]!.tags.any(excluded.contains), isFalse, reason: '${it.name} on day $day');
        }
      }
    });
  }
}
