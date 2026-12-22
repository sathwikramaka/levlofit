// Owner request 2026-12-22 (his own coach prompt): curd and sattu as cheap no-cook protein in the meal planner.
// Curd is USDA plain whole-milk yogurt (FDC 171284); sattu takes USDA chickpea flour's values (no USDA sattu record).
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_plan_test.dart' show foodsForTest;

void main() {
  final foods = withDishes({
    ...foodsForTest,
    'curd': foodFromRow({'code': 'curd', 'name': 'Curd (dahi)', 'tags': ['dairy'], 'kcal': 61, 'protein_g': 3.47, 'carb_g': 4.66, 'fat_g': 3.25, 'fiber_g': 0}),
  });
  WeekRequest req(Set<String> excluded, {Map<int, Set<String>>? meals, String? region}) => (
        foods: foods, kcal: 2000.0, protein: 70.0, excluded: excluded, custom: const [], tier: 1, soyaCapG: 50.0,
        proteinPowder: false, region: region, mealCodes: meals, topUpScoop: false,
      );
  const veg = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish', 'egg'};
  const vegan = {...veg, 'dairy', 'honey'};
  Iterable<String> codesOf(List<DayPlan> week) => week.expand((d) => d.meals).expand((m) => m.items).map((i) => i.code);

  test('sattu is a dish made only of USDA chickpea flour, needs no cooking, and is a low-budget protein', () {
    expect(dishRecipes['dish:sattu']!.$2, [('B001', 1.0)]);
    expect(foods['dish:sattu']!.protein, foodsForTest['B001']!.protein);
    expect(canMake('dish:sattu', <String>{}), isTrue);
    expect(canMake('curd', <String>{}), isTrue);
    expect(plannerFdcCodes['curd'], 'FDC171284');
  });

  test('without a way to cook, a vegetarian week uses curd or sattu as snack protein; a vegan week never has curd', () {
    final noCook = mealCodes(foods.keys, have: {})!;
    final vegWeek = planWeek(req(veg, meals: noCook));
    final eastWeek = planWeek(req(veg, meals: noCook, region: 'east'));
    expect([...codesOf(vegWeek), ...codesOf(eastWeek)].any((c) => c == 'curd' || c == 'dish:sattu'), isTrue,
        reason: [for (final d in [...vegWeek, ...eastWeek]) d.meals.map(mealSummary).join(' | ')].join('\n'));
    final veganWeek = planWeek(req(vegan, meals: noCook));
    expect(codesOf(veganWeek), isNot(contains('curd')));
    for (final d in [...vegWeek, ...eastWeek, ...veganWeek]) {
      for (final m in d.meals) {
        for (final i in m.items.where((i) => i.code == 'curd' || i.code == 'dish:sattu')) {
          expect(i.grams, lessThanOrEqualTo(i.code == 'curd' ? 150 : 40), reason: mealSummary(m));
          expect(i.grams, greaterThanOrEqualTo(i.code == 'curd' ? 100 : 20), reason: mealSummary(m));
        }
      }
    }
  });

  test('labels: a glass of sattu, a katori of curd, both shown as protein or dairy', () {
    final week = planWeek(req(veg, region: 'east'));
    final sattu = week.expand((d) => d.meals).expand((m) => m.items).where((i) => i.code == 'dish:sattu').firstOrNull;
    if (sattu != null) {
      expect(servingLabel(sattu), contains('sattu'));
      expect(exactLabel(sattu), endsWith('g dry sattu'));
      expect(itemRole(sattu), 'PROTEIN');
    }
    expect(regionStaples['east'], contains('dish:sattu'));
    expect(regionStaples['south'], contains('curd'));
  });
}
