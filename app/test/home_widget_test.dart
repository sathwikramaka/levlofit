import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/home_widget.dart';

void main() {
  test('home widget lines: the session and length, done, or a rest day; the week and any streak', () {
    expect(widgetLines(session: 'Strength', done: false, minutes: 45, doneThisWeek: 1, perWeek: 4, weeksKept: 3),
        (today: 'Strength, 45 minutes', week: '1 of 4 sessions this week, 3 weeks kept'));
    expect(widgetLines(session: 'Strength', done: true, minutes: 45, doneThisWeek: 2, perWeek: 4, weeksKept: 0).today, 'Strength, done');
    expect(widgetLines(session: null, done: false, doneThisWeek: 0, perWeek: 3, weeksKept: 0),
        (today: 'Rest day', week: '3 sessions planned this week'));
  });
}
