// Today (redesign 2026-12-24, docs/design/APP_REDESIGN_2027.md): one plan, one button and three steps, on the level
// (level.dart). Rest counts, a missed day only tilts it, and nothing here shows weight, calories or a zero.
// A part of dashboard.dart, which loads the data and saves the ticks.
part of 'dashboard.dart';

/// Today's session as every part of the app needs it: this page, the home screen widget and the coach.
typedef _TodayPlan = ({
  bool training, // a session today, or an add-on's own short one on a rest day
  bool own, // that add-on's own session
  _Json goal,
  List<String> ids, // with today's confirmed swaps
  Map<String, List<String>> serves, // the goals each move trains, when goals share the session
  List<AddOnBlock> blocks,
  int? minutes, // what a tick without a session logs
  ({String day, List<String> ids, List<String> restDays})? forCoach, // what the coach may swap or move
});

/// Warning signs lock every session until the person says a doctor has cleared them (owner choice 2026-12-29).
bool _locked(_Data d) => doctorFirst(d.profile['health_flags'] as List?);

/// Asks what the doctor allowed, saves the new health answers and builds the plan again. If the rebuild fails, the old
/// plan stays light (planForHealth).
Future<void> _askCleared(BuildContext context, _Data data, VoidCallback onChanged) async {
  final messenger = ScaffoldMessenger.of(context), navigator = Navigator.of(context, rootNavigator: true);
  final lightOnly = await showDialog<bool>(
    context: context,
    builder: (d) => AlertDialog(
      title: const Text('What did the doctor allow?'),
      content: const Text('Answer only if a doctor has checked the warning signs you told us about. Your plan is built again from this. If the signs come back, stop and see the doctor again.'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(d), child: const Text('I have not been yet')),
        TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Light training only')),
        TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Normal training')),
      ],
    ),
  );
  if (lightOnly == null || !context.mounted) return;
  showDialog<void>(context: context, barrierDismissible: false, builder: (_) => const PopScope(canPop: false, child: Center(child: CircularProgressIndicator())));
  var saved = false;
  try {
    final flags = clearedFlags(data.profile['health_flags'] as List?, lightOnly: lightOnly);
    // "Light only" takes back an older yes; "normal training" covers the conditions they told us about too.
    await _saveCleared({'health_flags': flags, 'doctor_cleared': lightOnly ? const <String>[] : clearable(flags, _bmi(data))}, () => saved = true);
  } catch (_) {
    messenger.showSnackBar(SnackBar(content: Text(saved ? 'Saved, but your plan could not be built again yet. It stays light until then.' : 'Could not save that. Check your connection and try again.')));
  } finally {
    navigator.pop();
  }
  if (saved) onChanged();
}

Future<void> _saveCleared(Map<String, Object> answers, void Function() saved) async {
  await supabase.from('profiles').update(answers).eq('id', supabase.auth.currentUser!.id);
  saved();
  await supabase.functions.invoke('generate-plan');
}

double? _bmi(_Data d) {
  final kg = (d.profile['weight_kg'] as num?)?.toDouble(), cm = (d.profile['height_cm'] as num?)?.toDouble();
  return kg == null || cm == null || cm <= 0 ? null : kg / (cm / 100 * cm / 100);
}

/// Someone on a light plan whose doctor can clear them: the way up, which the plan's own words promise.
bool _canClear(_Data d) => !_locked(d) && d.plan['medicalHold'] == true && clearable(d.profile['health_flags'] as List?, _bmi(d)).isNotEmpty;

/// The injury note goes, and with it the moves it kept out. They come back at the plan's own dose.
Future<void> _askHealed(BuildContext context, String note) async {
  final messenger = ScaffoldMessenger.of(context);
  final yes = await showDialog<bool>(
    context: context,
    builder: (d) => AlertDialog(
      scrollable: true,
      title: const Text('Is it better?'),
      content: Text('Your note says: "$note". Say yes only if it no longer hurts, in daily life and in training. The moves it kept out then come back. '
          'Start them light, and stop if it hurts again.'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Not yet')),
        TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Yes, it is better')),
      ],
    ),
  );
  if (yes != true) return;
  try {
    await supabase.from('profiles').update({'injuries': null}).eq('id', supabase.auth.currentUser!.id);
    swapsChanged.value++;
  } catch (_) {
    messenger.showSnackBar(const SnackBar(content: Text('Could not save that. Check your connection and try again.')));
  }
}

/// The way up from light training. Training and food are two questions: a yes to one is not a yes to the other.
Future<void> _askNormal(BuildContext context, _Data data, VoidCallback onChanged) async {
  final messenger = ScaffoldMessenger.of(context), navigator = Navigator.of(context, rootNavigator: true);
  final goal = data.input['weightGoal'], kidney = ((data.input['conditions'] as List?) ?? const []).contains('kidney');
  final way = switch (goal) { 'cut' => 'losing', 'bulk' || 'gain' => 'gaining', _ => null };
  final flags = data.profile['health_flags'] as List?;
  final food = await showDialog<bool>(
    context: context,
    builder: (d) => AlertDialog(
      scrollable: true,
      title: const Text('What does your doctor allow?'),
      content: Text('Answer only if a doctor who knows your condition has said yes. Your plan is then built again at your own level, step by step. '
          'Ask them too whether your medicine needs a change when you train more${way == null ? '' : ' or eat differently'}. If chest pain, dizziness or unusual breathlessness comes, stop and see them again.'),
      actions: [
        TextButton(onPressed: () => Navigator.pop(d), child: const Text('Not yet')),
        TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Normal training')),
        if (way != null && !kidney) TextButton(onPressed: () => Navigator.pop(d, true), child: Text('Normal training and $way weight slowly')),
      ],
    ),
  );
  if (food == null || !context.mounted) return;
  showDialog<void>(context: context, barrierDismissible: false, builder: (_) => const PopScope(canPop: false, child: Center(child: CircularProgressIndicator())));
  var saved = false;
  try {
    await _saveCleared({'doctor_cleared': [...clearable(flags, _bmi(data)), if (food) 'weight_change']}, () => saved = true);
  } catch (_) {
    messenger.showSnackBar(SnackBar(content: Text(saved ? 'Saved, but your plan could not be built again yet. It stays light until then.' : 'Could not save that. Check your connection and try again.')));
  } finally {
    navigator.pop();
  }
  if (saved) onChanged();
}

_TodayPlan _todayPlan(_Data data, WeekPlan week, DateTime now) {
  final goals = (data.plan['goals'] as List).cast<_Json>();
  final kit = kitOf(data.profile);
  // A session moved with the coach shows on its new day and leaves a rest day behind (swaps.dart).
  final from = sessionDayFor(now.weekday, week.days.keys.toSet(), data.moves);
  final goal = week.days[from] ?? week.days[now.weekday] ?? goals.first;
  // Which session of this goal it is, so A and B alternate through the week.
  final nth = [for (var d = 1; d < (from ?? now.weekday); d++) if (week.days[d]?['goal'] == goal['goal']) d].length;
  final shared = sharedSession(goal, data.tier, nth, kit: kit), serves = shared.serves, injury = data.profile['injuries'] as String?;
  final planned = aroundPain(shared.ids, injury);
  final monday = _monday(now);
  final freeLater = [
    for (var d = now.weekday + 1; d <= 7; d++)
      if (!week.days.containsKey(d) && !data.moves.any((m) => m.$2 == d)) _iso(DateTime(monday.year, monday.month, monday.day + d - 1)),
  ];
  final ids = applySwaps(planned, data.swaps);
  // Add-on blocks: joined to today's session, or today's own short session on a rest day (week_schedule.dart).
  final own = from != null ? null : week.addOns.where((a) => a.day == now.weekday).firstOrNull;
  final blocks = blocksFor(week, now.weekday, data.tier, kit, from != null ? ids : const []);
  return (
    training: from != null || own != null,
    own: own != null,
    goal: own == null ? goal : {...own.session, 'name': '${own.name} add-on', 'startLevel': blocks.first.level},
    ids: own == null ? ids : aroundPain(blocks.first.ids, injury),
    serves: own == null ? serves : const {},
    blocks: own == null ? blocks : const [],
    minutes: own == null ? _dayMinutes(data, goal, ids, blocks, now) : blocks.first.minutes + 5, // the block and a warm-up
    forCoach: from == null ? null : (day: _iso(now), ids: planned, restDays: from == now.weekday ? freeLater : const <String>[]),
  );
}

/// This week's seven marks, Monday first. A session on a free day covers a missed one, earlier or later, and days before the
/// account existed are not judged.
List<DayMark> _weekMarks({required Set<DateTime> logged, required bool Function(int weekday) planned, required DateTime now, DateTime? since}) {
  final monday = _monday(now);
  final marks = <DayMark>[];
  var spare = 0; // sessions done on free days that have not covered a missed one yet
  for (var i = 0; i < 7; i++) {
    final d = DateTime(monday.year, monday.month, monday.day + i);
    final plan = planned(i + 1);
    if (logged.contains(d)) {
      marks.add(DayMark.kept);
      final missed = marks.lastIndexOf(DayMark.missed);
      if (!plan && missed >= 0) {
        marks[missed] = DayMark.rest;
      } else if (!plan) {
        spare++;
      }
    } else if (i >= now.weekday) {
      marks.add(DayMark.open);
    } else if (i == now.weekday - 1) {
      marks.add(DayMark.now);
    } else if (plan && spare > 0) {
      spare--;
      marks.add(DayMark.rest);
    } else {
      marks.add(since != null && d.isBefore(_day(since)) ? DayMark.before : (plan ? DayMark.missed : DayMark.rest));
    }
  }
  return marks;
}

@visibleForTesting
List<DayMark> weekMarksForTest(Set<DateTime> logged, Set<int> planned, DateTime now, {DateTime? since}) =>
    _weekMarks(logged: logged, planned: planned.contains, now: now, since: since);

/// What Today reads by itself: today's and yesterday's check-in, the last time the first move was trained, and the meals in today's
/// food diary.
typedef DayFacts = ({CheckIn? today, CheckIn? yesterday, String? last, Set<String> eaten});

/// The part of [DayFacts] this phone knows by itself: answers still on their way are not asked for again on a slow network.
Future<DayFacts?> _keptDayFacts(DateTime today) async {
  try {
    final uid = supabase.auth.currentUser!.id, day = _iso(today);
    final meals = {for (final r in await loadKeptLogs(uid)) if (r['kind'] == 'food' && r['day'] == day) r['meal'] as String};
    final said = await keptCheckIn(uid, day);
    return said == null && meals.isEmpty ? null : (today: said, yesterday: null, last: null, eaten: meals);
  } catch (_) {
    return null; // no account (tests)
  }
}

/// What Today shows once [read] has arrived: [before] is what it showed when the reading began, [now] what it shows by then.
/// A check-in given in between is newer than what was read. Meals are the diary's, so one deleted there is gone here too;
/// only when the diary could not be read ([foodRead] false) do the known ones stay.
@visibleForTesting
DayFacts mergeFacts(DayFacts? before, DayFacts? now, DayFacts read, {required bool foodRead}) => (
      today: identical(now?.today, before?.today) ? read.today ?? now?.today : now?.today,
      yesterday: read.yesterday,
      last: read.last,
      eaten: {...read.eaten, if (!foodRead) ...?now?.eaten},
    );

/// The day's facts, and whether the food diary could be read.
Future<(DayFacts, bool)> _loadDayFacts(DateTime today, String? firstMove) async {
  Future<T?> safe<T>(Future<T?> Function() f) => f().then<T?>((v) => v, onError: (Object _) => null); // each is a bonus line, never a broken page
  final (now, before, sets, food) = await (
    safe(() => supabaseCheckIns.load(_iso(today))),
    safe(() => supabaseCheckIns.load(_iso(DateTime(today.year, today.month, today.day - 1)))),
    safe<List<_Json>>(() async => firstMove == null
        ? const []
        : await supabase.from('set_logs').select('exercise_id, performed_on, reps, kg').eq('user_id', supabase.auth.currentUser!.id).eq('exercise_id', firstMove).order('performed_on', ascending: false).limit(20)),
    safe<List<_Json>>(() => supabase.from('food_log').select('meal').eq('user_id', supabase.auth.currentUser!.id).eq('day', _iso(today))),
  ).wait;
  final kept = await loadKeptLogs(supabase.auth.currentUser!.id);
  return ((today: now, yesterday: before, last: liftFacts(sets ?? const [], _iso(today)).last[firstMove], eaten: {
    for (final f in food ?? const <_Json>[]) f['meal'] as String,
    for (final r in kept) if (r['kind'] == 'food' && r['day'] == _iso(today)) r['meal'] as String,
  }), food != null);
}

/// The days of the last month with a weigh-in, newest first.
Future<List<DateTime>> _loadWeighed() async => [
      for (final r in await supabase
          .from('body_metrics')
          .select('measured_on')
          .eq('user_id', supabase.auth.currentUser!.id)
          .not('weight_kg', 'is', null)
          .gte('measured_on', _iso(DateTime.now().subtract(const Duration(days: 30))))
          .order('measured_on', ascending: false))
        DateTime.parse(r['measured_on'] as String),
    ];

/// Whether this is a morning to weigh in: a goal that needs the scale, before noon, nothing on it for two days and fewer than
/// three times this week. Someone who never logs a weight after the first two weeks has no scale or no wish to, and is left alone.
@visibleForTesting
bool weighInDue({required String? weightGoal, required List<DateTime> weighed, required DateTime? since, required DateTime now}) {
  if (!const {'cut', 'bulk', 'gain'}.contains(weightGoal) || now.hour >= 12) return false;
  final today = _day(now);
  if (weighed.isEmpty) return since != null && today.difference(_day(since)).inDays < 14;
  return today.difference(weighed.first).inDays >= 2 && weighed.where((d) => !d.isBefore(_monday(now))).length < 3;
}

const _countWords = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
String _count(int n) => n < _countWords.length ? _countWords[n] : '$n';

/// Today from a plan without Supabase, for tests. [now] fixes the day.
@visibleForTesting
Widget todayForTest(Map<String, dynamic> plan, {Map<String, String>? meals, Set<DateTime> logged = const {}, Set<(DateTime, String)> habits = const {}, Map<String, dynamic> profile = const {}, DateTime? planSince, DateTime? now, DayFacts? facts, List<(int, int)> moves = const [], ValueChanged<String>? onHabit, ValueChanged<String>? onAskCoach, Future<bool> Function(String goal, int? minutes)? onToggleToday, Widget? banner, List<Map<String, dynamic>> talks = const [], List<DateTime>? weighed, CoachCheckinApi? checkins, VoidCallback? onPlanChanged}) => _Today(
      data: (name: 'Asha Rao', profile: profile, plan: plan, input: const {'sessionMinutes': 45}, levels: const {}, proteins: const [], tier: Tier.home, assessed: const {}, water: const {}, habits: const {}, swaps: const {}, lighter: false, moves: moves),
      logged: logged,
      habits: habits,
      saving: false,
      onToggleToday: onToggleToday ?? (_, _) async => true,
      onHabit: onHabit ?? (_) {},
      onAskCoach: onAskCoach ?? (_) {},
      onOpen: (_) {},
      planSince: planSince,
      onPlanChanged: onPlanChanged ?? () {},
      checkins: checkins,
      now: now,
      loadFacts: (_, _) async => (facts ?? (today: null, yesterday: null, last: null, eaten: const <String>{}), true),
      meals: meals,
      loadTalks: () async => talks,
      loadWeighed: () async => weighed ?? (throw StateError('not read')),
      banner: banner,
    );

class _Today extends StatefulWidget {
  const _Today({
    required this.data,
    required this.logged,
    required this.habits,
    required this.saving,
    required this.onToggleToday,
    required this.onHabit,
    required this.onAskCoach,
    required this.onOpen,
    required this.onPlanChanged,
    this.planSince,
    this.checkins,
    this.onEditGoals,
    this.now,
    this.meals,
    this.loadFacts = _loadDayFacts,
    this.loadTalks = _loadTalks,
    this.loadWeighed = _loadWeighed,
    this.banner,
  });
  final _Data data;
  final Set<DateTime> logged;
  final Set<(DateTime, String)> habits;
  final bool saving;
  final Future<bool> Function(String goal, int? minutes) onToggleToday;
  final ValueChanged<String> onHabit; // ticks or unticks one of today's habits
  final ValueChanged<String> onAskCoach;
  final ValueChanged<_Tab> onOpen;
  final VoidCallback onPlanChanged;
  final DateTime? planSince; // null offline: no offers from a read-only copy
  final CoachCheckinApi? checkins; // null: no coach check-ins (tests, and offline)
  final VoidCallback? onEditGoals;
  final DateTime? now; // tests only
  final Map<String, String>? meals; // tests only: today's planned meals
  final Future<(DayFacts, bool)> Function(DateTime today, String? firstMove) loadFacts;
  final Future<List<_Json>> Function() loadTalks;
  final Future<List<DateTime>> Function() loadWeighed;
  final Widget? banner;

  @override
  State<_Today> createState() => _TodayState();
}

/// The day Today set lighter after a bad check-in the evening before; Train opens the same session. "Full session" undoes it.
DateTime? _easyOn;
String get _fullKey => 'full_session:${_iso(DateTime.now())}';
bool _easySession() => _easyOn == _day(DateTime.now()) && !(prefs.getBool(_fullKey) ?? false);

/// Set by a message's Start button: false for the whole session, true for the short one. Today starts it once.
final startAsked = ValueNotifier<bool?>(null);

class _TodayState extends State<_Today> {
  DayFacts? _facts;
  List<DateTime>? _weighed; // days with a weigh-in; null until read, and offline
  List<_Json>? _talks; // what the coach and they talked about; null until read, and offline
  DateTime? _factsFor;

  DateTime get _now => widget.now ?? DateTime.now();
  WeekPlan _week() => weekPlan(widget.data.plan, sessionMinutes: widget.data.input['sessionMinutes'] as int?, estimate: _estimatorOf(widget.data));

  @override
  void initState() {
    super.initState();
    _read();
    startAsked.addListener(_startAsked);
    _nudgeMealsChanged.addListener(_mealsReady);
    if (startAsked.value != null) _startAsked();
  }

  @override
  void dispose() {
    startAsked.removeListener(_startAsked);
    _nudgeMealsChanged.removeListener(_mealsReady);
    super.dispose();
  }

  /// Today's meals were built out of sight, or a meal was swapped: Eat names the new one.
  void _mealsReady() => setState(() {});

  void _startAsked() => WidgetsBinding.instance.addPostFrameCallback((_) async {
        final short = startAsked.value;
        if (short == null || !mounted) return;
        startAsked.value = null;
        // Last night's check-in decides whether this one is lighter; two seconds at most, then it opens as planned.
        if (_facts == null) await widget.loadFacts(_day(_now), null).then((f) => (roughToday(f.$1.today) ?? roughDay(f.$1.yesterday)) != null ? _easyOn = _day(_now) : null).timeout(const Duration(seconds: 2), onTimeout: () => null).catchError((Object _) => null);
        if (!mounted) return;
        final p = _todayPlan(widget.data, _week(), _now), profile = widget.data.profile;
        // An old message, a rest day, a session already done or open on top, or something to read first: Today is enough.
        if (!p.training || widget.logged.contains(_day(_now)) || !(ModalRoute.of(context)?.isCurrent ?? true)) return;
        if (widget.data.plan['medicalHold'] == true || profile['recent_pain'] == true || ((profile['health_flags'] as List?) ?? const []).contains('pregnancy')) return;
        _start(p, short: short);
      });

  @override
  void didUpdateWidget(_Today old) {
    super.didUpdateWidget(old);
    if (old.data != widget.data || _factsFor != _day(_now)) _read();
  }

  /// The next planned session after today, within a week.
  ({String name, String when, int days})? _comingUp(WeekPlan week) {
    final now = _now;
    for (var i = 1; i <= 7; i++) {
      final wd = (now.weekday - 1 + i) % 7 + 1;
      final s = _sessionOn(widget.data, week, wd, now.weekday + i <= 7 ? widget.data.moves : const []);
      if (s != null) return (name: (s.goal['name'] ?? s.goal['goal']) as String, when: i == 1 ? 'tomorrow' : 'on ${_weekdayNames[wd - 1]}', days: i);
    }
    return null;
  }

  /// "That is 2 of 3 this week. Next: Strength on Friday.", for the coach's words when today's session is done.
  String _nextWords() {
    final monday = _monday(_now), per = (widget.data.plan['trainingDaysPerWeek'] as int).clamp(1, 7), c = _comingUp(_week());
    final done = {...widget.logged, _day(_now)}.where((d) => !d.isBefore(monday) && !d.isAfter(_day(_now))).length;
    final of = firstWeekTarget(per, done, _week().days.keys, monday, joinedDay());
    return ['That is ${done >= of ? 'your week done, ' : ''}$done of $of${done >= of ? '' : ' this week'}.', if (c != null) 'Next: ${c.name} ${c.when}.'].join(' ');
  }

  String? _firstMove(_TodayPlan p) => checkInjury(p.ids, widget.data.profile['injuries'] as String?).ids.firstOrNull;

  Future<void> _read() async {
    final today = _day(_now);
    if (_factsFor != today) _facts = null;
    _factsFor = today;
    var before = _facts;
    unawaited(_keptDayFacts(today).then((k) {
      if (mounted && k != null && _facts == null && _factsFor == today) setState(() => _facts = before = k);
    }));
    final (f, foodRead) = await widget.loadFacts(today, _firstMove(_todayPlan(widget.data, _week(), _now)));
    if (mounted && _factsFor == today) setState(() => _facts = mergeFacts(before, _facts, f, foodRead: foodRead));
    if ((roughToday(_facts?.today ?? f.today) ?? roughDay(f.yesterday)) != null) {
      _easyOn = today;
      coachWeekSheet = _weekSheet(widget.data); // the coach reads out the session as it is set now
    }
    final talks = await widget.loadTalks().then<List<_Json>?>((v) => v, onError: (Object _) => null);
    if (mounted && talks != null) setState(() => _talks = talks);
    final weighed = await widget.loadWeighed().then<List<DateTime>?>((v) => v, onError: (Object _) => null);
    if (mounted && weighed != null) setState(() => _weighed = weighed);
  }

  int _sessionsDone = 0; // finished from this page: the coach's card asks the server again after each

  static String get _shortKey => 'short_session:${_iso(DateTime.now())}';

  void _start(_TodayPlan p, {bool short = false, bool full = false}) {
    if (_locked(widget.data)) return; // no way in, whatever asked for it
    if (full) {
      prefs.setBool(_fullKey, true);
      coachWeekSheet = _weekSheet(widget.data);
    }
    final name = (p.goal['name'] ?? p.goal['goal']) as String, wasDone = widget.logged.contains(_day(_now));
    if (sessionOpen(openSessionStart, DateTime.now())) {
      short = prefs.getBool(_shortKey) ?? false; // Continue opens the session as it was started
    } else {
      prefs.setBool(_shortKey, short);
    }
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => SessionScreen(
          reps: _repsFor(widget.data, lighter: short || widget.data.lighter || _easySession()),
          run: p.own ? null : _runOf(widget.data, p.goal, _day(_now), lighter: widget.data.lighter || _easySession(), short: short),
          nextRun: p.own ? null : (rpe, notes) => _nextRun(widget.data, _week(), _day(_now), rpe, notes),
          title: short ? 'Short session: $name' : name,
          serves: p.serves,
          ids: p.ids, // a short setting fits the session to time (fitToTime): the main lifts stay
          level: p.goal['startLevel'] as int,
          blocks: short ? const [] : p.blocks,
          done: widget.logged.contains(_day(_now)),
          onFinish: widget.logged.contains(_day(_now)) ? null : (m) => _log(p, m),
          injury: widget.data.profile['injuries'] as String?,
          sessionMinutes: short ? starterMinutes : widget.data.input['sessionMinutes'] as int?,
          lighter: short || widget.data.lighter || _easySession(),
          medicalHold: widget.data.plan['medicalHold'] == true,
          push: !_keepLight(widget.data),
          next: _nextWords(),
          kind: (p.goal['kind'] as String?) ?? 'strength',
          gym: widget.data.tier == Tier.gym,
          older: _balance(widget.data),
        ),
      ),
    ).then((_) {
      if (!mounted) return;
      final justDone = !wasDone && widget.logged.contains(_day(_now));
      setState(() => _sessionsDone += justDone ? 1 : 0); // back from the session: Start or Continue
      if (justDone) widget.onPlanChanged(); // how it went is saved by now, and pain in it changes this page
    });
  }

  /// Finished in a session: the minutes it took. Ticked without one: the planned length.
  Future<bool> _log(_TodayPlan p, int? spent) => widget.onToggleToday(p.goal['goal'] as String, spent ?? p.minutes);

  Future<void> _tickMove(_TodayPlan p, bool done) async {
    if (done) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (d) => AlertDialog(
          title: const Text('Remove today\'s session?'),
          content: const Text('It will no longer count as done today.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Keep it')),
            FilledButton(onPressed: () => Navigator.pop(d, true), child: const Text('Remove')),
          ],
        ),
      );
      if (ok != true) return;
    }
    await _log(p, null);
  }

  Future<void> _checkIn() async {
    final day = _iso(_day(_now));
    final saved = await showModalBottomSheet<CheckIn>(
      context: context,
      isScrollControlled: true,
      builder: (_) => CheckInSheet(initial: _facts?.today, trained: widget.logged.contains(_day(_now)), onSave: (a) => supabaseCheckIns.save(day, a)),
    );
    if (saved == null) return;
    bumpGame();
    if (mounted && logsWaiting) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text(keptLine)));
    _easyOn = (roughToday(saved) ?? roughDay(_facts?.yesterday)) != null ? _day(_now) : null;
    coachWeekSheet = _weekSheet(widget.data);
    if (mounted) setState(() => _facts = (today: saved, yesterday: _facts?.yesterday, last: _facts?.last, eaten: _facts?.eaten ?? const {}));
  }

  Future<void> _recover() => showModalBottomSheet<void>(
        context: context,
        showDragHandle: true,
        isScrollControlled: true,
        builder: (_) => _RecoverSheet(
          ticked: {for (final h in widget.habits) if (h.$1 == _day(_now)) h.$2},
          onHabit: widget.onHabit,
        ),
      );

  @override
  Widget build(BuildContext context) {
    final data = widget.data, plan = data.plan, logged = widget.logged;
    final now = _now, today = _day(now), monday = _monday(now);
    final week = _week();
    final p = _todayPlan(data, week, now);
    final locked = _locked(data), trains = p.training && !locked;
    final perWeek = (plan['trainingDaysPerWeek'] as int).clamp(1, 7);
    final flags = ((data.profile['health_flags'] as List?) ?? const []);
    final hold = plan['medicalHold'] == true, hurt = data.profile['recent_pain'] == true;

    // The day so far.
    final moved = logged.contains(today);
    bool ticked(String habit) => widget.habits.contains((today, habit));
    final checkedIn = _facts?.today?.values.any((v) => v != null) ?? false;
    final eat = ticked('protein'), recover = ticked('sleep') || ticked('mobility') || checkedIn;
    final move = moved || !trains;
    final left = [move, eat, recover].where((d) => !d).length;

    // The last few days: a missed one gets a smaller start, never a scolding.
    final back = welcomeBack(logged: logged, planSince: widget.planSince, today: now);
    String? missed;
    if (widget.planSince case final since? when back == null && !moved) {
      for (var i = 1; i <= 3 && missed == null; i++) {
        final d = DateTime(today.year, today.month, today.day - i);
        if (logged.contains(d) || d.isBefore(_day(since))) break;
        final moves = d.isBefore(monday) ? const <(int, int)>[] : data.moves;
        if (_sessionOn(data, week, d.weekday, moves) == null) continue;
        // A session done on another day of that week counts: Tuesday instead of Wednesday is not a miss.
        var owed = 0;
        for (var x = _monday(d); !x.isAfter(d); x = DateTime(x.year, x.month, x.day + 1)) {
          if (!x.isBefore(_day(since)) && _sessionOn(data, week, x.weekday, moves) != null) owed++;
          if (logged.contains(x)) owed--;
        }
        if (owed <= 0) break;
        missed = _weekdayNames[d.weekday - 1];
      }
    }
    final comeback = p.training && !moved && !hold && (back != null || missed != null);
    final fresh = logged.isEmpty && widget.planSince != null && now.difference(widget.planSince!).inDays < 14;
    // Joined today, and today is a rest day: the keenest day of all still gets something to do, light and by choice.
    final firstDay = !p.training && logged.isEmpty && !hold && !hurt && !flags.contains('pregnancy') && widget.planSince != null && _day(widget.planSince!) == today;
    final open = widget.now == null && sessionOpen(openSessionStart, now);

    // What comes next, and when.
    final coming = _comingUp(week);
    final next = coming == null ? null : 'Next: ${coming.name} ${coming.when}.';
    final run = p.own ? null : _runOf(data, p.goal, today, lighter: data.lighter || _easySession());
    // What the two of them agreed for a day like this (the first talk, _shared/talk.ts), brought back when one was missed.
    final badDay = _keepLight(data) || _talks == null ? null : rememberedLine(_talks!, 'bad_day_line');

    final name = (p.goal['name'] ?? p.goal['goal']) as String;
    final first = moveGuide[_firstMove(p)]?.name;
    final advice = dayAfterAdvice(comeback ? ({...?_facts?.yesterday}..remove('workout')) : _facts?.yesterday, today: _facts?.today, training: p.training && !moved && !hold && !hurt && !flags.contains('pregnancy'));
    final String title, line;
    if (left == 0 && !locked) {
      title = 'Level. That is today done.';
      line = ['Nothing left to do here.', ?next].join(' ');
    } else if (locked && !moved) {
      title = 'See a doctor first';
      line = lockedNotice;
    } else if (moved) {
      title = p.training ? 'Session done' : 'Extra session done';
      line = p.training ? 'Now eat and recover: that is where it pays off.' : 'Today was a rest day on your plan. Keep tomorrow easy if you are sore.';
    } else if (firstDay) {
      title = 'Start light today, or rest';
      line = ['Your plan has no session today. An easy $starterMinutes minutes is a good way in, and resting is fine too.', ?next].join(' ');
    } else if (!p.training) {
      title = 'Rest is the plan today';
      // Before the first session there is nothing to recover from.
      line = [fresh ? 'Your planned meals and a good night: that is how we start.' : 'Your body adapts between sessions. A rest day counts as a day kept.', ?next].join(' ');
    } else if (comeback) {
      title = back != null ? 'Good to see you. Start small today.' : 'Start small today.';
      line = advice ??
          (back != null
              ? '${back.days == null ? 'It has been a while.' : 'Your last session was ${back.days} days ago.'} Go lighter than last time and build back up over a few sessions.'
              : badDay != null
                  ? 'Nothing from $missed is added on top. We agreed on this for hard days. $badDay'
                  : 'A short session is enough. Nothing from $missed is added on top.');
    } else {
      title = p.minutes == null ? '$name today' : '$name today, ${p.minutes}\u00a0minutes';
      line = hold
          ? 'See a doctor first. Light only until they have cleared you.'
          : hurt
              ? 'Something hurt in a session this week. Stop any move that hurts, and tell the coach.'
              : run != null
                  ? [?advice, if (advice == null && data.lighter) 'Lighter today.', '${runWords(run)}.'].join(' ')
              : (advice != null && _easyOn == _day(DateTime.now()) && !_easySession() ? 'Your full session, as you chose. Stop earlier if it feels heavy.' : advice) ??
                  (data.lighter
                      ? 'Lighter today: one set fewer on each move, and stop with 3 or more reps left.'
                      : fresh
                          ? 'Your first session. It is easy on purpose: it shows the coach where you start.'
                          : _facts?.last != null && first != null
                              ? '$first comes first. Last time: ${_facts!.last!.replaceAll(' ', '\u00A0')}.'
                              : first != null
                                  ? '$first comes first.'
                                  : 'Your plan for ${_weekdayNames[now.weekday - 1]}.');
    }
    final tone = trains ? LevelTone.today : LevelTone.food;
    final short = p.training && (data.input['sessionMinutes'] as int? ?? 60) > starterMinutes;

    final review = ((plan['review'] as List?) ?? const []).cast<_Json>();
    final important = review.where((f) => f['level'] == 'stop' || f['level'] == 'change').toList();
    final stop = important.any((f) => f['level'] == 'stop');
    final goals = (plan['goals'] as List).cast<_Json>();

    final marks = _weekMarks(logged: logged, planned: (d) => _sessionOn(data, week, d, data.moves)?.own == false, // a short add-on day is a bonus, never "missed"
        now: now, since: joinedDay());
    final done = logged.where((d) => !d.isBefore(monday) && d.isBefore(DateTime(monday.year, monday.month, monday.day + 7))).length;
    final target = firstWeekTarget(perWeek, done, week.days.keys, monday, joinedDay());
    final weeks = weekStreak(logged, monday, perWeek).weeks;
    final keeps = weekKeptAt(perWeek);

    const gap = SizedBox(height: 14);
    return LevelPage(
      tone: tone,
      off: left / 3,
      banner: widget.banner,
      kicker: '${_weekdayNames[now.weekday - 1]}, ${now.day} ${_months[now.month - 1]}',
      title: title,
      subtitle: line,
      actions: moved
          ? const []
          : [
              if (locked)
                LevelButton('A doctor has cleared me', tone: tone, onPressed: () => _askCleared(context, data, widget.onPlanChanged))
              else if (open)
                ...[
                  LevelButton('Continue', tone: tone, onPressed: () => _start(p)),
                  // Opening it is not doing it: the choice stays until it is taken.
                  if (advice != null && !data.lighter && _easySession()) LevelLink('Full session', tone: tone, onPressed: () => _start(p, full: true)),
                ]
              else if (firstDay)
                LevelButton('Start $starterMinutes minutes', tone: tone, onPressed: () => _start(p, short: true))
              else if (!p.training) ...[
                LevelLink('I feel like moving', tone: tone, onPressed: () => _start(p, short: true)),
              ]
              else if (comeback) ...[
                LevelButton(short ? 'Start $starterMinutes minutes' : 'Start workout', tone: tone, onPressed: () => _start(p, short: short)),
                // Two choices, never three: they fit one line, and feeling unwell matters most after a long absence.
                if (short && back == null && p.minutes != null)
                  LevelLink('All ${p.minutes} minutes', tone: tone, onPressed: () => _start(p))
                else
                  LevelLink('I am unwell', tone: tone, onPressed: () => widget.onAskCoach('I am unwell today. Should I train?')),
              ] else ...[
                LevelButton('Start workout', tone: tone, onPressed: () => _start(p)),
                if (advice != null && !data.lighter && (roughToday(_facts?.today) ?? roughDay(_facts?.yesterday)) != null)
                  LevelLink('Full session', tone: tone, onPressed: () => _start(p, full: true))
                else if (short) LevelLink('Only $starterMinutes min?', tone: tone, onPressed: () => _start(p, short: true)),
              ],
            ],
      children: [
        const UpdateBanner(),
        // A safety note comes before anything to do.
        if (stop) ...[_ReviewRow(review: review, important: important), const SizedBox(height: 6)],
        LevelStep(
          title: trains ? 'Move' : 'Rest',
          // The same number as the button above.
          detail: trains ? [name, if (comeback && short) '$starterMinutes minutes is enough' else if (p.minutes != null) '${p.minutes} minutes'].join(', ') : locked ? 'Take it easy until a doctor has seen you' : 'Or an easy walk of 20 to 30 minutes',
          done: move,
          onTick: (trains || moved) && !widget.saving ? () => _tickMove(p, moved) : null,
          onOpen: () => widget.onOpen(_Tab.workout),
        ),
        LevelStep(title: 'Eat', detail: review.any((f) => f['id'] == 'kidney_protein') ? 'The meals your doctor or dietitian gave you' : (_facts == null ? null : eatAdvice(widget.meals ?? _nudgeMeals(plan)[now.weekday] ?? const {}, _facts!.eaten, now, trained: moved, preUntil: p.training ? switch (plan['schedule']) { {'trainingTime': 'early_morning'} => 6, {'trainingTime': 'midday'} => 13, _ => null } : null)) ?? 'Your planned meals, with protein in each', done: eat, onTick: () => widget.onHabit('protein'), onOpen: () => widget.onOpen(_Tab.diet)),
        LevelStep(
          title: 'Recover',
          detail: ticked('sleep')
              ? 'Slept 7 hours or more'
              : ticked('mobility')
                  ? 'Stretched today'
                  : checkedIn
                      ? 'Told the coach how today went'
                      : recoverAdvice(now, light: _keepLight(data), trainsTomorrow: !locked && coming?.days == 1),
          done: recover,
          onTick: _recover,
          onOpen: _recover,
        ),
        if (_weighed case final weighed? when !_keepLight(data) && !important.any((f) => f['id'] == 'kidney_protein') && weighInDue(weightGoal: plan['weightGoal'] as String?, weighed: weighed, since: widget.planSince, now: now))
          _LinkRow(
            title: 'Weigh in this morning',
            detail: 'Before breakfast. 2 or 3 mornings a week are enough.',
            onTap: () {
              _openWeighIn = true;
              widget.onOpen(_Tab.progress);
            },
          ),
        _LinkRow(
          title: checkedIn ? 'Your coach on today' : 'How is today going?',
          // An answer, not "Saved" (docs/design/COACH_JOURNEY_2027.md).
          detail: checkedIn ? checkInReply(_facts?.today, light: _keepLight(data), nap: now.hour < 15, open: trains && !moved, next: locked ? null : coming, week: locked ? null : (done: done, of: target), ownMeals: review.any((f) => f['id'] == 'kidney_protein')) ?? 'Saved. Tap to change it.' : 'Energy, sleep, soreness, food. A few taps.',
          onTap: _checkIn,
        ),
        // The coach's question for today, when the person's logs give one (coach_checkin.dart). Asked again after a session: pain in it comes first.
        if (widget.checkins case final api?)
          CoachCheckinCard(key: ValueKey(_sessionsDone), api: api, onPlanChanged: widget.onPlanChanged, onEditGoals: widget.onEditGoals, onLogWorkout: () => widget.onOpen(_Tab.calendar), onPhotos: () {
            _openPhotos = true;
            widget.onOpen(_Tab.progress);
          }),
        const SizedBox(height: 22),
        LevelHeading('This week', fact: locked ? null : weekSessions(done, target)),
        LevelWeek(marks: marks, today: now.weekday - 1, onDay: (_) => widget.onOpen(_Tab.calendar)),
        const SizedBox(height: 8),
        Text(
          locked
              ? 'Nothing is counted against you while you wait for the doctor.'
              : target < perWeek
              ? 'A short first week. Every session counts.'
              : weeks == 0
              ? (done >= keeps ? 'This week is kept.' : '${_count(keeps)} ${keeps == 1 ? 'session keeps' : 'sessions keep'} the week.')
              : '${_count(weeks)} ${weeks == 1 ? 'week' : 'weeks'} kept.${perWeek > 1 ? ' One missed day a week never breaks it.' : ''}',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
        ),
        // What was agreed comes back on the days it matters, and the coach says when it is back.
        if (_talks case final talks?)
          _LinkRow(
            title: 'You and your coach',
            detail: switch (_keepLight(data) ? null : agreedNow(talks, now)) {
              final a? => 'What we agreed: $a',
              _ => _nextTalkLine(talks, joinedDay() ?? widget.planSince, now, done: logged.any((d) => !d.isBefore(monday))),
            },
            onTap: () => widget.onOpen(_Tab.talks),
          ),
        gap,
        // One way to find the level at a time: when the plan has level tests, the coach's test card asks instead.
        // Not before a doctor has cleared them: the check asks what someone can do, and moves the plan up.
        if (!_keepLight(data) && !data.assessed.contains(goals.first['goal']) && data.levels.containsKey(goals.first['goal']) &&
            (widget.checkins == null || ((plan['levelTests'] as List?) ?? const []).isEmpty)) ...[
          _LevelPrompt(goalName: (goals.first['name'] ?? goals.first['goal']) as String, onTap: () => widget.onOpen(_Tab.workout)),
          gap,
        ],
        if (important.isNotEmpty && !stop) ...[_ReviewRow(review: review, important: important), gap],
        if (widget.now == null) _ReadCard(slugs: readsFor(trainingDay: p.training, fresh: fresh, ownMeals: review.any((f) => f['id'] == 'kidney_protein')), day: today),
      ],
    );
  }
}

/// Two honest ways to recover: a bad night still leaves one. "How is today going?" on Today counts as well.
class _RecoverSheet extends StatefulWidget {
  const _RecoverSheet({required this.ticked, required this.onHabit});
  final Set<String> ticked;
  final ValueChanged<String> onHabit;

  @override
  State<_RecoverSheet> createState() => _RecoverSheetState();
}

class _RecoverSheetState extends State<_RecoverSheet> {
  late final _on = {...widget.ticked};

  void _tick(String habit) {
    widget.onHabit(habit);
    setState(() => _on.contains(habit) ? _on.remove(habit) : _on.add(habit));
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('Recover', style: t.titleLarge),
          const SizedBox(height: 4),
          Text('Either one is enough for today.', style: t.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
          const SizedBox(height: 8),
          for (final (id, title, detail) in const [
            ('sleep', 'I slept 7 hours or more', 'What most adults need'),
            ('mobility', 'I stretched for a few minutes', 'Slow and easy, no pain'),
          ])
            LevelStep(title: title, detail: detail, done: _on.contains(id), onTick: () => _tick(id), onOpen: () => _tick(id)),
        ]),
      ),
    );
  }
}

