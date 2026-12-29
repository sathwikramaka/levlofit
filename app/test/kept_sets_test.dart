// Offline walk of 2026-12-26: a set logged without a signal was lost after a short message.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/kept_sets.dart';
import 'package:levlo/session.dart' show unfinishedDay;

void main() {
  KeptSet set(String day, String id, int no, {bool sent = false}) => {'performed_on': day, 'exercise_id': id, 'set_no': no, 'reps': 8, 'kg': 60, 'sent': sent};

  test('a set waits until it is sent, and is never sent twice', () {
    var kept = <KeptSet>[set('2026-12-24', 'squat', 1, sent: true), set('2026-12-24', 'squat', 2)];
    kept = keepSet(kept, set('2026-12-26', 'squat', 1));
    kept = keepSet(kept, set('2026-12-26', 'squat', 2));
    expect([for (final r in kept) '${r['performed_on']} ${r['set_no']}'], ['2026-12-24 2', '2026-12-26 1', '2026-12-26 2'], reason: 'an unsent set of another day stays');
    // The account already has the first set of today: its answer was lost, not the set.
    final account = [{'id': 'a', ...set('2026-12-26', 'squat', 1), 'kg': 60.0}];
    expect(sendPlan(kept[1], account).add, isFalse);
    expect(sendPlan(kept[1], account).remove, isEmpty);
    expect(sendPlan(kept[2], account).add, isTrue);
    // A corrected set takes the place of the earlier try, it is not skipped.
    final corrected = sendPlan({...kept[1], 'kg': 62.5}, account);
    expect(corrected.add, isTrue);
    expect(corrected.remove, ['a']);
    expect(keepSet(kept, set('2026-12-26', 'squat', 2)), hasLength(3), reason: 'the same set replaces itself');
  });

  test('the answer on the last set goes out again with it, once', () {
    final said = {...set('2026-12-26', 'squat', 2), 'reps_left': 4}, there = {'id': 'b', ...set('2026-12-26', 'squat', 2)};
    expect(sendPlan(said, [there]).add, isTrue);
    expect(sendPlan(said, [there]).remove, ['b']);
    expect(sendPlan(said, [{...there, 'reps_left': 4}]).add, isFalse);
  });

  test('a session left open is one from an earlier day', () {
    final now = DateTime(2026, 12, 27, 8);
    expect(unfinishedDay('2026-12-26T23:50:00', now), DateTime(2026, 12, 26));
    expect(unfinishedDay('2026-12-26T23:50:00', DateTime(2026, 12, 27, 0, 10)), isNull, reason: 'running past midnight');
    expect(unfinishedDay('2026-12-27T00:05:00', now), isNull, reason: 'still today');
    expect(unfinishedDay(null, now), isNull, reason: 'finished, or never started');
  });

  test('an undo takes the set and the ones after it, only of that move and day', () {
    final kept = [set('2026-12-26', 'squat', 1), set('2026-12-26', 'squat', 2), set('2026-12-26', 'row', 2), set('2026-12-24', 'squat', 2)];
    expect(dropSets(kept, '2026-12-26', 'squat', 2), [kept[0], kept[2], kept[3]]);
  });
}
