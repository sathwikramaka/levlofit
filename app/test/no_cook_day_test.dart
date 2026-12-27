// Owner request 2026-12-22: someone who cannot cook at all gets a proper breakfast, lunch and dinner (overnight oats,
// curd, sattu, sprouts, paneer, milk, peanuts and fruit), near the day's energy and protein targets. Kitchens that
// can cook plan exactly as before.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_plan_test.dart' show foodsForTest;

void main() {
  Food row(String code, String name, List<String> tags, double kcal, double p, double c, double f, double fi) =>
      foodFromRow({'code': code, 'name': name, 'tags': tags, 'kcal': kcal, 'protein_g': p, 'carb_g': c, 'fat_g': f, 'fiber_g': fi});
  final foods = withDishes({
    ...foodsForTest,
    'curd': row('curd', 'Curd (dahi)', ['dairy'], 61, 3.47, 4.66, 3.25, 0), // USDA FDC 171284
    'oats': row('oats', 'Rolled oats', ['oats'], 379, 13.15, 57.6, 6.52, 10.1), // USDA FDC 173904
  });
  final none = mealCodes(foods.keys, have: <String>{})!;
  const veg = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish', 'egg'};
  const egg = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish'};
  const vegan = {...veg, 'dairy', 'honey'};
  WeekRequest req(Set<String> excluded, {required int tier, double kcal = 2000, double protein = 80}) => WeekRequest(
        foods: foods, kcal: kcal, protein: protein, excluded: excluded, custom: const [], tier: tier, soyaCapG: 50.0,
        proteinPowder: false, region: null, mealCodes: none, topUpScoop: false,
      );
  String week(List<DayPlan> w) => [for (final d in w) '${d.kcal.round()} kcal ${d.protein.round()} g: ${d.meals.map((m) => '${m.name}: ${mealSummary(m)}').join(' | ')}'].join('\n');
  const protein = {'curd', 'dish:sattu', 'dish:sprouts', 'L003', 'H012', 'L002'};
  const caps = {'dish:sattu': 60.0, 'H012': 40.0, 'curd': 150.0, 'dish:sprouts': 60.0};

  test('the meals know they cannot cook; a kitchen that cooks never gets the no-cook foods at lunch or dinner (a katori of curd belongs to lunch since 2026-12-27)', () {
    expect(noCookMeal(none, 0), isTrue);
    expect(noCookMeal(none, 3), isTrue);
    expect(noCookMeal(null, 0), isFalse);
    expect(canMake('oats', <String>{}), isTrue, reason: 'overnight oats need nothing');
    final cooking = planWeek(WeekRequest(
      foods: foods, kcal: 2000.0, protein: 80.0, excluded: veg, custom: const <String>[], tier: 1, soyaCapG: 50.0,
      proteinPowder: false, region: null, mealCodes: null, topUpScoop: false,
    ));
    for (final d in cooking) {
      for (final m in d.meals.where((m) => m.name == 'Lunch' || m.name == 'Dinner')) {
        expect(m.items.any((i) => i.code == 'dish:sattu' || i.code == 'dish:sprouts'), isFalse, reason: mealSummary(m));
      }
    }
  });

  for (final (label, excluded, tier) in [('vegetarian, low budget', veg, 1), ('egg-eater, low budget', egg, 1), ('vegetarian, mid budget', veg, 2)]) {
    test('$label, nothing to cook with: three real meals every day, on target', () {
      final w = planWeek(req(excluded, tier: tier));
      for (final d in w) {
        for (final name in ['Breakfast', 'Lunch', 'Dinner']) {
          final m = d.meals.where((m) => m.name == name).firstOrNull;
          expect(m, isNotNull, reason: '$name missing\n${week(w)}');
          expect(m!.items.any((i) => protein.contains(i.code)), isTrue, reason: '$name has no protein food\n${week(w)}');
          expect(m.items.fold(0.0, (s, i) => s + i.kcal), greaterThan(250), reason: '$name is too small\n${week(w)}');
        }
        for (final i in d.meals.expand((m) => m.items)) {
          expect(i.grams, lessThanOrEqualTo(caps[i.code] ?? 1000), reason: '${i.code} portion\n${week(w)}');
          expect(canMake(i.code, <String>{}), isTrue, reason: '${i.code} needs cooking\n${week(w)}');
          expect(i.unit, isNot('oil'), reason: 'no oil where nothing is cooked');
        }
        expect(d.check.feasible, isTrue, reason: week(w));
      }
    });
  }

  test('vegan, nothing to cook with: three real meals, no dairy, and an honest check', () {
    final w = planWeek(req(vegan, tier: 1, protein: 70));
    for (final d in w) {
      for (final name in ['Breakfast', 'Lunch', 'Dinner']) {
        final m = d.meals.where((m) => m.name == name).firstOrNull;
        expect(m, isNotNull, reason: '$name missing\n${week(w)}');
        expect(m!.items.any((i) => {'dish:sattu', 'dish:sprouts', 'H012', if (name == 'Breakfast') 'oats'}.contains(i.code)), isTrue, reason: '$name has no protein food\n${week(w)}');
      }
      expect(d.meals.expand((m) => m.items).any((i) => i.code == 'curd' || i.code == 'L002' || i.code == 'L003'), isFalse);
      for (final i in d.meals.expand((m) => m.items)) {
        expect(i.grams, lessThanOrEqualTo(caps[i.code] ?? 1000), reason: '${i.code} portion\n${week(w)}');
      }
      expect(d.protein, greaterThan(70 * 0.8), reason: week(w));
      if (!d.check.feasible) expect(d.check.issues, isNotEmpty, reason: 'a miss is explained');
    }
  });
}
