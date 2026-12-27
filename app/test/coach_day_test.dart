import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/checkin.dart';
import 'package:levlo/coach_day.dart';

// One next step for food, sleep and walking: it fits the hour, never scolds, and asks nothing more of someone a doctor holds back.
void main() {
  const meals = {'Breakfast': 'poha and curd', 'Lunch': 'rotis, dal and salad', 'Evening snack': 'roasted chana', 'Dinner': 'rice and paneer'};
  DateTime at(int h) => DateTime(2026, 12, 23, h);

  test('the next meal by the hour, without a word about one that was not logged', () {
    expect(eatAdvice(meals, {}, at(8)), 'Breakfast next: poha and curd.');
    expect(eatAdvice(meals, {'breakfast'}, at(9)), startsWith('Lunch next'));
    expect(eatAdvice(meals, {}, at(17)), 'Evening snack next: roasted chana.');
    expect(eatAdvice(meals, {'snack'}, at(18), trained: true), 'You trained, so eat well. Dinner next: rice and paneer.');
    expect(eatAdvice(meals, {'dinner'}, at(20)), 'Your planned meals are done for today.');
    expect(eatAdvice(meals, {}, at(23)), isNull);
    expect(eatAdvice(const {}, {}, at(12)), isNull, reason: 'nothing is named that was never planned');
    expect(eatAdvice(const {'Dinner': 'rice and paneer'}, {}, at(12)), startsWith('Dinner later'), reason: 'lunch at the mess comes first');
    expect(eatAdvice(const {'Evening snack': 'chana', 'Dinner': 'rice'}, {}, at(10)), startsWith('Evening snack later'), reason: 'breakfast and lunch at the mess come first');
    expect(eatAdvice(const {'Evening snack': 'chana', 'Dinner': 'rice'}, {'breakfast', 'lunch'}, at(14)), startsWith('Evening snack next'));
  });

  test('Recover fits the hour; a hold gets rest and no stretching', () {
    expect(recoverAdvice(at(9)), contains('stretch'));
    expect(recoverAdvice(at(21), trainsTomorrow: true), startsWith('You train tomorrow'));
    for (final h in [8, 14, 21]) {
      expect(recoverAdvice(at(h), light: true), allOf(contains('7 hours'), isNot(contains('stretch'))));
    }
  });

  test('walking grows by small steps', () {
    expect(stepAdvice(null, 8000), isNull);
    expect(stepAdvice(3100, 8000), contains('about 4000 a day'));
    expect(stepAdvice(7400, 8000), contains('close'));
    expect(stepAdvice(8200, 8000), contains('enough'));
  });

  test('a poor night, low energy or sore muscles are answered with advice, also without a workout', () {
    const next = (name: 'Strength', when: 'on Friday', days: 2);
    expect(checkInReply({'sleep': 2, 'energy': 4}, next: next), allOf(contains('30 minutes earlier'), contains('nap'), contains('Next is Strength on Friday')));
    expect(checkInReply({'sleep': 2}, nap: false), allOf(contains('Go to bed 30 minutes earlier'), isNot(contains('nap'))), reason: 'too late in the day');
    expect(checkInReply({'sleep': 2}, open: true, next: next), allOf(contains('still there today'), isNot(contains('Friday'))), reason: 'today is not done yet');
    expect(checkInReply({'sleep': 1}, open: true, next: next), allOf(contains('If you still train today'), isNot(contains('omorrow'))));
    expect(checkInReply({'workout': 'skipped'}, open: true, next: next), contains('nothing is added'));
    expect(checkInReply({'sleep': 1}, open: true, light: true), isNot(contains('reps')));
    expect(checkInReply({'sleep': 1}, next: next), allOf(contains('early one'), contains('lighter')));
    expect(checkInReply({'energy': 2, 'sleep': 4}), contains('early night'));
    expect(checkInReply({'workout': 'done', 'soreness': 2}, next: next), allOf(startsWith('You trained today'), contains('walk a little')));
    expect(checkInReply({'sleep': 2}, light: true), isNot(contains('30 minutes')));
  });
}
