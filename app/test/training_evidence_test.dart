// The research page (owner request 2026-12-28): no rule without a source unless it says it is our own, and the numbers it quotes are
// the numbers the app trains with.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart' show EvidenceScreen;
import 'package:levlo/exercise_guide.dart';
import 'package:levlo/hybrid_rules.dart';
import 'package:levlo/progression.dart';
import 'package:levlo/run_plan.dart' show longestRuns;
import 'package:levlo/session.dart';
import 'package:levlo/theme.dart';
import 'package:levlo/training_evidence.dart';

void main() {
  final rules = [for (final (_, r) in trainingEvidence) ...r];

  test('every line has a source, or says it is a tip; every source has a DOI and is used', () {
    for (final r in rules) {
      expect(r.refs.isEmpty, r.evidence == Evidence.tip, reason: r.title);
      for (final k in r.refs) {
        expect(trainingCitations, contains(k), reason: r.title);
      }
    }
    final used = {for (final r in rules) ...r.refs};
    expect(trainingCitations.keys.toSet().difference(hybridCitations.keys.toSet()).difference(used), isEmpty, reason: 'a citation nothing uses');
    for (final c in trainingCitations.values) {
      expect(c.full, matches(RegExp(r'doi:10\.|https://')));
    }
    final text = [for (final r in rules) '${r.title} ${r.body}'].join('\n');
    expect(text, isNot(contains('—')));
    expect(text.toLowerCase(), isNot(matches(RegExp(r'approved|guarantee|scientifically proven|the best'))));
  });

  test('the numbers on the page are the numbers the app trains with', () {
    final text = [for (final r in rules) r.body].join(' ');
    // "Muscle building from Level 2 gives every big muscle 12 or more with 4 sessions of 60 minutes", in a gym.
    expect(text, contains('In a gym, Muscle building from Level 2 gives every big muscle 12 or more with 4 sessions of 60 minutes'));
    for (final level in [2, 3]) {
      final sets = <String, double>{};
      for (var i = 0; i < 4; i++) {
        for (final id in fitToTime(sessionIds('strength', Tier.gym, level, i, goal: 'bodybuilding'), level, 60).ids) {
          for (final m in moveGuide[id]?.main ?? const <String>[]) { sets[m] = (sets[m] ?? 0) + setsFor(id, level); }
          for (final m in moveGuide[id]?.assist ?? const <String>[]) { sets[m] = (sets[m] ?? 0) + setsFor(id, level) / 2; }
        }
      }
      for (final m in ['Pectoralis major', 'Latissimus dorsi', 'Quadriceps', 'Hamstrings', 'Gluteus maximus']) {
        expect(sets[m], greaterThanOrEqualTo(12), reason: '$m at Level $level');
      }
    }
    expect([restFor('qXTaZnJ'), restFor('NbVPDMW')], [120, 90], reason: '2 minutes on big lifts, 90 seconds on small moves');
    expect([setsFor('qXTaZnJ', 1), setsFor('qXTaZnJ', 2)], [2, 3], reason: 'starting with 2 sets and going to 3 at Level 2');
    Reps? squat(String goal, int level) => planReps([{'goal': goal, 'startLevel': level, 'kind': 'strength'}])['qXTaZnJ'];
    expect([squat('strength', 2), squat('strength', 3), squat('powerlifting', 1), squat('powerlifting', 2)], [null, (lo: 3, hi: 6), null, (lo: 3, hi: 6)]);
    expect([squat('general', 3), squat('bodybuilding', 5), squat('aesthetic', 5)], [(lo: 3, hi: 6), null, null], reason: 'the muscle styles stay at 8 to 12');
    expect([longBreakDays, veryHardRpe], [14, 9]);
    // The food numbers, against the engine that sets them.
    final engine = File('../supabase/functions/_shared/plan-engine.ts').readAsStringSync();
    expect(text, contains('at most 500 kcal a day off'));
    expect(engine, matches(RegExp(r"r_cut_deficit_max: \{[^\n]*value: 500,")));
    expect(File('../supabase/functions/_shared/reviews.ts').readAsStringSync(), contains('12 weeks'));
    for (var i = 1; i < longestRuns.length; i++) {
      expect(longestRuns[i] / longestRuns[i - 1], lessThanOrEqualTo(1.1 + 1e-9), reason: 'the app adds 10% at most');
    }
    for (final tier in Tier.values) {
      expect(sessionIds('strength', tier, 4, 0, goal: 'bodybuilding'), sessionIds('strength', tier, 3, 0, goal: 'bodybuilding'), reason: 'Level 4 keeps the training of Level 3');
    }
  });

  for (final (dark, scale) in [(false, 1.0), (true, 1.0), (false, 2.0)]) {
    testWidgets('the page at 320 dp, ${scale}x, ${dark ? 'dark' : 'light'}: every rule and the sources show, nothing overflows', (t) async {
      GoogleFonts.config.allowRuntimeFetching = false;
      t.view.physicalSize = const Size(320, 40000);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      await t.pumpWidget(MaterialApp(
        theme: dark ? darkTheme : lightTheme,
        builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
        home: const EvidenceScreen(),
      ));
      await t.pump(const Duration(seconds: 2));
      for (final r in rules) {
        expect(find.text(r.title), findsOneWidget, reason: r.title);
      }
      await t.tap(find.text('Sources'));
      await t.pump(const Duration(seconds: 1));
      expect(find.text(trainingSourceList().first), findsOneWidget);
      expect(t.takeException(), isNull);
    });
  }
}
