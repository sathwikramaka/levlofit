import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';

import 'diet_plan_test.dart' show foodsForTest;

// Every diet with every pair of allergies, a whole week: no planned item, dishes included, may hold an excluded food.
// Judged by the ingredients' names as well as their tags, so a missing tag fails here too.
const _names = {
  'dairy': ['milk', 'curd', 'paneer'], 'egg': ['egg'], 'fish': ['rohu'], 'poultry': ['chicken'], 'peanut': ['ground nut', 'peanut'], 'soy': ['soya'],
  'wheat': ['wheat', 'atta', 'daliya', 'semolina', 'vermicelli', 'muesli'], 'oats': ['oats', 'muesli'], 'tree_nut': ['muesli', 'almond', 'cashew'],
};
const _diets = {
  'non_vegetarian': <String>{},
  'eggitarian': {'meat', 'poultry', 'fish', 'shellfish'},
  'vegetarian': {'meat', 'poultry', 'fish', 'shellfish', 'egg'},
  'vegan': {'meat', 'poultry', 'fish', 'shellfish', 'egg', 'dairy', 'honey'},
};
const _allergies = {
  'none': <String>{}, 'lactose': {'dairy'}, 'gluten': {'wheat', 'barley', 'rye', 'oats'}, 'peanut': {'peanut'}, 'tree_nut': {'tree_nut'}, 'soy': {'soy'}, 'egg': {'egg'}, 'fish': {'fish'},
};

void main() {
  final foods = withDishes({
    ...foodsForTest,
    for (final (code, name, tags) in [
      ('oats', 'Rolled oats', ['oats']), ('muesli', 'Muesli', ['oats', 'wheat', 'tree_nut', 'dairy']), ('cornflakes', 'Corn flakes', ['barley']), ('curd', 'Curd', ['dairy']), ('A021', 'Daliya, broken wheat', ['gluten', 'wheat']),
    ])
      code: foodFromRow({'code': code, 'name': name, 'tags': tags, 'kcal': 350, 'protein_g': 10, 'carb_g': 65, 'fat_g': 5, 'fiber_g': 8}),
  });

  test('no diet and allergy pair is ever served an excluded food', () {
    var items = 0;
    for (final d in _diets.entries) {
      for (final a in _allergies.entries) {
        for (final b in _allergies.entries) {
          final excluded = {'beef', 'pork', ...d.value, ...a.value, ...b.value};
          final banned = {for (final t in excluded) ...?_names[t]};
          for (var day = 0; day < 7; day++) {
            for (final m in planDay(foods: foods, kcal: 2100, protein: 100, excluded: excluded, tier: 3, day: day, soyaCapG: excluded.contains('soy') ? 0 : 50).meals) {
              for (final i in m.items) {
                items++;
                final parts = [i.code, for (final (c, _) in dishRecipes[i.code]?.$2 ?? const <(String, double)>[]) c];
                for (final c in parts) {
                  if (foods[c] == null) continue;
                  final why = '${d.key} + ${a.key} + ${b.key}, day $day, ${m.name}: ${i.name} ($c)';
                  expect(foods[c]!.tags.any(excluded.contains), isFalse, reason: why);
                  expect(banned.any(foods[c]!.name.toLowerCase().contains), isFalse, reason: why);
                }
              }
            }
          }
        }
      }
    }
    expect(items, greaterThan(10000));
  });
}
