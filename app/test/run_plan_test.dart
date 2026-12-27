import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/run_plan.dart';

void main() {
  final shared = jsonDecode(File('../supabase/functions/_shared/run-plan.cases.json').readAsStringSync()) as Map<String, dynamic>;

  test('the ladder is the one the server uses', () {
    expect([for (final s in runSteps) [s.run, s.walk, s.times]], shared['steps']);
    expect(longestRuns, shared['longest']);
    expect([for (final s in fastRuns) [s.run, s.walk, s.times, s.easy]], shared['fast']);
    expect(runPlanFrom, shared['from']);
  });

  for (final c in (shared['cases'] as List).cast<Map<String, dynamic>>()) {
    // A hold is the server's rule; the app shows no running plan then.
    test('running plan: ${c['name']}', () {
      final runs = [
        for (final r in (c['runs'] as List).cast<List<dynamic>>())
          (day: r[0] as String, rpe: r[1] as int?, stopped: r.length > 2 && r[2] == true, short: r.length > 3 && r[3] == true, fast: r.length > 4 && r[4] == true),
      ];
      final s = runState(runStart(c['level'] as int, runPlanFrom, c['perWeek'] as int), runs, c['today'] as String, sessionMinutes: c['minutes'] as int, held: c['held'] == true);
      expect((s.step, s.done, s.fast), (c['step'], c['done'], c['fast'] ?? 0));
      expect(runWords(runFor((step: s.step, done: s.done), s.perWeek, quick: c['quick'] == true ? s.fast : null)), c['words']);
    });
  }

  test('reads the stored place and the logged runs, and has nothing for a plan without a run', () {
    final plan = {
      'goals': [
        {'goal': 'strength', 'kind': 'strength', 'sessionsPerWeek': 2},
        {'goal': 'running', 'kind': 'endurance', 'status': 'active', 'startLevel': 0, 'sessionsPerWeek': 2, 'run': {'step': 4, 'done': 1, 'first': '2027-01-04', 'last': '2027-01-04', 'hard': 0, 'at': '2027-01-05'}},
      ],
    };
    RunLog log(int day, {String goal = 'running', String? notes}) => (day: DateTime(2027, 1, day), goal: goal, rpe: 5, notes: notes);
    RunState at(int day, List<RunLog> logs) => planRun(plan, logs, DateTime(2027, 1, day), sessionMinutes: 45)!;
    expect((at(8, [log(4)]).step, at(8, [log(4)]).done), (4, 1), reason: 'the run of the 4th is already in the stored place');
    expect(at(11, [log(4), log(7)]).step, 5);
    expect(at(11, [log(4), log(7, goal: 'strength')]).step, 4);
    expect(at(11, [log(4), log(7, notes: 'pain: none; $runShortNote')]).step, 4);
    expect(at(8, [log(4), log(7, notes: 'pain: stopped')]).step, 3);
    expect(planRun({'goals': [(plan['goals'] as List)[0]]}, const [], DateTime(2027)), isNull);
  });

  test('a lighter day takes the step before, a short one stays within 15 minutes', () {
    expect(easierRun(0), runSteps[0]);
    expect(easierRun(4), runSteps[3]);
    expect(easierRun(nonstop + 3), runSteps[nonstop - 1]);
    for (var i = 0; i < nonstop + longestRuns.length; i++) {
      expect(runSeconds(easierRun(i, short: true)), lessThanOrEqualTo(900), reason: 'step $i');
    }
    expect(runShape(easierRun(0, short: true)), 'Run 1 minute, walk 2 minutes, 5 times');
    expect(runShape(easierRun(7, short: true)), 'Run 8 minutes without stopping');
  });

  test('a guided run knows its part from the time alone, also after the phone was away', () {
    final parts = runParts(runSteps[0]);
    expect(parts.length, 15); // warm-up, 7 runs, 6 walks, cool-down
    expect(runAt(parts, 0), (index: 0, left: 300));
    expect(runAt(parts, 299), (index: 0, left: 1));
    expect(runAt(parts, 300), (index: 1, left: 60));
    expect(parts[runAt(parts, 360).index].kind, RunPart.walk);
    expect(parts[runAt(parts, 300 + 180 * 6).index], (kind: RunPart.run, seconds: 60, nth: 7));
    final total = parts.fold(0, (s, p) => s + p.seconds);
    expect(total, 300 + runSeconds(runSteps[0]) + 180);
    expect(runAt(parts, total - 1).index, parts.length - 1);
    expect(runAt(parts, total + 500), (index: parts.length, left: 0));
    expect(runParts(runSteps[nonstop]).length, 3);
  });

  test('a run with fast parts is 30 minutes of running, easy and fast in turn', () {
    for (final s in fastRuns) {
      final parts = runParts(s);
      expect(parts.fold(0, (n, p) => n + p.seconds), 300 + 1800 + 180);
      expect(parts.where((p) => p.kind == RunPart.fast).length, s.times);
      expect(parts.every((p) => p.seconds > 0), isTrue);
      expect(parts[1].kind, RunPart.run);
    }
    expect(roughKm(fastRuns.first), 'about 3.5 to 4.5 km');
  });

  test('the distance is a rough range that grows with the plan', () {
    expect(roughKm(runSteps[0]), 'about 1.5 to 2 km');
    expect(roughKm(runSteps[nonstop]), 'about 3.5 to 4.5 km');
    expect(roughKm((run: 3600, walk: 0, times: 1, easy: 0)), 'about 7 to 9 km');
  });
}
