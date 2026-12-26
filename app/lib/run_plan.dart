// The running plan on the phone: the same ladder and rules as supabase/functions/_shared/run-plan.ts, tested against the
// same cases (run-plan.cases.json); change them together. Then what only the app needs: the parts of a guided run and
// a rough distance. Pure Dart, no Flutter.

/// Run and walk seconds and how often; walk 0 is one run without stopping.
typedef RunStep = ({int run, int walk, int times});

/// A workout_logs row as the plan reads it.
typedef RunLog = ({DateTime day, String? goal, int? rpe, String? notes});

/// Where someone is on the ladder ([RunState] in run-plan.ts).
typedef RunState = ({int step, int done, String? first, String? last, int hard, String at, int perWeek});

const runSteps = <RunStep>[
  (run: 60, walk: 120, times: 7), (run: 90, walk: 120, times: 6), (run: 120, walk: 120, times: 6), (run: 180, walk: 120, times: 5), //
  (run: 240, walk: 120, times: 5), (run: 300, walk: 120, times: 4), (run: 480, walk: 120, times: 3), (run: 720, walk: 60, times: 2),
  (run: 1200, walk: 0, times: 1), (run: 1500, walk: 0, times: 1), (run: 1800, walk: 0, times: 1),
];

/// The step with 30 minutes without stopping; from here on each step makes the week's longest run a little longer.
final nonstop = runSteps.length - 1;
const longestRuns = [30, 33, 36, 39, 42, 46, 50, 55, 60];
const runPlanFrom = '2026-12-27';
const _hardRpe = 8;

/// Added to a session's notes when its run was made shorter or not finished: it keeps the place, it does not move up.
const runShortNote = 'run: short';

DateTime _at(String day) => DateTime.parse('${day}T00:00:00Z');
int _days(String a, String b) => _at(b).difference(_at(a)).inDays;
String runDay(DateTime d) => '${d.year}-${'${d.month}'.padLeft(2, '0')}-${'${d.day}'.padLeft(2, '0')}';

int _startStep(int level) => level <= 0 ? 0 : (level == 1 ? 3 : nonstop);
int runsPerStep(int perWeek) => perWeek.clamp(2, 3);
int _lastStep(int? sessionMinutes) {
  final room = (sessionMinutes ?? 45) < 30 ? 30 : (sessionMinutes ?? 45);
  return nonstop + longestRuns.where((m) => m <= room).length - 1;
}

RunState runStart(int level, String at, int perWeek) => (step: _startStep(level), done: 0, first: null, last: null, hard: 0, at: at, perWeek: perWeek);

/// The state on [today], from [from] and the runs since. The rules: run-plan.ts.
RunState runState(RunState from, List<({String day, int? rpe, bool stopped, bool short})> runs, String today, {int? sessionMinutes, bool held = false}) {
  final need = runsPerStep(from.perWeek), top = _lastStep(sessionMinutes);
  var step = from.step < top ? from.step : top, done = from.done, hard = from.hard;
  var first = from.first, last = from.last;
  var rested = false; // one break sets back once, also when the plan is rebuilt during it
  void back(int n) {
    step = step > n ? step - n : 0;
    done = 0;
    first = null;
    hard = 0;
  }

  void until(String day) {
    rested = false;
    if (last != null && _days(last, day) >= 14) {
      back(_days(last, day) ~/ 7);
      rested = true;
    } else if (!held && done >= need && first != null && _days(first!, day) >= 6) {
      if (step < top) step++;
      done = 0;
      first = null;
    }
  }

  final since = [for (final r in runs) if (r.day.compareTo(today) <= 0 && (from.last != null ? r.day.compareTo(from.last!) > 0 : r.day.compareTo(from.at) >= 0)) r]
    ..sort((a, b) => a.day.compareTo(b.day));
  for (final r in since) {
    until(r.day);
    last = r.day;
    if (r.stopped) {
      back(1);
    } else if (r.short) {
      continue;
    } else if ((r.rpe ?? 0) >= _hardRpe) {
      if (++hard >= 2) back(1);
    } else if (!held) {
      hard = 0;
      done++;
      first ??= r.day;
    }
  }
  until(today);
  return (step: step, done: done, first: first, last: rested ? null : last, hard: hard, at: today, perWeek: from.perWeek);
}

/// The plan's running goal, when it has a run of its own in the week.
Map<String, dynamic>? runGoal(Map<String, dynamic> plan) {
  for (final g in ((plan['goals'] as List?) ?? const []).cast<Map<String, dynamic>>()) {
    if ((g['kind'] ?? (g['goal'] == 'running' ? 'endurance' : '')) == 'endurance' && g['status'] != 'queued' && ((g['sessionsPerWeek'] as int?) ?? 0) > 0) return g;
  }
  return null;
}

/// The runner's place on [today]; null when the plan has no run of its own.
RunState? planRun(Map<String, dynamic> plan, List<RunLog> logs, DateTime today, {int? sessionMinutes}) {
  final g = runGoal(plan);
  if (g == null) return null;
  final perWeek = g['sessionsPerWeek'] as int;
  final s = g['run'] as Map?;
  final from = s == null
      ? runStart((g['startLevel'] as int?) ?? 0, runPlanFrom, perWeek)
      : (step: s['step'] as int, done: s['done'] as int, first: s['first'] as String?, last: s['last'] as String?, hard: s['hard'] as int, at: s['at'] as String, perWeek: perWeek);
  return runState(
    from,
    [
      for (final l in logs)
        if (l.goal == g['goal']) (day: runDay(l.day), rpe: l.rpe, stopped: (l.notes ?? '').contains('pain: stopped'), short: (l.notes ?? '').contains(runShortNote)),
    ],
    runDay(today),
    sessionMinutes: sessionMinutes,
  );
}

/// The run a place asks for: past 30 minutes, the last run of a step is the longer one and the others stay at 30.
RunStep runFor(({int step, int done}) p, int perWeek) => p.step <= nonstop
    ? runSteps[p.step]
    : (run: (p.done == runsPerStep(perWeek) - 1 ? longestRuns[p.step - nonstop] : 30) * 60, walk: 0, times: 1);

String _time(int s) => s == 60 ? '1 minute' : (s == 90 ? '90 seconds' : '${s ~/ 60} minutes');

/// The run in words, without the pace: "Run 3 minutes, walk 2 minutes, 5 times".
String runShape(RunStep s) => s.walk == 0 ? 'Run ${_time(s.run)} without stopping' : 'Run ${_time(s.run)}, walk ${_time(s.walk)}, ${s.times} times';
String runWords(RunStep s) => '${runShape(s)}, at an easy pace you can talk at';

/// Seconds from the first step to the last: the last walk belongs to the cool-down.
int runSeconds(RunStep s) => s.run * s.times + s.walk * (s.times - 1);

/// The run of a lighter day, one step earlier; [short] also keeps it within 15 minutes.
RunStep easierRun(int step, {bool short = false}) {
  final s = runSteps[(step > nonstop ? nonstop - 1 : step - 1).clamp(0, nonstop)];
  if (!short || runSeconds(s) <= 900) return s;
  final times = (900 + s.walk) ~/ (s.run + s.walk);
  return times < 2 ? (run: s.run < 900 ? s.run : 900, walk: 0, times: 1) : (run: s.run, walk: s.walk, times: times);
}

/// Roughly how far it goes, in half kilometres: an easy run at 7 to 9 km an hour, a walk at 4.5 to 5.5. A guess from time, always
/// shown as one; the plan itself is in minutes.
String roughKm(RunStep s) {
  final run = s.run * s.times / 3600, walk = s.walk * (s.times - 1) / 3600;
  String half(double km) => (km * 2).round() % 2 == 0 ? '${(km * 2).round() ~/ 2}' : ((km * 2).round() / 2).toStringAsFixed(1);
  final lo = half(run * 7 + walk * 4.5), hi = half(run * 9 + walk * 5.5);
  return lo == hi ? 'about $lo km' : 'about $lo to $hi km';
}

/// About how many weeks until 30 minutes without stopping, if every run is done; 0 once there.
int weeksToNonstop(RunState s) => s.step >= nonstop ? 0 : (nonstop - s.step) * (s.perWeek < 2 ? 2 : 1);

// ---- a guided run

enum RunPart { warmUp, run, walk, coolDown }

typedef Part = ({RunPart kind, int seconds, int nth}); // nth: which run it is or follows, from 1

/// The whole outing: 5 minutes of walking, the runs with their walks, 3 minutes of easy walking.
List<Part> runParts(RunStep s) => [
      (kind: RunPart.warmUp, seconds: 300, nth: 0),
      for (var i = 1; i <= s.times; i++) ...[
        (kind: RunPart.run, seconds: s.run, nth: i),
        if (i < s.times) (kind: RunPart.walk, seconds: s.walk, nth: i),
      ],
      (kind: RunPart.coolDown, seconds: 180, nth: s.times),
    ];

/// Where a run is after [elapsed] seconds: the part and the seconds left in it. Past the end: index = parts.length, nothing left.
({int index, int left}) runAt(List<Part> parts, int elapsed) {
  var t = elapsed;
  for (final (i, p) in parts.indexed) {
    if (t < p.seconds) return (index: i, left: p.seconds - t);
    t -= p.seconds;
  }
  return (index: parts.length, left: 0);
}
