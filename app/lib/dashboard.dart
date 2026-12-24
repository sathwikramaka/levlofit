// Dashboard v2: a bento of real numbers. Today first (one action), then the week, then fuel, body and coach,
// then goals and learning. Nothing here is decorative: every figure comes from the plan or the user's own logs.
import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;


import 'package:flutter/foundation.dart' show defaultTargetPlatform, kIsWeb, kReleaseMode, TargetPlatform;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

import 'account.dart';
import 'app_version.dart' show appBuild, appVersion;
import 'avatar.dart';
import 'body_check.dart';
import 'checkin.dart';
import 'coach_chat.dart';
import 'coach_checkin.dart';
import 'diet_plan.dart';
import 'diet_view.dart';
import 'exercise_guide.dart' show moveGuide;
import 'exercises.dart';
import 'coach_nudges.dart';
import 'game.dart' show GameCard, bumpGame, gameRefresh, syncGame;
import 'story.dart' show StoryViewer, openWeekStory, weekStory;
import 'food_diary.dart' show EmptyFoodsText, FoodCredit, FoodDiaryScreen, diaryTotals, entryFromRow, foodDataPendingText, isoDay, matchesFoodQuery, neverOfferedFoodTags, supabaseDiary;
import 'handbook.dart';
import 'hybrid_rules.dart';
import 'home_widget.dart';
import 'icons.dart';
import 'icon_tile.dart';
import 'main.dart';
import 'mark.dart';
import 'motion_widgets.dart' show EmptyArt, EmptyState, WaterLevel;
import 'your_day.dart' show YourDayCard;
import 'move_animation.dart' show DemoFigure, demoFigure;
import 'offline_cache.dart';
import 'onboarding.dart';
import 'progression.dart' show Pain, fewerDaysOffer, liftProgress, painFromNotes, painNote, setLabel, welcomeBack;
import 'dashboard_layout.dart';
import 'reminders.dart';
import 'level_up.dart';
import 'rewards.dart';
import 'session.dart';
import 'share_card.dart';
import 'steps.dart' show StepsCard, healthPermissionScreenRequested, onHealthRationale;
import 'supplement_guide.dart';
import 'swaps.dart';
import 'theme.dart';
import 'tools.dart';
import 'update_check.dart';
import 'weekly_report.dart';
import 'workout_prefs.dart' show WorkoutPrefsSection;
import 'week_schedule.dart' show HybridBalance, WeekPlan, addOnLine, firstWeekTarget, goalKind, hybridBalance, hybridSwitch, kindWord, trainingTimeLabel, trainingTimeOptions, weekPlan;

part 'dashboard_calendar.dart';
part 'dashboard_diet.dart';
part 'dashboard_hybrid.dart';
part 'dashboard_progress.dart';
part 'dashboard_menu.dart';
part 'dashboard_tabs.dart';

typedef _Json = Map<String, dynamic>;

const _days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

DateTime _day(DateTime d) => DateTime(d.year, d.month, d.day);
DateTime _monday(DateTime d) => _day(d).subtract(Duration(days: d.weekday - 1));
String _iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';


/// Weekday (1 = Monday) to the session trained that day; rest days are absent.
/// Every planned session, including the engine's extra strength sessions, gets a day (week_schedule.dart).
Map<int, _Json?> _schedule(_Json plan) => weekPlan(plan).days;

const _weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/// A rest day's line on Today, said the way a coach would (14-day audit: it read "Sleep, walk and eat well." for
/// everyone): what to do today with their own protein figure, and which session comes next and when.
String restDayLine({required int today, required Map<int, String> sessions, int? proteinG}) {
  final eat = proteinG == null ? 'eat to your plan' : 'reach your $proteinG g of protein';
  final now = 'Recovery day: walk 20 to 30 minutes, $eat and sleep 7 hours or more.';
  for (var step = 1; step <= 7; step++) {
    final d = (today - 1 + step) % 7 + 1;
    final name = sessions[d];
    if (name == null) continue;
    return '$now Next: $name ${step == 1 ? 'tomorrow' : 'on ${_weekdayNames[d - 1]}'}.';
  }
  return now;
}

/// The dashboard's rows as the server sends them, kept as the offline copy.
typedef _Rows = ({_Json profile, _Json latest, List<Object?> results});

typedef _Data = ({
  String? name,
  _Json profile,
  _Json plan,
  _Json input,
  Map<String, _Json> levels,
  List<_Json> proteins,
  Tier tier,
  Set<String> assessed, // goals with a level check on record
  Map<DateTime, int> water, // ml drunk per day, last 30 days (daily-goal streak)
  Set<(DateTime, String)> habits, // hand-ticked habits, last 30 days
  Map<String, String> swaps, // today's confirmed coach swaps, move id -> replacement (swaps.dart)
  bool lighter, // today's session made lighter with Levlofit AI (swaps.dart)
  List<(int, int)> moves, // this week's sessions moved with Levlofit AI, (from, to) weekday (swaps.dart)
});

/// Greeting for the dashboard header, by local time of day. One line per day from each set, so it changes day to day
/// without flickering between rebuilds. The name follows it.
String greetingFor(DateTime now) {
  final h = now.hour;
  final options = h < 5
      ? const ['Up late', 'Burning the midnight oil', 'Still up']
      : h < 12
          ? const ['Good morning', 'Morning', 'Rise and shine']
          : h < 17
              ? const ['Good afternoon', 'Afternoon', 'Hope the day is going well']
              : h < 22
                  ? const ['Good evening', 'Evening', 'Welcome back']
                  : const ['Winding down', 'Late evening', 'Almost bedtime'];
  final dayOfYear = now.difference(DateTime(now.year)).inDays;
  return options[dayOfYear % options.length];
}

/// Every place the side menu can take you. The shell swaps the body; the menu stays the same everywhere.
enum _Tab { home, more, workout, hybrid, protocol, diet, hydration, habits, calendar, progress, foods, foodDiary, bmi, handbook, library, glossary, reminders, settings, profile }

/// A back arrow on every page that is not on the bottom bar; the bar's own tabs need none.
class _ShellMenu extends StatelessWidget {
  const _ShellMenu();

  @override
  Widget build(BuildContext context) {
    final back = context.dependOnInheritedWidgetOfExactType<_BackScope>()?.onBack;
    return back == null ? const SizedBox.shrink() : Center(child: BackButton(onPressed: back));
  }
}

class _BackScope extends InheritedWidget {
  const _BackScope({required this.onBack, this.onBar = false, required super.child});
  final VoidCallback? onBack;
  final bool onBar;

  @override
  bool updateShouldNotify(_BackScope old) => old.onBack != onBack || old.onBar != onBar;
}

/// The bottom bar: five places, always in the same spot, always named. Pages above it never slide under it.
const _barTabs = [(_Tab.home, 'Today', LvIcons.house), (_Tab.workout, 'Workout', LvIcons.barbell), (_Tab.diet, 'Diet', LvIcons.forkKnife), (_Tab.progress, 'Progress', LvIcons.chartLineUp), (_Tab.more, 'More', LvIcons.list)];

/// The bar tab to light for [tab], given the pages the user came from ([back], oldest first): a bar page lights itself;
/// another page lights the bar page it was opened from (Workout's link to Hybrid training keeps Workout lit), and
/// otherwise More, where the menu lists it.
_Tab _litBarTab(_Tab tab, List<_Tab> back) {
  bool onBar(_Tab t) => _barTabs.any((b) => b.$1 == t);
  if (onBar(tab)) return tab;
  return back.isNotEmpty && onBar(back.first) ? back.first : _Tab.more;
}

/// [_litBarTab] by name, for tests (the page enum is private).
@visibleForTesting
String litBarTabForTest(String tab, List<String> back) => _litBarTab(_Tab.values.byName(tab), [for (final b in back) _Tab.values.byName(b)]).name;

class _BottomBar extends StatelessWidget {
  const _BottomBar({required this.current, required this.onSelect});
  final _Tab current;
  final ValueChanged<_Tab> onSelect;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final lit = _barTabs.any((b) => b.$1 == current) ? current : _Tab.more; // pages reached from More keep More lit
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.2,
      child: DecoratedBox(
        decoration: BoxDecoration(color: c.surface, border: Border(top: BorderSide(color: c.outline))),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 64,
            child: Row(children: [
              for (final (tab, label, icon) in _barTabs)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: tab == lit,
                    label: label,
                    excludeSemantics: true,
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        onSelect(tab);
                      },
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        AnimatedContainer(
                          duration: motion(context, Motion.short),
                          width: 52,
                          height: 28,
                          decoration: BoxDecoration(color: tab == lit ? c.primary.withValues(alpha: 0.16) : Colors.transparent, borderRadius: BorderRadius.circular(14)),
                          // The current tab's icon fills in (Phosphor Fill), the rest stay line icons.
                          child: Icon(tab == lit ? LvIcons.filled(icon) : icon, size: 22, color: tab == lit ? c.tertiary : c.onSurfaceVariant),
                        ),
                        const SizedBox(height: 3),
                        Text(label, maxLines: 1, style: TextStyle(fontSize: 12, height: 1.2, fontWeight: tab == lit ? FontWeight.w600 : FontWeight.w500, color: tab == lit ? c.onSurface : c.onSurfaceVariant)),
                      ]),
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

@visibleForTesting
Widget bottomBarForTest({ValueChanged<String>? onTap}) => _BottomBar(current: _Tab.home, onSelect: (t) => onTap?.call(t.name));

class Dashboard extends StatefulWidget {
  const Dashboard({super.key});

  @override
  State<Dashboard> createState() => _DashboardState();
}

class _DashboardState extends State<Dashboard> {
  late Future<_Data> _data = _load();
  Set<DateTime> _logged = {}; // days with a logged session, last 8 weeks
  DateTime? _planSince; // when the current plan was built; the fewer-days rule only counts weeks inside it
  Map<DateTime, int> _minutes = {}; // minutes trained on those days, when known
  Map<DateTime, String> _goalByDay = {}; // the goal each logged day was trained for (strength and running balance)
  bool _saving = false;
  _Data? _loaded; // for the menu, which can open before or after the first load
  DateTime? _offlineAt; // set while showing the saved copy because the server could not be reached
  _Tab _tab = _Tab.home;
  final _fabUp = ValueNotifier(true); // the AI button tucks away while the page scrolls down, so it never sits on what you read
  final _back = <_Tab>[]; // pages to return to, for tabs opened from another page rather than the menu

  String get _uid => supabase.auth.currentUser!.id;

  @override
  void initState() {
    super.initState();
    // A tapped nudge opens what it is about: the week in Progress, Levlofit AI, or the meal in Diet.
    Reminders.tapped.addListener(_onReminderTap);
    Reminders.launchedFrom().then(_openFor, onError: (Object _) {});
    // Health Connect opens the app from its permission screens to show why steps are read: show the privacy policy.
    healthPermissionScreenRequested().then((asked) {
      if (asked && mounted) showPrivacyPolicy(context);
    });
    onHealthRationale(() {
      if (mounted) showPrivacyPolicy(context);
    });
    swapsChanged.addListener(_reloadForSwap);
    gameRefresh.addListener(_replanNudges);
    _nudgeMealsChanged.addListener(_replanNudges);
    _resumed; // start listening
  }

  // A swap confirmed in Levlofit AI changes today's session: load it again.
  void _onReminderTap() {
    final title = Reminders.tapped.value;
    if (title == null) return;
    Reminders.tapped.value = null; // so the same reminder tapped again next time still notifies
    _openFor(title);
  }

  void _openFor(String? title) {
    if (title == null || !mounted) return;
    // A coach message: "coach:<kind>" (reminders.dart).
    switch (title) {
      case 'coach:morning' || 'coach:workout' || 'coach:missed':
        _go(_Tab.workout);
      case 'coach:lunch' || 'coach:dinner':
        _go(_Tab.diet);
      case 'coach:water':
        _go(_Tab.hydration);
      case 'coach:progress':
        _go(_Tab.progress);
    }
    if (title == recapTitle || title == 'coach:weekly') {
      openWeekStory.value = true; // Progress plays the week's story when it opens
      _go(_Tab.progress);
    }
    if (title == coachTitle) openCoach(context, prompt: 'What does today hold for me?');
    if (mealTitles.contains(title)) _go(_Tab.diet);
  }

  // A log, a new week of meals or coming back to the app: the coach messages are written again.
  late final _resumed = AppLifecycleListener(onResume: _replanNudges);
  Timer? _replan;
  void _replanNudges() {
    _replan?.cancel();
    _replan = Timer(const Duration(seconds: 2), () {
      if (_loaded case final d? when mounted) _scheduleReminders(d);
    });
  }

  void _reloadForSwap() {
    if (!mounted) return;
    setState(() {
      _data = _load();
    });
  }

  @override
  void dispose() {
    swapsChanged.removeListener(_reloadForSwap);
    gameRefresh.removeListener(_replanNudges);
    _nudgeMealsChanged.removeListener(_replanNudges);
    _resumed.dispose();
    _replan?.cancel();
    Reminders.tapped.removeListener(_onReminderTap);
    _fabUp.dispose();
    super.dispose();
  }

  // Device-local, per user: card layout, the tasks that make up the daily goal, the last celebrated day.
  late List<CardPref> _layout = mergeLayout(decodeLayout(prefs.getString('dashboard_layout:$_uid')));
  late Set<String> _dailyTasks = {...?prefs.getStringList('daily_goal:$_uid')}.ifEmpty(defaultDailyTasks);
  late String? _celebrated = prefs.getString('celebrated_day:$_uid');

  Future<void> _customise() => showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        builder: (_) => DashboardCustomiser(
          initial: _layout,
          onChanged: (l) {
            prefs.setString('dashboard_layout:$_uid', encodeLayout(l));
            setState(() => _layout = l);
          },
        ),
      );

  Future<void> _chooseTasks() async {
    final d = _loaded;
    if (d == null) return;
    final habits = _habitList(d, _logged, d.habits, d.water);
    final chosen = await showModalBottomSheet<Set<String>>(context: context, isScrollControlled: true, showDragHandle: true, builder: (_) => _DailyGoalSheet(habits: habits, chosen: _dailyTasks));
    if (chosen == null || chosen.isEmpty) return;
    prefs.setStringList('daily_goal:$_uid', chosen.toList());
    if (mounted) setState(() => _dailyTasks = chosen);
  }

  void _onCelebrated(int streak) {
    final key = dayKey(DateTime.now());
    prefs.setString('celebrated_day:$_uid', key);
    _celebrated = key; // no rebuild needed: the card already showed it
  }

  /// Everything the dashboard shows, from the server.
  Future<_Rows> _fetchRows(DateTime now) async {
    final [profile, latest] = await Future.wait([
      supabase.from('profiles').select('display_name, sex, birth_year, height_cm, weight_kg, equipment, equipment_items, injuries, health_flags, days_per_week, session_minutes, water_target_ml, avatar').eq('id', _uid).single(),
      supabase.from('generated_plans').select('plan, input, created_at').eq('user_id', _uid).order('created_at', ascending: false).limit(1).single(),
    ]).timeout(const Duration(seconds: 8)); // a dead network can hang far longer; then the saved copy opens instead
    final goals = ((latest['plan'] as _Json)['goals'] as List).cast<_Json>();
    final results = await Future.wait<Object?>([
      supabase.from('curriculum_levels').select('goal, level, title, practice, advance_when, coach_recommended, source').inFilter('goal', [for (final g in goals) g['goal']]),
      _proteinSources(latest['plan'] as _Json),
      // 7 weeks for the rings and week strip, and at least a full 66-day challenge for Level up.
      supabase.from('workout_logs').select('performed_on, duration_min, goal, notes').eq('user_id', _uid).gte('performed_on', _iso(_day(now).subtract(const Duration(days: levelUpWindow + 7)))),
      supabase.from('goal_levels').select('goal').eq('user_id', _uid),
      supabase.from('water_intake').select('taken_at, ml').eq('user_id', _uid).gte('taken_at', _day(now).subtract(const Duration(days: levelUpWindow - 1)).toUtc().toIso8601String()),
      supabase.from('habit_logs').select('day, habit').eq('user_id', _uid).gte('day', _iso(_day(now).subtract(const Duration(days: levelUpWindow - 1)))),
    ]);
    return (profile: profile, latest: latest, results: results);
  }

  /// [server]: rows already on their way, when the saved copy opened first.
  Future<_Data> _load({Future<_Rows>? server}) async {
    final now = DateTime.now();
    final rowsToCome = server ?? _fetchRows(now);
    late _Json profile, latest;
    late List<Object?> results;
    Map<String, dynamic>? saved;
    try {
      (profile: profile, latest: latest, results: results) = await (_loaded == null ? rowsToCome.timeout(savedCopyAfter) : rowsToCome);
      _offlineAt = null;
    } on PostgrestException {
      rethrow; // the server answered: not an offline case
    } on AuthException {
      rethrow;
    } catch (_) {
      // No or slow connection: show the last plan the server sent, read-only (offline_cache.dart). Rows that come after
      // all take its place.
      final copy = await readOfflineRows(_uid);
      if (copy == null) {
        (profile: profile, latest: latest, results: results) = await rowsToCome;
        _offlineAt = null;
      } else {
        saved = copy.rows;
        profile = (copy.rows['profile'] as Map).cast<String, dynamic>();
        latest = (copy.rows['latest'] as Map).cast<String, dynamic>();
        results = copy.rows['results'] as List;
        _offlineAt = copy.at;
        unawaited(rowsToCome.then((_) {
          if (mounted) setState(() { _data = _load(server: rowsToCome); });
        }, onError: (Object _) {}));
      }
    }
    final plan = planForHealth(latest['plan'] as _Json, latest['input'] as _Json?, profile['health_flags'] as List?);
    final goals = (plan['goals'] as List).cast<_Json>();
    // Until a figure is picked on a move page, demonstrations follow the profile.
    if (!prefs.containsKey(demoFigureKey)) demoFigure.value = profile['sex'] == 'female' ? DemoFigure.woman : DemoFigure.man;
    if (profile['avatar'] == 'photo' && _offlineAt == null) profile['avatar_url'] = await avatarPhotoUrl(_uid);
    // This week's confirmed changes. They never fail: a failed read shows the session as planned.
    final week = _iso(_monday(now));
    final (Map<String, String> swaps, bool lighter, List<(int, int)> moves) = saved == null
        ? await (loadSwaps(_iso(now)), loadLighter(_iso(now)), loadSessionMoves(week, _iso(_monday(now).add(const Duration(days: 6))))).wait
        : savedChanges(saved['changes'], _iso(now), week);
    if (saved == null) {
      unawaited(saveOfflineRows(_uid, {
        'profile': profile, 'latest': latest, 'results': results,
        'changes': {'day': _iso(now), 'week': week, 'swaps': swaps, 'lighter': lighter, 'moves': [for (final m in moves) [m.$1, m.$2]]},
      }));
    }
    final water = <DateTime, int>{};
    for (final r in (results[4] as List).cast<_Json>()) {
      final d = _day(DateTime.parse(r['taken_at'] as String).toLocal());
      water[d] = (water[d] ?? 0) + (r['ml'] as int);
    }
    final rows = (results[0] as List).cast<_Json>();
    final logs = (results[2] as List).cast<_Json>();
    _logged = {for (final r in logs) DateTime.parse(r['performed_on'] as String)};
    // Pain in a session of the last 7 days: Today then gives no advice about training harder or lighter.
    profile['recent_pain'] = logs.any((r) =>
        const {Pain.mild, Pain.stopped}.contains(painFromNotes(r['notes'] as String?)) && now.difference(DateTime.parse(r['performed_on'] as String)).inDays <= 7);
    _planSince = DateTime.tryParse((latest['created_at'] as String?) ?? '')?.toLocal(); // older offline copies lack it: no offer
    _minutes = {for (final r in logs) if (r['duration_min'] != null) DateTime.parse(r['performed_on'] as String): r['duration_min'] as int};
    _goalByDay = {for (final r in logs) if (r['goal'] != null) DateTime.parse(r['performed_on'] as String): r['goal'] as String};
    _loaded = (
      name: profile['display_name'] as String?,
      profile: profile,
      plan: plan,
      input: (latest['input'] as _Json?) ?? const <String, dynamic>{},
      levels: {
        for (final r in rows)
          if (goals.any((g) => g['goal'] == r['goal'] && g['startLevel'] == r['level'])) r['goal'] as String: r,
      },
      proteins: (results[1] as List).cast<_Json>(),
      tier: tierFor(profile['equipment'] as String?, profile['equipment_items'] as List?),
      assessed: {for (final r in (results[3] as List).cast<_Json>()) r['goal'] as String},
      water: water,
      habits: {for (final r in (results[5] as List).cast<_Json>()) (DateTime.parse(r['day'] as String), r['habit'] as String)},
      swaps: swaps,
      lighter: lighter,
      moves: moves,
    );
    _scheduleReminders(_loaded!);
    try {
      coachWeekSheet = _weekSheet(_loaded!);
    } catch (_) {} // the coach then says to open Workout; never blocks the dashboard
    return _loaded!;
  }

  /// Re-arms reminders for the current plan. Never blocks or breaks the dashboard.
  Future<void> _scheduleReminders(_Data d) async {
    try {
      // The user's own reminders are optional: a failed read (or the table not there yet) applies the built-in ones
      // and leaves any scheduled custom ones as they are (null), never cancelling them as if they were deleted.
      final custom = await loadCustomReminders().then<List<CustomReminder>?>((l) => l, onError: (Object _) => null);
      final settings = await loadReminderPrefs();
      // Offline or a failed read: the messages already on the phone stay as they are (null).
      final facts = _offlineAt != null || !settings.enabled ? null : await _nudgeFacts(d, settings).then<NudgeFacts?>((f) => f, onError: (Object _) => null);
      List<Nudge>? nudges;
      if (facts != null) {
        final now = DateTime.now(), key = 'nudges_today:$_uid', saved = prefs.getStringList(key) ?? const <String>[];
        final sent = sentToday(saved, now);
        nudges = planNudges(facts, loadNudgePrefs(), now, sent: sent);
        await prefs.setStringList(key, todaysNudges(sent, nudges, saved, now));
      }
      await Reminders.apply(settings, custom: custom, nudges: nudges, inApp: _inApp);
    } catch (_) {}
  }

  /// What the coach messages may use (coach_nudges.dart): last week, this one and the next, and what is logged so far.
  Future<NudgeFacts> _nudgeFacts(_Data d, ReminderPrefs settings) async {
    final now = DateTime.now(), today = _day(now), monday = _monday(now);
    final [sets as List, food as List, water as List] = await Future.wait<dynamic>([
      supabase.from('set_logs').select('exercise_id, performed_on, reps, kg').eq('user_id', _uid).order('performed_on', ascending: false).limit(300),
      supabase.from('food_log').select('day, meal').eq('user_id', _uid).order('day', ascending: false).limit(30),
      supabase.from('water_intake').select('ml').eq('user_id', _uid).gte('taken_at', today.toUtc().toIso8601String()),
    ]);
    final lifts = liftFacts(sets.cast<_Json>(), _iso(today));
    final week = weekPlan(d.plan, sessionMinutes: d.input['sessionMinutes'] as int?, estimate: sessionEstimator(d.tier, kitOf(d.profile)));
    final sessions = <DateTime, NudgeSession>{};
    for (var i = -7; i < 14; i++) {
      final day = DateTime(monday.year, monday.month, monday.day + i);
      final s = _sessionOn(d, week, day.weekday, i >= 0 && i < 7 ? d.moves : const []);
      if (s == null) continue;
      final ids = checkInjury(s.ids, d.profile['injuries'] as String?).ids;
      final first = ids.isEmpty ? null : (day == today ? d.swaps[ids.first] : null) ?? ids.first;
      sessions[day] = (name: (s.goal['name'] ?? s.goal['goal'] ?? 'Your session') as String, first: moveGuide[first]?.name, last: lifts.last[first]);
    }
    final active = [..._logged, ...d.water.keys, for (final h in d.habits) h.$1, for (final f in food) DateTime.parse(f['day'] as String), if (water.isNotEmpty) today]..sort();
    return (
      name: d.name,
      sessions: sessions,
      logged: _logged,
      active: active.lastOrNull,
      since: _planSince,
      best: lifts.best == null ? null : '${moveGuide[lifts.best!.id]?.name ?? 'Your lift'}, ${lifts.best!.kg}',
      workoutAt: settings.workout,
      weighIn: settings.weighInWeekday,
      meals: _nudgeMeals(d.plan),
      eaten: {for (final f in food) if (f['day'] == _iso(today)) f['meal'] as String},
      waterMl: water.fold(0, (n, r) => n + (r['ml'] as int)),
      // Fixed water reminders chosen: the coach adds none.
      waterTarget: settings.waterEveryH != null ? 0 : waterTarget(d.profile),
      noTraining: d.plan['medicalHold'] == true || d.profile['recent_pain'] == true || ((d.profile['health_flags'] as List?) ?? const []).contains('pregnancy'),
    );
  }

  /// In-app reminder banner: drops in from the top with the Levlofit chime, then leaves on its own.
  void _inApp(String title, String body) {
    if (!mounted) return;
    final overlay = Overlay.of(context);
    late OverlayEntry entry;
    entry = OverlayEntry(builder: (_) => _ReminderBanner(title: title, body: body, onDone: () => entry.remove()));
    overlay.insert(entry);
  }

  /// Best protein-per-calorie foods from IFCT 2017 that pass this plan's diet and allergy filters.
  Future<List<_Json>> _proteinSources(_Json plan) async {
    final food = plan['nutrition'] as _Json;
    final excluded = (food['excludedFoodTags'] as List).cast<String>();
    final custom = ((food['customExclusions'] as List?) ?? const []).cast<String>();
    final rows = await supabase
        .from('foods')
        .select('name, name_hi, tags, kcal, protein_g')
        .eq('suggestible', true)
        .gte('protein_g', 15) // a real protein source per 100 g; leafy greens rank high per kcal but not per plate
        .not('food_group', 'in', '("Condiments and Spices","Edible Oils and Fats","Sugars")')
        .not('tags', 'ov', '{${excluded.join(',')}}');
    bool mentions(_Json f, String term) => '${f['name']} ${f['name_hi'] ?? ''} ${(f['tags'] as List).join(' ')}'.toLowerCase().contains(term);
    final allowed = [for (final f in rows) if (!custom.any((t) => mentions(f, t))) f]
      ..sort((a, b) => ((b['protein_g'] as num) / (b['kcal'] as num)).compareTo((a['protein_g'] as num) / (a['kcal'] as num)));
    // One entry per food family ("Rajmah, red" and "Rajmah, brown" collapse) keeps the list useful.
    final seen = <String>{};
    return [for (final f in allowed) if (seen.add((f['name'] as String).split(',').first)) f].take(6).toList();
  }

  /// Logs today's session, or removes it again. Writes to workout_logs under the user's own row policy.
  /// Returns whether the change was saved. Logging is idempotent: a day already logged elsewhere (the calendar) is
  /// not logged twice.
  Future<bool> _toggleToday(String goal, int? minutes) async {
    if (_saving) return false;
    final today = _day(DateTime.now());
    final done = _logged.contains(today);
    setState(() => _saving = true);
    HapticFeedback.mediumImpact();
    try {
      if (done) {
        await supabase.from('workout_logs').delete().eq('user_id', _uid).eq('performed_on', _iso(today));
        if (mounted) {
          setState(() {
            _logged = {..._logged}..remove(today);
            _minutes = {..._minutes}..remove(today);
            _goalByDay = {..._goalByDay}..remove(today);
          });
        }
      } else {
        final existing = await supabase.from('workout_logs').select('id').eq('user_id', _uid).eq('performed_on', _iso(today)).limit(1);
        if (existing.isEmpty) {
          await supabase.from('workout_logs').insert({'user_id': _uid, 'performed_on': _iso(today), 'goal': goal, 'duration_min': minutes});
        }
        if (mounted) {
          setState(() {
            _logged = {..._logged, today};
            if (minutes != null) _minutes = {..._minutes, today: minutes};
            _goalByDay = {..._goalByDay, today: goal};
          });
        }
      }
      bumpGame();
      return true;
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
      return false;
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  /// Menu navigation: a fresh start, so the back stack is cleared.
  void _go(_Tab tab) {
    _back.clear();
    _show(tab);
  }

  /// Opens [tab] from the current page; back (arrow or gesture) returns here.
  void _open(_Tab tab) {
    if (tab == _tab) return;
    _back.add(_tab);
    _show(tab);
  }

  void _pop() => _show(_back.removeLast());

  void _show(_Tab tab) {
    _fabUp.value = true; // a new page starts with the button in view
    if (tab == _tab) return setState(() {});
    setState(() {
      // Coming home picks up anything logged on the other tabs.
      if (tab == _Tab.home) _data = _load();
      _tab = tab;
    });
  }

  @override
  Widget build(BuildContext context) => PopScope(
        // The system back gesture returns to the dashboard instead of leaving the app.
        canPop: _tab == _Tab.home && _back.isEmpty,
        onPopInvokedWithResult: (didPop, _) => didPop ? null : (_back.isNotEmpty ? _pop() : _go(_Tab.home)),
        child: Scaffold(
          // Levlofit AI floats over the four main pages (More lists it instead).
          floatingActionButton: ValueListenableBuilder(
            valueListenable: coachFabShown,
            builder: (context, shown, _) => shown && const {_Tab.home, _Tab.workout, _Tab.diet, _Tab.progress}.contains(_tab)
                ? ValueListenableBuilder(
                    valueListenable: _fabUp,
                    builder: (context, up, child) => AnimatedSlide(
                      offset: up ? Offset.zero : const Offset(0, 1.6),
                      duration: motion(context, Motion.medium),
                      curve: up ? spring : Curves.easeIn,
                      child: AnimatedOpacity(opacity: up ? 1 : 0, duration: motion(context, Motion.short), child: IgnorePointer(ignoring: !up, child: child)),
                    ),
                    child: const CoachFab(),
                  )
                : const SizedBox.shrink(),
          ),
          // Typing needs the room, so the bar steps aside while the keyboard is up.
          bottomNavigationBar: MediaQuery.viewInsetsOf(context).bottom > 0
              ? null
              : _BottomBar(current: _litBarTab(_tab, _back), onSelect: _go),
          body: NotificationListener<ScrollUpdateNotification>(
            onNotification: (n) {
              // Touch and mouse wheel alike: moving down the page hides it; moving up, or reaching the top or the end
              // (where the page leaves room for it), brings it back. Sideways strips are ignored.
              final m = n.metrics, d = n.scrollDelta ?? 0;
              if (m.axis != Axis.vertical || d.abs() < 2) return false;
              final edge = m.pixels <= m.minScrollExtent + 8 || m.pixels >= m.maxScrollExtent - 8;
              _fabUp.value = edge || d < 0;
              return false;
            },
            // Fade through (Material motion): the old tab is gone in the first third, then the new one fades in
            // while settling from 94 % scale, so a tab change reads as one calm move, never two pages overlapping.
            child: AnimatedSwitcher(
            duration: motion(context, Motion.long),
            switchInCurve: const Interval(0.3, 1, curve: Curves.easeOutCubic),
            switchOutCurve: const Interval(0.7, 1, curve: Curves.easeIn),
            transitionBuilder: (child, a) => FadeTransition(
              opacity: a,
              child: ScaleTransition(scale: Tween(begin: 0.94, end: 1.0).animate(a), child: child),
            ),
            child: KeyedSubtree(key: ValueKey(_tab), child: _BackScope(onBack: _back.isNotEmpty ? _pop : (_barTabs.any((b) => b.$1 == _tab) ? null : () => _go(_Tab.home)), onBar: _barTabs.any((b) => b.$1 == _tab), child: _body(context))),
            ),
          ),
        ),
      );

  Widget _body(BuildContext context) {
    return switch (_tab) {
      _Tab.home => _home(context),
      _Tab.more => _MoreScreen(onOpen: _open),
      _Tab.glossary => const _GlossaryScreen(),
      _Tab.settings => _AppSettingsScreen(onOpen: _open),
      // The calculators work without the plan, but prefill from the profile once it has loaded (keyed, so the
      // fields refill when the load finishes after the tab was opened).
      _Tab.bmi => FutureBuilder(
          future: _data,
          builder: (context, snap) {
            final p = snap.data?.profile ?? const <String, dynamic>{};
            return BmiScreen(key: ValueKey(snap.hasData), leading: const _ShellMenu(), heightCm: p['height_cm'] as num?, weightKg: p['weight_kg'] as num?, age: p['birth_year'] == null ? null : DateTime.now().year - (p['birth_year'] as int));
          },
        ),
      _Tab.handbook => const HandbookScreen(leading: _ShellMenu()),
      _Tab.library => const ExerciseLibraryScreen(leading: _ShellMenu()),
      _ => _withData((d) => switch (_tab) {
            _Tab.workout => _WorkoutScreen(
                data: d,
                logged: _logged,
                minutes: _minutes,
                goalByDay: _goalByDay,
                onEditGoals: () => _editGoals(context, d.plan),
                onOpenHybrid: () => _open(_Tab.hybrid),
                onToggleToday: _toggleToday,
                onPlanChanged: () => setState(() { _data = _load(); }),
              ),
            _Tab.hybrid => _HybridScreen(
                data: d,
                logged: _logged,
                minutes: _minutes,
                goalByDay: _goalByDay,
                onSwitch: (goals) => _editGoals(context, d.plan, goals: goals),
              ),
            _Tab.diet => _DietScreen(data: d, onChanged: () => setState(() { _data = _load(); })),
            _Tab.protocol => _ProtocolScreen(data: d, onEditGoals: () => _editGoals(context, d.plan), onSaved: () => setState(() { _data = _load(); })),
            _Tab.profile => _ProfileScreen(
                data: d,
                onOpen: _open,
                onSignOut: signOutAndClearReminders,
                onDelete: () => _confirmDelete(context),
                onEditDetails: () => _editDetails(context, d),
                onAvatarChanged: () => setState(() { _data = _load(); }),
              ),
            _Tab.hydration => _HydrationScreen(data: d),
            _Tab.habits => _HabitsScreen(data: d, logged: _logged),
            _Tab.calendar => _CalendarScreen(plan: d.plan),
            _Tab.progress => _ProgressScreen(data: d, level: _levelCard(d, _logged, _minutes, _dailyTasks), onPlanChanged: () => setState(() { _data = _load(); })),
            _Tab.foods => _FoodsScreen(data: d),
            _Tab.foodDiary => FoodDiaryScreen(
                leading: const _ShellMenu(),
                kcalTarget: (d.plan['nutrition'] as _Json?)?['energyKcal'] as num?,
                proteinTarget: (d.plan['nutrition'] as _Json?)?['proteinG'] as num?,
              ),
            _Tab.reminders => _SettingsScreen(onRemindersChanged: () => _scheduleReminders(d)),
            _ => const SizedBox.shrink(),
          }),
    };
  }

  /// Tabs that need the plan wait for it under the same menu button.
  Widget _withData(Widget Function(_Data d) page) => FutureBuilder(
        future: _data,
        builder: (context, snap) => snap.hasData
            ? page(snap.data!)
            : Scaffold(
                appBar: AppBar(leading: const _ShellMenu()),
                body: Center(child: snap.hasError ? const ErrorLine('Could not load your plan. Check your connection.') : const LevloMark(size: 48, animate: true)),
              ),
      );

  Widget _home(BuildContext context) => Scaffold(
        // Only the status bar's height: the header with the avatar is part of the page (_Bento).
        appBar: AppBar(toolbarHeight: 4, automaticallyImplyLeading: false),
        body: FutureBuilder(
          future: _data,
          builder: (context, snap) {
            if (snap.hasError) {
              return Padding(
                padding: const EdgeInsets.all(24),
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const ErrorLine('Could not load your plan. Check your connection.'),
                  const SizedBox(height: 16),
                  OutlinedButton(onPressed: () => setState(() { _data = _load(); }), child: const Text('Try again')),
                ]),
              );
            }
            if (!snap.hasData) return const Center(child: LevloMark(size: 56, animate: true));
            final bento = _Bento(
              data: snap.data!,
              logged: _logged,
              minutes: _minutes,
              saving: _saving,
              onToggleToday: _toggleToday,
              onCheckLevel: () => _go(_Tab.workout),
              onOpen: _open,
              onAddWater: _addWater,
              layout: _layout,
              dailyTasks: _dailyTasks,
              lastCelebrated: _celebrated,
              onCustomise: _customise,
              onChooseTasks: _chooseTasks,
              onCelebrated: _onCelebrated,
              planSince: _offlineAt == null ? _planSince : null, // no plan changes from a read-only offline copy
              onPlanChanged: () => setState(() { _data = _load(); }),
              checkins: _offlineAt == null ? supabaseCoachCheckins : null,
              onEditGoals: () => _editGoals(context, snap.data!.plan),
            );
            final at = _offlineAt;
            if (at == null) return bento;
            return Column(children: [
              Material(
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                child: InkWell(
                  onTap: () => setState(() { _data = _load(); }),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 10, 20, 10),
                    child: Row(children: [
                      const Icon(LvIcons.warningCircle, size: 18),
                      const SizedBox(width: 10),
                      Expanded(child: Text(offlineLine(at, DateTime.now()), style: Theme.of(context).textTheme.bodySmall)),
                    ]),
                  ),
                ),
              ),
              Expanded(child: bento),
            ]);
          },
        ),
      );

  bool _addingWater = false; // one glass at a time: a double tap must not log two

  /// One glass from the dashboard tile.
  Future<void> _addWater() async {
    if (_addingWater) return;
    _addingWater = true;
    HapticFeedback.mediumImpact();
    try {
      await supabase.from('water_intake').insert({'ml': 250});
      bumpGame();
      if (mounted) setState(() { _data = _load(); });
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection.')));
    } finally {
      _addingWater = false;
    }
  }

  /// Name, height and weight. Height and weight feed the calorie and protein targets, so the plan is rebuilt.
  Future<void> _editDetails(BuildContext context, _Data d) async {
    final name = TextEditingController(text: d.name ?? ''), h = TextEditingController(text: '${d.profile['height_cm'] ?? ''}'), w = TextEditingController(text: '${d.profile['weight_kg'] ?? ''}');
    final ok = await showDialog<bool>(
      context: context,
      builder: (dlg) => AlertDialog(
        title: const Text('Your details'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: name, decoration: const InputDecoration(labelText: 'Name'), maxLength: 60),
          TextField(controller: h, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Height', suffixText: 'cm')),
          const SizedBox(height: 10),
          TextField(controller: w, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(labelText: 'Weight', suffixText: 'kg')),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dlg, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(dlg, true), child: const Text('Save')),
        ],
      ),
    );
    final height = double.tryParse(h.text), weight = double.tryParse(w.text), display = name.text.trim();
    // Not disposed: the sheet is still animating away with this field on screen, and disposing now throws.
    if (ok != true) return;
    if (height == null || weight == null || height < bmiHeightCm.min || height > bmiHeightCm.max || weight < bmiWeightKg.min || weight > bmiWeightKg.max) {
      if (mounted) {
        ScaffoldMessenger.of(this.context).showSnackBar(SnackBar(
            content: Text('Not saved: height must be ${bmiHeightCm.min} to ${bmiHeightCm.max} cm and weight ${bmiWeightKg.min} to ${bmiWeightKg.max} kg.')));
      }
      return;
    }
    try {
      await supabase.from('profiles').update({'display_name': display.isEmpty ? null : display, 'height_cm': height, 'weight_kg': weight}).eq('id', _uid);
      await supabase.functions.invoke('generate-plan');
      if (mounted) setState(() { _data = _load(); });
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(this.context).showSnackBar(const SnackBar(content: Text('Could not save your details.')));
    }
  }

  /// Reuses the onboarding goal steps, prefilled from the current plan; a new plan snapshot is saved.
  /// [goals] opens it with other goals than the plan's, such as the Hybrid training section's "Add running".
  Future<void> _editGoals(BuildContext context, _Json plan, {List<String>? goals}) async {
    final current = (plan['goals'] as List).cast<_Json>();
    final updated = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (route) => Onboarding(
          goalsOnly: true,
          initialGoals: goals ?? [for (final g in current) g['goal'] as String],
          initialLevels: {for (final g in current) g['goal'] as String: g['experience'] as String},
          onDone: () => Navigator.pop(route, true),
        ),
      ),
    );
    if (updated == true && mounted) setState(() { _data = _load(); });
  }

  Future<void> _confirmDelete(BuildContext context) => confirmAndDeleteAccount(context);
}

// ---------------------------------------------------------------- the bento

/// The week sheet Levlofit AI receives, from a plan without Supabase.
@visibleForTesting
String weekSheetForTest(Map<String, dynamic> plan) => _weekSheet(
    (name: 'Asha Rao', profile: const {}, plan: plan, input: const {'sessionMinutes': 45}, levels: const {}, proteins: const [], tier: Tier.gym, assessed: const {}, water: const {}, habits: const {}, swaps: const {}, lighter: false, moves: const []));

/// Renders the dashboard body from a plan without Supabase, so layout can be tested at phone size.
@visibleForTesting
Widget dashboardBentoForTest(Map<String, dynamic> plan, {Set<DateTime> logged = const {}, List<CardPref>? layout, Set<String>? dailyTasks, ValueChanged<int>? onCelebrated, DateTime? planSince}) => _Bento(
      data: (name: 'Asha Rao', profile: const {}, plan: plan, input: const {'sessionMinutes': 45}, levels: const {}, proteins: const [], tier: Tier.home, assessed: const {}, water: const {}, habits: const {}, swaps: const {}, lighter: false, moves: const []),
      logged: logged,
      minutes: {for (final d in logged) d: 45},
      saving: false,
      onToggleToday: (_, _) async => true,
      onCheckLevel: () {},
      onOpen: (_) {},
      onAddWater: () {},
      layout: layout ?? [for (final id in dashboardCards.keys) (id: id, visible: true)],
      dailyTasks: dailyTasks ?? defaultDailyTasks,
      lastCelebrated: null,
      onCustomise: () {},
      onChooseTasks: () {},
      onCelebrated: onCelebrated ?? (_) {},
      planSince: planSince,
      onPlanChanged: () {},
    );


/// Rank, rating and the 66-day challenge, from the last [levelUpWindow] days.
Widget _levelCard(_Data data, Set<DateTime> logged, Map<DateTime, int> minutes, Set<String> dailyTasks) {
  final today = _day(DateTime.now());
  final perWeek = (data.plan['trainingDaysPerWeek'] as int).clamp(1, 7);
  final tasks = {for (final h in _habitList(data, logged, data.habits, data.water)) h.$1: h.$5};
  bool complete(DateTime d) => dayComplete(tasks, dailyTasks, d);
  bool waterMet(DateTime d) => (data.water[d] ?? 0) >= waterTarget(data.profile);
  final from = today.subtract(const Duration(days: levelUpWindow - 1));
  final window = [for (var d = from; !d.isAfter(today); d = d.add(const Duration(days: 1))) d];
  return LevelUpCard(
    xp: xpFor(
      sessions: logged.where((d) => !d.isBefore(from)).length,
      completeDays: window.where(complete).length,
      waterDays: window.where(waterMet).length,
      activeMinutes: minutes.entries.where((e) => !e.key.isBefore(from)).fold(0, (s, e) => s + e.value),
    ),
    ratings: ratingsFor(today: today, trained: logged, minutes: minutes, sessionsPerWeek: perWeek, waterMet: waterMet, dayComplete: complete),
    dayComplete: complete,
  );
}

/// Consecutive weeks, counting back from last week, in which the planned number of days was logged; this week joins
/// once it is met. One short week a month is let off for illness or travel: it does not break the streak or count in
/// it, as long as no other week was let off in the four weeks before it.
@visibleForTesting
({int weeks, bool forgiven}) weekStreak(Set<DateTime> logged, DateTime monday, int perWeek) {
  int daysIn(DateTime start) => logged.where((d) => !d.isBefore(start) && d.isBefore(start.add(const Duration(days: 7)))).length;
  var weeks = daysIn(monday) >= perWeek ? 1 : 0;
  int? letOff, pending; // weeks back of the last week let off; a short week waiting for an older met week
  for (var w = 1; w <= 7; w++) {
    if (daysIn(monday.subtract(Duration(days: 7 * w))) >= perWeek) {
      weeks++;
      if (pending != null) (letOff, pending) = (pending, null); // the streak went on past it: the pass is used
    } else if (pending == null && (letOff == null || w - letOff >= 4)) {
      pending = w;
    } else {
      break;
    }
  }
  return (weeks: weeks, forgiven: letOff != null);
}

class _Bento extends StatelessWidget {
  const _Bento({
    required this.data,
    required this.logged,
    required this.minutes,
    required this.saving,
    required this.onToggleToday,
    required this.onCheckLevel,
    required this.onOpen,
    required this.onAddWater,
    required this.layout,
    required this.dailyTasks,
    required this.lastCelebrated,
    required this.onCustomise,
    required this.onChooseTasks,
    required this.onCelebrated,
    this.planSince,
    this.onPlanChanged,
    this.checkins,
    this.onEditGoals,
  });
  final DateTime? planSince;
  final VoidCallback? onPlanChanged;
  final CoachCheckinApi? checkins; // null: no coach check-ins (tests, and the read-only offline copy)
  final VoidCallback? onEditGoals;
  final List<CardPref> layout;
  final Set<String> dailyTasks;
  final String? lastCelebrated; // day the daily-goal celebration last played on this device
  final VoidCallback onCustomise, onChooseTasks;
  final ValueChanged<int> onCelebrated; // today's streak, once the celebration is shown
  final _Data data;
  final Set<DateTime> logged;
  final Map<DateTime, int> minutes;
  final bool saving;
  final Future<bool> Function(String goal, int? minutes) onToggleToday;
  final VoidCallback onCheckLevel;
  final ValueChanged<_Tab> onOpen;
  final VoidCallback onAddWater;

  @override
  Widget build(BuildContext context) {
    final plan = data.plan;
    final goals = (plan['goals'] as List).cast<_Json>();
    final now = DateTime.now();
    final today = _day(now);
    final monday = _monday(now);
    final perWeek = (plan['trainingDaysPerWeek'] as int).clamp(1, 7);
    final dayGoal = _schedule(plan);
    bool thisWeek(DateTime d) => !d.isBefore(monday) && d.isBefore(monday.add(const Duration(days: 7)));

    final doneThisWeek = logged.where(thisWeek).length;
    final minutesThisWeek = minutes.entries.where((e) => thisWeek(e.key)).fold(0, (s, e) => s + e.value);
    // WHO 2020: 150 to 300 minutes of moderate activity a week; the plan carries the range.
    final moveTarget = ((plan['activityGuideline'] as _Json?)?['moderateMinutesPerWeek'] as List?)?.first as int? ?? 150;
    final onPlan = weekStreak(logged, monday, perWeek);
    final streak = onPlan.weeks;
    // A session moved with Levlofit AI shows on its new day and leaves a rest day behind (swaps.dart).
    final sessionDay = sessionDayFor(now.weekday, dayGoal.keys.toSet(), data.moves);
    final todayGoal = dayGoal[sessionDay] ?? dayGoal[now.weekday] ?? goals.first;
    final isTrainingDay = sessionDay != null;
    final sessionMinutes = data.input['sessionMinutes'] as int?;
    final level = todayGoal['startLevel'] as int;
    // Which session of this goal it is, so A and B alternate through the week.
    final nth = [for (var d = 1; d < (sessionDay ?? now.weekday); d++) if (dayGoal[d]?['goal'] == todayGoal['goal']) d].length;
    final planned = sessionIds(todayGoal['kind'] as String? ?? 'strength', data.tier, level, nth, goal: todayGoal['goal'] as String?, kit: kitOf(data.profile));
    // Levlofit AI may offer swaps for today's planned moves (confirmed ones replace them), or a move of today's own
    // session to a later free day this week.
    final freeLater = [
      for (var d = now.weekday + 1; d <= 7; d++)
        if (!dayGoal.containsKey(d) && !data.moves.any((m) => m.$2 == d)) _iso(monday.add(Duration(days: d - 1))),
    ];
    todaySession = isTrainingDay ? (day: _iso(now), ids: planned, restDays: sessionDay == now.weekday ? freeLater : const <String>[]) : null;
    final ids = applySwaps(planned, data.swaps);
    // Add-on blocks today: joined to today's session, or today's own short session on a rest day (week_schedule.dart).
    final week = weekPlan(plan, sessionMinutes: sessionMinutes, estimate: sessionEstimator(data.tier, kitOf(data.profile)));
    final ownAddOn = isTrainingDay ? null : week.addOns.where((a) => a.day == now.weekday).firstOrNull;
    final todayBlocks = blocksFor(week, now.weekday, data.tier, kitOf(data.profile), isTrainingDay ? ids : const []);
    final ownBlock = ownAddOn == null ? null : todayBlocks.first;
    final cardGoal = ownAddOn == null ? todayGoal : {...ownAddOn.session, 'name': '${ownAddOn.name} add-on', 'startLevel': ownBlock!.level};
    // The home screen widget mirrors today's card and the week (after the frame: a build never waits on storage).
    WidgetsBinding.instance.addPostFrameCallback((_) => updateHomeWidget(widgetLines(
          session: isTrainingDay || ownAddOn != null ? (cardGoal['name'] ?? cardGoal['goal']) as String : null,
          done: logged.contains(today),
          minutes: ownBlock == null ? sessionMinutes : ownBlock.minutes + 5,
          doneThisWeek: doneThisWeek,
          perWeek: perWeek,
          streakWeeks: streak,
        )));

    final first = (data.name ?? '').split(' ').first;
    final hello = greetingFor(now);
    final review = ((plan['review'] as List?) ?? const []).cast<_Json>();
    final important = review.where((f) => f['level'] == 'stop' || f['level'] == 'change').toList();
    final habits = _habitList(data, logged, data.habits, data.water);
    final tasks = {for (final h in habits) h.$1: h.$5};

    Widget card(String id) => switch (id) {
          'rings' => _Rings(days: doneThisWeek, daysTarget: firstWeekTarget(perWeek, doneThisWeek, dayGoal.keys, monday, joinedDay()), minutes: minutesThisWeek, minutesTarget: moveTarget, streak: streak, forgiven: onPlan.forgiven),
          'today' => _TodayCard(
              isTrainingDay: isTrainingDay || ownAddOn != null,
              goal: cardGoal,
              levelRow: data.levels[cardGoal['goal']],
              minutes: sessionMinutes,
              ids: ownBlock?.ids ?? ids,
              blocks: ownAddOn == null ? todayBlocks : const [],
              injury: data.profile['injuries'] as String?,
              lighter: data.lighter,
              medicalHold: data.plan['medicalHold'] == true,
              gym: data.tier == Tier.gym,
              done: logged.contains(today),
              saving: saving,
              // A new plan and no session yet: offer a short first one, so the first win comes on day one.
              starter: logged.isEmpty && planSince != null && now.difference(planSince!).inDays < 14,
              restLine: restDayLine(
                  today: now.weekday,
                  sessions: {for (final e in dayGoal.entries) if (e.value != null) e.key: (e.value!['name'] ?? e.value!['goal']) as String},
                  proteinG: ((plan['nutrition'] as _Json?)?['proteinG'] as num?)?.round()),
              // An add-on day logs its own length (the block and a warm-up), not the full session setting.
              // Finished in a session: the minutes it took. Ticked without one: the planned length (an add-on day, its block and a warm-up).
              onToggle: (spent) => onToggleToday(cardGoal['goal'] as String, spent ?? (ownBlock == null ? sessionMinutes : ownBlock.minutes + 5)),
            ),
          'rewards' => _RewardsCard(
              tasks: [for (final h in habits) if (dailyTasks.contains(h.$1)) (label: h.$3, done: h.$5(today))],
              streak: dailyStreak(tasks, dailyTasks, today),
              complete: dayComplete(tasks, dailyTasks, today),
              celebrate: shouldCelebrate(todayComplete: dayComplete(tasks, dailyTasks, today), lastCelebrated: lastCelebrated, today: today),
              onCelebrated: onCelebrated,
              onChoose: onChooseTasks,
            ),
          'levelup' => _levelCard(data, logged, minutes, dailyTasks),
          'read' => _ReadCard(slugs: readsFor(trainingDay: isTrainingDay), day: today),
          'week' => _WeekStrip(monday: monday, today: today, dayGoal: dayGoal, logged: logged),
          'hydration' => _HydrationTile(ml: data.water[today] ?? 0, target: waterTarget(data.profile, training: isTrainingDay), onAdd: onAddWater, onOpen: () => onOpen(_Tab.hydration)),
          'habits' => _HabitsTile(
              done: habits.where((h) => h.$5(today)).length,
              total: habits.length,
              week: [for (var i = 6; i >= 0; i--) habits.where((h) => h.$5(today.subtract(Duration(days: i)))).length],
              onOpen: () => onOpen(_Tab.habits),
            ),
          'steps' => StepsCard(target: switch (data.profile['birth_year']) { final int y when now.year - y >= 60 => 6000, _ => 8000 }),
          'checkin' => const CheckInCard(),
          'game' => const GameCard(),
          'day' => YourDayCard(
              waterMl: data.water[today] ?? 0,
              waterTarget: waterTarget(data.profile, training: isTrainingDay),
              kcalTarget: (plan['nutrition'] as _Json?)?['energyKcal'] as num?,
              stepsTarget: switch (data.profile['birth_year']) { final int y when now.year - y >= 60 => 6000, _ => 8000 },
              onWater: () => onOpen(_Tab.hydration),
              onFood: () => onOpen(_Tab.foodDiary),
              training: isTrainingDay &&
                  !logged.contains(today) &&
                  plan['medicalHold'] != true &&
                  data.profile['recent_pain'] != true &&
                  !((data.profile['health_flags'] as List?) ?? const []).contains('pregnancy'),
            ),
          'fuel' => _FuelTile(plan: plan, proteins: data.proteins),
          'body' => _BodyTile(plan: plan),
          _ => const SizedBox.shrink(),
        };

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 760),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 136), // room for the floating Levlofit AI button
          children: staggered([
            Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${_days[now.weekday - 1]}, ${now.day} ${_months[now.month - 1]}'.toUpperCase(), style: monoLabel(context)),
                  const SizedBox(height: 2),
                  // Scaled down rather than cut: "Almost bedtime, Arjun" must keep the name at 390 dp.
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(first.isEmpty ? hello : '$hello, $first', maxLines: 1, style: Theme.of(context).textTheme.headlineMedium),
                  ),
                ]),
              ),
              const SizedBox(width: 12), // the greeting never touches the avatar, however long the name
              Tooltip(
                message: 'Profile',
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: () => onOpen(_Tab.profile),
                  child: UserAvatar(name: data.name ?? '', avatar: data.profile['avatar'] as String?, photoUrl: data.profile['avatar_url'] as String?, size: 44),
                ),
              ),
            ]),
            const SizedBox(height: 20),
            const UpdateBanner(),
            for (final row in layoutRows(layout)) ...[
              // A half tile alone on its line (its partner hidden) still sizes to its content: tiles such as Fuel use a Spacer.
              if (row.length == 2) _Pair(left: card(row[0]), right: card(row[1])) else if (halfCards.contains(row.single)) IntrinsicHeight(child: card(row.single)) else card(row.single),
              // Next steps and safety alerts are not customisable: they sit right under today's session.
              if (row.length == 1 && row.first == 'today') ...[
                // One way to find the level at a time: when the plan has level tests, the coach's test card below asks
                // (on-screen test 2026-12-22 showed "Find your real level" and "Find your level" together).
                if (!data.assessed.contains(goals.first['goal']) && data.levels.containsKey(goals.first['goal']) &&
                    (checkins == null || ((plan['levelTests'] as List?) ?? const []).isEmpty)) ...[
                  const SizedBox(height: 12),
                  _LevelPrompt(goalName: (goals.first['name'] ?? goals.first['goal']) as String, onTap: onCheckLevel),
                ],
                // The coach's question for today, when the person's logs give one (coach_checkin.dart).
                if (checkins case final api?)
                  CoachCheckinCard(api: api, onPlanChanged: onPlanChanged ?? () {}, onEditGoals: onEditGoals, onLogWorkout: () => onOpen(_Tab.calendar)),
                if (important.isNotEmpty) ...[const SizedBox(height: 12), _ReviewRow(review: review, important: important)],
                if (welcomeBack(logged: logged, planSince: planSince, today: now) case final back?) ...[
                  if (!_WelcomeBackCard.dismissed(logged)) ...[const SizedBox(height: 12), _WelcomeBackCard(days: back.days, logged: logged)],
                ] else if (planSince case final since?)
                  if (fewerDaysOffer(planned: perWeek, logged: logged, planSince: since, today: now) case final offer?)
                    if (!_FewerDaysCard.dismissed(since)) ...[
                      const SizedBox(height: 12),
                      _FewerDaysCard(planned: perWeek, planSince: since, offer: offer, onChanged: onPlanChanged ?? () {}),
                    ],
              ],
              const SizedBox(height: 12),
            ],
            Center(
              child: TextButton.icon(onPressed: onCustomise, icon: const Icon(Icons.tune, size: 18), label: const Text('Customise dashboard')),
            ),
          ]),
        ),
      ),
    );
  }

}

// ---------------------------------------------------------------- rings and today

/// Activity rings, read at a glance: outer is training days against the plan, inner is active minutes
/// against the WHO weekly target. Both close when the week's job is done.
class _Rings extends StatelessWidget {
  const _Rings({required this.days, required this.daysTarget, required this.minutes, required this.minutesTarget, required this.streak, this.forgiven = false});
  final int days, daysTarget, minutes, minutesTarget, streak;
  final bool forgiven; // a short week inside the streak was let off

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    Widget stat(Color dot, String label, String value, String unit) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(width: 8, height: 8, decoration: BoxDecoration(color: dot, shape: BoxShape.circle)),
              const SizedBox(width: 8),
              Flexible(child: Text(label, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
            ]),
            const SizedBox(height: 2),
            Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              CountUp(value, style: monoNumber(context, size: 22)),
              const SizedBox(width: 4),
              Flexible(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Text(unit, overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                ),
              ),
            ]),
          ]),
        );
    return Semantics(
      label: '$days of $daysTarget training days and $minutes of $minutesTarget active minutes this week',
      child: _Tile(
        child: Row(children: [
          SizedBox.square(
            dimension: 116,
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: motion(context, Motion.reveal),
              curve: spring,
              builder: (_, v, _) => CustomPaint(
                painter: _RingsPainter(
                  outer: (days / daysTarget).clamp(0.0, 1.0) * v,
                  inner: (minutes / minutesTarget).clamp(0.0, 1.0) * v,
                  outerColor: c.primary,
                  innerColor: progressColor(context),
                  track: c.surfaceContainerHighest,
                ),
              ),
            ),
          ),
          const SizedBox(width: 20),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('YOUR WEEK', style: monoLabel(context)),
              const SizedBox(height: 4),
              stat(c.primary, 'Training', '$days', 'of $daysTarget ${daysTarget == 1 ? 'day' : 'days'}'),
              stat(progressColor(context), 'Active', '$minutes', 'of $minutesTarget min'),
              if (streak > 0) Text('$streak ${streak == 1 ? 'week' : 'weeks'} on plan${forgiven ? ', one short week let off' : ''}', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _RingsPainter extends CustomPainter {
  _RingsPainter({required this.outer, required this.inner, required this.outerColor, required this.innerColor, required this.track});
  final double outer, inner;
  final Color outerColor, innerColor, track;

  @override
  void paint(Canvas canvas, Size size) {
    const w = 14.0;
    void ring(Rect r, double v, Color color) {
      Paint pen(Color col) => Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = w
        ..strokeCap = StrokeCap.round
        ..color = col;
      canvas.drawArc(r, 0, 2 * math.pi, false, pen(track));
      if (v > 0) canvas.drawArc(r, -math.pi / 2, 2 * math.pi * v, false, pen(color));
    }

    final o = (Offset.zero & size).deflate(w / 2);
    ring(o, outer, outerColor);
    ring(o.deflate(w + 4), inner, innerColor);
  }

  @override
  bool shouldRepaint(_RingsPainter old) => old.outer != outer || old.inner != inner || old.outerColor != outerColor;
}

/// Today's session with its moves animated, and one action to start it.
class _TodayCard extends StatelessWidget {
  const _TodayCard({
    required this.isTrainingDay,
    required this.goal,
    required this.levelRow,
    required this.minutes,
    required this.ids,
    this.blocks = const [],
    this.injury,
    this.lighter = false,
    this.medicalHold = false,
    this.gym = false,
    this.starter = false,
    this.restLine,
    required this.done,
    required this.saving,
    required this.onToggle,
  });
  final bool isTrainingDay, done, saving, lighter, medicalHold, gym, starter;
  final String? restLine; // a rest day's coach line (restDayLine)
  final _Json goal;
  final _Json? levelRow;
  final int? minutes;
  final List<String> ids;
  final List<AddOnBlock> blocks; // today's add-on blocks after the main session
  final String? injury; // the user's injury note, for the injury check
  final Future<bool> Function(int? spent) onToggle;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final name = (goal['name'] ?? goal['goal']) as String;
    final level = goal['startLevel'] as int;
    final lead = liftFirstBlocks((goal['kind'] as String?) ?? 'strength', blocks); // a run day's strength add-on goes first
    final meta = ['Level $level', if (levelRow != null) levelRow!['title'] as String, if (minutes != null) '$minutes min'].join('  ·  ');
    void start({bool short = false}) => Navigator.push(
          context,
          MaterialPageRoute<void>(
              builder: (_) => SessionScreen(
                  title: short ? 'Starter: $name' : name,
                  ids: ids, // a short setting fits the session to time (fitToTime): the main lifts stay
                  level: level,
                  blocks: short ? const [] : blocks,
                  done: done,
                  onFinish: done ? null : (m) => onToggle(m),
                  injury: injury,
                  sessionMinutes: short ? starterMinutes : minutes,
                  lighter: short || lighter,
                  medicalHold: medicalHold,
                  kind: (goal['kind'] as String?) ?? 'strength',
                  gym: gym)),
        ).then((_) => context.mounted ? (context as Element).markNeedsBuild() : null); // back from the session: Start or Continue
    final open = sessionOpen(openSessionStart, DateTime.now());
    final startLabel = Text(open ? 'Continue' : (isTrainingDay ? 'Start workout' : 'Train anyway'), textAlign: TextAlign.center);
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: isTrainingDay ? c.primary : c.onSurfaceVariant, shape: BoxShape.circle)),
          const SizedBox(width: 8),
          Expanded(child: Text(isTrainingDay ? 'TODAY\'S WORKOUT' : 'TODAY', style: monoLabel(context))),
          if (done) Text('DONE', style: monoLabel(context).copyWith(color: successColor(context))),
        ]),
        const SizedBox(height: 10),
        // A session logged on a planned rest day counts: the card says so instead of still showing "Rest day".
        Text(isTrainingDay ? name : (done ? 'Extra session logged' : 'Rest day'), style: t.titleLarge),
        const SizedBox(height: 2),
        Text(isTrainingDay ? meta : (done ? 'Today was a rest day on your plan. Good work; keep tomorrow easy if you are sore.' : restLine ?? 'Sleep, walk and eat well.'),
            style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        if (isTrainingDay) ...[
          // A run day's strength add-on comes first: lift first, then run (liftFirstBlocks).
          for (final b in lead) ...[
            const SizedBox(height: 16),
            Text(blockSummary(b).toUpperCase(), style: monoLabel(context)),
            const SizedBox(height: 8),
            MoveStrip(ids: b.ids, level: b.level, tile: 88, injury: injury, lighter: lighter || medicalHold, dose: false),
          ],
          const SizedBox(height: 16),
          if (lead.isNotEmpty) ...[
            Text('THEN  ·  ${name.toUpperCase()}', style: monoLabel(context)),
            const SizedBox(height: 8),
          ],
          MoveStrip(ids: ids, level: level, tile: 112, injury: injury, lighter: lighter || medicalHold, dose: false),
        ],
        for (final b in blocks.where((b) => !lead.contains(b))) ...[
          const SizedBox(height: 12),
          Text(blockSummary(b).toUpperCase(), style: monoLabel(context)),
          if (b.ids.isNotEmpty) ...[
            const SizedBox(height: 8),
            MoveStrip(ids: b.ids, level: b.level, tile: 88, injury: injury, lighter: lighter || medicalHold, dose: false),
          ],
        ],
        const SizedBox(height: 14),
        AnimatedSwitcher(
          duration: motion(context, Motion.long),
          switchInCurve: spring,
          transitionBuilder: (child, a) => FadeTransition(opacity: a, child: ScaleTransition(scale: Tween(begin: 0.96, end: 1.0).animate(a), child: child)),
          child: done
              ? Row(key: const ValueKey('done'), children: [
                  Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(color: progressColor(context), shape: BoxShape.circle),
                    child: Icon(LvIcons.check, size: 18, color: graphite),
                  ),
                  const SizedBox(width: 10),
                  Expanded(child: Text('Done today', style: t.titleMedium)),
                  TextButton(onPressed: saving ? null : () => onToggle(null), child: const Text('Undo')),
                ])
              : MediaQuery.textScalerOf(context).scale(14) > 21 // 150% text and up: stacked, so neither button is squeezed
                  ? Column(key: const ValueKey('start'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      isTrainingDay || open ? FilledButton(onPressed: start, child: startLabel) : OutlinedButton(onPressed: start, child: startLabel),
                      TextButton(onPressed: saving ? null : () => onToggle(null), child: const Text('Log as done')),
                    ])
                  : Row(key: const ValueKey('start'), children: [
                      Expanded(
                        child: isTrainingDay || open ? FilledButton(onPressed: start, child: startLabel) : OutlinedButton(onPressed: start, child: startLabel),
                      ),
                      const SizedBox(width: 10),
                      TextButton(onPressed: saving ? null : () => onToggle(null), child: const Text('Log as done')),
                    ]),
        ),
        if (starter && !done && isTrainingDay) ...[
          const SizedBox(height: 8),
          TextButton.icon(
            onPressed: () => start(short: true),
            icon: const Icon(LvIcons.timer, size: 18),
            label: const Text('New here? Try a short starter, one set lighter'),
          ),
        ],
      ]),
    );
  }
}

/// After a long break (progression.dart welcomeBack): one quiet card, no streak talk. "Got it" hides it until the next
/// break, keyed by the last session before it, on this phone.
class _WelcomeBackCard extends StatefulWidget {
  const _WelcomeBackCard({required this.days, required this.logged});
  final int? days; // null: no session in the dashboard's window
  final Set<DateTime> logged;

  static String _key(Set<DateTime> logged) {
    final last = logged.isEmpty ? null : logged.reduce((a, b) => a.isAfter(b) ? a : b);
    return 'welcome_back_seen:${last == null ? 'none' : _iso(last)}';
  }

  static bool dismissed(Set<DateTime> logged) => prefs.getBool(_key(logged)) ?? false;

  @override
  State<_WelcomeBackCard> createState() => _WelcomeBackCardState();
}

class _WelcomeBackCardState extends State<_WelcomeBackCard> {
  bool _hidden = false;

  @override
  Widget build(BuildContext context) {
    if (_hidden) return const SizedBox.shrink();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final d = widget.days;
    return _Tile(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('WELCOME BACK', style: monoLabel(context)),
        const SizedBox(height: 4),
        Text(d == null ? 'Good to see you.' : 'Good to see you. Your last session was $d days ago.', style: t.titleMedium),
        const SizedBox(height: 4),
        Text('Start lighter than last time and build back up over the next few sessions; your session notes will say the same. '
            'Any short session today counts.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: () {
              prefs.setBool(_WelcomeBackCard._key(widget.logged), true);
              setState(() => _hidden = true);
            },
            child: const Text('Got it'),
          ),
        ),
      ]),
    );
  }
}

/// The fewer-days offer (progression.dart fewerDaysOffer): the person decides; nothing changes until they tap Switch.
/// "Keep" hides it for four weeks on this phone for this plan (keyed by the plan's build time, so a new plan asks afresh).
class _FewerDaysCard extends StatefulWidget {
  const _FewerDaysCard({required this.planned, required this.planSince, required this.offer, required this.onChanged});
  final int planned;
  final DateTime planSince;
  final ({int suggested, List<int> perWeek}) offer;
  final VoidCallback onChanged;

  static String _key(DateTime planSince) => 'fewer_days_kept:${planSince.toUtc().toIso8601String()}';
  static bool dismissed(DateTime planSince) {
    final at = DateTime.tryParse(prefs.getString(_key(planSince)) ?? '');
    return at != null && DateTime.now().difference(at).inDays < 28;
  }

  @override
  State<_FewerDaysCard> createState() => _FewerDaysCardState();
}

class _FewerDaysCardState extends State<_FewerDaysCard> {
  bool _busy = false;
  bool _hidden = false;

  Future<void> _switch() async {
    setState(() => _busy = true);
    try {
      // Same path as Protocol: the profile setting, then a rebuilt plan (the old plan stays in history).
      await supabase.from('profiles').update({'days_per_week': widget.offer.suggested}).eq('id', supabase.auth.currentUser!.id);
      await supabase.functions.invoke('generate-plan');
      widget.onChanged();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not change your plan. Check your connection and try again.')));
        setState(() => _busy = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_hidden) return const SizedBox.shrink();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final o = widget.offer;
    final weeks = o.perWeek.join(', ');
    return _Tile(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('PLAN FIT', style: monoLabel(context)),
        const SizedBox(height: 4),
        Text('Try ${o.suggested} training ${o.suggested == 1 ? 'day' : 'days'} a week?', style: t.titleMedium),
        const SizedBox(height: 4),
        Text('The last three weeks you trained $weeks days, and your plan has ${widget.planned}. A plan that fits your week is '
            'easier to keep, and you can add days again in Protocol at any time.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 6),
        Row(children: [
          TextButton(
            onPressed: _busy
                ? null
                : () {
                    prefs.setString(_FewerDaysCard._key(widget.planSince), DateTime.now().toIso8601String());
                    setState(() => _hidden = true);
                  },
            child: Text('Keep ${widget.planned}'),
          ),
          const Spacer(),
          FilledButton(onPressed: _busy ? null : _switch, child: Text(_busy ? 'Updating…' : 'Switch to ${o.suggested}')),
        ]),
      ]),
    );
  }
}

/// Only when the coach review changed the plan or flagged a doctor visit: one quiet row, not a tile.
class _ReviewRow extends StatelessWidget {
  const _ReviewRow({required this.review, required this.important});
  final List<_Json> review, important;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final stop = important.any((f) => f['level'] == 'stop');
    return _Tile(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      onTap: () => _showReview(context, review),
      child: Row(children: [
        Icon(stop ? LvIcons.warningCircle : LvIcons.lightbulb, size: 20, color: stop ? c.error : c.tertiary),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            stop ? 'See a doctor before hard training. Tap for why.' : '${important.length} coach note${important.length == 1 ? '' : 's'} shaped your plan',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
        ),
        Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
      ]),
    );
  }
}

/// Two columns of equal height; stacks on very narrow screens.
class _Pair extends StatelessWidget {
  const _Pair({required this.left, required this.right});
  final Widget left, right;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        // Stacked on narrow phones (360 dp). Each tile gets its intrinsic height: tiles such as Fuel use a Spacer, which
        // has no height to fill in an unbounded scroll column and failed layout at 360 dp (found 2026-10-17).
        builder: (context, box) => box.maxWidth < 330
            ? Column(children: [IntrinsicHeight(child: left), const SizedBox(height: 12), IntrinsicHeight(child: right)])
            : IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: left), const SizedBox(width: 12), Expanded(child: right)])),
      );
}

/// A tappable surface with the house finish: hairline border, soft radius, press-in.
class _Tile extends StatelessWidget {
  const _Tile({required this.child, this.onTap, this.padding = const EdgeInsets.all(18)});
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final body = Padding(padding: padding, child: child);
    final tile = Material(
      color: c.surface,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(cardRadius), side: BorderSide.none),
      clipBehavior: Clip.antiAlias,
      child: onTap == null ? body : InkWell(onTap: onTap, child: body),
    );
    return onTap == null ? tile : Pressable(child: tile);
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text, {this.trailing});
  final String text;
  final Widget? trailing;

  @override
  // Label left, trailing widget at the right edge on one line; when both do not fit (large text, a narrow phone) the
  // trailing widget drops to its own line instead of overflowing. (A Flexible beside an Expanded label split the row
  // 50/50 and left the trailing widget starting at the middle: seen on an emulator, 2026-12-03. A LayoutBuilder is not
  // an option: Today's tiles sit under an IntrinsicHeight.)
  Widget build(BuildContext context) => SizedBox(
        width: double.infinity,
        child: Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: 4,
          children: [Text(text, style: monoLabel(context)), ?trailing],
        ),
      );
}

/// Plays once on first build: 0 to 1 on the brand ease.
class _Grow extends StatelessWidget {
  const _Grow({required this.builder, this.delay = 0});
  final Widget Function(double v) builder;
  final double delay;

  @override
  Widget build(BuildContext context) {
    final d = motion(context, Motion.moment);
    if (d == Duration.zero) return builder(1);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: Interval(delay.clamp(0.0, 0.9), 1, curve: spring),
      builder: (_, v, _) => builder(v),
    );
  }
}

// ---------------------------------------------------------------- week

/// Handbook chapters for Today's read: training ones on a training day, recovery and food ones on a rest day.
List<String> readsFor({required bool trainingDay}) => trainingDay
    ? const ['progressive-overload', 'exercise-science', 'protein', 'deload-week', 'plateaus']
    : const ['sleep-guide', 'hydration', 'nutrition-fundamentals', 'calories-body-composition', 'supplements-guide'];

/// One chapter a day from [slugs], rotating by date, picked from the ones the Handbook has. Hidden when none load.
class _ReadCard extends StatefulWidget {
  const _ReadCard({required this.slugs, required this.day});
  final List<String> slugs;
  final DateTime day;

  @override
  State<_ReadCard> createState() => _ReadCardState();
}

class _ReadCardState extends State<_ReadCard> {
  late Future<_Json?> _pick = _load();

  @override
  void didUpdateWidget(_ReadCard old) {
    super.didUpdateWidget(old);
    if (old.day != widget.day || old.slugs != widget.slugs) _pick = _load();
  }

  Future<_Json?> _load() async {
    final rows = await supabase.from('handbook_chapters').select('slug, title, summary, minutes').inFilter('slug', widget.slugs);
    final have = {for (final r in rows) r['slug'] as String: r};
    final order = [for (final s in widget.slugs) ?have[s]];
    return order.isEmpty ? null : order[widget.day.difference(DateTime(2026)).inDays % order.length];
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<_Json?>(
        future: _pick,
        builder: (context, snap) {
          final r = snap.data;
          if (r == null) return const SizedBox.shrink();
          final c = Theme.of(context).colorScheme;
          final t = Theme.of(context).textTheme;
          return _Tile(
            child: InkWell(
              onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(slug: r['slug'] as String))),
              child: Row(children: [
                Icon(LvIcons.bookOpen, color: c.tertiary),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text("TODAY'S READ${r['minutes'] is int ? '  ·  ${r['minutes']} MIN' : ''}", style: monoLabel(context)),
                    const SizedBox(height: 4),
                    Text(r['title'] as String, style: t.titleMedium),
                    if (r['summary'] case final String s) Text(s, maxLines: 2, overflow: TextOverflow.ellipsis, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
                  ]),
                ),
                Icon(LvIcons.caretRight, size: 18, color: c.onSurfaceVariant),
              ]),
            ),
          );
        },
      );
}

class _WeekStrip extends StatelessWidget {
  const _WeekStrip({required this.monday, required this.today, required this.dayGoal, required this.logged});
  final DateTime monday, today;
  final Map<int, _Json?> dayGoal;
  final Set<DateTime> logged;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label(
          'THIS WEEK',
          trailing: Text('PLANNED  ·  DONE', style: monoLabel(context)),
        ),
        const SizedBox(height: 14),
        Row(children: [
          for (var i = 0; i < 7; i++)
            Expanded(
              child: Builder(builder: (context) {
                final day = monday.add(Duration(days: i));
                final planned = dayGoal.containsKey(i + 1);
                final done = logged.contains(day);
                final isToday = day == today;
                final goal = dayGoal[i + 1];
                return Semantics(
                  label: '${_days[i]}: ${done ? 'done' : planned ? 'planned' : 'rest'}${isToday ? ', today' : ''}',
                  child: Column(children: [
                    Text(_days[i].substring(0, 1), style: monoLabel(context).copyWith(color: isToday ? c.onSurface : null)),
                    const SizedBox(height: 8),
                    _Grow(
                      delay: i * 0.06,
                      builder: (v) => Transform.scale(
                        scale: 0.5 + 0.5 * v,
                        child: Container(
                          width: 34,
                          height: 34,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: done ? progressColor(context) : (planned ? Colors.transparent : c.surfaceContainerHighest),
                            shape: BoxShape.circle,
                            border: Border.all(color: done ? progressColor(context) : (planned ? c.onSurface : Colors.transparent), width: 1.5),
                          ),
                          child: done
                              ? const Icon(LvIcons.check, size: 16, color: graphite)
                              : Text('${day.day}', style: monoNumber(context, size: 12).copyWith(color: planned ? c.onSurface : c.onSurfaceVariant)),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    AnimatedContainer(duration: motion(context, Motion.long), width: isToday ? 14 : 0, height: 2, color: c.primary),
                    const SizedBox(height: 4),
                    // One word on one line, shrunk to fit: a seventh of a phone is narrower than "Strength" at 10 pt,
                    // which broke as "Strengt / h" on a 411 dp phone (2026-10-17).
                    // 3 dp each side so two neighbouring names never touch ("StrengthStrength" at 360 dp).
                    Container(
                      height: 28,
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: Align(
                        alignment: Alignment.topCenter,
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            goal == null ? '' : ((goal['name'] ?? goal['goal']) as String).split(' ').first,
                            textAlign: TextAlign.center,
                            maxLines: 1,
                            softWrap: false,
                            style: t.bodySmall?.copyWith(fontSize: 10, height: 1.2, color: c.onSurfaceVariant),
                          ),
                        ),
                      ),
                    ),
                  ]),
                );
              }),
            ),
        ]),
        Text('Suggested days. Train on any day; every logged day counts.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ]),
    );
  }
}

// ---------------------------------------------------------------- fuel and body

class _FuelTile extends StatelessWidget {
  const _FuelTile({required this.plan, required this.proteins});
  final _Json plan;
  final List<_Json> proteins;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final food = plan['nutrition'] as _Json;
    final protein = (food['proteinG'] as num).round();
    // ISSN: 20 to 40 g per meal, every 3 to 4 hours. Four meals fits a common Indian day.
    final perMeal = (protein / 4).round();
    return _Tile(
      onTap: () => _showFuel(context, plan, proteins),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const _Label('FUEL', trailing: IconTile(LvIcons.forkKnife, area: Area.food, size: 28)),
        const SizedBox(height: 14),
        CountUp('${food['energyKcal']}', style: monoNumber(context, size: 34)),
        Text('kcal a day', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        const Spacer(),
        const SizedBox(height: 18),
        Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          CountUp('$protein', style: monoNumber(context, size: 24).copyWith(color: c.tertiary)),
          const SizedBox(width: 4),
          Flexible(child: Padding(padding: const EdgeInsets.only(bottom: 3), child: Text('g protein', overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)))),
        ]),
        const SizedBox(height: 10),
        // Four meals, each a quarter of the day's protein.
        Row(children: [
          for (var i = 0; i < 4; i++) ...[
            Expanded(
              child: _Grow(
                delay: 0.2 + i * 0.1,
                builder: (v) => Container(
                  height: 26,
                  alignment: Alignment.bottomCenter,
                  decoration: BoxDecoration(color: c.surfaceContainerHighest, borderRadius: BorderRadius.circular(6)),
                  child: FractionallySizedBox(
                    heightFactor: v,
                    widthFactor: 1,
                    child: DecoratedBox(decoration: BoxDecoration(color: progressColor(context), borderRadius: BorderRadius.circular(6))),
                  ),
                ),
              ),
            ),
            if (i < 3) const SizedBox(width: 4),
          ],
        ]),
        const SizedBox(height: 6),
        Text('4 MEALS  ·  ~$perMeal G EACH', style: monoLabel(context)),
      ]),
    );
  }
}

class _BodyTile extends StatelessWidget {
  const _BodyTile({required this.plan});
  final _Json plan;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final bmi = plan['bmi'] as _Json;
    final value = (bmi['value'] as num).toDouble();
    // WHO adult bands (tools.dart bmiBandWho, as the BMI calculator), drawn on a 14 to 42 scale.
    const lo = 14.0, hi = 42.0;
    double at(double v) => ((v - lo) / (hi - lo)).clamp(0.0, 1.0);
    final success = successColor(context);
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const _Label('BODY  ·  BMI'),
        const SizedBox(height: 10),
        Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          CountUp('${bmi['value']}', style: monoNumber(context, size: 26)),
          const SizedBox(width: 6),
          Flexible(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: Text(bmiBandWho(value), overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
            ),
          ),
        ]),
        const SizedBox(height: 12),
        // A painter, not a LayoutBuilder: this tile sits in an equal-height row, which measures intrinsic sizes.
        SizedBox(
          height: 14,
          width: double.infinity,
          child: _Grow(
            builder: (v) => CustomPaint(
              painter: _BandPainter(
                value: at(value) * v,
                segments: [(at(lo), at(18.5), c.primary.withValues(alpha: 0.55)), (at(18.5), at(25), success), (at(25), at(30), c.primary), (at(30), at(hi), c.error)],
                marker: c.onSurface,
              ),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text('WHO BANDS', style: monoLabel(context)),
      ]),
    );
  }
}

class _BandPainter extends CustomPainter {
  _BandPainter({required this.value, required this.segments, required this.marker});
  final double value; // 0 to 1 along the band
  final List<(double, double, Color)> segments;
  final Color marker;

  @override
  void paint(Canvas canvas, Size size) {
    for (final (a, b, col) in segments) {
      final r = Rect.fromLTWH(size.width * a, 4, math.max(0, size.width * (b - a) - 2), 6);
      canvas.drawRRect(RRect.fromRectAndRadius(r, const Radius.circular(3)), Paint()..color = col);
    }
    final x = (size.width * value).clamp(1.5, size.width - 1.5);
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x - 1.5, 0, 3, size.height), const Radius.circular(2)), Paint()..color = marker);
  }

  @override
  bool shouldRepaint(_BandPainter old) => old.value != value || old.marker != marker;
}

class _Sources extends StatelessWidget {
  const _Sources({required this.plan});
  final _Json plan;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        tilePadding: const EdgeInsets.symmetric(horizontal: 4),
        title: Text('SOURCES BEHIND YOUR PLAN', style: monoLabel(context)),
        childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 16),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final s in (plan['sources'] as List).cast<String>()) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(s, style: t.bodySmall?.copyWith(color: muted))),
          Text(exerciseMediaCredit, style: t.bodySmall?.copyWith(color: muted)),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------- sheets

void _showReview(BuildContext context, List<_Json> review) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheet) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
            children: [
              Text('WHAT YOUR COACH FOUND', style: monoLabel(context)),
              const SizedBox(height: 12),
              for (final f in review) ...[FindingCard(f), const SizedBox(height: 10)],
            ],
          ),
        ),
      ),
    );

void _showFuel(BuildContext context, _Json plan, List<_Json> proteins) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheet) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
          child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(24, 0, 24, 24), children: _fuelDetails(context, plan, proteins)),
        ),
      ),
    );

/// Daily targets, supplements and best protein sources; shared by the Fuel sheet and the Diet page.
List<Widget> _fuelDetails(BuildContext context, _Json plan, List<_Json> proteins) {
  final t = Theme.of(context).textTheme;
  final muted = Theme.of(context).colorScheme.onSurfaceVariant;
  final food = plan['nutrition'] as _Json;
  final soya = food['maxSoyaChunksDryG'] as int;
  final supps = ((food['supplements'] as List?) ?? const []).cast<_Json>();
  Widget row(String a, String b, String v) => Container(
        constraints: const BoxConstraints(minHeight: 44),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(border: Border(top: BorderSide(color: Theme.of(context).colorScheme.outline))),
        child: Row(children: [
          Expanded(child: Text(a, style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600))),
          Text(b, style: t.bodySmall?.copyWith(color: muted)),
          const SizedBox(width: 16),
          SizedBox(width: 60, child: Text(v, textAlign: TextAlign.right, style: monoNumber(context, size: 15))),
        ]),
      );
  return [
    Text('FUEL, DAILY', style: monoLabel(context)),
    const SizedBox(height: 6),
    Text('${food['energyKcal']} kcal', style: t.headlineMedium),
    Text('Your daily target. Maintenance is what keeps your weight steady; the target adds your goal.', style: t.bodySmall?.copyWith(color: muted)),
    const SizedBox(height: 12),
    // Plan engine 3.5: the working behind the target, read from the plan (older plans show the target only).
    for (final (a, b, v) in energyWorking(food) ?? const <(String, String, String)>[]) row(a, b, v),
    row('Protein', proteinBasis(food), '${food['proteinG']} g'),
    row('Soya chunks', 'dry weight, max', soya == 0 ? 'none' : '$soya g'),
    if ((food['customExclusions'] as List?)?.isNotEmpty ?? false)
      Padding(
        padding: const EdgeInsets.only(top: 8),
        child: Text('Also kept out of your meals: ${(food['customExclusions'] as List).join(', ')}.', style: t.bodySmall?.copyWith(color: muted)),
      ),
    for (final x in supps) ...[
      const SizedBox(height: 14),
      Text(x['name'] as String, style: t.titleSmall),
      const SizedBox(height: 2),
      Text('${x['how']}', style: t.bodyMedium),
      Text('${x['why']}', style: t.bodySmall?.copyWith(color: muted)),
    ],
    if (proteins.isNotEmpty) ...[
      const SizedBox(height: 20),
      Text('BEST PROTEIN SOURCES FOR YOU', style: monoLabel(context)),
      const SizedBox(height: 4),
      for (final f in proteins) row(f['name_hi'] == null ? f['name'] as String : '${f['name']} (${f['name_hi']})', '${f['kcal']} kcal', '${(f['protein_g'] as num).round()} g'),
      const SizedBox(height: 8),
      FoodCredit(lead: 'Protein per 100 g, filtered for your diet and allergies. ', style: t.bodySmall?.copyWith(color: muted)),
    ],
  ];
}

/// Curriculum content for one goal at the user's current level.
void _showLevel(BuildContext context, String goalName, _Json row) {
  final t = Theme.of(context).textTheme;
  final muted = Theme.of(context).colorScheme.onSurfaceVariant;
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (sheet) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('${goalName.toUpperCase()}  ·  LEVEL ${row['level']}', style: monoLabel(context)),
          const SizedBox(height: 6),
          Text(row['title'] as String, style: t.titleLarge),
          const SizedBox(height: 20),
          Text('PRACTISE', style: monoLabel(context)),
          const SizedBox(height: 8),
          for (final item in (row['practice'] as List).cast<String>())
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Padding(padding: const EdgeInsets.only(top: 2), child: Icon(LvIcons.check, size: 16, color: muted)),
                const SizedBox(width: 10),
                Expanded(child: Text(item, style: t.bodyMedium)),
              ]),
            ),
          const SizedBox(height: 12),
          Text('MOVE UP WHEN', style: monoLabel(context)),
          const SizedBox(height: 8),
          Text(row['advance_when'] as String, style: t.bodyMedium),
          if (row['coach_recommended'] == true) ...[
            const SizedBox(height: 12),
            Text('A qualified coach is recommended at this level.', style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
          ],
          const SizedBox(height: 16),
          Text('Source: ${row['source']}, Self-Coaching Athlete Master Curriculum.', style: t.bodySmall?.copyWith(color: muted)),
        ]),
      ),
    ),
  );
}

// ---------------------------------------------------------------- daily goal

/// The day's chosen tasks, the streak, and a one-off celebration when the last task is done.
class _RewardsCard extends StatefulWidget {
  const _RewardsCard({required this.tasks, required this.streak, required this.complete, required this.celebrate, required this.onCelebrated, required this.onChoose});
  final List<({String label, bool done})> tasks;
  final int streak;
  final bool complete, celebrate;
  final ValueChanged<int> onCelebrated;
  final VoidCallback onChoose;

  @override
  State<_RewardsCard> createState() => _RewardsCardState();
}

class _RewardsCardState extends State<_RewardsCard> {
  bool _shown = false;

  @override
  void initState() {
    super.initState();
    _maybeCelebrate();
  }

  @override
  void didUpdateWidget(_RewardsCard old) {
    super.didUpdateWidget(old);
    _maybeCelebrate();
  }

  void _maybeCelebrate() {
    if (!widget.celebrate || _shown) return;
    _shown = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      HapticFeedback.heavyImpact();
      widget.onCelebrated(widget.streak);
      final overlay = Overlay.of(context);
      late OverlayEntry entry;
      entry = OverlayEntry(builder: (_) => _ReminderBanner(title: 'Daily goal done', body: celebrationLine(widget.streak), onDone: () => entry.remove()));
      overlay.insert(entry);
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final done = widget.tasks.where((x) => x.done).length;
    return _Tile(
      onTap: widget.onChoose,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label('DAILY GOAL', trailing: Text('Change', style: t.bodySmall?.copyWith(color: c.primary))),
        const SizedBox(height: 10),
        Row(children: [
          AnimatedScale(
            scale: widget.complete ? 1.15 : 1,
            duration: motion(context, Motion.long),
            curve: spring,
            child: Icon(LvIcons.flame, size: 30, color: widget.streak > 0 ? c.primary : c.onSurfaceVariant),
          ),
          const SizedBox(width: 8),
          CountUp('${widget.streak}', style: monoNumber(context, size: 26)),
          const SizedBox(width: 6),
          Expanded(child: Text('day streak', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
          Expanded(
            child: Text(widget.complete ? 'Done today' : '$done of ${widget.tasks.length} today',
                textAlign: TextAlign.end, overflow: TextOverflow.ellipsis, style: t.titleSmall?.copyWith(color: widget.complete ? c.primary : null)),
          ),
        ]),
        const SizedBox(height: 10),
        Wrap(spacing: 14, runSpacing: 6, children: [
          for (final x in widget.tasks)
            Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(x.done ? LvIcons.checkCircle : LvIcons.minus, size: 16, color: x.done ? successColor(context) : c.onSurfaceVariant),
              const SizedBox(width: 4),
              Flexible(child: Text(x.label, style: t.bodySmall)),
            ]),
        ]),
        if (widget.tasks.isEmpty) Text('Pick the tasks that make a good day for you.', style: t.bodySmall),
        const SizedBox(height: 6),
        Text('Planned rest days count as done.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ]),
    );
  }
}

extension on Set<String> {
  Set<String> ifEmpty(Set<String> fallback) => isEmpty ? {...fallback} : this;
}

/// Pick the tasks that make up the daily goal. At least one.
class _DailyGoalSheet extends StatefulWidget {
  const _DailyGoalSheet({required this.habits, required this.chosen});
  final List<_Habit> habits;
  final Set<String> chosen;

  @override
  State<_DailyGoalSheet> createState() => _DailyGoalSheetState();
}

class _DailyGoalSheetState extends State<_DailyGoalSheet> {
  late final _on = {...widget.chosen};

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Your daily goal', style: t.titleLarge),
          const SizedBox(height: 4),
          Text('A day counts when every task you pick is done. Pick what is realistic most days.', style: t.bodySmall),
          const SizedBox(height: 12),
          for (final h in widget.habits)
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _on.contains(h.$1),
              title: Text(h.$3),
              subtitle: h.$1 == 'train' ? const Text('Planned rest days count as done') : null,
              onChanged: (v) => setState(() => v == true ? _on.add(h.$1) : _on.remove(h.$1)),
            ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: FilledButton(onPressed: _on.isEmpty ? null : () => Navigator.pop(context, _on), child: Text(_on.isEmpty ? 'Pick at least one' : 'Save')),
          ),
        ])),
      ),
    );
  }
}

/// The plan as it should be shown for the health answers saved now. When the answers changed after the plan was
/// built (a rebuild failed or was never run), a new medical flag puts the plan on a medical hold and a stop note asks
/// for a rebuild, so an old plan never runs at full dose past a new health flag.
Map<String, dynamic> planForHealth(Map<String, dynamic> plan, Map<String, dynamic>? input, List<dynamic>? savedFlags) {
  if (savedFlags == null) return plan;
  final saved = {for (final f in savedFlags) '$f'};
  final used = {for (final f in (input?['healthFlags'] as List?) ?? const []) '$f'};
  if (saved.length == used.length && saved.containsAll(used)) return plan;
  return {
    ...plan,
    if (saved.any((f) => f != 'pregnancy')) 'medicalHold': true,
    'review': [
      {
        'level': 'stop',
        'title': 'Your health answers changed',
        'why': 'This plan was built before your latest health answers. Until it is rebuilt, train light only. '
            'Open Edit goals and finish the steps to rebuild it, and see a doctor before hard training.',
        'source': 'ACSM pre-participation health screening (Riebe et al., Med Sci Sports Exerc 2015)',
      },
      ...((plan['review'] as List?) ?? const []),
    ],
  };
}

/// The confirmed changes in a saved copy: swaps and lighter doses of the same day, moved sessions of the same week.
(Map<String, String>, bool, List<(int, int)>) savedChanges(Object? kept, String day, String week) {
  final k = kept is Map ? kept : const {}, today = k['day'] == day;
  return (
    today ? (k['swaps'] as Map).cast<String, String>() : const {},
    today && k['lighter'] == true,
    k['week'] == week ? [for (final m in (k['moves'] as List).cast<List>()) (m[0] as int, m[1] as int)] : const [],
  );
}

/// The banner over a dashboard shown from the saved copy.
String offlineLine(DateTime savedAt, DateTime now) {
  final mins = math.max(1, now.difference(savedAt).inMinutes);
  final age = mins < 60 ? '$mins min' : mins < 48 * 60 ? '${mins ~/ 60} h' : '${mins ~/ (24 * 60)} days';
  return 'No connection yet. Showing your plan as of $age ago. Logging needs a connection. Tap to retry.';
}
