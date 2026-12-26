import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/dashboard.dart' show DayFacts, mergeFacts;
import 'package:levlo/kept_logs.dart';
import 'package:levlo/offline_cache.dart';

void main() {
  const day = '2026-12-27';

  test('one workout a day, and what is said later is added to it', () {
    var kept = keepLog([], {'id': 1, 'kind': 'workout', 'day': day, 'goal': 'strength', 'minutes': 42});
    kept = [{...kept.single, 'sent': true}];
    kept = keepLog(kept, {'id': 2, 'kind': 'workout', 'day': day, 'rpe': 8, 'notes': null});
    expect(kept.single, {'id': 2, 'kind': 'workout', 'day': day, 'goal': 'strength', 'minutes': 42, 'rpe': 8, 'sent': false});
    // A sent workout of an earlier day goes; one that still waits stays.
    kept = keepLog([{...kept.single, 'sent': true}, {'id': 3, 'kind': 'workout', 'day': '2026-12-26', 'sent': false}],
        {'id': 4, 'kind': 'workout', 'day': '2026-12-28', 'goal': 'strength'});
    expect([for (final r in kept) r['id']], [3, 4]);
  });

  test('the last check-in of a day counts, and every meal is its own', () {
    var kept = keepLog([], {'id': 1, 'kind': 'checkin', 'day': day, 'answers': {'energy': 2, 'sleep': 3}});
    kept = keepLog(kept, {'id': 2, 'kind': 'checkin', 'day': day, 'answers': {'energy': 4}});
    expect(kept.single['answers'], {'energy': 4});
    const meal = {'kind': 'food', 'day': day, 'meal': 'snack', 'items': [['F1', 40.0]]};
    kept = keepLog(keepLog(kept, {...meal, 'id': 3}), {...meal, 'id': 4});
    expect(kept.length, 3);
  });

  test('a waiting workout shows as done, once', () {
    final kept = [
      {'id': 1, 'kind': 'workout', 'day': day, 'goal': 'strength', 'minutes': 42, 'rpe': 8, 'sent': false},
      {'id': 2, 'kind': 'workout', 'day': '2026-12-25', 'notes': 'pain: mild', 'sent': false},
    ];
    final there = [{'performed_on': '2026-12-25', 'duration_min': 30, 'goal': 'run', 'rpe': 5, 'notes': null}];
    final logs = withKeptWorkouts(there, kept);
    expect(logs, [
      {'performed_on': '2026-12-25', 'duration_min': 30, 'goal': 'run', 'rpe': 5, 'notes': 'pain: mild'},
      {'performed_on': day, 'duration_min': 42, 'goal': 'strength', 'rpe': 8, 'notes': null},
    ]);
    expect(withKeptWorkouts(logs, kept).length, 2);
  });

  test('a meal whose answer was lost is not logged twice, and a second helping is', () {
    final log = {'id': 1, 'kind': 'food', 'day': day, 'meal': 'lunch', 'items': [['F1', 150.04], ['F2', 60.0]]};
    final before = [{'meal': 'lunch', 'food_code': 'F1', 'grams': 150}, {'meal': 'dinner', 'food_code': 'F1', 'grams': 150}];
    final now = sameFood(log, before);
    expect(now, 1);
    expect(foodArrived(log, now), isFalse); // never tried
    final tried = {...log, 'before': now};
    expect(foodArrived(tried, now), isFalse); // tried, did not arrive
    expect(foodArrived(tried, sameFood(log, [...before, before.first])), isTrue);
  });

  test('a drink that already arrived is not counted twice', () {
    final at = DateTime.utc(2026, 12, 27, 6, 30, 0, 12, 345);
    final kept = [{...waterLog(250, at), 'id': 1}, {...waterLog(500, at.add(const Duration(minutes: 5))), 'id': 2}];
    final drinks = withKeptWater([{'id': 7, 'taken_at': '2026-12-27T06:30:00.012345+00:00', 'ml': 250}], kept);
    expect([for (final d in drinks) d['ml']], [500, 250]);
  });

  test('the last tick of a habit counts, on top of what the account has', () {
    KeptLog tick(int id, String habit, bool on) => {'id': id, 'kind': 'habit', 'day': day, 'habit': habit, 'on': on};
    final kept = [tick(1, 'eat', true), tick(2, 'recover', true), tick(3, 'eat', false)].fold(<KeptLog>[], keepLog);
    final today = DateTime.parse(day);
    expect(withKeptHabits({(today, 'eat'), (today, 'steps')}, kept), {(today, 'steps'), (today, 'recover')});
  });

  test('Today forgets a meal deleted from the diary, and keeps a check-in given while it was reading', () {
    DayFacts facts(Map<String, int?>? said, Set<String> eaten) => (today: said, yesterday: null, last: null, eaten: eaten);
    final shown = facts({'sleep': 1}, {'breakfast', 'lunch'});
    expect(mergeFacts(shown, shown, facts({'sleep': 1}, {'lunch'}), foodRead: true).eaten, {'lunch'});
    expect(mergeFacts(shown, shown, facts(null, {'dinner'}), foodRead: false), isA<DayFacts>().having((f) => f.eaten, 'eaten', {'breakfast', 'lunch', 'dinner'}).having((f) => f.today, 'today', {'sleep': 1}));
    final edited = facts({'sleep': 3}, shown.eaten);
    expect(mergeFacts(shown, edited, facts({'sleep': 1}, {'lunch'}), foodRead: true).today, {'sleep': 3});
  });

  test('what waits never gets too old, and an old list does not cost the saved plan', () async {
    FlutterSecureStorage.setMockInitialValues({
      'offline_logs': jsonEncode({'v': 1, 'uid': 'a', 'at': '2020-01-01T00:00:00Z', 'rows': {'sets': [{'id': 1, 'kind': 'food'}]}}),
    });
    offlineStore = const FlutterSecureStorage();
    await saveOfflineRows('a', {'profile': {}});
    expect((await loadKeptLogs('a')).single['id'], 1);
    expect(await loadKeptLogs('b'), isEmpty); // another account sees nothing
    expect(await hasOfflineRows('a'), isTrue);
  });
}
