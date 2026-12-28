// The training week: which planned session falls on which weekday, plus the engine's 20-minute add-on blocks.
// Deterministic and pure, so the dashboard, reminders, calendar and tests all see the same week.
// It places what the plan engine (supabase/functions/_shared/plan-engine.ts) asked for and never invents or drops
// a session: goal sessions, the extra strength sessions that reach the WHO minimum of two strength days, and
// add-on blocks. When the requested load cannot fit the week with recovery between hard days, it says so.

typedef Json = Map<String, dynamic>;

/// Suggested training weekdays (1 = Monday) for each number of days a week: spread out, rest between hard days.
const weekPattern = {
  1: [3],
  2: [2, 5],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
  7: [1, 2, 3, 4, 5, 6, 7],
};

/// profiles.training_time, as the Protocol tab offers it (B6).
const trainingTimeOptions = [
  ('early_morning', 'Early morning'), ('morning', 'Morning'), ('midday', 'Midday'), ('evening', 'Evening'), ('night', 'Night'),
  ('varies', 'It varies (shifts)'),
];

/// The time of day the plan's sessions are for, or null when it varies or was never set.
String? trainingTimeLabel(Json plan) {
  final t = (plan['schedule'] as Map?)?['trainingTime'];
  if (t == null || t == 'varies') return null;
  return trainingTimeOptions.where((o) => o.$1 == t).firstOrNull?.$2;
}

/// The weekdays for [n] sessions (B6). Without chosen weekdays: [weekPattern]. With them: the [n] chosen days with the
/// fewest back-to-back pairs (earliest first on a tie), so sessions keep rest between them where the days allow. More
/// sessions than chosen days (an older plan): every chosen day, then the pattern's other days to fill.
List<int> trainingDaysFor(int n, List<int> preferred) {
  n = n.clamp(1, 7);
  final chosen = {...preferred.where((d) => d >= 1 && d <= 7)}.toList()..sort();
  if (chosen.isEmpty) return weekPattern[n]!;
  if (chosen.length <= n) {
    final fill = [for (var d = 1; d <= 7; d++) if (!chosen.contains(d)) d]
      ..sort((a, b) => (weekPattern[n]!.contains(b) ? 1 : 0) - (weekPattern[n]!.contains(a) ? 1 : 0));
    return ([...chosen, ...fill.take(n - chosen.length)])..sort();
  }
  int pairs(List<int> days) {
    final set = days.toSet();
    return days.where((d) => set.contains(d == 7 ? 1 : d + 1)).length; // Sunday then Monday counts too
  }
  List<int>? best;
  void pick(int from, List<int> sofar) {
    if (sofar.length == n) {
      if (best == null || pairs(sofar) < pairs(best!)) best = [...sofar];
      return;
    }
    for (var i = from; i < chosen.length; i++) {
      pick(i + 1, [...sofar, chosen[i]]);
    }
  }
  pick(0, []);
  return best!;
}

/// Session kinds that load the whole body hard enough to want a day between them (ACSM: about 48 h before
/// training the same muscles hard again). Endurance sessions here are easy-pace runs; mobility is light.
const hardKinds = {'strength', 'hybrid', 'skill'};

const addOnMinutes = 20;
const _dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/// An add-on block on [day]. [session] is the goal (or extra-strength session) whose moves it uses. [standalone]: a
/// short session of its own on a rest day, because no training day had room for it.
typedef AddOn = ({int day, String name, String kind, Json session, bool standalone});
typedef WeekPlan = ({Map<int, Json> days, List<AddOn> addOns, List<String> notices});

bool _isHard(Json s) => hardKinds.contains(s['kind'] ?? 'strength');

/// The session used for the engine's extra strength days. It reuses the person's own strength goal (name, level)
/// when they have one; otherwise the level is unknown, so it starts at the lightest dose and says so.
Json _extraStrength(List<Json> goals) {
  final strength = goals.where((g) => g['kind'] == 'strength').toList();
  final active = strength.where((g) => g['status'] != 'queued').firstOrNull;
  if (active != null) return {...active, 'extra': true};
  final levels = strength.map((g) => g['startLevel'] as int? ?? 0);
  return {
    'goal': 'strength',
    'name': 'Full-body strength',
    'kind': 'strength',
    'status': 'active',
    'startLevel': levels.isEmpty ? 0 : levels.reduce((a, b) => a > b ? a : b),
    'levelAssessed': levels.isNotEmpty,
    'extra': true,
  };
}

int _hardPairs(List<int> days, List<Json> order) {
  final hardOn = {for (final (i, d) in days.indexed) if (_isHard(order[i])) d};
  var pairs = 0;
  for (final d in hardOn) {
    if (hardOn.contains(d == 7 ? 1 : d + 1)) pairs++; // Sunday to Monday counts: the week repeats
  }
  return pairs;
}

/// The week's first run is the one that can have fast parts (run_plan.dart), so it wants fresh legs: worst right after a hard day, next
/// best right before one. Only with two runs or more a week, as one run stays easy.
int _runCost(List<int> days, List<Json> order) {
  final runs = [for (final (i, d) in days.indexed) if (goalKind(order[i]) == 'endurance') d];
  if (runs.length < 2) return 0;
  final hardOn = {for (final (i, d) in days.indexed) if (_isHard(order[i])) d};
  final d = runs.first;
  final pairs = runs.where((d) => runs.contains(d == 7 ? 1 : d + 1)).length; // legs and bones want a day between runs too
  final threes = days.where((d) => days.contains(d % 7 + 1) && days.contains((d + 1) % 7 + 1)).length; // only between weeks that are equal otherwise: fewer days in a row
  return ((hardOn.contains(d == 1 ? 7 : d - 1) ? 2 : 0) + (hardOn.contains(d == 7 ? 1 : d + 1) ? 1 : 0) + pairs * 3) * 10 + threes;
}

/// Back-to-back hard days first, then the runs.
int _recoveryCost(List<int> days, List<Json> order) => _hardPairs(days, order) * 300 + _runCost(days, order);

int _sameGoalPairs(List<int> days, List<Json> order) {
  var pairs = 0;
  for (var i = 1; i < days.length; i++) {
    if (days[i] == days[i - 1] + 1 && order[i]['goal'] == order[i - 1]['goal']) pairs++;
  }
  return pairs;
}

/// Orders [queue] over [days] with the fewest back-to-back hard days, then fresh legs for the week's first run, then the
/// fewest back-to-back repeats of a goal. Ties keep the round-robin order (primary goal first), so the result is stable for the same plan.
List<Json> _arrange(List<int> days, List<Json> queue) {
  var best = queue;
  var bestCost = (_recoveryCost(days, queue), _sameGoalPairs(days, queue));
  final seen = <String>{};
  void search(List<Json> picked, List<Json> rest) {
    if (rest.isEmpty) {
      final key = picked.map((s) => s['goal']).join('|');
      if (!seen.add(key)) return;
      final cost = (_recoveryCost(days, picked), _sameGoalPairs(days, picked));
      if (cost.$1 < bestCost.$1 || (cost.$1 == bestCost.$1 && cost.$2 < bestCost.$2)) {
        best = picked;
        bestCost = cost;
      }
      return;
    }
    final tried = <Object?>{};
    for (var i = 0; i < rest.length; i++) {
      if (!tried.add(rest[i]['goal'])) continue; // identical sessions give identical weeks
      search([...picked, rest[i]], [...rest]..removeAt(i));
    }
  }

  search(const [], queue);
  return best;
}

/// Every way to choose [n] weekdays (1 = Monday), each list sorted, in order.
List<List<int>> _daySets(int n, [int from = 1, List<int> picked = const []]) =>
    picked.length == n ? [picked] : [for (var d = from; d <= 7 - (n - picked.length) + 1; d++) ..._daySets(n, d + 1, [...picked, d])];

/// The weekdays for a person who chose none (owner decision 2026-12-02). A session that is not hard (an easy run,
/// mobility) can sit between hard ones, so a mixed week can have fewer back-to-back hard days than the usual
/// [weekPattern] gives: a beginner's three strength days and one run fell on Thursday and Friday back to back, while
/// Monday, Tuesday, Wednesday and Friday leave none. The pattern stays unless another set of days has strictly fewer such
/// pairs, or as many and fresher legs for the first run (with the best order of the sessions on each); among the better sets the one nearest the pattern wins, then the
/// earliest, so a plan moves as little as it can. A week of only hard sessions, or only light ones, keeps the pattern
/// (the usual Monday, Tuesday, Thursday, Friday split): no light session can break the pairs up. Weekdays the person
/// chose are never moved (see [trainingDaysFor]).
List<int> _daysForQueue(List<Json> queue) {
  final n = queue.length.clamp(1, 7);
  final pattern = weekPattern[n]!;
  final sessions = queue.take(n).toList();
  if (sessions.every(_isHard) || !sessions.any(_isHard)) return pattern;
  int cost(List<int> days) => _recoveryCost(days, _arrange(days, sessions));
  int distance(List<int> days) => [for (final (i, d) in days.indexed) (d - pattern[i]).abs()].fold(0, (a, b) => a + b);
  var best = pattern, bestCost = cost(pattern);
  for (final days in _daySets(n)) {
    final c = cost(days);
    if (c < bestCost || (c == bestCost && distance(days) < distance(best))) {
      best = days;
      bestCost = c;
    }
  }
  return best;
}

/// Builds the week from a stored plan. [sessionMinutes] is the person's session length. [estimate] gives a main
/// session's minutes (null when it cannot be estimated, such as a run); with both, add-on blocks are placed by time:
/// on a training day with room, else as a short session of their own on a rest day that keeps recovery spacing, else
/// on the best training day with the overrun reported. Without them the blocks go by recovery and spread only. The
/// training days themselves never depend on add-ons, so reminders and the calendar see the same days either way.
WeekPlan weekPlan(Json plan, {int? sessionMinutes, int? Function(Json session, int nth)? estimate}) {
  // A session that trains several goals is named after them (plan engine 3.15).
  final goals = [
    for (final g in ((plan['goals'] as List?) ?? const []).cast<Json>())
      if (((g['blend'] as List?) ?? const []).cast<Json>() case final b when b.isNotEmpty)
        {...g, 'leadName': g['name'] ?? g['goal'], 'name': b.length == 1 ? '${g['name'] ?? g['goal']} + ${b.first['name'] ?? b.first['goal']}' : '${g['name'] ?? g['goal']} + ${b.length} more'}
      else
        g,
  ];
  final notices = <String>[];

  // Every planned session, round-robin in priority order: primary goal first.
  final remaining = {for (final g in goals) g['goal']: (g['sessionsPerWeek'] as int?) ?? 0};
  final queue = <Json>[];
  while (remaining.values.any((n) => n > 0)) {
    for (final g in goals) {
      if (remaining[g['goal']]! > 0) {
        queue.add(g);
        remaining[g['goal']] = remaining[g['goal']]! - 1;
      }
    }
  }
  final extra = (plan['extraStrengthSessions'] as int?) ?? 0;
  for (var i = 0; i < extra; i++) {
    queue.add(_extraStrength(goals));
  }

  final planned = (plan['trainingDaysPerWeek'] as int?) ?? queue.length;
  if (planned != queue.length) {
    notices.add('Your plan counts $planned training ${planned == 1 ? 'day' : 'days'} but lists ${queue.length} ${queue.length == 1 ? 'session' : 'sessions'}. The week below shows every listed session.');
  }
  if (queue.isEmpty) return (days: const {}, addOns: const [], notices: notices);
  if (queue.length > 7) {
    notices.add('Your plan lists ${queue.length} sessions, more than the 7 days in a week. Rebuild the plan from Edit goals.');
  }
  // B6: the weekdays the person can train (plan.schedule.preferredDays, plan engine 3.4), else the usual pattern.
  final preferred = ((plan['schedule'] as Map?)?['preferredDays'] as List?)?.whereType<int>().toList() ?? const <int>[];
  final dayList = preferred.any((d) => d >= 1 && d <= 7) ? trainingDaysFor(queue.length, preferred) : _daysForQueue(queue);
  if (preferred.isNotEmpty && queue.length > preferred.toSet().length) {
    notices.add('Your plan has ${queue.length} sessions but you chose ${preferred.toSet().length} ${preferred.toSet().length == 1 ? 'weekday' : 'weekdays'}, so some sessions are on other days. '
        'Open Your plan and save it to rebuild it for your days.');
  }
  final placed = _arrange(dayList, queue.take(dayList.length).toList());
  final days = {for (final (i, d) in dayList.indexed) d: placed[i]};

  final hardPairs = <String>[];
  for (final d in dayList) {
    final next = d == 7 ? 1 : d + 1;
    if (_isHard(days[d]!) && days[next] != null && _isHard(days[next]!)) hardPairs.add('${_dayNames[d - 1]}–${_dayNames[next - 1]}');
  }
  if (hardPairs.isNotEmpty) {
    final hard = placed.where(_isHard).length;
    notices.add('Back-to-back hard days: ${hardPairs.join(', ')}. Your plan has $hard hard sessions in ${dayList.length} days, '
        'more than fit with a day between them, so those muscles get under 48 hours to recover. '
        'Go lighter on the second day: stop every set with 3 or more reps left.');
  }

  // Add-on blocks: the engine's strength blocks, then extra goals that only fit as blocks.
  final blocks = <({String name, String kind, Json session})>[
    for (var i = 0; i < ((plan['strengthAddOns'] as int?) ?? 0); i++) (name: 'Strength', kind: 'strength', session: _extraStrength(goals)),
    for (final g in goals)
      for (var i = 0; i < ((g['addOnBlocksPerWeek'] as int?) ?? 0); i++)
        (name: (g['name'] ?? g['goal']) as String, kind: (g['kind'] ?? 'strength') as String, session: g),
  ];
  final timed = sessionMinutes != null && estimate != null;
  // Each training day's main session estimate (A and B alternate per goal, as on the dashboard).
  final mainMinutes = <int, int?>{};
  if (timed) {
    for (final d in dayList) {
      final nth = [for (final x in dayList) if (x < d && days[x]!['goal'] == days[d]!['goal']) x].length;
      mainMinutes[d] = estimate(days[d]!, nth);
    }
  }
  final addOns = <AddOn>[];
  final used = <int, int>{};
  final overDays = <int, String>{}; // day -> why the add-on could not go elsewhere
  final recoveryDays = <int, String>{}; // day -> the hard block that made it hard next to hard work
  bool hardDay(int x) => (days[x] != null && _isHard(days[x]!)) || addOns.any((a) => a.day == x && hardKinds.contains(a.kind));
  for (final b in blocks) {
    final blockHard = hardKinds.contains(b.kind);
    int score(int d) {
      final s = days[d]!;
      final p = d == 1 ? 7 : d - 1, n = d == 7 ? 1 : d + 1;
      return (used[d] ?? 0) * 10 + // spread blocks over different days first
          (s['kind'] == b.kind ? 4 : 0) + // a block of the same kind adds little to that session
          (blockHard && _isHard(s) ? 2 : 0) + // keep hard blocks off hard days
          (blockHard && (hardDay(p) || hardDay(n)) ? 3 : 0); // and off days next to hard work
    }

    // Room on a training day: its main session plus the blocks already there plus this one. A session that cannot be
    // estimated (a run, whose main block has no set length) is taken to fill the whole setting.
    bool room(int d) => (mainMinutes[d] ?? sessionMinutes!) + addOnMinutes * ((used[d] ?? 0) + 1) <= sessionMinutes! + 5;

    final fitting = timed ? dayList.where(room).toList() : dayList;
    // A rest day can carry one block as its own session (5 min warm-up + the block); a hard block only where neither
    // neighbour is a hard day, so the 48-hour spacing holds. Never on a weekday the person said they cannot train.
    final restDays = !timed || fitting.isNotEmpty || addOnMinutes > sessionMinutes
        ? const <int>[]
        : [
            for (var d = 1; d <= 7; d++)
              if (!days.containsKey(d) && (preferred.isEmpty || preferred.contains(d)) && !addOns.any((a) => a.day == d) && !(blockHard && (hardDay(d == 1 ? 7 : d - 1) || hardDay(d == 7 ? 1 : d + 1)))) d
          ];
    if (restDays.isNotEmpty) {
      // Furthest from hard work first: a light block on the quietest rest day, ties to the earliest day.
      int near(int d) => (hardDay(d == 1 ? 7 : d - 1) ? 1 : 0) + (hardDay(d == 7 ? 1 : d + 1) ? 1 : 0);
      final day = restDays.reduce((a, c) => near(c) < near(a) ? c : a);
      used[day] = 1;
      addOns.add((day: day, name: b.name, kind: b.kind, session: b.session, standalone: true));
      continue;
    }
    var pool = fitting.isEmpty ? dayList : fitting;
    // With the time check, a hard block never makes a light day hard next to hard work when another day avoids it.
    bool breaksRecovery(int d) => blockHard && !hardDay(d) && (hardDay(d == 1 ? 7 : d - 1) || hardDay(d == 7 ? 1 : d + 1));
    if (timed && pool.any((d) => !breaksRecovery(d))) pool = pool.where((d) => !breaksRecovery(d)).toList();
    final day = pool.reduce((a, b) => score(b) < score(a) ? b : a); // first lowest score wins
    if (timed && breaksRecovery(day)) recoveryDays[day] = b.name;
    if (timed && !room(day)) {
      overDays[day] = addOnMinutes > sessionMinutes
          ? 'a $addOnMinutes-minute add-on does not fit a $sessionMinutes-minute session of its own either'
          : days.length == 7
              ? 'there is no rest day to take it'
              : preferred.isNotEmpty
              ? 'it stays on the days you chose'
              : 'no rest day could take it without breaking recovery or doubling up';
    }
    used[day] = (used[day] ?? 0) + 1;
    addOns.add((day: day, name: b.name, kind: b.kind, session: b.session, standalone: false));
  }
  for (final a in addOns.where((a) => a.standalone)) {
    notices.add('${_dayNames[a.day - 1]}: the ${a.name} add-on is its own short session (about ${addOnMinutes + 5} min with a warm-up), '
        'because no training day had room for it in $sessionMinutes minutes.');
  }
  for (final d in overDays.keys.toList()..sort()) {
    final total = (mainMinutes[d] ?? sessionMinutes!) + addOnMinutes * used[d]!;
    notices.add('${_dayNames[d - 1]}: the session with its add-on runs about $total min, over your $sessionMinutes-minute setting, '
        'because ${overDays[d]}. Accessory moves are left out first; the session shows what still fits.');
  }
  // Strength and a run on one day (hybrid training): lifting first. Eddens 2018 and Gao 2023:
  // lower-body strength gains were a little larger with strength before endurance; order made no difference to aerobic gains.
  for (final a in addOns.where((a) => !a.standalone && days[a.day] != null)) {
    // Blocks follow the day's main session, so the order is only ever as advised when the block is the run.
    if (a.kind == 'endurance' && (days[a.day]!['kind'] ?? 'strength') == 'strength') notices.add('${_dayNames[a.day - 1]}: lift first, then run. Leg strength grew a little more that way (Eddens 2018, Gao 2023). The effect is small, so the other order is fine too.');
  }
  // A running goal without a day of its own has no running plan (runGoal): say so, and what would give it one.
  for (final a in addOns.where((a) => a.kind == 'endurance')) {
    notices.add('${a.name}: $addOnMinutes easy minutes a week keep you used to it. Runs that build up week by week need a day of their own: add a training day in Your plan.');
  }
  for (final d in recoveryDays.keys.toList()..sort()) {
    notices.add('${_dayNames[d - 1]}: the ${recoveryDays[d]} add-on makes this a hard day next to another hard day, because no other day '
        'had room. Go lighter: stop every set with 3 or more reps left.');
  }
  if (!timed && addOns.isNotEmpty && sessionMinutes != null) {
    notices.add('Days with an add-on run about ${sessionMinutes + addOnMinutes} min, '
        '$addOnMinutes min longer than your $sessionMinutes-minute sessions.');
  }
  if (used.values.any((n) => n > 1)) {
    notices.add('Some days carry more than one add-on block. If that is too long, keep one and move on.');
  }
  return (days: days, addOns: addOns, notices: notices);
}

/// One line per add-on, for the week header: "+20 min Strength on Tue", or "Strength, own 25-min session on Thu".
String addOnLine(AddOn a) => a.standalone
    ? '${a.name}, own ${addOnMinutes + 5}-min session on ${_dayNames[a.day - 1]}'
    : '+$addOnMinutes min ${a.name} on ${_dayNames[a.day - 1]}';

/// This week's strength and running against the plan, for a plan that has both (hybrid training, owner decision
/// 2026-12-02); null otherwise. [logs] are the week's workout logs: the goal id and, when known, the minutes.
/// Strength planned counts the engine's extra strength sessions; a log whose goal is not in the plan counts as strength.
typedef HybridBalance = ({int strengthDone, int strengthPlanned, int runDone, int runPlanned, int runMinutes});
/// [days] (the week's planned weekdays, as [weekPlan] gives them), [monday] and [since] (the day the account was created)
/// let the first week count only the planned days from sign-up on ([firstWeekTarget]).
HybridBalance? hybridBalance(Json plan, Iterable<({String goal, int? minutes})> logs, {Map<int, Json>? days, DateTime? monday, DateTime? since}) {
  final goals = ((plan['goals'] as List?) ?? const []).cast<Json>().where((g) => g['status'] != 'queued').toList();
  int planned(String kind) => goals.where((g) => goalKind(g) == kind).fold(0, (n, g) => n + ((g['sessionsPerWeek'] as int?) ?? 0));
  final runPlanned = planned('endurance');
  final strengthPlanned = planned('strength') + ((plan['extraStrengthSessions'] as int?) ?? 0);
  if (runPlanned == 0 || strengthPlanned == 0) return null;
  final kindOf = {for (final g in goals) g['goal']: goalKind(g)};
  var strength = 0, runs = 0, minutes = 0;
  for (final l in logs) {
    if ((kindOf[l.goal] ?? 'strength') == 'endurance') {
      runs++;
      minutes += l.minutes ?? 0;
    } else if ((kindOf[l.goal] ?? 'strength') == 'strength') {
      strength++;
    }
  }
  if (days != null && monday != null) {
    Iterable<int> daysOf(String kind) => [for (final e in days.entries) if (goalKind(e.value) == kind) e.key];
    return (
      strengthDone: strength,
      strengthPlanned: firstWeekTarget(strengthPlanned, strength, daysOf('strength'), monday, since),
      runDone: runs,
      runPlanned: firstWeekTarget(runPlanned, runs, daysOf('endurance'), monday, since),
      runMinutes: minutes,
    );
  }
  return (strengthDone: strength, strengthPlanned: strengthPlanned, runDone: runs, runPlanned: runPlanned, runMinutes: minutes);
}

/// A week's session target in the week the account was created: only the planned days from sign-up on count, so a Thursday
/// sign-up is not shown "0 of 3" for sessions that fell on Monday to Wednesday. [target] is the weekly target, [done] what is
/// logged this week, [plannedWeekdays] the weekdays the plan trains (1 = Monday), [monday] this week's Monday and [since]
/// the day the account was created (null when unknown). Unchanged for any other week. Never below what is already done
/// (a session on an unplanned day counts) and never below 1 (any day still counts).
int firstWeekTarget(int target, int done, Iterable<int> plannedWeekdays, DateTime monday, DateTime? since) {
  if (since == null || !since.isAfter(monday)) return target;
  final ahead = plannedWeekdays.where((d) => !DateTime(monday.year, monday.month, monday.day + d - 1).isBefore(since)).length;
  final capped = ahead > done ? ahead : done;
  return (capped < target ? capped : target).clamp(1, 7);
}

/// The week's sessions in words, for Today, Train and the home screen widget. Before the first one: what is planned, no zero.
String weekSessions(int done, int target) => '${done == 0 ? '' : '$done of '}$target ${target == 1 ? 'session' : 'sessions'}${done == 0 ? ' planned' : ''}';

/// A plan goal's session kind. Plans from before the engine stored a kind: Running is endurance, anything else strength
/// (strength is also what the rest of the app assumes for a missing kind).
String goalKind(Json g) => (g['kind'] as String?) ?? (g['goal'] == 'running' ? 'endurance' : 'strength');

/// One word for a session kind, for the hybrid week strip: Lift, Run, Flex (mobility) or Mix (circuits and skill).
String kindWord(String? kind) => switch (kind) { 'endurance' => 'Run', 'mobility' => 'Flex', 'hybrid' || 'skill' => 'Mix', _ => 'Lift' };

/// What the Hybrid training section offers a plan that does not yet train strength and running together: the button's
/// label and the goal ids to open Edit goals with (the person's goals first, main goal first, so nothing is dropped
/// unless it is strength and running on a plan with neither). Null when the plan already has both kinds of
/// goal, or has six goals and no room (MAX_GOALS in the plan engine).
({String label, List<String> goals})? hybridSwitch(Json plan) {
  final goals = ((plan['goals'] as List?) ?? const []).cast<Json>();
  final ids = [for (final g in goals) g['goal'] as String];
  final kinds = {for (final g in goals) goalKind(g)};
  final run = kinds.contains('endurance'), lift = kinds.contains('strength');
  if (run && lift) return null;
  if (!run && !lift) return (label: 'Switch to hybrid training', goals: const ['strength', 'running']);
  if (ids.length >= 6) return null;
  return run ? (label: 'Add strength to my plan', goals: [...ids, 'strength']) : (label: 'Add running to my plan', goals: [...ids, 'running']);
}
