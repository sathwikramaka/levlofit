// ignore_for_file: curly_braces_in_flow_control_structures
// Several strength goals in one session (plan engine 3.15, sharedSession): every goal has a move of its own in every session, also
// on a short day, and a plan with one strength goal gives the sessions it always gave.
import 'package:flutter/foundation.dart' show debugPrint;
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart' show separateGoals;
import 'package:levlo/exercise_guide.dart';
import 'package:levlo/session.dart';
import 'package:levlo/week_schedule.dart';

const _goals = ['strength', 'bodybuilding', 'aesthetic', 'calisthenics', 'powerlifting', 'kettlebell', 'general'];
Map<String, dynamic> _g(String goal, int level) => {'goal': goal, 'name': goal, 'kind': 'strength', 'startLevel': level};
Map<String, dynamic> _shared(List<(String, int)> goals) => {
      ..._g(goals.first.$1, goals.first.$2),
      'status': 'active', 'sessionsPerWeek': 3, 'addOnBlocksPerWeek': 0,
      if (goals.length > 1) 'blend': [for (final (g, l) in goals.skip(1)) _g(g, l)],
    };

void main() {
  test('one strength goal: the session as before, without labels', () {
    for (final g in _goals) for (final tier in Tier.values) for (var level = 0; level < 5; level++) for (var i = 0; i < 4; i++) {
      final s = sharedSession(_shared([(g, level)]), tier, i);
      expect(s.ids, sessionIds('strength', tier, level, i, goal: g));
      expect(s.serves, isEmpty);
    }
  });

  test('two or three goals: every goal trains, no push, pull, knee or hip move is lost, and it never runs longer over the time', () {
    final longer = <String, int>{};
    for (final tier in Tier.values) for (final a in _goals) for (final b in _goals) for (final c in [null, ..._goals]) {
      if (a == b || c == a || c == b) continue;
      for (final la in [0, 2, 3]) for (final lb in [0, 2, 3]) for (var i = 0; i < 3; i++) {
        final goal = _shared([(a, la), (b, lb), if (c != null) (c, lb)]);
        final (:ids, :serves) = sharedSession(goal, tier, i);
        final why = '$tier $a$la+$b$lb${c == null ? '' : '+$c$lb'} #$i: ${[for (final id in ids) moveGuide[id]?.name ?? id]} $serves';
        final lead = sessionIds('strength', tier, la, i, goal: a);
        expect(ids.toSet().length, ids.length, reason: why);
        expect(ids.length, inInclusiveRange(lead.length > 5 ? 5 : lead.length, lead.length > 6 ? lead.length : 6), reason: why);
        expect(ids.first, lead.first, reason: 'the main goal leads: $why');
        final kinds = {for (final id in ids) movePattern(id)};
        for (final p in {for (final id in lead) movePattern(id)}.intersection({'push', 'pull', 'knee', 'hip'})) {
          expect(kinds, contains(p), reason: 'the $p move is gone: $why');
        }
        for (final p in ['push', 'pull', 'knee', 'hip']) {
          final had = lead.where((id) => movePattern(id) == p).length;
          expect(ids.where((id) => movePattern(id) == p).length, lessThanOrEqualTo(had > 2 ? had : 2), reason: 'too many $p moves: $why');
        }
        String tag(String g, int l) => l <= 1 ? '$g base' : g;
        final all = [tag(a, la), tag(b, lb), if (c != null) tag(c, lb)];
        for (final (minutes, lighter) in [(null, false), (20, false), (30, false), (45, false), (60, false), (starterMinutes, true)]) {
          final fit = fitToTime(ids, la, minutes, lighter: lighter, keep: keyMoves(ids, serves));
          if (lead.any((id) => const {'knee', 'hip'}.contains(movePattern(id)))) {
            expect(fit.ids.any((id) => const {'knee', 'hip'}.contains(movePattern(id))), isTrue, reason: 'no leg move at $minutes min: ${fit.ids} $why');
          }
          for (final g in all) {
            expect(fit.ids.any((id) => serves[id]?.contains(g) ?? false), isTrue, reason: '$g has no move at $minutes min: $why');
          }
          // Three moves are the least a session has; a heavy three can run a few minutes over, and the screen then says so.
          if (fit.ids.length == minMovesWhenShortened) {
            expect(fit.estimate, lessThanOrEqualTo(minutes! + 10), reason: why);
            continue;
          }
          if (overTimeNotice(fit.estimate, minutes) != null && overTimeNotice(fitToTime(lead, la, minutes, lighter: lighter).estimate, minutes) == null) {
            longer.update('$minutes${lighter ? ' lighter' : ''}', (n) => n + 1, ifAbsent: () => 1);
            if (longer['$minutes${lighter ? ' lighter' : ''}'] == 1) debugPrint('$minutes: ${fit.estimate} min, ${fit.ids.map((x) => moveGuide[x]?.name)} | $why');
          }
        }
      }
    }
    expect(longer, isEmpty, reason: 'sessions over the time where the main goal alone is not');
  });

  test('passing Level 2 brings the new moves the coach promises (checkins.ts levelUpLine), beside every main goal and any kit', () {
    for (final tier in Tier.values) for (final a in _goals) for (final b in ['calisthenics', 'bodybuilding', 'aesthetic']) for (final la in [0, 2, 3]) {
      if (a == b) continue;
      Set<String> theirs(int level) => {
            for (var i = 0; i < 2; i++)
              for (final e in sharedSession(_shared([(a, la), (b, level)]), tier, i).serves.entries)
                if (e.value.any((g) => g.startsWith(b))) e.key
          };
      expect(theirs(2).difference(theirs(1)), isNotEmpty, reason: '$tier $b beside $a$la: ${theirs(1)}');
    }
  });

  test('from Level 2 each goal brings moves of its own, with and without a gym', () {
    final s = sharedSession(_shared([('bodybuilding', 2), ('calisthenics', 2)]), Tier.gym, 0);
    expect([for (final e in s.serves.entries) if (e.value.contains('calisthenics')) e.key], contains('lBDjFxJ'), reason: 'the pull-up');
    final growth = sharedSession(_shared([('strength', 2), ('bodybuilding', 2)]), Tier.gym, 0);
    expect(growth.ids, containsAll(['ns0SIbU', 'NbVPDMW']), reason: 'the two growth moves join the strength session');
  });

  test('the week names the shared session, and an old plan is offered the update', () {
    final plan = {'goals': [_shared([('calisthenics', 0), ('bodybuilding', 0)]), {..._g('bodybuilding', 0), 'within': 'calisthenics', 'status': 'active', 'sessionsPerWeek': 0, 'addOnBlocksPerWeek': 0}], 'trainingDaysPerWeek': 3};
    final week = weekPlan(plan);
    expect(week.days.length, 3);
    expect(week.days.values.map((s) => s['name']).toSet(), {'calisthenics + bodybuilding'}, reason: 'never one goal one day and another the next');
    final labels = {for (final g in sharedSession(week.days.values.first, Tier.gym, 0).serves.values) ...g};
    expect(labels, {'calisthenics base', 'bodybuilding base'}, reason: 'a move names its own goals, not the whole session');
    expect(separateGoals({...plan, 'engineVersion': '3.14.0'}), isTrue);
    expect(separateGoals({...plan, 'engineVersion': '3.14.0', 'medicalHold': true}), isFalse);
    expect(separateGoals({...plan, 'engineVersion': '3.15.0'}), isFalse);
    expect(separateGoals({'goals': [_g('strength', 1)], 'engineVersion': '3.14.0'}), isFalse);
  });
}
