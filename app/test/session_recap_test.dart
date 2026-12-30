import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/game.dart';
import 'package:levlo/session_recap.dart';
import 'package:levlo/theme.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  test('totals count only what was logged: sets, reps, kg lifted, bests, and each worked group once in order', () {
    final x = sessionTotals(
      minutes: 42,
      today: {
        'squat': [(reps: 5, kg: 60.0), (reps: 5, kg: 60.0)],
        'pushup': [(reps: 12, kg: null)],
        'lunge': [(reps: 8, kg: 10.0)],
        'skipped': [],
      },
      bests: {'squat': {2}},
      groupOf: (id) => {'squat': 'Thighs', 'pushup': 'Chest', 'lunge': 'Thighs'}[id],
    );
    expect((x.minutes, x.sets, x.reps, x.kg, x.bests, x.moves), (42, 4, 30, 680.0, 1, 3));
    expect(x.groups, ['Thighs', 'Chest']);
    final y = sessionTotals(minutes: 14, today: {'pushup': [(reps: 10, kg: null)]}, bests: const {}, groupOf: (_) => null, held: const {'side bridge': 2});
    expect((y.sets, y.reps, y.moves), (3, 10, 2), reason: 'a hold ticked off without numbers was missing from the count (new-user walk 2026-12-30)');
  });

  testWidgets('recap: minutes, facts, the body and the EXP it earned, at phone width', (tester) async {
    tester.view.physicalSize = const Size(360, 780) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final totals = sessionTotals(minutes: 42, today: {'a': [(reps: 5, kg: 60.0)]}, bests: {'a': {1}}, groupOf: (_) => 'Thighs');
    final g = GameState({
      'level': 4, 'into': 120, 'need': 350, 'rank': 'iron',
      'earned': [{'action': 'workout', 'ref': '', 'exp': 50}, {'action': 'pb', 'ref': 'a', 'exp': 10}, {'action': 'water', 'ref': '', 'exp': 15}],
    });
    await tester.pumpWidget(MaterialApp(home: SessionRecap(title: 'Running', totals: sessionTotals(minutes: 27, today: const {}, bests: const {}, groupOf: (_) => null), game: () async => null)));
    await tester.pumpAndSettle();
    expect(find.text('Sets'), findsNothing, reason: 'a run has no sets');
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: SessionRecap(key: UniqueKey(), title: 'Strength A', totals: totals, game: () async => g)));
    await tester.pump(const Duration(seconds: 4));
    expect(find.bySemanticsLabel('42 minutes'), findsOneWidget);
    expect(find.text('300 kg'), findsOneWidget);
    expect(find.text('Personal best'), findsOneWidget);
    expect(find.bySemanticsLabel('Muscles worked: Thighs'), findsOneWidget);
    expect(find.text('+60 EXP from this session'), findsOneWidget, reason: 'the session and its best, not the water');
    expect(tester.takeException(), isNull);
  });
}
