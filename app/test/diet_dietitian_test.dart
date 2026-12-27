// A planned week judged the way a dietitian would (owner request 2026-12-27), on the foods a release has: the USDA rows of
// the migrations, no IFCT. Protein from different foods, no food twice a day, soya now and then, fibre and minerals counted,
// a pre-workout meal that is easy to digest, and a day that comes back on target after one meal is changed.
// Set DIET_PRINT=1 to read the menus.
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

/// Every USDA food row of the migrations, with its vitamins and minerals.
List<Map<String, dynamic>> releaseFoods() {
  final files = [
    for (final f in Directory('../supabase/migrations').listSync().whereType<File>())
      if (f.path.contains('foods_') && f.path.contains('fdc')) f,
  ]..sort((a, b) => a.path.compareTo(b.path));
  final rows = <String, Map<String, dynamic>>{};
  for (final f in files) {
    final sql = f.readAsStringSync();
    final cols = RegExp(r'insert into public\.foods \(([^)]*)\) values').firstMatch(sql)?[1]?.split(', ');
    if (cols == null) continue;
    for (final m in RegExp(r"^\('(FDC\d+)', '((?:[^']|'')*)', '[^']*', array\[([^\]]*)\]::text\[\], (.*?), (?:true|false), (?:true|false), '(\w+)', '[^']*', ([-\d., nul]+),", multiLine: true).allMatches(sql)) {
      final values = [...m[4]!.split(', '), ...m[6]!.split(', ')];
      final names = [for (final c in cols) if (c.endsWith('_g') || c.endsWith('_mg') || c.endsWith('_ug') || c == 'kcal') c];
      rows.putIfAbsent(m[1]!, () => {
            'code': m[1],
            'name': m[2]!.replaceAll("''", "'"),
            'tags': [for (final t in m[3]!.split(',')) if (t.trim().isNotEmpty) t.trim().replaceAll("'", '')],
            for (final (i, n) in names.indexed) if (i < values.length) n: num.tryParse(values[i]),
          });
    }
    for (final m in RegExp(r"^\('(FDC\d+)', ([\d.]+|null)(?:::numeric)?, ([\d.]+|null)(?:::numeric)?\)", multiLine: true).allMatches(sql)) {
      rows[m[1]]?.addAll({'vitamin_a_ug': num.tryParse(m[2]!), 'vitamin_b12_ug': num.tryParse(m[3]!)});
    }
  }
  return rows.values.toList();
}

const veg = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish', 'egg'};
const vegan = {...veg, 'dairy', 'honey'};
const nonVeg = {'beef', 'pork'};

void main() {
  final foods = plannerFoods(releaseFoods());
  WeekRequest req(double kcal, double protein, Set<String> excluded,
          {int tier = 2, String? sex, String? time, Set<int> days = const {0, 2, 4}, String? region, Map<int, Set<String>>? mealCodes, List<String> custom = const [], double soya = 50}) =>
      WeekRequest(
          foods: foods, kcal: kcal, protein: protein, excluded: excluded, custom: custom, tier: tier, soyaCapG: soya, proteinPowder: false, region: region, mealCodes: mealCodes,
          topUpScoop: false, sex: sex, trainingDays: time == null ? const {} : days, trainingTime: time);
  final people = {
    'man, meat, losing fat': req(1900, 140, nonVeg, sex: 'male', time: 'evening'),
    'man, vegetarian, gaining': req(2600, 120, veg, sex: 'male', time: 'morning'),
    'woman, vegetarian, small budget, losing fat': req(1500, 90, veg, tier: 1, sex: 'female', time: 'early_morning'),
    'woman, vegetarian, south': req(1800, 90, veg, sex: 'female', time: 'evening', region: 'south'),
    'man, vegan': req(2200, 105, vegan, sex: 'male', time: 'night'),
    'man, meat, small budget': req(2300, 112, nonVeg, tier: 1, sex: 'male', time: 'midday'),
  };
  test('eggs: two a day at most, also for people who avoid dairy and soya, on every budget', () {
    // Eggs were capped a meal, not a day: such a week once held eight a day (2026-12-27).
    const eggs = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish'};
    for (final (excluded, protein) in [(eggs, 135.0), ({...eggs, 'dairy'}, 110.0), ({...eggs, 'dairy', 'soy'}, 110.0)]) {
      for (final tier in [1, 2]) {
        for (final (d, day) in planWeek(req(2000, protein, excluded, tier: tier, sex: 'male')).indexed) {
          expect(day.check.feasible, isTrue, reason: '$excluded, budget $tier, day $d');
          expect(day.meals.expand((m) => m.items).where((i) => i.code == 'M004').fold(0.0, (s, i) => s + i.grams), lessThanOrEqualTo(100), reason: '$excluded, budget $tier, day $d');
        }
      }
    }
  });

  final weeks = {for (final p in people.entries) p.key: planWeek(p.value)};
  double sum(Iterable<PlanMeal> ms, double Function(PlanItem) f) => ms.expand((m) => m.items).fold(0.0, (s, i) => s + f(i));

  test('foods: a release has idli, dosa, poha, paneer, fish and tofu', () {
    expect(foods.keys, containsAll(['dish:idli', 'dish:dosa', 'dish:poha', 'L003', 'S006', 'tofu', 'B005', 'sesame', 'bread', 'dates', 'curd']));
    expect(foods['L003']!.micros[0], 566);
    expect(foods['L002']!.micros[7], 0.45);
  });

  for (final MapEntry(key: who, value: week) in weeks.entries) {
    test('$who: on target, varied, and fed', () {
      final r = people[who]!, need = needsOf(r.sex).enough;
      final avg = List.filled(microKeys.length, 0.0);
      var fiber = 0.0;
      for (final (d, day) in week.indexed) {
        final got = dayMicros(day.meals, (c) => r.foods[c]?.micros);
        for (var i = 0; i < avg.length; i++) {
          avg[i] += got[i] / 7;
        }
        fiber += day.fiber / 7;
        if (Platform.environment['DIET_PRINT'] == '1') {
          // ignore: avoid_print
          print('$who day $d ${day.kcal.round()} kcal ${day.protein.round()} g, fibre ${day.fiber.round()}, fat ${((day.check.fatEnergyShare ?? 0) * 100).round()}%\n${[for (final m in day.meals) '   ${m.time} ${m.name}: ${mealSummary(m)}'].join('\n')}');
        }
      }
      // ignore: avoid_print
      if (Platform.environment['DIET_PRINT'] == '1') print('$who: ${[for (var i = 0; i < avg.length; i++) '${microKeys[i]} ${avg[i].toStringAsFixed(1)}/${need[i]}'].join(', ')}, fibre ${fiber.round()}');
      expect(week.where((d) => d.check.feasible).length, 7);
      expect(fiber, inInclusiveRange(fiberFloor, 60));
      final soya = week.where((d) => d.meals.any((m) => m.items.any((i) => i.code == 'X001'))).length;
      expect(soya, lessThanOrEqualTo(who.contains('small budget, losing') ? 7 : 3), reason: 'soya now and then; daily (within the 50 g limit) only where 90 g of protein must fit into 1,500 cheap vegetarian kcal');
      for (final (d, day) in week.indexed) {
        final greens = day.meals.expand((m) => m.items).where((i) => i.code == 'C033' || i.code == 'sarson').length;
        expect(greens, lessThanOrEqualTo(1), reason: 'leafy greens once a day at most, day $d');
        for (final m in day.meals) {
          expect(m.items.where((i) => i.code == 'curd' || i.code == 'hungcurd').length, lessThan(2), reason: 'one curd a meal');
          expect(m.items.where((i) => const {'N003', 'S006', 'L003', 'tofu', 'X001'}.contains(i.code)).length, lessThanOrEqualTo(1), reason: 'one main protein in ${m.name}, day $d');
        }
      }
      expect({for (final d in week) for (final m in d.meals) for (final i in m.items) i.code}.length, greaterThanOrEqualTo(25), reason: 'different foods in a week');
      // The published food amounts the plan is held to: docs/content/NUTRITION_AND_COACHING_EVIDENCE.md.
      double grams(DayPlan d, bool Function(PlanItem) test) => d.meals.expand((m) => m.items).where(test).fold(0.0, (s, i) => s + i.grams);
      final eggs = [for (final d in week) grams(d, (i) => i.code == 'M004') / 50];
      expect(eggs.every((e) => e <= 2), isTrue, reason: 'at most two whole eggs a day: $eggs');
      expect(eggs.fold(0.0, (a, b) => a + b) / 7, lessThanOrEqualTo(1.3), reason: 'about one whole egg a day over the week: $eggs');
      for (final (d, day) in week.indexed) {
        expect(grams(day, (i) => const {'VEGETABLE', 'SALAD', 'FRUIT'}.contains(itemRole(i))), greaterThanOrEqualTo(400), reason: 'WHO: 400 g of vegetables and fruit, day $d');
        expect(grams(day, (i) => i.unit == 'oil'), lessThanOrEqualTo(30), reason: 'ICMR-NIN: visible fat, day $d');
      }
    });
  }

  test('a training day has a meal before the session: easy carbs, little fat and fibre, one to three hours before', () {
    for (final time in ['early_morning', 'midday', 'evening', 'night']) {
      final r = req(2200, 110, nonVeg, sex: 'male', time: time), week = planWeek(r);
      for (final d in r.trainingDays) {
        final w = workoutDay(week[d].meals, time), pre = w.meals[w.pre!];
        double of(double Function(PlanItem) f) => pre.items.fold(0.0, (s, i) => s + f(i));
        expect(of((i) => i.carb), greaterThanOrEqualTo(10), reason: '$time day $d: ${mealSummary(pre)}');
        expect(of((i) => i.fat), lessThanOrEqualTo(10), reason: '$time day $d: ${mealSummary(pre)}');
        expect(of((i) => i.fiber), lessThanOrEqualTo(9), reason: '$time day $d: ${mealSummary(pre)}');
      }
    }
  });

  test('a changed meal: the rest of the day makes up for it, what was eaten stays, and a hopeless day is said to be so', () {
    for (final MapEntry(key: who, value: r) in people.entries) {
      final week = weeks[who]!, day = week[0], lunch = day.meals.firstWhere((m) => m.name == 'Lunch');
      final breakfast = day.meals.firstWhere((m) => m.name == 'Breakfast');
      // They cooked only the grain and the vegetable: the protein of lunch is gone.
      final small = (name: lunch.name, time: lunch.time, items: [for (final i in lunch.items) if (const {'GRAIN', 'VEGETABLE'}.contains(itemRole(i)) || i.unit == 'oil') i]);
      final after = rebalanceDay(r, 0, day.meals, {'Lunch': small}, eaten: {'Breakfast'});
      expect(after.meals.firstWhere((m) => m.name == 'Lunch').items, small.items, reason: who);
      expect(after.meals.firstWhere((m) => m.name == 'Breakfast'), breakfast, reason: who);
      expect(after.moved, isNot(contains('Breakfast')), reason: who);
      double off(List<PlanMeal> ms) => (sum(ms, (i) => i.protein) - r.protein).abs() / r.protein + (sum(ms, (i) => i.kcal) - r.kcal).abs() / r.kcal;
      expect(off(after.meals), lessThanOrEqualTo(off([small, for (final m in day.meals) if (m.name != 'Lunch') m]) + 1e-9), reason: who);
      // What the lunch gave in fibre, vitamins and minerals comes back too, as far as the open meals can carry it.
      List<double> cover(List<PlanMeal> ms) => [sum(ms, (i) => i.fiber) / fiberFloor, for (final (i, g) in dayMicros(ms, (c) => r.foods[c]?.micros).indexed) g / needsOf(r.sex).enough[i]];
      double short(List<PlanMeal> ms) => cover(ms).fold(0.0, (s, x) => s + (x < 1 ? 1 - x : 0));
      final left = [small, for (final m in day.meals) if (m.name != 'Lunch') m];
      if (Platform.environment['DIET_PRINT'] != null) {
        // ignore: avoid_print
        print('$who: planned ${short(day.meals).toStringAsFixed(2)}, changed ${short(left).toStringAsFixed(2)}, after ${short(after.meals).toStringAsFixed(2)}, moved ${after.moved}, on target ${after.onTarget}');
      }
      if (after.onTarget && short(left) > short(day.meals) + 0.02) expect(short(after.meals), lessThan(short(left)), reason: '$who: the lost nutrients');
      expect(after.meals.expand((m) => m.items).where((i) => i.code == 'X001').fold(0.0, (s, i) => s + i.grams), lessThanOrEqualTo(r.soyaCapG));
      for (final i in after.meals.expand((m) => m.items)) {
        expect(r.foods[i.code]?.tags.any(r.excluded.contains) ?? false, isFalse, reason: '$who: ${i.name}');
      }
    }
    final r = people['man, vegetarian, gaining']!, day = weeks['man, vegetarian, gaining']![1];
    final feast = [for (final m in day.meals) (name: m.name, time: m.time, items: [for (final i in m.items) inGrams(i, i.grams * 2)])];
    final done = rebalanceDay(r, 1, day.meals, {for (final m in feast.take(3)) m.name: m});
    expect(done.onTarget, isFalse);
    expect(sum(done.meals.where((m) => m.name == 'Dinner'), (i) => i.kcal), greaterThan(250), reason: 'nobody is asked to skip dinner');
  });

  test('swap ideas: only foods this person can eat, in an amount that gives about the same', () {
    final r = people['man, vegetarian, gaining']!;
    for (final m in weeks['man, vegetarian, gaining']![0].meals) {
      for (final i in m.items.where((i) => i.unit != 'oil')) {
        for (final a in alternatives(r, m.name, i)) {
          expect(r.foods[a.code]!.tags.any(r.excluded.contains), isFalse, reason: a.name);
          expect(a.grams, greaterThan(0));
        }
      }
    }
    final rajma = weeks['man, vegetarian, gaining']!.expand((d) => d.meals).where((m) => m.name == 'Lunch').expand((m) => m.items).firstWhere((i) => itemRole(i) == 'DAL');
    final ideas = alternatives(r, 'Lunch', rajma);
    expect(ideas.length, greaterThanOrEqualTo(4));
    expect(ideas.where((a) => (a.protein - rajma.protein).abs() <= 6).length, greaterThanOrEqualTo(3));
  });
}
