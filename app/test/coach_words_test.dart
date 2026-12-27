import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/progression.dart';

// The coach's numbers and words in and after a session, at a weigh-in and after a meal: what is said and what the screen does
// must be the same thing, and nothing may push someone a doctor, a pregnancy or pain holds back.
void main() {
  const top = [(reps: 12, kg: 40.0), (reps: 12, kg: 40.0)], mid = [(reps: 10, kg: 40.0), (reps: 9, kg: 40.0)], low = [(reps: 4, kg: 40.0), (reps: 3, kg: 40.0)];
  final today = DateTime(2026, 12, 21);
  List<Advice> after(int days, {int? rpe, Pain? pain}) => sessionAdvice([(day: today.subtract(Duration(days: days)), rpe: rpe, pain: pain)], today);

  test('the number on the screen is the number in the hint', () {
    expect(startSet(top, 0, const []), (reps: 8, kg: 42.5));
    expect(liftHint(top, const []), contains('42.5 kg'));
    expect(startSet(low, 0, const []), (reps: 8, kg: 35.0));
    expect(liftHint(low, const []), contains('start at 35 kg'));
    expect(startSet(mid, 1, const []), mid[1]);
    expect(startSet(top, 0, after(20)), (reps: 8, kg: 35.0));
    expect(liftHint(top, after(20)), contains('at 35 kg'));
    expect(startSet(const [], 0, const []), isNull);
    expect(startSet(const [(reps: 12, kg: null)], 3, const []), (reps: 12, kg: null));
    expect(startSet(const [(reps: 12, kg: 5.0)], 0, const []), (reps: 8, kg: 6.0));
  });

  test('nothing goes up after pain or a very hard session, on a lighter day, or when nothing may push', () {
    expect(startSet(top, 0, after(2, pain: Pain.stopped)), top[0]);
    expect(startSet(top, 0, after(2, rpe: 9)), top[0]);
    expect(startSet(top, 0, const [], lighter: true), top[0]);
    expect(startSet(top, 0, const [], push: false), top[0]);
    expect(setReply((reps: 20, kg: 40.0), more: true, push: false), isNull);
    expect(setReply((reps: 4, kg: 40.0), more: true, push: false)!.next, (reps: 8, kg: 35.0), reason: 'less weight is always allowed');
  });

  test('the next session opens at the corrected weight, not at the one that was too heavy or too light', () {
    const heavy = [(reps: 4, kg: 42.5), (reps: 8, kg: 37.5)], light = [(reps: 16, kg: 40.0), (reps: 10, kg: 42.5)];
    for (final a in [const <Advice>[], after(2, rpe: 9)]) {
      expect(startSet(heavy, 0, a), (reps: 8, kg: 37.5));
      expect(startSet(heavy, 1, a), (reps: 8, kg: 37.5));
      expect(liftHint(heavy, a), allOf(contains('37.5 kg'), isNot(contains('42.5'))));
      expect(startSet(light, 0, a), (reps: 10, kg: 42.5));
    }
    expect(startSet(const [(reps: 5, kg: 40.0), (reps: 8, kg: 40.0)], 0, const []), (reps: 5, kg: 40.0));
  });

  test('some soreness once holds nothing back; pain that stopped a session, or soreness that repeats, does', () {
    SessionLog at(int ago, Pain p) => (day: today.subtract(Duration(days: ago)), rpe: null, pain: p);
    expect(painLately([at(0, Pain.mild), at(2, Pain.none), at(4, Pain.none)], today), isFalse);
    expect(painLately([at(1, Pain.mild), at(3, Pain.mild), at(5, Pain.none)], today), isTrue);
    expect(painLately([at(9, Pain.mild), at(11, Pain.mild)], today), isFalse);
    expect(painLately([at(1, Pain.none), at(3, Pain.none), at(4, Pain.none), at(6, Pain.stopped)], today), isTrue);
    expect(painLately([at(8, Pain.stopped)], today), isFalse);
  });

  test('a set far off gets an answer at once; a good one, or the last one, does not', () {
    expect(setReply((reps: 4, kg: 40.0), more: true)!.text, contains('35 kg'));
    expect(setReply((reps: 16, kg: 40.0), more: true)!.next, (reps: 10, kg: 42.5));
    expect(setReply((reps: 3, kg: null), more: true)!.text, contains('easier version'));
    expect(setReply((reps: 22, kg: null), more: true)!.next, isNull);
    for (final r in [6, 8, 12, 14]) {
      expect(setReply((reps: r, kg: 40.0), more: true), isNull);
    }
    expect(setReply((reps: 4, kg: 40.0), more: false), isNull);
  });

  test('after a session: pain first, then a hold, effort, a best, and always what comes next', () {
    expect(sessionWords(rpe: 10, pain: Pain.stopped, best: 'Squat, 40 kg × 8', next: 'Next: Strength on Friday.'), allOf(contains('pain'), isNot(contains('best')), isNot(contains('Next'))));
    expect(sessionWords(rpe: 3, best: 'Squat, 40 kg × 8', light: true), isNot(anyOf(contains('best'), contains('easy.'), contains('reps left'))));
    expect(sessionWords(rpe: 9, best: 'Squat, 40 kg × 8'), contains('same weights'));
    // After a run: never a word about weights, reps or saved numbers, and easy is praised, not pushed.
    for (final rpe in [null, 3, 6, 9]) {
      for (var day = 0; day < 3; day++) {
        expect(sessionWords(rpe: rpe, run: true, day: day), isNot(anyOf(contains('weight'), contains('reps'), contains('numbers'))));
      }
    }
    expect(sessionWords(rpe: 5, run: true, cut: true), contains('stopped early'));
    expect(sessionAdvice([(day: DateTime(2027, 1, 1), rpe: 9, pain: null)], DateTime(2027, 1, 3), run: true).single.text, contains('slowly'));
    expect(sessionWords(best: 'Squat, 40 kg × 8', next: 'Next: Strength on Friday.'), 'A new best today: Squat, 40 kg × 8. Next: Strength on Friday.');
    expect(sessionWords(rpe: 3), contains('1 to 3 reps left'));
    expect(sessionWords(rpe: 3, lighter: true), isNot(contains('1 to 3')));
    expect({for (var d = 0; d < 3; d++) sessionWords(day: d)}, hasLength(3), reason: 'also when the questions were skipped, and never the same words twice in a row');
  });

  test('a weigh-in is answered with the trend, never with the number of the morning', () {
    List<({DateTime day, double kg})> scale(int n, double perWeek) => [for (var i = 0; i < n; i++) (day: today.subtract(Duration(days: 4 * i)), kg: 80 - perWeek * 4 * i / 7)];
    expect(weighInReply('cut', scale(1, 0)), contains('2 or 3 mornings'));
    expect(weighInReply('cut', scale(3, 0)), contains('3 so far'));
    expect(weighInReply('cut', scale(8, -0.6)), contains('on track'));
    expect(weighInReply('cut', scale(8, 0)), contains('slower than planned'));
    expect(weighInReply('gain', scale(8, -0.6)), contains('doctor'));
    expect(weighInReply('cut', scale(8, 0), plain: true), 'Saved.');
    expect(weighInReply('maintain', scale(8, 1)), 'Saved.');
  });

  test('the weigh-in is asked for in the morning, by those who need it, and never of someone who does not log one', () {
    DateTime ago(int n) => today.subtract(Duration(days: n)); // a Monday
    bool due(List<DateTime> w, {String goal = 'cut', int hour = 7, int since = 60}) => weighInDue(weightGoal: goal, weighed: w, since: ago(since), now: today.add(Duration(hours: hour)));
    expect(due([ago(3)]), isTrue);
    expect(due([ago(1)]), isFalse);
    expect(due([ago(3)], hour: 13), isFalse);
    expect(due([ago(3)], goal: 'maintain'), isFalse);
    expect(due(const []), isFalse);
    expect(due(const [], since: 5), isTrue);
  });

  test('a logged meal names the protein so far', () {
    expect(proteinSoFar(62, 110), ' 62 g protein so far, about 37 g to go.');
    expect(proteinSoFar(105, 110), contains('enough protein'));
    expect(proteinSoFar(null, 110), '');
  });
}
