// A week's targets in the week the account was created count only the planned days from sign-up on: a Thursday sign-up
// was shown "Strength 0 of 3" and a weekly ring of 4 for sessions that fell on Monday to Wednesday, before the person
// existed. Found on an emulator, 2026-12-03.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/week_schedule.dart';

void main() {
  final monday = DateTime(2026, 11, 30);
  final thursday = DateTime(2026, 12, 3);

  group('firstWeekTarget', () {
    test('a Thursday sign-up on a Mon, Tue, Wed, Fri plan has one planned day left', () {
      expect(firstWeekTarget(4, 0, [1, 2, 3, 5], monday, thursday), 1);
      expect(firstWeekTarget(3, 0, [1, 3, 5], monday, thursday), 1);
    });

    test('the sign-up day itself counts when it is a planned day', () {
      expect(firstWeekTarget(3, 0, [1, 3, 5], monday, DateTime(2026, 12, 2)), 2, reason: 'Wednesday and Friday');
      expect(firstWeekTarget(3, 0, [1, 3, 5], monday, DateTime(2026, 12, 1)), 2, reason: 'Tuesday: Wednesday and Friday');
    });

    test('never below what is done, and never below 1', () {
      expect(firstWeekTarget(4, 2, [1, 2, 3, 5], monday, thursday), 2, reason: 'a session on an unplanned day counts');
      expect(firstWeekTarget(4, 0, [1, 2, 3, 5], monday, DateTime(2026, 12, 5)), 1, reason: 'a Saturday sign-up: any day still counts');
      expect(firstWeekTarget(4, 9, [1, 2, 3, 5], monday, thursday), 4, reason: 'and never above the plan');
    });

    test('every other week is unchanged: signed up earlier, on the Monday, or the date is unknown', () {
      expect(firstWeekTarget(4, 0, [1, 2, 3, 5], monday, DateTime(2026, 11, 20)), 4);
      expect(firstWeekTarget(4, 0, [1, 2, 3, 5], monday, monday), 4);
      expect(firstWeekTarget(4, 0, [1, 2, 3, 5], monday, null), 4);
    });
  });

  group('hybridBalance in the first week', () {
    Map<String, dynamic> goal(String g, String kind, int n) => {'goal': g, 'kind': kind, 'sessionsPerWeek': n, 'status': 'active'};
    final plan = {
      'goals': [goal('strength', 'strength', 3), goal('running', 'endurance', 1)],
      'extraStrengthSessions': 0,
    };
    final days = {1: goal('strength', 'strength', 3), 2: goal('running', 'endurance', 1), 3: goal('strength', 'strength', 3), 5: goal('strength', 'strength', 3)};

    test('the whole plan for a week the person was already here for', () {
      final b = hybridBalance(plan, const [], days: days, monday: monday, since: DateTime(2026, 11, 1))!;
      expect((b.strengthPlanned, b.runPlanned), (3, 1));
      final unknown = hybridBalance(plan, const [], days: days, monday: monday)!;
      expect((unknown.strengthPlanned, unknown.runPlanned), (3, 1));
      final old = hybridBalance(plan, const [])!;
      expect((old.strengthPlanned, old.runPlanned), (3, 1), reason: 'callers that pass nothing see no change');
    });

    test('a Thursday sign-up: one lift left, and the run day has passed so any day counts', () {
      final b = hybridBalance(plan, const [], days: days, monday: monday, since: thursday)!;
      expect((b.strengthDone, b.strengthPlanned, b.runDone, b.runPlanned), (0, 1, 0, 1));
    });

    test('a session logged on the sign-up day counts and is never shown as more than planned', () {
      final b = hybridBalance(plan, [(goal: 'strength', minutes: 40), (goal: 'strength', minutes: 35)], days: days, monday: monday, since: thursday)!;
      expect((b.strengthDone, b.strengthPlanned), (2, 2));
    });
  });
}
