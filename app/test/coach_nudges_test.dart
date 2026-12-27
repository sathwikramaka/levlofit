import 'dart:io';

import 'package:flutter/material.dart' show TimeOfDay;
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/coach_nudges.dart';

// Monday 4 January 2027; sessions on Monday, Wednesday and Friday of two weeks.
final monday = DateTime(2027, 1, 4);
DateTime at(int day, [int h = 0, int m = 0]) => DateTime(2027, 1, 4 + day, h, m);
const NudgeSession strength = (name: 'Strength', first: 'Squat', last: '40 kg × 8');

NudgeFacts facts({String? name = 'Asha Rao', Set<int> logged = const {}, int? active, bool noTraining = false, bool sessions = true, NudgeSession session = strength, Set<int> easy = const {}, Set<String> eaten = const {}, int waterMl = 0, int? weighIn, Map<int, Map<String, String>> meals = const {}, int since = -1, String? best, Set<int> questions = const {}, TimeOfDay workoutAt = const TimeOfDay(hour: 18, minute: 0)}) => (
      name: name,
      sessions: {if (sessions) for (final d in [0, 2, 4, 7, 9, 11]) at(d): session},
      logged: {for (final d in logged) at(d)},
      questions: {for (final d in questions) at(d)},
      short: true,
      active: active == null ? null : at(active),
      since: at(since),
      best: best,
      workoutAt: workoutAt,
      weighIn: weighIn,
      meals: meals,
      eaten: eaten,
      waterMl: waterMl,
      waterTarget: 2500,
      easy: {for (final d in easy) at(d)},
      noTraining: noTraining,
    );
NudgePrefs prefs({int perDay = 2, int from = 7, int to = 22, Set<NudgeKind> off = const {}}) => (off: off, times: const {}, perDay: perDay, from: from, to: to);
List<NudgeKind> on(List<Nudge> l, int day) => [for (final n in l) if (n.at.day == 4 + day) n.kind];

void main() {
  test('a message never says the opposite of the session: a lighter day, or the next weight ready', () {
    String workout(NudgeFacts f) => planNudges(f, prefs(perDay: 4), at(0, 6)).firstWhere((n) => n.kind == NudgeKind.workout).body;
    expect(workout(facts(logged: {-2}, easy: {0})), contains('One set fewer'));
    expect(workout(facts(logged: {-2}, session: (name: 'Strength', first: 'Squat', last: '40 kg × 12'))), contains('Your numbers for today are ready.'));
    expect(workout(facts(logged: {-2}, session: (name: 'Strength', first: 'Push-up', last: '14 reps'))), contains('Your numbers for today are ready.'));
  });

  test('a training day has the morning plan and the workout, with their name, session and last result', () {
    final l = planNudges(facts(), prefs(), at(0, 6));
    expect(on(l, 0), [NudgeKind.morning, NudgeKind.workout]);
    expect(l[0].title, 'Asha, training at 6:00 pm');
    expect(l[0].body, 'Strength, Squat first.');
    expect(l[1].body, startsWith('Squat first. Last time: 40 kg × 8. '));
    expect([...l[0].buttons, '|', ...l[1].buttons], ['|', 'start', 'short']);
    expect(l[1].at, at(0, 18));
    expect(l[1].title, 'Asha, ready to train?');
  });

  test('never more than the number a day, never in quiet hours, never in the past, for a week', () {
    for (final perDay in [1, 2, 3, 4]) {
      for (final now in [at(0, 6), at(0, 12), at(2, 21), at(6, 23, 59)]) {
        final l = planNudges(facts(meals: {for (var d = 1; d <= 7; d++) d: {'Breakfast': '2 eggs', 'Lunch': 'Rajma and rice', 'Dinner': 'Dal and 2 rotis'}}), prefs(perDay: perDay, from: 9, to: 19), now);
        final perDate = <int, int>{};
        for (final n in l) {
          perDate[n.at.day] = (perDate[n.at.day] ?? 0) + 1;
          expect(n.at.isAfter(now), isTrue);
          expect(n.at.hour >= 9 && n.at.hour < 19, isTrue, reason: '${n.at}');
        }
        expect(perDate.values.every((n) => n <= perDay), isTrue);
      }
    }
  });

  test('a message that was sent still counts when what it was about is done: never a third one', () {
    final meals = {for (var d = 1; d <= 7; d++) d: {'Dinner': 'Dal and 2 rotis'}};
    var saved = <String>[];
    var got = 0;
    // The day as the app lives it: opened at 6, water and food logged at 16, the session logged at 18:30, opened at 19.
    for (final (now, f) in [
      (at(0, 6), facts(meals: meals)),
      (at(0, 16), facts(meals: meals, waterMl: 2500)),
      (at(0, 18, 30), facts(meals: meals, waterMl: 2500, logged: {0}, active: 0)),
      (at(0, 19), facts(meals: meals, waterMl: 2500, logged: {0}, active: 0, best: 'Squat, 42.5 kg')),
    ]) {
      final sent = sentToday(saved, now);
      final l = planNudges(f, prefs(), now, sent: sent);
      saved = todaysNudges(sent, l, saved, now);
      got = sentToday(saved, at(0, 23, 59)).length;
      expect(got, lessThanOrEqualTo(2), reason: '$now $saved');
    }
    expect(got, 2);
    expect(sentToday(saved, at(1, 0, 1)), isEmpty, reason: 'a new day starts from none');
  });

  test('a missed session gets one kind message the next morning, two get an easier restart, then silence', () {
    final l = planNudges(facts(), prefs(), at(0, 6), days: 14);
    final missed = [for (final n in l) if (n.kind == NudgeKind.missed) n];
    expect([for (final n in missed) n.at.day - 4], [1, 3]);
    expect(missed[0].body, startsWith('One missed day changes nothing. Do tomorrow\'s session as planned'));
    expect(missed[1].body, contains('one set fewer'));
    expect(l.where((n) => n.at.isAfter(at(5))), isEmpty, reason: 'three missed and nothing logged: quiet');
  });

  test('a session done a day early is no missed one; one session covers one', () {
    expect(missedBefore(facts(logged: {0, 1}), at(3)), 0);
    expect(missedBefore(facts(logged: {1}), at(3)), 1);
    expect(missedBefore(facts(logged: {0}), at(3)), 1);
    expect(planNudges(facts(logged: {0, 1}, active: 1), prefs(), at(3, 6), days: 1).where((n) => n.kind == NudgeKind.missed), isEmpty);
  });

  test('someone who still logs food is not dropped after three missed sessions', () {
    final l = planNudges(facts(active: 5), prefs(), at(5, 6));
    expect(on(l, 5), isNotEmpty);
  });

  test('nothing up to the day the plan was made was missed', () {
    expect(planNudges(facts(since: 3), prefs(), at(3, 6)).first.kind, NudgeKind.morning);
    expect(planNudges(facts(since: 0), prefs(), at(1, 6)).first.kind, NudgeKind.morning);
  });

  test('a medical hold, pregnancy or recent pain: no training, and the reason is never said', () {
    final l = planNudges(facts(noTraining: true, meals: {1: {'Breakfast': '2 eggs'}}), prefs(perDay: 4), at(0, 6));
    expect(l.map((n) => n.kind).toSet().intersection({NudgeKind.workout, NudgeKind.missed, NudgeKind.progress}), isEmpty);
    expect(l.any((n) => RegExp(r'train|session|squat|lift|hold|pain|doctor|pregnan', caseSensitive: false).hasMatch('${n.title} ${n.body}')), isFalse);
  });

  test('water and dinner go once they are done; a missing name still reads right', () {
    final l = planNudges(facts(name: null, sessions: false, eaten: {'dinner'}, waterMl: 2500, meals: {1: {'Dinner': 'Dal and 2 rotis'}}), prefs(perDay: 4), at(0, 6));
    expect(on(l, 0), [NudgeKind.morning]);
    expect(l.first.title, 'Your plan for today');
    expect(planNudges(facts(sessions: false, waterMl: 800), prefs(perDay: 4), at(0, 6)).firstWhere((n) => n.kind == NudgeKind.water).body, startsWith('0.8 of 2.5 L'));
  });

  test('Sunday asks about the week, and a complete week is said once', () {
    final l = planNudges(facts(logged: {0, 2, 4}, active: 4), prefs(), at(6, 8));
    final w = l.firstWhere((n) => n.kind == NudgeKind.weekly);
    expect(w.body, '3 of 3 sessions done. Next up: tomorrow. Two minutes to look back.');
    expect(on(planNudges(facts(logged: {0, 2, 4}, active: 4), prefs(), at(4, 12)), 4), contains(NudgeKind.progress));
    final best = planNudges(facts(logged: {0}, active: 0, best: 'Squat, 42.5 kg'), prefs(), at(0, 12), sent: {NudgeKind.morning}).first;
    expect(best.kind, NudgeKind.progress);
    expect(best.body, startsWith('Squat, 42.5 kg. '));
  });

  test('the weigh-in joins the morning message instead of adding one', () {
    final l = planNudges(facts(weighIn: 1), prefs(), at(0, 6));
    expect(l.first.body, endsWith('Weigh in before breakfast and log it.'));
    expect(on(l, 0).length, 2);
  });

  test('the weigh-in is asked for after a missed session, at one message a day, and on a Sunday', () {
    bool asked(List<Nudge> l, int day) => l.any((n) => n.at.day == 4 + day && n.body.contains('Weigh in'));
    expect(asked(planNudges(facts(weighIn: DateTime.tuesday), prefs(), at(0, 20)), 1), isTrue, reason: 'Monday was missed');
    expect(asked(planNudges(facts(weighIn: DateTime.monday), prefs(perDay: 1), at(0, 6)), 0), isTrue);
    expect(asked(planNudges(facts(weighIn: DateTime.sunday, logged: {0, 2, 4}, active: 4), prefs(perDay: 1), at(5, 6)), 6), isTrue);
  });

  test('they train early: one message at 7 am says it all; before the quiet hours end, it comes the evening before', () {
    final seven = planNudges(facts(workoutAt: const TimeOfDay(hour: 7, minute: 0), weighIn: 1, questions: {0}), prefs(perDay: 4), at(0, 6));
    expect([for (final n in seven) if (n.at.day == 4) (n.kind, n.at.hour)], [(NudgeKind.workout, 7), (NudgeKind.water, 15)]);
    expect(seven.first.body, allOf(startsWith('Your coach has a short question for you. Squat first.'), endsWith('Weigh in before breakfast and log it.')));
    final five = planNudges(facts(workoutAt: const TimeOfDay(hour: 5, minute: 30), logged: {0}, active: 0), prefs(), at(1, 6));
    final eve = five.firstWhere((n) => n.kind == NudgeKind.workout);
    expect((eve.at, eve.title, eve.body, eve.buttons.length), (at(1, 21), 'Asha, tomorrow at 5:30 am', 'Strength, Squat first. Put your training clothes out tonight.', 0));
    expect(five.firstWhere((n) => n.at.day == 6 && n.kind == NudgeKind.morning).body, isNot(contains('5:30')), reason: 'that time is over');
    expect(planNudges(facts(workoutAt: const TimeOfDay(hour: 5, minute: 30), noTraining: true), prefs(perDay: 4), at(0, 6)).any((n) => n.kind == NudgeKind.workout), isFalse);
  });

  test('two missed sessions: the workout message asks for less too', () {
    expect(planNudges(facts(), prefs(), at(4, 9)).firstWhere((n) => n.kind == NudgeKind.workout).body, contains('One set fewer'));
  });

  test('the coach\'s question is named only on days one is surely waiting', () {
    Map<String, dynamic> row(String kind, int day, {bool answered = true, bool no = false, String? reason}) => {'kind': kind, 'reason': reason, 'created_at': at(day, 8).toIso8601String(), 'answered_at': answered && !no ? at(day, 9).toIso8601String() : null, 'dismissed_at': no ? at(day, 9).toIso8601String() : null};
    Set<int> days(List<Map<String, dynamic>> rows, int now, {bool aboutKnown = false, bool noTraining = false, int since = 0}) =>
        {for (final d in questionDays(rows, at(since), at(now, 12), aboutKnown: aboutKnown, noTraining: noTraining)) d.day - 4};
    // The first week as the server asks it (_shared/checkins.ts): what is behind the goal, where they start, their body and day, the kitchen.
    Map<String, dynamic> talk(int day, {bool answered = true, bool no = false}) => row('about_you', day, answered: answered, no: no, reason: talkReasons.first);
    expect(days([row('food_setup', 0)], 0), {1, 2, 3, 4});
    expect(days([talk(1), row('food_setup', 0)], 1), {2, 3, 4});
    expect(days([row('food_setup', 4), row('about_you', 3), row('extras_body', 2), talk(1), row('food_setup', 0)], 4), isEmpty);
    expect(days([talk(1, answered: false), row('extras_body', 0), row('food_setup', 0)], 1, aboutKnown: true), {2, 4}, reason: 'left open: named the next morning');
    expect(days([talk(1, no: true), row('food_setup', 0, no: true)], 1), isEmpty, reason: 'two Not now: space');
    expect(days([row('food_setup', 0)], 0, aboutKnown: true, noTraining: true), {1, 4});
    // The words that tell the first talk apart are the server's own.
    final server = File('../supabase/functions/_shared/talk.ts').readAsStringSync();
    for (final r in talkReasons) {
      expect(server, contains("'$r'"));
    }
    expect(questionDays([], null, at(0), aboutKnown: false, noTraining: false), isEmpty);
    expect(planNudges(facts(questions: {1}), prefs(), at(1, 6)).first.body, startsWith('Your coach has a short question for you. '));
  });

  test('switched-off kinds never come', () {
    final l = planNudges(facts(), prefs(perDay: 4, off: {...NudgeKind.values}..remove(NudgeKind.water)), at(0, 6));
    expect(l.map((n) => n.kind).toSet(), {NudgeKind.water});
  });

  test('settings survive saving; a changed time moves the message; damaged settings read as the defaults', () {
    const p = (off: {NudgeKind.water}, times: {NudgeKind.morning: TimeOfDay(hour: 9, minute: 15)}, perDay: 3, from: 8, to: 21);
    final q = decodeNudgePrefs(encodeNudgePrefs(p));
    expect(q.off, p.off);
    expect(q.times, p.times);
    expect((q.perDay, q.from, q.to), (3, 8, 21));
    expect(planNudges(facts(), q, at(0, 6)).first.at, at(0, 9, 15));
    expect(decodeNudgePrefs('{'), defaultNudgePrefs);
    expect(decodeNudgePrefs(null).perDay, 2, reason: 'two a day unless they choose otherwise');
  });

  test('last lift is the heaviest set of the last day before today; a best beats every earlier day', () {
    Map<String, dynamic> set(String id, String day, num kg, int reps) => {'exercise_id': id, 'performed_on': day, 'kg': kg, 'reps': reps};
    final rows = [set('squat', '2027-01-04', 42.5, 6), set('squat', '2027-01-02', 40, 8), set('squat', '2027-01-02', 30, 12), set('squat', '2026-12-28', 41, 3), set('pushup', '2027-01-02', 0, 15), set('row', '2027-01-04', 20, 10)];
    final f = liftFacts(rows, '2027-01-04');
    expect(f.last, {'squat': '40 kg × 8', 'pushup': '15 reps'});
    expect(f.best, (id: 'squat', kg: '42.5 kg'), reason: 'a first ever lift (row) is no best');
    expect(liftFacts(rows.skip(1), '2027-01-04').best, isNull);
  });
}
