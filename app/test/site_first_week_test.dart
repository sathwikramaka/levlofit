// The website shows a visitor's first week and one move a day (website/src/lib/first_week.json, moves.json). Both are this
// app's own: this test writes them with the code the app builds sessions with, and fails when the site shows anything else.
// After changing a session or a cue, run: flutter test test/site_first_week_test.dart --dart-define=WRITE=true
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/exercise_guide.dart';
import 'package:levlo/session.dart';
import 'package:levlo/week_schedule.dart';

void main() {
  void same(String name, Object value) {
    final text = '${const JsonEncoder.withIndent('  ').convert(value)}\n';
    final file = File('../website/src/lib/$name');
    if (const bool.fromEnvironment('WRITE')) file.writeAsStringSync(text);
    expect(
      file.readAsStringSync().replaceAll('\r\n', '\n'),
      text,
      reason: name,
    );
  }

  // A beginner with strength as the one goal, as the live check on the website has it.
  Json plan(int n) => {
    'goals': [
      {
        'goal': 'strength',
        'kind': 'strength',
        'name': 'Strength',
        'startLevel': 1,
        'sessionsPerWeek': n,
      },
    ],
    'trainingDaysPerWeek': n,
  };

  test('the website shows the week and the first session the app builds', () {
    same('first_week.json', {
      'days': {
        for (final n in [2, 3])
          '$n': weekPlan(plan(n)).days.keys.toList()..sort(),
      },
      'first': {
        for (final place in ['none', 'home', 'gym'])
          place: () {
            final ids = sessionIds(
              'strength',
              tierFor(place, null),
              1,
              0,
              goal: 'strength',
              kit: kitFor(place, null),
            );
            return {
              'minutes': estimateMinutes(ids, 1),
              'moves': [
                for (final id in ids)
                  {
                    'name': moveGuide[id]!.name,
                    if (place == 'none' &&
                        moveGuide[id]!.equipment != 'No equipment')
                      'needs': moveGuide[id]!.equipment,
                    'sets': setsFor(id, 1),
                    'reps': isLift(id),
                  },
              ],
            };
          }(),
      },
    });
  });

  test('the website shows the cues the app gives', () {
    // Moves for a small room and no kit, in the order they come round.
    const ids = [
      'QChZi3x',
      'u0cNiij',
      'B1EVP9F',
      'iny3m5y',
      '9E25EOx',
      'bJYHBIN',
      'RKjH6Lt',
      'I4hDWkc',
      'IZVHb27',
    ];
    same('moves.json', [
      for (final id in ids)
        {
          'name': moveGuide[id]!.name,
          'group': moveGuide[id]!.group,
          'cues': moveCues[id],
        },
    ]);
  });
}
