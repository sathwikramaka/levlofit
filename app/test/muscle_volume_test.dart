// Muscle building and Aesthetic physique: two accessory moves on each session from Level 2
// (docs/content/MUSCLE_VOLUME_PROPOSAL.md, owner-approved 2026-12-03).
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/exercise_guide.dart';
import 'package:levlo/session.dart';

List<String> _week(Tier tier, int level, int sessions, String? goal) => [for (var i = 0; i < sessions; i++) ...sessionIds('strength', tier, level, i, goal: goal)];

/// Hard sets a week for one move: every time it appears in the week's sessions, its sets at [level].
int _sets(List<String> week, String id, int level) => week.where((x) => x == id).length * setsFor(id, level);

void main() {
  const growth = ['bodybuilding']; // Aesthetic physique has its own two moves since 2026-12-28, see its group below

  group('the weekly sets', () {
    test('four sessions at Level 2 (gym): chest and shoulders 12, biceps and triceps 6 direct sets, from 6, 6 and none', () {
      for (final goal in growth) {
        final w = _week(Tier.gym, 2, 4, goal);
        expect(_sets(w, 'EIeI8Vf', 2) + _sets(w, 'ns0SIbU', 2), 12, reason: '$goal chest: bench press and incline press');
        expect(_sets(w, 'znQUdHY', 2) + _sets(w, 'DsgkuIt', 2), 12, reason: '$goal shoulders: press and lateral raise');
        expect(_sets(w, 'NbVPDMW', 2), 6, reason: '$goal biceps');
        expect(_sets(w, 'kont8Ut', 2), 6, reason: '$goal triceps');
        final before = _week(Tier.gym, 2, 4, 'strength');
        expect(_sets(before, 'EIeI8Vf', 2) + _sets(before, 'znQUdHY', 2), 12, reason: 'the old plan: 6 and 6');
        expect(before.where((id) => const {'NbVPDMW', 'kont8Ut', 'x6KpKpq'}.contains(id)), isEmpty, reason: 'and no direct arm work');
      }
    });

    test('three sessions (A, B, A) and five sessions (A, B, A, B, A) at Level 2, the same on the home tier', () {
      for (final tier in [Tier.gym, Tier.home]) {
        final three = _week(tier, 2, 3, 'bodybuilding'), five = _week(tier, 2, 5, 'bodybuilding');
        expect(_sets(three, 'ns0SIbU', 2), 6, reason: 'A twice');
        expect(_sets(three, 'DsgkuIt', 2), 3, reason: 'B once');
        expect(_sets(five, 'ns0SIbU', 2), 9, reason: 'A three times');
        expect(_sets(five, tier == Tier.gym ? 'kont8Ut' : 'rR0LJzx', 2), tier == Tier.gym ? 6 : 15, reason: 'B twice; at home the hamstrings train in A and in B');
      }
    });

    test('the no-kit tier gets one bodyweight triceps move on each session', () {
      for (final goal in growth) {
        expect(sessionIds('strength', Tier.none, 2, 0, goal: goal).last, 'x6KpKpq');
        expect(sessionIds('strength', Tier.none, 2, 1, goal: goal).last, 'X6C6i5Y');
        expect(sessionIds('strength', Tier.none, 2, 0, goal: goal).length, 6);
      }
    });

    test('gym and home sessions end with two accessories, A then B, and a third from Level 3', () {
      for (final tier in [Tier.gym, Tier.home]) {
        final b = ['DsgkuIt', tier == Tier.gym ? 'kont8Ut' : 'rR0LJzx'];
        expect(sessionIds('strength', tier, 2, 0, goal: 'bodybuilding').sublist(5), ['ns0SIbU', 'NbVPDMW']);
        expect(sessionIds('strength', tier, 2, 1, goal: 'bodybuilding').sublist(5), b);
        expect(sessionIds('strength', tier, 3, 0, goal: 'bodybuilding').sublist(5), ['ns0SIbU', 'NbVPDMW', 'DsgkuIt']);
        expect(sessionIds('strength', tier, 3, 1, goal: 'bodybuilding').sublist(5), [...b, 'NbVPDMW']);
      }
    });

    test('no session of any style, level or kit has a move twice', () {
      for (final goal in ['general', 'strength', 'bodybuilding', 'aesthetic', 'calisthenics', 'powerlifting', 'kettlebell']) {
        for (final tier in Tier.values) {
          for (var i = 0; i < 24; i++) {
            for (final kit in <Set<Kit>?>[null, {}, for (final k in Kit.values) {k}]) {
              final ids = sessionIds('strength', tier, i ~/ 4, i % 4, goal: goal, kit: kit);
              expect(ids.toSet().length, ids.length, reason: '$goal ${tier.name} Level ${i ~/ 4} $kit: $ids');
            }
          }
        }
      }
    });
  });

  group('Aesthetic physique', () {
    test('four sessions at Level 2 (gym): shoulders, back and upper chest first, no arm moves, and no muscle over the 10 to 15 sets of its level', () {
      final w = _week(Tier.gym, 2, 4, 'aesthetic');
      expect(_sets(w, 'DsgkuIt', 2) + _sets(w, 'znQUdHY', 2) / 2, 15, reason: 'side shoulders: every set of the raise, half of the press');
      expect(_sets(w, 'RVwzP10', 2), 12, reason: 'lats');
      expect(_sets(w, 'EIeI8Vf', 2) + _sets(w, 'ns0SIbU', 2), 12, reason: 'chest');
      expect(w.where(const {'NbVPDMW', 'kont8Ut'}.contains), isEmpty);
    });

    test('at the base it is the same full-body session, and at 45 minutes the main lifts stay', () {
      for (final (tier, i) in [for (final x in Tier.values) ...[(x, 0), (x, 1)]]) {
        final base = sessionIds('strength', tier, 1, i);
        expect(sessionIds('strength', tier, 1, i, goal: 'aesthetic'), base);
        final ids = sessionIds('strength', tier, 2, i, goal: 'aesthetic');
        expect(ids.toSet().length, ids.length, reason: '$ids');
        expect(fitToTime(ids, 2, 30).ids, containsAll(fitToTime(base, 2, 30).ids), reason: 'the extras go first');
      }
    });
  });

  group('who gets them', () {
    test('Levels 0 and 1, and every other goal, keep the sessions as they were', () {
      for (final tier in Tier.values) {
        for (var i = 0; i < 2; i++) {
          final base = sessionIds('strength', tier, 2, i);
          expect(base.length, 5);
          for (final level in [0, 1]) {
            for (final goal in growth) {
              expect(sessionIds('strength', tier, level, i, goal: goal), base, reason: '$goal at Level $level is still the foundation session');
            }
          }
          for (final goal in ['strength', 'general', null]) {
            for (final level in [0, 1, 2, if (tier != Tier.none) ...[3, 5]]) {
              expect(sessionIds('strength', tier, level, i, goal: goal), base, reason: '$goal at Level $level');
            }
          }
        }
      }
    });

    test('other session kinds do not change for the growth goals', () {
      for (final kind in ['skill', 'endurance', 'hybrid', 'mobility']) {
        expect(sessionIds(kind, Tier.home, 3, 0, goal: 'bodybuilding'), sessionIds(kind, Tier.home, 3, 0));
      }
    });
  });

  group('time', () {
    // Gym session A at Level 2 with the extras: squat, bench, row, RDL, dead bug, incline press, curl.
    final ids = sessionIds('strength', Tier.gym, 2, 0, goal: 'bodybuilding');
    const mains = {'qXTaZnJ', 'EIeI8Vf', 'fUBheHs', 'wQ2c4XD'};

    test('a 45-minute setting loses the core move and keeps what makes it muscle building; 60 minutes keeps all seven', () {
      final at45 = fitToTime(ids, 2, 45);
      expect(at45.leftOut, ['iny3m5y'], reason: 'the incline press and the curl stay, or it would be the general session');
      expect(fitToTime(ids, 2, 60).leftOut, isEmpty);
      expect(fitToTime(ids, 2, 90).leftOut, isEmpty);
    });

    test('a short setting drops the extras and the core move before any main lift, and keeps the lifts', () {
      for (final minutes in [20, 30, 35]) {
        final fit = fitToTime(ids, 2, minutes);
        expect(fit.leftOut.where(mains.contains), isEmpty, reason: 'no main lift is left out at $minutes minutes');
        expect(fit.ids.where(mains.contains).length, 4, reason: 'all four main lifts stay at $minutes minutes');
        expect(fit.leftOut, containsAll(['iny3m5y', 'NbVPDMW']), reason: 'the core first, then the last-listed accessory');
      }
      expect(fitToTime(ids, 2, 30).leftOut, containsAll(['NbVPDMW', 'ns0SIbU']), reason: 'both extras are gone by 30 minutes');
    });

    test('the longer session is longer by about two moves of three sets', () {
      final plain = estimateMinutes(sessionIds('strength', Tier.gym, 2, 0), 2)!;
      final more = estimateMinutes(ids, 2)!;
      expect(more - plain, inInclusiveRange(10, 14), reason: 'about 6 to 7 minutes a move, as the proposal said (about 12)');
    });
  });

  group('kit and injuries', () {
    test('without a bench the incline press becomes the incline push-up, like the bench press becomes the push-up', () {
      final fit = sessionIds('strength', Tier.home, 2, 0, goal: 'bodybuilding', kit: <Kit>{});
      expect(fit.contains('ns0SIbU'), isFalse);
      expect(fit.contains('B1EVP9F'), isTrue);
      expect(fit.contains('SpYC0Kp'), isFalse);
      expect(fit.contains('I4hDWkc'), isTrue);
    });

    test('every new move has an injury entry: wrists, shoulders, and no "safe" claim for the elbow', () {
      for (final id in ['ns0SIbU', 'NbVPDMW', 'DsgkuIt', 'kont8Ut', 'x6KpKpq', 'X6C6i5Y']) {
        expect(moveLoads.containsKey(id), isTrue, reason: id);
      }
      final none = sessionIds('strength', Tier.none, 2, 0, goal: 'bodybuilding');
      expect(checkInjury(none, 'sore wrists').setAside, ['I4hDWkc', 'x6KpKpq']);
      final noneB = sessionIds('strength', Tier.none, 2, 1, goal: 'bodybuilding');
      expect(checkInjury(noneB, 'shoulder pain').setAside, contains('X6C6i5Y'));
      final gym = sessionIds('strength', Tier.gym, 2, 1, goal: 'bodybuilding');
      final shoulder = checkInjury(gym, 'rotator cuff');
      expect(shoulder.setAside, contains('znQUdHY'));
      expect(shoulder.care.keys, contains('DsgkuIt'), reason: 'the lateral raise stays with a care note');
      // A note naming only the elbow reads no area the check covers: it says so, and sets nothing aside.
      final elbow = checkInjury(gym, 'tennis elbow');
      expect(elbow.setAside, isEmpty);
      expect(injuryNotice(elbow).first, contains('does not name a body part'));
    });
  });

  test('every new move has a guide entry, technique cues and a rating, and shows under its muscle', () {
    for (final id in ['ns0SIbU', 'NbVPDMW', 'DsgkuIt', 'kont8Ut', 'x6KpKpq', 'X6C6i5Y']) {
      expect(moveGuide[id], isNotNull, reason: id);
      expect(moveCues[id], isNotEmpty, reason: id);
      expect(difficultyOf(id), isNotEmpty);
    }
    expect(movesForMuscle('Biceps').map((e) => e.$1), contains('NbVPDMW'));
    expect(movesForMuscle('Triceps').map((e) => e.$1), containsAll(['kont8Ut', 'x6KpKpq', 'X6C6i5Y']));
    expect(movesForMuscle('Chest').map((e) => e.$1), contains('ns0SIbU'));
  });
}
