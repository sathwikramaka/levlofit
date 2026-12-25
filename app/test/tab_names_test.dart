import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/tab_names.dart';

void main() {
  test('the coach names the tabs this app has', () {
    const cases = {
      'open the **Diet** tab and tap **Ate it** on that meal. For anything else, open **More**, then **Food diary**: pick the meal':
          'open the **Food** tab and tap **Ate it** on that meal. For anything else, open **Today**, tap your picture, then **Food diary**: pick the meal',
      'Open the **Workout** tab, pick the day.': 'Open the **Train** tab, pick the day.',
      'Reminders are in the **More** tab, under **Reminders**.': 'Reminders are behind your picture on **Today**, under **Reminders**.',
      'Open the **More** tab and tap **Delete account** at the bottom. That is final':
          'Open **Today**, tap your picture, then **Your profile**, and tap **Delete account** at the bottom. That is final',
      'open the **Today** tab and tap **Log as done**, so it counts.': 'open the **Today** tab and tick **Move**, so it counts.',
      'open Workout, tap Edit goals and finish the steps': 'open **Train**, tap **Edit goals** and finish the steps',
      'Open the Diet tab once so I can see': 'Open the Food tab once so I can see',
      'Your Diet tab has this planned': 'Your Food tab has this planned',
      'Change it in Protocol, then save.': 'Change it in Your plan, then save.',
      'Open the **Protocol** tab and set 3 days': 'Open **Your plan** and set 3 days',
      'the menu in More.': 'the menu behind your picture on **Today**.',
    };
    cases.forEach((from, to) => expect(newTabNames(from), to));
  });

  test('words that are not tabs stay', () {
    for (final s in ['Diet matters more than timing.', 'Workout 1: squat', 'More protein in more meals', 'A strength protocol from a study', 'In more detail', 'A balanced Diet and sleep', 'open the menu in this chat and tap **Memory**']) {
      expect(newTabNames(s), s);
    }
  });

  test('no fixed answer on the server keeps an old tab name', () {
    final old = RegExp(r'\b(?:Workout|Diet|More)(?:\*\*)? tab|\b(?:open|in) (?:\*\*)?(?:Workout|Diet|More)(?:\*\*)?[,.]|Log as done');
    final left = <String>[];
    for (final f in Directory('../supabase/functions/_shared').listSync().whereType<File>().where((f) => f.path.endsWith('.ts') && !f.path.endsWith('.test.ts'))) {
      for (final line in f.readAsLinesSync().where((l) => !l.trimLeft().startsWith('//'))) {
        if (old.hasMatch(newTabNames(line))) left.add('${f.uri.pathSegments.last}: ${line.trim()}');
      }
    }
    expect(left, isEmpty);
  });
}
