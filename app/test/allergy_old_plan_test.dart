import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';
import 'package:levlo/onboarding.dart' show OtherFoods;

import 'diet_plan_test.dart' show foodsForTest;

/// A plan as engine 3.14.0 stored it for a vegetarian: a word it did not know left out no food group.
Map<String, dynamic> _stored(List<String> custom) => {
      'engineVersion': '3.14.0',
      'nutrition': {'proteinG': 100, 'excludedFoodTags': ['beef', 'pork', 'meat', 'poultry', 'fish', 'shellfish', 'egg'], 'customExclusions': custom},
    };

/// How often a food of [tag] is on the plate in a week.
int _served(Map<String, dynamic> plan, String tag) {
  final food = plan['nutrition'] as Map, foods = withDishes(foodsForTest);
  var n = 0;
  for (var day = 0; day < 7; day++) {
    for (final m in planDay(foods: foods, kcal: 3200, protein: 110, excluded: (food['excludedFoodTags'] as List).cast<String>().toSet(), custom: (food['customExclusions'] as List).cast<String>(), tier: 3, day: day, soyaCapG: 50).meals) {
      for (final i in m.items) {
        if ([i.code, for (final (c, _) in dishRecipes[i.code]?.$2 ?? const <(String, double)>[]) c].any((c) => foods[c]?.tags.contains(tag) ?? false)) n++;
      }
    }
  }
  return n;
}

void main() {
  test('an older saved plan leaves out what "mungfali" and "coeliac" mean', () {
    for (final (word, tag) in [('mungfali', 'peanut'), ('coeliac disease', 'wheat'), ('doodh', 'dairy')]) {
      expect(_served(_stored([word]), tag), greaterThan(0), reason: 'the stored plan alone serves $tag, or this test proves nothing');
      expect(_served(withAllergies(_stored([word]), restrictions: const [], other: [word]), tag), 0, reason: word);
    }
  });

  test('"nuts" keeps out peanuts by name, also in the older plan', () => expect(_served(_stored(['nuts']), 'peanut'), 0));

  test('an allergy saved after the plan was built counts at once, and nothing is ever let back in', () {
    final food = withAllergies(_stored(['nuts']), restrictions: const ['gluten', 'lactose'], other: const [' Sesame '])['nutrition'] as Map;
    expect(food['excludedFoodTags'], containsAll(['wheat', 'barley', 'rye', 'oats', 'dairy', 'egg']));
    expect(food['customExclusions'], ['nuts', 'sesame']);
    expect(food['proteinG'], 100);
  });

  test('the words for a food group are the plan engine\'s', () {
    final src = File('../supabase/functions/_shared/plan-engine.ts').readAsStringSync();
    final body = src.substring(src.indexOf('const OTHER_WORD_TAGS'), src.indexOf('/** Letters of another script')).replaceAll(RegExp(r'//.*'), '');
    final engine = <String, List<String>>{
      for (final m in RegExp(r"(?:'([a-z ]+)'|\b([a-z]+)): \[([^\]]*)\]").allMatches(body)) (m[1] ?? m[2])!: [for (final t in RegExp("'([a-z_]+)'").allMatches(m[3]!)) t[1]!],
      for (final m in RegExp(r"\.\.\.Object\.fromEntries\(\[([^\]]*)\]\.map\(\(w\) => \[w, \['([a-z_]+)'\]\]").allMatches(body))
        for (final w in RegExp("'([a-z]+)'").allMatches(m[1]!)) w[1]!: [m[2]!],
    };
    expect(engine.length, greaterThan(45));
    expect(otherWordTags, engine);
    expect(tagsFromWords(['coconut milk', 'tree nuts', 'Milk!']), {'tree_nut', 'dairy'});
    expect(tagsFromWords(['coconut milk']), isEmpty);
  });

  testWidgets('the box for another food adds, warns and removes', (tester) async {
    final input = TextEditingController(), other = <String>['kiwi'];
    late StateSetter redraw;
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: StatefulBuilder(builder: (_, set) {
      redraw = set;
      return OtherFoods(input: input, other: other, onTyped: () => set(() {}), onAdd: () => redraw(() => other.add(input.text)), onRemove: (o) => set(() => other.remove(o)));
    }))));
    await tester.enterText(find.byType(TextField), 'mustard');
    await tester.tap(find.text('Add'));
    await tester.pump();
    expect(other, ['kiwi', 'mustard']);
    await tester.tap(find.byTooltip('Remove kiwi'));
    await tester.pump();
    expect(other, ['mustard']);
  });
}
