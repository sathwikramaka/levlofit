// Owner rule (said many times, 2026-12-22): no beef or pork anywhere in Levlofit's food content. The scan of that day
// found three gaps: food search showed the IFCT beef and pork rows, the collagen entry named gelatin, and Levlofit AI's
// blocked list missed beef and pork products by other names. These tests keep each closed.
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/food_diary.dart' show neverOfferedFoodTags;
import 'package:levlo/supplement_guide.dart';

void main() {
  test('food search leaves out the same tags the plan engine never offers', () {
    expect(neverOfferedFoodTags, ['beef', 'pork']);
    final engine = File('../supabase/functions/_shared/plan-engine.ts').readAsStringSync();
    expect(engine, contains("value: ['beef', 'pork'] as string[]"));
    final diary = File('lib/food_diary.dart').readAsStringSync();
    expect(diary, contains(".not('tags', 'ov', '{\${neverOfferedFoodTags.join(',')}}')"), reason: 'the diary search filters them');
  });

  test('no supplement entry names gelatin, and collagen points to a fish source', () {
    final g = parseSuppGuide(File('assets/supplements.json').readAsStringSync());
    for (final s in g.items) {
      expect(s.aliases.any((a) => a.toLowerCase().contains('gelatin')), isFalse, reason: s.id);
    }
    final collagen = g.items.firstWhere((s) => s.id == 'collagen');
    expect(collagen.caution, contains('fish (marine) collagen'));
  });

  test('Levlofit AI blocks beef and pork products by their other names', () {
    final src = File('../supabase/functions/_shared/coach-context.ts').readAsStringSync();
    final line = src.split('\n').firstWhere((l) => l.startsWith('const ALWAYS = '));
    for (final w in ['beef', 'pork', 'bacon', 'ham', 'veal', 'salami', 'pepperoni', 'prosciutto', 'chorizo', 'lard', 'gelatin']) {
      expect(line, contains("'$w'"), reason: w);
    }
  });
}
