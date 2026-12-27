import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/exercise_guide.dart';
import 'package:levlo/progression.dart';
import 'package:levlo/session.dart';

// Calisthenics, kettlebell and powerlifting train their own sessions, and moves aim for the reps the plan says.
const sports = ['calisthenics', 'kettlebell', 'powerlifting'];
List<SetLog> sets(int n, int reps, double? kg) => [for (var i = 0; i < n; i++) (reps: reps, kg: kg)];
Map<String, dynamic> goal(String id, int level, {String status = 'active', String kind = 'strength'}) => {'goal': id, 'startLevel': level, 'status': status, 'kind': kind};

void main() {
  group('sessions', () {
    test('every list holds five known moves or fewer, none twice, each with a guide, cues and an injury row', () {
      for (final s in sports) {
        for (var level = 0; level <= 5; level++) {
          for (var i = 0; i < 6; i++) {
            final ids = sessionIds('strength', Tier.gym, level, i, goal: s);
            expect(ids.length, inInclusiveRange(4, 5), reason: '$s L$level #$i');
            expect(ids.toSet().length, ids.length, reason: '$s L$level #$i');
            for (final id in ids) {
              expect(moveGuide, contains(id), reason: id);
              expect(moveCues, contains(id), reason: id);
              expect(moveLoads, contains(id), reason: id);
            }
          }
        }
      }
    });

    test('each week trains push, pull and legs in every sport', () {
      const push = {'Chest', 'Shoulders', 'Arms'}, legs = {'Thighs', 'Hips and glutes'};
      for (final s in sports) {
        for (var level = 0; level <= 5; level++) {
          final groups = {for (var i = 0; i < 3; i++) for (final id in sessionIds('strength', Tier.gym, level, i, goal: s)) moveGuide[id]!.group};
          expect(groups.intersection(push), isNotEmpty, reason: '$s L$level push');
          expect(groups.intersection(legs), isNotEmpty, reason: '$s L$level legs');
          expect(groups, contains('Back'), reason: '$s L$level pull');
        }
      }
    });

    test('no swing or clean before level 2, and no weighted or one-leg calisthenics before level 3', () {
      for (final level in [0, 1]) {
        for (var i = 0; i < 2; i++) {
          expect(sessionIds('strength', Tier.gym, level, i, goal: 'kettlebell').toSet().intersection({'UHJlbu3', 'LHWF7us'}), isEmpty);
        }
      }
      for (final level in [0, 1, 2]) {
        for (var i = 0; i < 2; i++) {
          for (final id in sessionIds('strength', Tier.gym, level, i, goal: 'calisthenics')) {
            expect(const {'HMzLjXx', 'A9qxk2F', 'nqs5HGV', 'UpWmA5E', 'K1vlode'}, isNot(contains(id)), reason: '$id L$level');
          }
        }
      }
    });

    test('without the kit the general session trains the same patterns; no bar is assumed at home', () {
      const none = <Kit>{};
      expect(sessionIds('strength', Tier.none, 3, 0, goal: 'kettlebell', kit: none), sessionIds('strength', Tier.none, 3, 0, goal: 'strength', kit: none));
      expect(sessionIds('strength', Tier.none, 3, 0, goal: 'powerlifting', kit: none), sessionIds('strength', Tier.none, 3, 0, goal: 'strength', kit: none));
      expect(sessionIds('strength', Tier.home, 3, 0, goal: 'powerlifting'), sessionIds('strength', Tier.home, 3, 0, goal: 'strength'));
      final bell = kitFor('custom', const ['Kettlebell'])!, rack = kitFor('custom', const ['Barbell', 'Bench'])!;
      expect(sessionIds('strength', tierFor('custom', const ['Kettlebell']), 2, 0, goal: 'kettlebell', kit: bell), contains('UHJlbu3'));
      final heavy = sessionIds('strength', tierFor('custom', const ['Barbell', 'Bench']), 2, 1, goal: 'powerlifting', kit: rack);
      expect(heavy, containsAll(['ila4NZS', 'bZGHsAZ']));
      expect(heavy, isNot(contains('RVwzP10')), reason: 'no pulldown machine at home');
      for (var level = 0; level <= 5; level++) {
        for (var i = 0; i < 2; i++) {
          final ids = sessionIds('strength', Tier.home, level, i, goal: 'calisthenics');
          expect(ids.toSet().intersection({'lBDjFxJ', 'HMzLjXx', 'uTBt1HV', 'I3tsCnC', '9WTm7dq', 'K1vlode'}), isEmpty, reason: 'L$level');
          expect(ids.toSet().length, ids.length);
        }
      }
    });

    test('a move that needs a barbell or a kettlebell is offered only where there is one', () {
      expect(canDoMove('zG0zs85', Tier.gym, null), isTrue);
      expect(canDoMove('zG0zs85', Tier.home, null), isFalse);
      expect(canDoMove('ZA8b5hc', Tier.home, null), isTrue);
      expect(canDoMove('ZA8b5hc', Tier.none, const {}), isFalse);
    });

    test('a harder version is a known move of the guide', () {
      for (final MapEntry(:key, :value) in harderMove.entries) {
        expect(moveGuide, contains(key));
        expect(moveGuide, contains(value));
      }
    });
  });

  group('reps', () {
    test('8 to 12 is the usual; the limits around it are the ones the app always used', () {
      expect((heavyAt(usualReps), lightAt(usualReps)), (5, 15));
      expect(heavyAt((lo: 3, hi: 6)), 1);
      expect(doseFor('qXTaZnJ', 3), '3 sets × 8–12 reps, 1–3 left in the tank');
    });

    test('heavy reps come with the level, and only on the lifts that carry them', () {
      expect(planReps([goal('strength', 2)])['qXTaZnJ'], isNull);
      final strong = planReps([goal('strength', 3)]);
      expect(strong['qXTaZnJ'], (lo: 3, hi: 6));
      expect(strong['fUBheHs'], isNull);
      expect(planReps([goal('powerlifting', 2)])['ila4NZS'], (lo: 3, hi: 6));
      expect(planReps([goal('powerlifting', 2)])['zG0zs85'], (lo: 5, hi: 8));
      expect(planReps([goal('calisthenics', 2)])['lBDjFxJ'], (lo: 3, hi: 8));
      for (final g in ['bodybuilding', 'aesthetic', 'kettlebell']) {
        expect(planReps([goal(g, 4)])['qXTaZnJ'], isNull, reason: g);
      }
      expect(planReps([goal('strength', 4, status: 'queued')])['qXTaZnJ'], isNull);
      expect(planReps([goal('running', 4, kind: 'endurance')])['qXTaZnJ'], isNull);
    });

    test('a hold, a pregnancy, recent pain, a lighter day or 65 and over: 8 to 12', () {
      expect(planReps([goal('strength', 5)], light: true).keys, ['UHJlbu3']);
    });

    const low = (lo: 3, hi: 6);
    test('coming from 8 to 12: the first heavy weight follows from what was lifted, rounded down', () {
      expect(liftHint(sets(3, 10, 100), const [], r: low), contains('go heavier: 110 kg'));
      expect(startSet(sets(3, 10, 100), 0, const [], r: low), (reps: 3, kg: 110.0));
    });

    test('inside the range: hold, then one step; a single at a weight was too heavy', () {
      expect(nextStep(sets(3, 5, 100), r: low), isNot(contains('add the smallest')));
      expect(nextStep(sets(3, 6, 100), r: low), contains('Every set hit 6: add the smallest weight step today, 102.5 kg, and aim for 3 or more'));
      expect(tooHeavy(sets(3, 3, 100), low), isFalse);
      expect(tooHeavy(sets(3, 1, 100), low), isTrue);
      expect(setReply((reps: 3, kg: 100.0), more: true, r: low)?.text ?? '', isNot(contains('heavy')));
    });

    test('a bodyweight move that tops out names its harder version', () {
      expect(liftHint(sets(3, 8, null), const [], r: (lo: 3, hi: 8), harder: 'Weighted pull-up'), contains('the weighted pull-up'));
    });

    test('the plan sheet and the sessions say the same reps', () {
      final engine = File('../supabase/functions/_shared/plan-engine.ts').readAsStringSync();
      for (final line in ["goals: ['powerlifting'], minLevel: 2", "'3 to 6 on the squat, bench press and deadlift, 5 to 8 on their variations, 8 to 12 on the rest'", "'8 to 12; swings 10 to 15'"]) {
        expect(engine, contains(line));
      }
    });
  });
}
