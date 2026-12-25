// When a day counts as complete for the levels in Progress. Everything comes from what is already logged (sessions,
// water, habit ticks), so nothing can be earned twice by ticking and unticking.
//
// Rest days count: the "train" task is done on a planned rest day (see _habitList), so resting as planned
// never costs anything, and nothing rewards training more than the plan asks or eating less.

/// Train or rest as planned, and drink the water target.
const defaultDailyTasks = {'train', 'water'};

/// Whether every chosen task was done on [day]. Unknown task ids (an older app's habit) are ignored; an empty
/// choice never counts as complete.
bool dayComplete(Map<String, bool Function(DateTime)> tasks, Set<String> chosen, DateTime day) {
  final known = chosen.where(tasks.containsKey).toList();
  return known.isNotEmpty && known.every((id) => tasks[id]!(day));
}
