// The website shows a week of the coach's messages (website/src/lib/coach_week.json). They are this app's own
// words: this test writes them with planNudges, day by day, and fails when the site shows anything else.
// After changing a message, run: flutter test test/site_week_test.dart --dart-define=WRITE=true
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart' show TimeOfDay;
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/coach_nudges.dart';

void main() {
  test('the website shows the messages the app sends', () {
    final monday = DateTime(2027, 1, 4);
    DateTime at(int d, [int h = 0, int m = 0]) => DateTime(2027, 1, 4 + d, h, m);
    const squat = (name: 'Strength', first: 'Squat', last: '40 kg × 8');
    // The sample account: Anand, vegetarian, trains Monday, Wednesday and Friday at 6 pm, and misses Wednesday.
    NudgeFacts facts(int day, {bool evening = false}) => (
          name: 'Anand',
          sessions: {for (final d in [0, 2, 4, 7, 9, 11]) at(d): d > 0 && d < 7 ? (name: 'Strength', first: 'Squat', last: '42.5 kg × 6') : squat},
          logged: {for (final d in [0, 4]) if (d < day || d == day && evening) at(d)},
          questions: const {},
          short: true,
          active: at(day),
          since: at(-7),
          best: evening && day == 0 ? 'Squat, 42.5 kg' : null,
          workoutAt: const TimeOfDay(hour: 18, minute: 0),
          weighIn: null,
          meals: {for (var w = 1; w <= 7; w++) w: const {'Breakfast': '3 idlis, sambar and curd', 'Dinner': 'Rajma, 2 rotis and salad'}},
          eaten: const {},
          waterMl: 0,
          waterTarget: 2500,
          easy: const {},
          noTraining: false,
        );
    final week = <Map<String, Object>>[];
    for (var d = 0; d < 7; d++) {
      final morning = planNudges(facts(d), defaultNudgePrefs, at(d, 6), days: 1);
      // A session logged at 7 pm writes the evening again, as the app does.
      final kept = d == 0 || d == 4 ? [for (final n in morning) if (n.at.isBefore(at(d, 19))) n] : morning;
      final after = d == 0 || d == 4 ? planNudges(facts(d, evening: true), defaultNudgePrefs, at(d, 19), days: 1, sent: {for (final n in kept) n.kind}) : const <Nudge>[];
      final day = [...kept, ...after];
      expect(day.length, lessThanOrEqualTo(2));
      week.add({
        'day': const ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d],
        'messages': [
          for (final n in day) {'at': '${n.at.hour > 12 ? n.at.hour - 12 : n.at.hour}:${n.at.minute.toString().padLeft(2, '0')} ${n.at.hour < 12 ? 'am' : 'pm'}', 'kind': n.kind.name, 'title': n.title, 'body': n.body},
        ],
      });
    }
    expect(monday.weekday, DateTime.monday);
    final text = '${const JsonEncoder.withIndent('  ').convert(week)}\n';
    final file = File('../website/src/lib/coach_week.json');
    if (const bool.fromEnvironment('WRITE')) file.writeAsStringSync(text);
    expect(file.readAsStringSync().replaceAll('\r\n', '\n'), text);
  });
}
