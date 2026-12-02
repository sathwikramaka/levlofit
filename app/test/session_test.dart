import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/session.dart';

void main() {
  test('double progression: same weight until every set hits 12, then add the smallest step', () {
    expect(nextStep(const []), startsWith('First time'));
    expect(nextStep(const [(reps: 10, kg: 20.0), (reps: 9, kg: 20.0)]), contains('Same weight today'));
    expect(nextStep(const [(reps: 12, kg: 20.0), (reps: 12, kg: 20.0)]), contains('add the smallest weight step'));
    expect(nextStep(const [(reps: 12, kg: null), (reps: 13, kg: null)]), contains('bodyweight'));
    // No weight step on a bodyweight move: the advice is a harder version, never "add the smallest weight step".
    for (final bw in [const [(reps: 12, kg: null), (reps: 13, kg: null)], const [(reps: 12, kg: 0.0), (reps: 14, kg: 0.0)]]) {
      expect(nextStep(bw), contains('harder version'));
      expect(nextStep(bw), isNot(contains('smallest weight step')));
    }
    // Below 12 on a bodyweight move: keep going, as for a loaded one.
    expect(nextStep(const [(reps: 9, kg: null), (reps: 11, kg: null)]), contains('Same weight today'));
    expect(isLift('qXTaZnJ'), isTrue); // barbell squat
    expect(isLift('iny3m5y'), isFalse); // dead bug, a core hold
    expect(isLift('oLrKqDH'), isFalse); // run
  });
}
