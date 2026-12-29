import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/progression.dart';
import 'package:levlo/session.dart' show SetLog;

// Session-to-session coaching rules (progression.dart). These test the software behaviour of Levlofit's rules; they
// say nothing about whether the thresholds are right for a given person (that needs qualified review).

final today = DateTime(2026, 10, 13); // a Tuesday
SessionLog s(int daysAgo, {int? rpe, Pain? pain}) => (day: today.subtract(Duration(days: daysAgo)), rpe: rpe, pain: pain);
Set<AdviceKind> kinds(List<Advice> a) => {for (final x in a) x.kind};

void main() {
  test('what was left in the last set moves the weight, unless something holds it back', () {
    const sets = [(reps: 10, kg: 40.0), (reps: 9, kg: 40.0)], body = [(reps: 9, kg: null), (reps: 9, kg: null)];
    expect(startSet(sets, 0, const [], left: 4), (reps: 8, kg: 42.5));
    expect(liftHint(sets, const [], left: 4), contains('take 42.5 kg today'));
    expect(liftHint(body, const [], left: 4), contains('2 or 3 more in each set'));
    expect(liftHint(sets, const [], left: 0), contains('Keep 40 kg'));
    expect(startSet(sets, 0, const [], left: 0), sets[0]);
    expect(liftHint(sets, const [], left: 2), contains('Same weight today'));
    // Pain, a hard session, a lighter day and a doctor's hold still win.
    final pain = sessionAdvice([(day: DateTime(2026, 12, 27), rpe: 6, pain: Pain.stopped)], DateTime(2026, 12, 29)), hard = sessionAdvice([(day: DateTime(2026, 12, 27), rpe: 9, pain: null)], DateTime(2026, 12, 29));
    for (final a in [pain, hard]) {
      expect(startSet(sets, 0, a, left: 4), sets[0]);
      expect(liftHint(sets, a, left: 4), isNot(contains('42.5')));
    }
    expect(startSet(sets, 0, const [], left: 4, lighter: true), sets[0]);
    expect(startSet(sets, 0, const [], left: 4, push: false), sets[0]);
  });

  group('pain answers stored in notes', () {
    test('round trip, and anything else reads as no answer', () {
      for (final p in Pain.values) {
        expect(painFromNotes(painNote(p)), p);
      }
      expect(painFromNotes(null), isNull);
      expect(painFromNotes('felt great'), isNull);
      expect(painFromNotes('pain: severe'), isNull);
    });
  });

  group('session advice', () {
    test('no history, or only today, gives no advice', () {
      expect(sessionAdvice(const [], today), isEmpty);
      expect(sessionAdvice([s(0, rpe: 10, pain: Pain.stopped)], today), isEmpty);
    });

    test('a normal recent session gives no advice', () {
      expect(sessionAdvice([s(2, rpe: 7, pain: Pain.none)], today), isEmpty);
    });

    test('pain that stopped the last session comes first and names a professional', () {
      final a = sessionAdvice([s(2, rpe: 6, pain: Pain.stopped)], today);
      expect(a.first.kind, AdviceKind.pain);
      expect(a.first.text, contains('physiotherapist or doctor'));
      expect(kinds(sessionAdvice([s(2, pain: Pain.mild)], today)), isNot(contains(AdviceKind.pain)));
    });

    test('a break longer than 14 days means a lighter start; exactly 14 days does not', () {
      expect(kinds(sessionAdvice([s(15)], today)), {AdviceKind.returning});
      expect(sessionAdvice([s(15)], today).single.text, contains('15 days ago'));
      expect(kinds(sessionAdvice([s(14)], today)), isEmpty);
    });

    test('a very hard last session (9 or 10) means holding the weights; 8 does not', () {
      expect(kinds(sessionAdvice([s(2, rpe: 9)], today)), {AdviceKind.hardLast});
      expect(kinds(sessionAdvice([s(2, rpe: 8)], today)), isEmpty);
      expect(kinds(sessionAdvice([s(20, rpe: 10)], today)), {AdviceKind.returning}, reason: 'a long break wins over effort');
    });

    test('after a very hard session a bodyweight move holds too, instead of moving to a harder version', () {
      final advice = sessionAdvice([s(2, rpe: 9)], today);
      expect(liftHint(const [(reps: 12, kg: null), (reps: 12, kg: null)], advice), 'Last time: bodyweight, and the session felt very hard. Keep bodyweight today.');
      expect(liftHint(const [(reps: 12, kg: null), (reps: 12, kg: null)], const []), contains('harder version'));
    });
  });

  group('lift hints', () {
    const top = [(reps: 12, kg: 20.0), (reps: 12, kg: 20.0)];
    const mid = [(reps: 10, kg: 20.0), (reps: 9, kg: 20.0)];

    test('without notes the usual double-progression step is unchanged', () {
      expect(liftHint(top, const []), contains('add the smallest weight step'));
      expect(liftHint(mid, const []), contains('Same weight today'));
      expect(liftHint(const [], const []), startsWith('First time'));
    });

    test('a very hard last session turns "add weight" into "keep 20 kg"', () {
      final hard = sessionAdvice([s(2, rpe: 9)], today);
      expect(liftHint(top, hard), 'Last time: 20 kg, and the session felt very hard. Keep 20 kg today.');
      expect(liftHint(mid, hard), contains('Same weight today'), reason: 'a hold step stays a hold step');
    });

    test('a lighter day never adds weight and always asks for 3 or more reps left', () {
      for (final last in [top, mid, const <SetLog>[]]) {
        final hint = liftHint(last, const [], lighter: true);
        expect(hint, contains('3 or more reps'));
        expect(hint, isNot(anyOf(contains('add the smallest weight step'), contains('beat at least'), contains('1 to 3 reps'))));
      }
    });

    test('pain or a long break never suggests adding weight', () {
      for (final a in [sessionAdvice([s(2, pain: Pain.stopped)], today), sessionAdvice([s(30)], today)]) {
        final hint = liftHint(top, a);
        expect(hint, isNot(contains('add the smallest weight step')));
        expect(hint, contains('20 kg'));
      }
      expect(liftHint(const [(reps: 12, kg: null)], sessionAdvice([s(30)], today)), contains('bodyweight'));
    });

    test('a longer break restarts lighter: about 10%, then 30%, then half; a lift that sat out the break too', () {
      const last = [(reps: 12, kg: 60.0), (reps: 12, kg: 60.0)];
      expect([14, 15, 28, 29, 182, 183, 400].map((d) => startSet(last, 0, const [], away: d)!.kg), [62.5, 52.5, 52.5, 40, 40, 30, 30]);
      expect(liftHint(last, const [], away: 60), allOf(contains('at 40 kg'), isNot(contains('smallest weight step'))));
      expect(comeback(8, 60), 5);
      expect(comeback(1, 400), 1);
      expect(kinds(sessionAdvice([s(200)], today)), {AdviceKind.returning});
    });
  });
}
