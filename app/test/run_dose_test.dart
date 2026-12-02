import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/session.dart';

// The easy run's dose follows the curriculum level (Curriculum ch. 14, the rows the Workout goal card shows), so a new
// runner is not told to run most of a 45 or 60 minute session.
void main() {
  const run = 'oLrKqDH';

  test('Level 0 is run and walk intervals, the curriculum numbers', () {
    final d = doseFor(run, 0);
    expect(d, contains('Run 1 minute, walk 2 minutes'));
    expect(d, contains('6 to 8 times'));
    expect(d, contains('easy'));
  });

  test('Level 1 builds toward 15 to 30 minutes and allows walking', () {
    final d = doseFor(run, 1);
    expect(d, contains('15 to 30 minutes'));
    expect(d, contains('walking'));
  });

  test('Level 2 and up keep the main block at an easy pace', () {
    for (final level in [2, 3, 4, 5]) {
      expect(doseFor(run, level), 'Main block at an easy pace you can talk at');
    }
  });

  test('no level of the run dose names a length longer than the curriculum allows, and every one says easy', () {
    for (var level = 0; level <= 5; level++) {
      final d = doseFor(run, level);
      expect(d.toLowerCase(), contains('easy'));
      expect(d, isNot(contains('45')));
      expect(d, isNot(contains('60')));
    }
  });

  test('other moves are unchanged', () {
    expect(doseFor('qXTaZnJ', 1), '2 sets × 8–12 reps, 1–3 left in the tank');
  });
}
