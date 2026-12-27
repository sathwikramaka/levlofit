// 14-day audit (2026-12-22): in a kitchen that cooks, breakfast cereals scaled past their own portion limit (up to about
// 140 g of oats at one breakfast). Every food now keeps its limit; the day's energy comes from the staples without one.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_plan_test.dart' show foodsForTest;

void main() {
  Food row(String code, String name, List<String> tags, double kcal, double p, double c, double f, double fi) =>
      foodFromRow({'code': code, 'name': name, 'tags': tags, 'kcal': kcal, 'protein_g': p, 'carb_g': c, 'fat_g': f, 'fiber_g': fi});
  final foods = withDishes({
    ...foodsForTest,
    'oats': row('oats', 'Rolled oats', ['oats'], 379, 13.15, 57.6, 6.52, 10.1), // USDA FDC 173904
  });
  const caps = {'oats': 80.0, 'cornflakes': 60.0, 'muesli': 80.0};
  const veg = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish', 'egg'};
  const nonVeg = {'beef', 'pork'};
  for (final (label, excluded) in [('vegetarian', veg), ('non-veg', nonVeg)]) {
    for (final kcal in [1800.0, 2750.0, 3400.0]) {
      test('$label at $kcal kcal: cereals stay within their portion and the day still meets its targets', () {
        final w = planWeek(WeekRequest(
          foods: foods, kcal: kcal, protein: kcal / 20, excluded: excluded, custom: const <String>[], tier: 2, soyaCapG: 50.0,
          proteinPowder: false, region: null, mealCodes: null, topUpScoop: false,
        ));
        for (final d in w) {
          for (final i in d.meals.expand((m) => m.items)) {
            expect(i.grams, lessThanOrEqualTo((caps[i.code] ?? double.infinity) + 1e-6), reason: '${i.code} ${i.grams} g');
          }
          expect(d.check.feasible, isTrue, reason: '${d.kcal.round()} kcal ${d.protein.round()} g: ${d.meals.map(mealSummary).join(' | ')}');
        }
      });
    }
  }

  // Walk of 2026-12-26: a hostel snack listed the sattu drink twice, half a glass and one and a half.
  test('a meal never lists one food twice, whatever the kitchen', () {
    for (final (have, mess, time) in [(<String>{'kettle'}, const ['breakfast', 'lunch', 'dinner'], 'minimal'), (<String>{}, const <String>[], null), (<String>{'kettle'}, const <String>[], 'short'), (<String>{'stove', 'pressure_cooker'}, const <String>[], null)]) {
      for (final excluded in [veg, nonVeg, {...veg, 'dairy'}]) {
        for (final kcal in [1600.0, 2400.0, 2980.0, 3400.0]) {
          final w = planWeek(WeekRequest(
            foods: foods, kcal: kcal, protein: kcal / 25, excluded: excluded, custom: const <String>[], tier: 1, soyaCapG: 50.0,
            proteinPowder: false, region: 'north', mealCodes: mealCodes(foods.keys, have: have, cookTime: time, messMeals: mess), topUpScoop: false,
          ));
          for (final m in w.expand((d) => d.meals)) {
            expect(m.items.map((i) => i.code).toSet().length, m.items.length, reason: '$have $mess $kcal: ${mealSummary(m)}');
          }
        }
      }
    }
  });

  // Owner request 2026-12-26: plans asked for 7 rotis or 10 idlis at one meal, from about 2,600 kcal on.
  test('a high-energy day keeps to normal helpings and makes up the energy elsewhere', () {
    const pieces = {'A019': (30.0, 4), 'A005': (40.0, 3), 'A003': (40.0, 3), 'dish:idli': (15.0, 6), 'dish:dosa': (35.0, 3), 'dish:besan-chilla': (30.0, 4), 'dish:thepla': (30.0, 4), 'A015': (150.0, 1)};
    for (final region in ['north', 'south']) {
      for (final (excluded, top) in [(veg, 3000.0), (nonVeg, 3000.0), ({...veg, 'dairy'}, 2600.0)]) {
        for (final kcal in [2200.0, 2600.0, 3000.0]) {
          if (kcal > top || (excluded.contains('dairy') && kcal < 2600)) continue; // a vegan's protein at 2,200 kcal needs one bigger plate
          final w = planWeek(WeekRequest(
            foods: foodsForTest, kcal: kcal, protein: 120.0, excluded: excluded, custom: const <String>[], tier: 2, soyaCapG: 50.0,
            proteinPowder: false, region: region, mealCodes: null, topUpScoop: false,
          ));
          for (final d in w) {
            expect(d.check.feasible, isTrue, reason: '$region $kcal');
            for (final m in d.meals) {
              final codes = m.items.map((i) => i.code).toList();
              expect(codes.toSet().length, codes.length, reason: 'one row per food: ${mealSummary(m)}');
              for (final i in m.items) {
                if (pieces[i.code] case (final g, final most)) expect(i.grams / g, lessThanOrEqualTo(most + 0.01), reason: '$region $kcal ${mealSummary(m)}');
              }
            }
          }
        }
      }
    }
  });
}
