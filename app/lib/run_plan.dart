// The running plan on the phone: the same ladder and rules as supabase/functions/_shared/run-plan.ts, tested against the
// same cases (run-plan.cases.json); change them together. Then what only the app needs: the parts of a guided run and
// a rough distance. Pure Dart, no Flutter.

/// Run and walk seconds and how often; walk 0 is one run without stopping. [easy] above 0: a run with fast parts, 30 minutes in all:
/// that many seconds easy, then [run] seconds fast with [walk] seconds of easy running between, then easy to the end.
typedef RunStep = ({int run, int walk, int times, int easy});

/// A workout_logs row as the plan reads it.
typedef RunLog = ({DateTime day, String? goal, int? rpe, String? notes});

/// Where someone is on the ladder ([RunState] in run-plan.ts).
typedef RunState = ({int step, int done, String? first, String? last, int hard, String at, int perWeek, int fast, String? returned}); // fast: runs with fast parts done; returned: the first run after two weeks away, '' while away

const runSteps = <RunStep>[
  (run: 60, walk: 120, times: 7, easy: 0), (run: 90, walk: 120, times: 6, easy: 0), (run: 120, walk: 120, times: 6, easy: 0), (run: 180, walk: 120, times: 5, easy: 0), //
  (run: 240, walk: 120, times: 5, easy: 0), (run: 300, walk: 120, times: 4, easy: 0), (run: 480, walk: 120, times: 3, easy: 0), (run: 720, walk: 60, times: 2, easy: 0),
  (run: 1200, walk: 0, times: 1, easy: 0), (run: 1500, walk: 0, times: 1, easy: 0), (run: 1800, walk: 0, times: 1, easy: 0),
];

/// The step with 30 minutes without stopping; from here on each step makes the week's longest run a little longer.
final nonstop = runSteps.length - 1;
const longestRuns = [30, 33, 36, 39, 42, 46, 50, 55, 60, 66, 72, 79, 86, 90];

/// One run a week gets fast parts once 30 minutes go without stopping (FAST_RUNS in run-plan.ts, with the reasons).
const fastRuns = <RunStep>[
  (run: 20, walk: 100, times: 4, easy: 1200), (run: 20, walk: 100, times: 6, easy: 1080), (run: 240, walk: 120, times: 3, easy: 600), //
  (run: 480, walk: 120, times: 2, easy: 600), (run: 120, walk: 120, times: 5, easy: 600), (run: 960, walk: 0, times: 1, easy: 600),
  (run: 180, walk: 120, times: 4, easy: 600), (run: 1080, walk: 0, times: 1, easy: 600),
];
RunStep fastRun(int n) => fastRuns[n < fastRuns.length ? n : fastRuns.length - 2 + n % 2];
const _fastRunSeconds = 1800;
const runPlanFrom = '2026-12-27';
const _hardRpe = 8;

/// Added to a session's notes when its run was made shorter or not finished: it keeps the place, it does not move up.
const runShortNote = 'run: short';

/// Added when it was a run with fast parts: that one is meant to feel hard.
const runFastNote = 'run: fast';

DateTime _at(String day) => DateTime.parse('${day}T00:00:00Z');
int _days(String a, String b) => _at(b).difference(_at(a)).inDays;
String runDay(DateTime d) => '${d.year}-${'${d.month}'.padLeft(2, '0')}-${'${d.day}'.padLeft(2, '0')}';

int _startStep(int level) => level <= 0 ? 0 : (level == 1 ? 3 : nonstop);
int runsPerStep(int perWeek) => perWeek.clamp(2, 3);
int _lastStep(int? sessionMinutes) {
  final room = (sessionMinutes ?? 45) < 30 ? 30 : (sessionMinutes ?? 45);
  return nonstop + longestRuns.where((m) => m <= room).length - 1;
}

RunState runStart(int level, String at, int perWeek) => (step: _startStep(level), done: 0, first: null, last: null, hard: 0, at: at, perWeek: perWeek, fast: 0, returned: null);

/// The state on [today], from [from] and the runs since. The rules: run-plan.ts.
RunState runState(RunState from, List<({String day, int? rpe, bool stopped, bool short, bool fast})> runs, String today, {int? sessionMinutes, bool held = false}) {
  final need = runsPerStep(from.perWeek), top = _lastStep(sessionMinutes);
  var step = from.step < top ? from.step : top, done = from.done, hard = from.hard, fast = from.fast;
  var first = from.first, last = from.last, returned = from.returned;
  var rested = false; // one break sets back once, also when the plan is rebuilt during it
  void back(int n) {
    step = step > n ? step - n : 0;
    done = 0;
    first = null;
    hard = 0;
    fast = fast > n ? fast - n : 0;
  }

  void until(String day) {
    rested = false;
    if (last != null && _days(last, day) >= 14) {
      back(_days(last, day) ~/ 7);
      rested = true;
      returned = '';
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
    if (returned == '') returned = r.day;
    last = r.day;
    if (r.stopped) {
      back(1);
    } else if (r.short) {
      continue;
    } else if (r.fast) {
      if (!held) {
        done++;
        fast++;
        first ??= r.day;
      }
    } else if ((r.rpe ?? 0) >= _hardRpe) {
      if (++hard >= 2) back(1);
    } else if (!held) {
      hard = 0;
      done++;
      first ??= r.day;
    }
  }
  until(today);
  if ((returned ?? '') != '' && _days(returned!, today) >= 14) returned = null;
  return (step: step, done: done, first: first, last: rested ? null : last, hard: hard, at: today, perWeek: from.perWeek, fast: fast, returned: returned);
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
      : (step: s['step'] as int, done: s['done'] as int, first: s['first'] as String?, last: s['last'] as String?, hard: s['hard'] as int, at: s['at'] as String, perWeek: perWeek, fast: (s['fast'] as int?) ?? 0, returned: s['returned'] as String?);
  return runState(
    from,
    [
      for (final l in logs)
        if (l.goal == g['goal']) (day: runDay(l.day), rpe: l.rpe, stopped: (l.notes ?? '').contains('pain: stopped'), short: (l.notes ?? '').contains(runShortNote), fast: (l.notes ?? '').contains(runFastNote)),
    ],
    runDay(today),
    sessionMinutes: sessionMinutes,
  );
}

/// Half the running in the first week after two weeks or more away, 70% in the second, then all of it (runEase in run-plan.ts,
/// with the source).
double runEase(RunState s) => switch (s.returned) { null => 1, '' => 0.5, final r => _days(r, s.at) < 7 ? 0.5 : (_days(r, s.at) < 14 ? 0.7 : 1) };
RunStep _eased(RunStep s, double share) {
  final times = (s.times * share + 1e-9).floor(), minutes = (s.run * s.times * share / 60 + 1e-9).floor();
  if (s.walk > 0 && times < 2) return (run: s.run, walk: 0, times: 1, easy: 0); // never longer without a walk than before
  return s.walk == 0 ? (run: (minutes < 5 ? 5 : minutes) * 60, walk: 0, times: 1, easy: 0) : (run: s.run, walk: s.walk, times: times, easy: 0);
}

/// The run of [s] today: shorter in the two weeks after a break, and the step before on a [lighter] or [short] day when that is less.
RunStep runToday(RunState s, {int? quick, bool lighter = false, bool short = false}) {
  final share = runEase(s), place = (step: s.step, done: s.done);
  final run = share < 1 ? _eased(runFor(place, s.perWeek), share) : runFor(place, s.perWeek, quick: quick);
  if (!lighter && !short) return run;
  final easy = easierRun(s.step, short: short);
  return share < 1 && run.run * run.times <= easy.run * easy.times ? run : easy;
}

/// The run a place asks for: past 30 minutes, the last run of a step is the longer one and the others stay at 30. From two runs a
/// week the first one has fast parts when [quick] says which (null: easy running only).
RunStep runFor(({int step, int done}) p, int perWeek, {int? quick}) => p.step >= nonstop && p.done == 0 && perWeek >= 2 && quick != null
    ? fastRun(quick)
    : p.step <= nonstop
    ? runSteps[p.step]
    : (run: (p.done == runsPerStep(perWeek) - 1 ? longestRuns[p.step - nonstop] : 30) * 60, walk: 0, times: 1, easy: 0);

String _time(int s) => s == 60 ? '1 minute' : (s < 120 ? '$s seconds' : '${s ~/ 60} minutes');

/// How fast the fast parts are, in the words of the talk test.
String fastPace(RunStep s) => s.run < 60 ? 'fast but relaxed, never a sprint' : (s.run >= 240 ? 'brisk, a few words at a time' : 'hard, a word or two at a time');

/// The run in words, without the pace: "Run 3 minutes, walk 2 minutes, 5 times".
String runShape(RunStep s) => s.easy > 0
    ? 'Run ${_time(s.easy)} easy, then ${s.times == 1 ? '' : '${s.times} times '}${_time(s.run)} ${fastPace(s)}${s.times == 1 ? '' : ', with ${_time(s.walk)} easy between'}, then easy until 30 minutes'
    : s.walk == 0 ? 'Run ${_time(s.run)} without stopping' : 'Run ${_time(s.run)}, walk ${_time(s.walk)}, ${s.times} times';
String runWords(RunStep s) => s.easy > 0 ? runShape(s) : '${runShape(s)}, at an easy pace you can talk at';

/// Seconds from the first step to the last: the last walk belongs to the cool-down.
int runSeconds(RunStep s) => s.easy > 0 ? _fastRunSeconds : s.run * s.times + s.walk * (s.times - 1);

/// The run of a lighter day, one step earlier; [short] also keeps it within 15 minutes.
RunStep easierRun(int step, {bool short = false}) {
  final s = runSteps[(step > nonstop ? nonstop - 1 : step - 1).clamp(0, nonstop)];
  if (!short || runSeconds(s) <= 900) return s;
  final times = (900 + s.walk) ~/ (s.run + s.walk);
  return times < 2 ? (run: s.run < 900 ? s.run : 900, walk: 0, times: 1, easy: 0) : (run: s.run, walk: s.walk, times: times, easy: 0);
}

/// Roughly how far it goes, in half kilometres: an easy run at 7 to 9 km an hour, a walk at 4.5 to 5.5. A guess from time, always
/// shown as one; the plan itself is in minutes.
String roughKm(RunStep s) {
  final run = (s.easy > 0 ? _fastRunSeconds : s.run * s.times) / 3600, walk = s.easy > 0 ? 0 : s.walk * (s.times - 1) / 3600;
  String half(double km) => (km * 2).round() % 2 == 0 ? '${(km * 2).round() ~/ 2}' : ((km * 2).round() / 2).toStringAsFixed(1);
  final lo = half(run * 7 + walk * 4.5), hi = half(run * 9 + walk * 5.5);
  return lo == hi ? 'about $lo km' : 'about $lo to $hi km';
}

/// About how many weeks until 30 minutes without stopping, if every run is done; 0 once there.
int weeksToNonstop(RunState s) => s.step >= nonstop ? 0 : (nonstop - s.step) * (s.perWeek < 2 ? 2 : 1);

// ---- a guided run

enum RunPart { warmUp, run, fast, walk, coolDown }

typedef Part = ({RunPart kind, int seconds, int nth}); // nth: which run it is or follows, from 1

/// The whole outing: 5 minutes of walking, the runs with their walks, 3 minutes of easy walking.
List<Part> runParts(RunStep s) => [
      (kind: RunPart.warmUp, seconds: 300, nth: 0),
      if (s.easy > 0) ...[
        (kind: RunPart.run, seconds: s.easy, nth: 0),
        for (var i = 1; i <= s.times; i++) ...[
          (kind: RunPart.fast, seconds: s.run, nth: i),
          (kind: RunPart.run, seconds: i < s.times ? s.walk : _fastRunSeconds - s.easy - s.run * s.times - s.walk * (s.times - 1), nth: 0),
        ],
      ] else for (var i = 1; i <= s.times; i++) ...[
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
