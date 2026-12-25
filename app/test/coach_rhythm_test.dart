// The coach's rhythm (docs/design/COACH_JOURNEY_2027.md): it answers a check-in, says when it is back, and remembers.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/checkin.dart';
import 'package:levlo/coach_nudges.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/onboarding.dart';
import 'package:levlo/theme.dart';

Map<String, dynamic> row(String kind, DateTime day, {bool no = false, Map<String, dynamic>? answers}) => {
      'kind': kind,
      'created_at': DateTime(day.year, day.month, day.day, 10).toUtc().toIso8601String(),
      'answered_at': no ? null : DateTime(day.year, day.month, day.day, 10, 5).toUtc().toIso8601String(),
      'dismissed_at': no ? DateTime(day.year, day.month, day.day, 10, 5).toUtc().toIso8601String() : null,
      'answers': answers,
    };

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  test('a check-in gets an answer, and tonight agrees with tomorrow', () {
    expect(checkInReply(null), isNull);
    expect(checkInReply({'note': 'private'}), isNull, reason: 'only they see the note');
    expect(checkInReply({'workout': 'done', 'energy': 4}), contains('You trained today'));
    for (final hard in <CheckIn>[{'soreness': 3}, {'sleep': 1}, {'energy': 1}, {'sleep': 2, 'energy': 2}]) {
      expect(checkInReply({...hard, 'workout': 'done'}), contains('lighter'));
      expect(dayAfterAdvice(hard, training: true), contains('lighter'));
    }
    expect(checkInReply({'workout': 'skipped'}), contains('nothing is added'));
    expect(checkInReply({'food': 'not'}), contains('no eating less'));
  });

  test("a doctor's hold, pain or a pregnancy: no reply pushes; kidney disease: no planned meals", () {
    for (final c in <CheckIn>[{'workout': 'done'}, {'workout': 'skipped'}, {'food': 'not'}, {'sleep': 1}]) {
      expect(checkInReply(c, light: true), allOf(contains('light'), isNot(contains('moves you on')), isNot(contains('planned'))));
    }
    expect(checkInReply({'food': 'not'}, ownMeals: true), isNot(contains('planned meals')));
  });

  test('after the health question: "None of those" only when nothing was told', () {
    expect(heardHealth(none: true, injury: ' '), startsWith('None of those'));
    expect(heardHealth(none: true, injury: 'bad knee'), 'Thank you for telling me.');
    expect(heardHealth(none: false, injury: ''), 'Thank you for telling me.');
  });

  testWidgets('Can you do this week? Not sure offers less; at the smallest there is nothing to cut; a hold is not asked', (tester) async {
    final asked = <(int?, int?)>[];
    Future<void> show(int days, int minutes, {bool hold = false}) => tester.pumpWidget(MaterialApp(key: UniqueKey(), theme: lightTheme, home: Scaffold(
          body: WeekAgreement(plan: {'trainingDaysPerWeek': days, 'medicalHold': hold}, minutes: minutes, onSmaller: ({days, minutes}) => asked.add((days, minutes))))));
    await show(3, 30);
    expect(find.byType(OutlinedButton), findsNothing);
    await tester.tap(find.text('Not sure'));
    await tester.pump();
    await tester.tap(find.text('2 days a week'));
    await tester.tap(find.text('20 minutes a session'));
    expect(asked, [(2, null), (null, 20)]);
    await tester.tap(find.text('Yes'));
    await tester.pump();
    expect(find.byType(OutlinedButton), findsNothing);
    await show(1, 20);
    await tester.tap(find.text('Not sure'));
    await tester.pump();
    expect(find.textContaining('as small as it gets'), findsOneWidget);
    expect(find.byType(OutlinedButton), findsNothing);
    await show(3, 30, hold: true);
    expect(find.text('Can you do this week?'), findsNothing);
  });

  test('the look back: a Sunday at least five days after they began, whichever day that was', () {
    for (var i = 0; i < 7; i++) {
      final start = DateTime(2026, 12, 21 + i), d = nextLookBack(const [], start, start)!; // Monday 21 December on
      expect(d.weekday, DateTime.sunday);
      expect(d.difference(start).inDays, inInclusiveRange(5, 11), reason: '$start');
    }
    final start = DateTime(2026, 11, 2), sunday = DateTime(2026, 12, 27);
    expect(nextLookBack(const [], start, sunday), sunday);
    expect(nextLookBack([row('weekly_review', sunday)], start, sunday), DateTime(2027, 1, 3), reason: 'this one is done');
    expect(nextLookBack([row('weekly_review', DateTime(2026, 12, 22))], start, sunday), sunday, reason: 'that was about the week before');
    expect(nextLookBack([for (final d in [20, 13, 6]) row('weekly_review', DateTime(2026, 12, d), no: true)], start, sunday), isNull, reason: 'three times "Not now"');
  });

  test('what was agreed counts for the week it is about', () {
    final rows = [row('about_you', DateTime(2026, 12, 29)), row('weekly_review', DateTime(2026, 12, 28), answers: {'focus': '3 sessions.'})];
    expect(agreedNow(rows, DateTime(2026, 12, 30)), '3 sessions.');
    expect(agreedNow(rows, DateTime(2027, 1, 3)), '3 sessions.');
    expect(agreedNow(rows, DateTime(2027, 1, 4)), isNull);
    expect(agreedNow([row('weekly_review', DateTime(2026, 12, 27))], DateTime(2026, 12, 28)), isNull, reason: 'pain: nothing to repeat every day');
  });

  testWidgets('You and your coach: agreed, next, and every talk with its answer', (tester) async {
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: talksForTest([
      row('weekly_review', DateTime(2026, 12, 27), answers: {'focus': '3 sessions. Pick fixed days.', 'reply': 'All 3 sessions done.', 'hunger': 'high'}),
      row('food_setup', DateTime(2026, 12, 20), no: true),
    ], since: DateTime(2026, 11, 2), now: DateTime(2026, 12, 28))));
    await tester.pumpAndSettle();
    expect(find.text('3 sessions. Pick fixed days.'), findsOneWidget);
    expect(find.text('We look back at your week around Sunday, if you logged something in it.'), findsOneWidget);
    expect(find.text('All 3 sessions done.'), findsOneWidget);
    expect(find.text('How you eat'), findsNothing, reason: 'never answered');
  });

  testWidgets('the coach button: a small robot without words, that says what it is to a screen reader', (tester) async {
    var taps = 0;
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(floatingActionButton: coachButtonForTest(onTap: () => taps++))));
    expect(find.byType(Text), findsNothing);
    expect(find.bySemanticsLabel('Ask Levlofit AI, your coach'), findsOneWidget);
    expect(tester.getSize(find.byType(InkResponse)), const Size(48, 48));
    await tester.tap(find.byType(InkResponse));
    expect(taps, 1);
  });
}
