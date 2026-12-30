import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/checkin.dart';

void main() {
  test('summary lists only what was answered, in neutral words', () {
    expect(checkInSummary(null), '');
    expect(checkInSummary({'workout': null, 'energy': null}), '');
    expect(checkInSummary({'workout': 'skipped', 'energy': 2, 'soreness': 0}), 'Training: skipped, Energy 2/5, Soreness: none');
    expect(checkInSummary({'food': 'partly', 'sleep': 5}), 'Food plan: partly, Sleep 5/5');
  });

  test('empty check-in: nulls and blank notes only', () {
    expect(checkInEmpty({'workout': null, 'note': '  '}), isTrue);
    expect(checkInEmpty({'workout': null, 'soreness': 0}), isFalse); // "no soreness" is an answer
  });

  Future<Map<String, CheckIn>> pumpCard(WidgetTester tester, {CheckIn? existing, bool failSave = false}) async {
    final rows = <String, CheckIn>{'2026-11-03': ?existing};
    final CheckInStore store = (
      load: (day) async => rows[day],
      save: (day, a) async {
        if (failSave) throw Exception('offline');
        rows[day] = a;
      },
    );
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: CheckInCard(store: store, now: () => DateTime(2026, 11, 3, 21)))));
    await tester.pumpAndSettle();
    return rows;
  }

  testWidgets('new day: prompt, answer two questions, saved for today and shown on the card', (tester) async {
    final rows = await pumpCard(tester);
    expect(find.textContaining('How did today go?'), findsOneWidget);
    await tester.tap(find.byType(CheckInCard));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Trained'));
    await tester.tap(find.text('A little'));
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(rows['2026-11-03']!['workout'], 'done');
    expect(rows['2026-11-03']!['soreness'], 1);
    expect(rows['2026-11-03']!['energy'], isNull);
    expect(find.text('Training: trained, Soreness: a little'), findsOneWidget);
  });

  testWidgets('edit: earlier answers are preselected and can be cleared', (tester) async {
    final rows = await pumpCard(tester, existing: {'workout': 'rest', 'energy': 3});
    await tester.tap(find.byType(CheckInCard));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Rest day')); // unselect
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(rows['2026-11-03']!['workout'], isNull);
    expect(rows['2026-11-03']!['energy'], 3);
  });

  testWidgets('save fails offline: sheet stays open with the error, nothing lost', (tester) async {
    await pumpCard(tester, failSave: true);
    await tester.tap(find.byType(CheckInCard));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Followed it'));
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Could not save'), findsOneWidget);
    expect(find.text('How did today go?'), findsOneWidget);
  });

  test('the day after: lighter when very sore or run down, no doubling up, no eating less', () {
    String? a(CheckIn? y, {bool training = true}) => dayAfterAdvice(y, training: training);
    expect(a({'soreness': 3}), startsWith('Yesterday you were very sore. Go lighter today: one set fewer'));
    expect(a({'sleep': 2, 'energy': 2}), contains('sleep and energy were low'));
    expect(a({'energy': 1}), contains('very little energy'));
    expect(a({'workout': 'skipped'}), contains('Nothing from yesterday is added on top'));
    expect(a({'soreness': 3, 'food': 'not'}, training: false), contains('Do not eat less'));
    for (final CheckIn? y in [null, {}, {'sleep': 2, 'energy': 4}, {'soreness': 2, 'food': 'followed', 'workout': 'done'}]) {
      expect(a(y), isNull);
    }
    expect(a({'soreness': 3}, training: false), isNull);
  });

  test('a rough check-in before today\'s session makes that session lighter, one after it does not', () {
    String? a(CheckIn? t) => dayAfterAdvice(null, today: t, training: true);
    expect(a({'soreness': 3, 'workout': null}), startsWith('You said you were very sore. Go lighter today: one set fewer'));
    expect(a({'soreness': 3, 'workout': 'done'}), isNull);
    expect(a({'sleep': 4, 'energy': 4}), isNull);
    expect(checkInReply({'soreness': 3}, open: true), contains('one set fewer on each move, and stop with 3 or more reps left'));
  });

  testWidgets('very sore shows the conservative care note', (tester) async {
    await pumpCard(tester);
    await tester.tap(find.byType(CheckInCard));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Very sore'));
    await tester.pump();
    expect(find.textContaining('physiotherapist or doctor'), findsOneWidget);
  });

  testWidgets('a session logged today is already filled in, and an answer given before stays', (tester) async {
    CheckIn? saved;
    Future<void> open(CheckIn? initial) => tester.pumpWidget(MaterialApp(home: Scaffold(body: CheckInSheet(key: UniqueKey(), initial: initial, trained: true, onSave: (a) async => saved = a))));
    bool on(String label) => tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, label).first).selected;
    await open(null);
    expect(on('Trained'), isTrue);
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pump();
    expect(saved, isNull, reason: 'what the coach filled in is not an answer');
    await open({'workout': 'partly'});
    expect(on('Trained'), isFalse);
    expect(saved, isNull, reason: 'nothing is saved without a tap');
  });
}
