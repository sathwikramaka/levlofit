// 14-day audit: a rest day said "Sleep, walk and eat well." to everyone. It now names their protein and the next session.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/dashboard.dart';

void main() {
  test('names the protein target and the next session', () {
    expect(restDayLine(today: 2, sessions: {1: 'Strength', 3: 'Strength', 5: 'Running'}, proteinG: 123),
        'Recovery day: walk 20 to 30 minutes, reach your 123 g of protein and sleep 7 hours or more. Next: Strength tomorrow.');
    expect(restDayLine(today: 6, sessions: {1: 'Strength', 3: 'Strength'}, proteinG: 93), endsWith('Next: Strength on Monday.'));
    expect(restDayLine(today: 4, sessions: {6: 'Running'}), contains('eat to your plan'));
    expect(restDayLine(today: 4, sessions: {}), 'Recovery day: walk 20 to 30 minutes, eat to your plan and sleep 7 hours or more.');
  });
}
