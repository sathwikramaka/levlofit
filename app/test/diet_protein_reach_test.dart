import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/dashboard.dart' show OldTargetCard;
import 'package:levlo/diet_plan.dart';
import 'package:levlo/meal_edit.dart';

import 'diet_dietitian_test.dart' show releaseFoods;

/// The plan engine (supabase/functions/_shared/plan-engine.ts, r_protein_food_reach) sets the protein target to what food
/// can bring. These tests hold it to the menu: every share in its table is a week this planner can really build.
void main() {
  final foods = plannerFoods(releaseFoods());
  const noMeat = {'beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish'}, wheat = {'wheat', 'barley', 'rye', 'oats'};
  List<DayPlan> week(double kcal, double protein, Set<String> out, int tier) => planWeek(WeekRequest(
      foods: foods, kcal: kcal, protein: protein, excluded: out, custom: const [], tier: tier, soyaCapG: 50, proteinPowder: false, region: null, mealCodes: null,
      topUpScoop: false, sex: 'female', trainingDays: const {0, 2, 4}, trainingTime: 'evening'));

  test('every protein share of the plan engine is a week of meals inside the calories', () {
    final engine = File('../supabase/functions/_shared/plan-engine.ts').readAsStringSync();
    const sides = {'all': <String>{}, 'noSoya': {'soy'}, 'noWheat': wheat, 'neither': {'soy', ...wheat}};
    for (final (row, tier, base) in [('low', 1, {...noMeat, 'egg'}), ('usual', 2, {...noMeat, 'egg'}), ('meat', 2, {'beef', 'pork'})]) {
      final line = RegExp('^    $row: \\{(.+)\\},\r?\$', multiLine: true).firstMatch(engine)!.group(1)!;
      for (final MapEntry(key: side, value: out) in sides.entries) {
        final shares = RegExp('$side: \\[([^\\]]+)\\]').firstMatch(line)!.group(1)!.split(',').map(double.parse).toList();
        for (final (i, kcal) in [1200.0, 1400.0, 2000.0].indexed) {
          for (final (d, p) in week(kcal, kcal * shares[i] / 4, {...base, ...out}, tier).indexed) {
            expect(p.check.feasible, isTrue, reason: '$row $side ${kcal.round()} kcal day $d: ${p.protein.round()} g of ${(kcal * shares[i] / 4).round()}, ${p.kcal.round()} kcal');
          }
        }
      }
    }
  });

  test('asking for more protein never gives less, and never goes over the calories', () {
    for (final (kcal, tier) in [(1200.0, 1), (1500.0, 1), (1800.0, 2)]) {
      var before = 0.0;
      for (final share in [0.18, 0.24, 0.30, 0.38]) {
        final w = week(kcal, kcal * share / 4, {...noMeat, 'egg'}, tier);
        final mean = w.fold(0.0, (a, d) => a + d.protein) / 7;
        expect(mean, greaterThan(before - 1), reason: '$kcal kcal at $share');
        expect(w.map((d) => d.check.kcalDeviation.abs()).reduce(math.max), lessThanOrEqualTo(kcalTolerance), reason: '$kcal kcal at $share');
        before = mean;
      }
    }
  });

  test('only a plan from before engine 3.14 has the old protein rule', () {
    for (final v in ['3.13.0', '3.9.2', '2.20.0']) {
      expect(oldProteinRule(v), isTrue, reason: v);
    }
    for (final v in ['3.14.0', '3.15.1', '4.0.0', null, '', 'x.y']) {
      expect(oldProteinRule(v), isFalse, reason: '$v');
    }
  });

  testWidgets('the update card says so when it fails, and can be tried again', (t) async {
    var calls = 0;
    await t.pumpWidget(MaterialApp(home: Scaffold(body: OldTargetCard(onUpdate: () async {
      if (++calls == 1) throw Exception('offline');
    }))));
    await t.tap(find.text('Update my plan'));
    await t.pumpAndSettle();
    expect(find.textContaining('Could not update your plan'), findsOneWidget);
    await t.tap(find.text('Update my plan'));
    await t.pumpAndSettle();
    expect(calls, 2);
    expect(find.textContaining('Could not update your plan'), findsNothing);
  });

  test('a day too small for the smallest portions stays close to its calories', () {
    for (final d in week(1130, 50, {...noMeat, 'egg', 'soy'}, 1)) {
      expect(d.check.kcalDeviation.abs(), lessThan(0.12), reason: '${d.kcal.round()} kcal');
    }
  });

  test('the monthly food talk names what the planned week is short of, with foods this person eats', () {
    WeekRequest r(Set<String> out, double kcal) => WeekRequest(
        foods: foods, kcal: kcal, protein: kcal * 0.2 / 4, excluded: out, custom: const [], tier: 1, soyaCapG: 50, proteinPowder: false, region: null, mealCodes: null,
        topUpScoop: false, sex: 'female', trainingDays: const {0, 2, 4}, trainingTime: 'evening');
    final small = r({...noMeat, 'egg', 'dairy', 'honey'}, 1300), note = weekShortNote(planWeek(small), small);
    expect(note, startsWith('I looked at your planned week. '));
    expect(note, matches(RegExp(r'reaches \d{1,2}% (and [\w ]+ reaches \d{1,2}% )?of what an adult needs')));
    expect(note.toLowerCase(), isNot(matches(RegExp('milk|curd|paneer|egg'))), reason: 'a vegan is never told to drink milk');
    expect(note, contains('B12'));
    printOnFailure(note);
  });
}
