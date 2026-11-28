import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/focus_mode.dart';
import 'package:levlo/theme.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  test('plates per side, heaviest first; what cannot be made is reported', () {
    expect(platesPerSide(60).plates, [20.0]);
    expect(platesPerSide(102.5).plates, [25.0, 15.0, 1.25]);
    expect(platesPerSide(20).plates, isEmpty);
    expect(platesPerSide(15).plates, isEmpty, reason: 'lighter than the bar');
    expect(platesPerSide(61).left, 1.0);
    expect(platesPerSide(50, bar: 15).plates, [15.0, 2.5]);
  });

  testWidgets('focus mode: opens on the first open set, logs it and moves to the next', (tester) async {
    tester.view.physicalSize = const Size(360, 780) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final ticked = <String, int>{'a': 1};
    final sets = <FocusSet>[
      (id: 'a', name: 'Goblet squat', setNo: 1, of: 2, dose: '2 sets × 8–12 reps', lift: true),
      (id: 'a', name: 'Goblet squat', setNo: 2, of: 2, dose: '2 sets × 8–12 reps', lift: true),
      (id: 'b', name: 'Plank', setNo: 1, of: 1, dose: '1 set, slow and controlled', lift: false),
    ];
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: FocusMode(
        sets: sets,
        ticked: (id) => ticked[id] ?? 0,
        logged: (id) => id == 'a' ? const [(reps: 8, kg: 20.0)] : const [],
        last: (id) => const [(reps: 8, kg: 17.5)],
        onSet: (id, n) async => ticked[id] = n,
        restLeft: () => 0,
        restTotal: () => 90,
      ),
    ));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('SET 2 OF 3'), findsOneWidget, reason: 'set 1 is already logged');
    expect(find.text('20 kg'), findsOneWidget, reason: 'aims at the weight used today');
    expect(find.textContaining('LAST TIME'), findsOneWidget);
    await tester.tap(find.text('Log set'));
    await tester.pumpAndSettle();
    expect(find.text('Plank'), findsOneWidget, reason: 'moved on by itself');
    expect(tester.takeException(), isNull);
  });
}
