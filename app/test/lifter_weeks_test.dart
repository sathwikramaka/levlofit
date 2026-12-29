import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/progression.dart';
import 'package:levlo/session.dart' show SetLog;

/// Someone who does what the session screen says, over weeks, with a body that answers: their strength (one-rep max) rises with
/// training and falls away from it. Every set stops with 2 reps left (Epley). The test reads what the weights do.
/// [strength] is an invented body, not data: it checks the rules, never how fast a real person gets stronger.
class _Lifter {
  _Lifter(this.max, {this.gain = 0.01});
  double max;
  final double gain;
  final log = <SessionLog>[];
  final weights = <double>[];
  List<SetLog> last = [];
  DateTime? lastDay;

  void train(DateTime day, {int rpe = 7, Pain pain = Pain.none, double first = 30}) {
    final away = lastDay == null ? null : day.difference(lastDay!).inDays;
    final advice = sessionAdvice(log.reversed.toList(), day), push = !painLately(log, day);
    final sets = <SetLog>[];
    for (var i = 0; i < 3; i++) {
      final start = startSet(last, i, advice, away: away, push: push), kg = start?.kg ?? first;
      sets.add((reps: (30 * (max / kg - 1) - 2 - i * 0.7).floor().clamp(0, 12), kg: kg));
    }
    last = sets;
    lastDay = day;
    weights.add(sets.first.kg!);
    log.add((day: day, rpe: rpe, pain: pain));
    max *= 1 + gain / 2;
  }
}

final _start = DateTime(2026, 1, 5);
DateTime _day(int n) => DateTime(_start.year, _start.month, _start.day + n);

void main() {
  test('a beginner over 12 weeks: the weight climbs in small steps, only after every set reached the top', () {
    final p = _Lifter(50);
    for (var w = 0; w < 12; w++) {
      p.train(_day(w * 7));
      p.train(_day(w * 7 + 3));
    }
    expect(p.weights.last, greaterThan(p.weights.first));
    for (var i = 1; i < p.weights.length; i++) {
      expect(p.weights[i] - p.weights[i - 1], inInclusiveRange(0, 2.5), reason: 'session $i');
    }
    expect(p.last.every((s) => s.reps >= 6), isTrue, reason: 'never a weight they cannot lift: ${p.last}');
  });

  test('strength that stands still: the weight waits, it does not keep climbing', () {
    final p = _Lifter(50, gain: 0);
    for (var i = 0; i < 24; i++) {
      p.train(_day(i * 3));
    }
    expect(p.weights.toSet().length, lessThanOrEqualTo(3), reason: '${p.weights}');
    expect(p.weights.sublist(12).toSet().length, 1, reason: '${p.weights}');
  });

  test('five weeks away: 30% lighter, then back up step by step and at the old weight again in time', () {
    final p = _Lifter(60);
    for (var i = 0; i < 10; i++) {
      p.train(_day(i * 3));
    }
    final before = p.weights.last;
    p.max *= 0.9;
    p.train(_day(27 + 35));
    expect(p.weights.last, lessThanOrEqualTo(before * 0.7));
    var sessions = 0;
    while (p.weights.last < before && sessions < 30) {
      p.train(_day(62 + ++sessions * 3));
    }
    expect(sessions, inInclusiveRange(3, 24), reason: '${p.weights}');
  });

  test('pain that stopped a session: nothing goes up for a week, then it goes on', () {
    final p = _Lifter(70);
    p.train(_day(0));
    p.train(_day(3), pain: Pain.stopped);
    final at = p.weights.last;
    p.train(_day(6));
    p.train(_day(9));
    expect(p.weights.sublist(2), everyElement(lessThanOrEqualTo(at)));
    for (var i = 0; i < 4; i++) {
      p.train(_day(12 + i * 3));
    }
    expect(p.weights.last, greaterThan(at));
  });
}
