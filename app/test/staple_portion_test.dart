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
        final w = planWeek((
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
}
