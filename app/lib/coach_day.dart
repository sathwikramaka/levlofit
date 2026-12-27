// What the coach says on Today about food, sleep and walking: one next step that fits the hour and what they logged,
// instead of the same sentence every day (owner request 2026-12-26). Pure, so it can be tested. Never weight, calories or
// a reproach, and nothing here is sent anywhere.

const _mealUntil = {'Breakfast': 11, 'Lunch': 16, 'Evening snack': 19, 'Dinner': 23}; // the hour a meal is no longer "next"
const _diaryKey = {'Breakfast': 'breakfast', 'Lunch': 'lunch', 'Evening snack': 'snack', 'Dinner': 'dinner'}; // food_log.meal

/// The next planned meal not eaten yet, by the hour; null when no meal can be named. [meals]: today's, as Food last showed
/// them, without mess meals. [eaten]: today's meals in the diary. A meal that has passed unlogged is never brought up. With a
/// mess meal still to come first, the planned one is "later", not "next" (a morning said "Evening snack next").
/// [preUntil]: the hour today's session starts, when the plan has a "Before training" meal; it comes first from two hours before.
String? eatAdvice(Map<String, String> meals, Set<String> eaten, DateTime now, {bool trained = false, int? preUntil}) {
  if (meals.isEmpty) return null;
  if (meals['Before training'] case final foods? when preUntil != null && !trained && !eaten.contains('snack') && now.hour < preUntil && now.hour >= preUntil - 2) return 'Before training next: $foods.';
  var word = 'next';
  for (final MapEntry(key: name, value: until) in _mealUntil.entries) {
    final foods = meals[name];
    if (now.hour >= until || eaten.contains(_diaryKey[name])) continue;
    if (foods == null) {
      word = 'later';
      continue;
    }
    return '${trained ? 'You trained, so eat well. ' : ''}$name $word: $foods.';
  }
  return eaten.contains('dinner') ? 'Your planned meals are done for today.' : null;
}

/// The Recover step before anything is ticked or told. Poor sleep and sore muscles are answered by checkInReply, and only there.
/// [light]: a doctor's hold, a pregnancy or recent pain, where no stretching is asked for.
String recoverAdvice(DateTime now, {bool light = false, bool trainsTomorrow = false}) {
  if (now.hour >= 18) return trainsTomorrow ? 'You train tomorrow: be in bed in time for 7 hours.' : 'Be in bed in time for 7 hours.';
  return light ? 'Sleep 7 hours, and rest when you need it' : 'Sleep 7 hours or stretch';
}

/// The next step for walking from the daily average, or null without one. Small on purpose: about 1,000 steps more, never the
/// whole goal at once. Ten minutes of walking is about 1,000 steps (about 100 a minute).
String? stepAdvice(int? average, int goal) {
  if (average == null) return null;
  if (average >= goal) return 'You walk enough for your goal. Keep it there.';
  final next = ((average + 1000) / 500).round() * 500;
  return next >= goal ? 'You are close. One 10-minute walk after a meal gets you there.' : 'Next step: about $next a day. One 10-minute walk after a meal is about 1,000 steps.';
}
