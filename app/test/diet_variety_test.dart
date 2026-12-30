import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_dietitian_test.dart' show releaseFoods;

// New-user walk 2026-12-30: an egg eater who avoids milk got tofu at two or three meals every day (up to 425 g) and no egg all week.
const _meat = {'beef', 'fish', 'meat', 'pork', 'poultry', 'shellfish'};

List<DayPlan> _week(double kcal, double protein, Set<String> excluded, String region, [List<String> eatMore = const []]) => planWeek(WeekRequest(
    foods: plannerFoods(releaseFoods()), kcal: kcal, protein: protein, excluded: excluded, custom: const [], tier: 2, soyaCapG: 50, proteinPowder: false, region: region,
    mealCodes: null, topUpScoop: false, sex: 'female', trainingDays: const {0, 2, 4}, trainingTime: 'evening', eatMore: eatMore));
int _meals(DayPlan d, String code) => d.meals.where((m) => m.items.any((i) => i.code == code)).length;

void main() {
  test('tofu does not take over the week of someone who eats eggs or paneer', () {
    for (final (kcal, protein, excluded, region) in [
      (1620.0, 109.0, {..._meat, 'dairy'}, 'south'), (2200.0, 120.0, {..._meat, 'dairy'}, 'north'), (1500.0, 90.0, {..._meat, 'dairy'}, 'any'),
      (1620.0, 109.0, _meat, 'south'), (1620.0, 100.0, {..._meat, 'egg'}, 'any'), (2000.0, 130.0, {'beef', 'pork'}, 'any'),
    ]) {
      final week = _week(kcal, protein, excluded, region), tofu = [for (final d in week) _meals(d, 'tofu')], who = '$kcal kcal, $protein g, without $excluded';
      expect(week.every((d) => d.check.feasible), isTrue, reason: who);
      expect(tofu.every((n) => n <= 2), isTrue, reason: '$who: $tofu');
      expect(tofu.where((n) => n == 2).length, lessThanOrEqualTo(2), reason: 'twice a day only where the day cannot work without it, $who: $tofu');
      if (excluded.contains('dairy') && !excluded.contains('egg')) expect(week.where((d) => _meals(d, 'M004') > 0).length, greaterThanOrEqualTo(3), reason: 'eggs, $who');
    }
  });

  test('foods they said they could eat more of come back more often, with the targets still met', () {
    for (final (words, codes) in [('chana|rajma', {'B002', 'B020'}), ('paneer', {'L003'}), ('eggs', {'M004'}), ('toor dal|moong dal|mung beans|masoor dal', {'B021', 'B010', 'B013'})]) {
      int days(List<DayPlan> w) => w.where((d) => codes.any((c) => _meals(d, c) > 0)).length;
      final before = days(_week(1800, 100, _meat, 'any')), week = _week(1800, 100, _meat, 'any', [words]);
      expect(week.every((d) => d.check.feasible), isTrue, reason: words);
      final eggs = week.expand((d) => d.meals).expand((m) => m.items).where((i) => i.code == 'M004').fold(0.0, (t, i) => t + i.grams) / 50;
      expect(eggs, lessThanOrEqualTo(8), reason: 'about one egg a day, $words');
      expect(days(week), greaterThanOrEqualTo(before == 7 || words == 'eggs' ? before : before + 1), reason: '$words: $before days before; eggs are at their limit already');
    }
  });

  test('many food limits: without milk, and with nothing made ahead, soya and tofu do not fill the week', () {
    const wheat = {'wheat', 'barley', 'rye', 'oats'};
    final foods = plannerFoods(releaseFoods());
    bool has(DayPlan d, String c) => d.meals.any((m) => m.items.any((i) => i.code == c));
    // The share the plan engine gives them (r_protein_food_reach, varied), usual and low budget.
    for (final (who, out, tier, share) in [
      ('eggs, no milk', {..._meat, 'dairy'}, 2, 0.22), ('vegan', {..._meat, 'dairy', 'egg'}, 2, 0.22), ('vegan, no wheat', {..._meat, 'dairy', 'egg', ...wheat}, 2, 0.22),
      ('vegan, low budget', {..._meat, 'dairy', 'egg'}, 1, 0.20),
    ]) {
      for (final cook in [null, 'short']) {
        final w = planWeek(WeekRequest(foods: foods, kcal: 1620, protein: 1620 * share / 4, excluded: out, custom: const [], tier: tier, soyaCapG: 50, proteinPowder: false, region: null,
            mealCodes: mealCodes(foods.keys, have: equipmentOf('full'), cookTime: cook), topUpScoop: false, sex: 'female', trainingDays: const {0, 2, 4}, trainingTime: 'evening'));
        expect(w.every((d) => d.check.feasible), isTrue, reason: '$who $cook');
        expect(w.where((d) => has(d, 'X001')).length, lessThanOrEqualTo(5), reason: '$who $cook: soya chunks');
        expect(w.where((d) => has(d, 'X001') && has(d, 'tofu')).length, lessThanOrEqualTo(4), reason: '$who $cook: both on one day');
      }
    }
  });

  test('the region they chose shows in the week', () {
    final week = _week(1620, 109, {..._meat, 'dairy'}, 'south');
    final local = [for (final d in week) d.meals.where((m) => const {'Breakfast', 'Lunch', 'Dinner'}.contains(m.name) && m.items.any((i) => regionStaples['south']!.contains(i.code))).length];
    expect(local.fold(0, (a, b) => a + b), greaterThanOrEqualTo(10), reason: 'of 21 main meals: $local ${week.map((d) => d.meals.first.items.first.code).toList()}');
  });
}
