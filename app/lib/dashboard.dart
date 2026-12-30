// The signed-in app: the shell with its five tabs, the data every page shares, and small parts they reuse. The pages
// themselves are in the part files. Every figure comes from the plan or the user's own logs.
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
import 'food_diary.dart' show EmptyFoodsText, FoodCredit, FoodDiaryScreen, diaryTotals, entryFromRow, foodDataPendingText, isoDay, matchesFoodQuery, neverOfferedFoodTags, supabaseDiary, foodTagsOf;
import 'handbook.dart';
import 'hybrid_rules.dart';
import 'home_widget.dart';
import 'icons.dart';
import 'kept_logs.dart';
import 'kept_sets.dart';
import 'main.dart';
import 'meal_edit.dart';
import 'mark.dart';
import 'motion_widgets.dart' show EmptyArt, EmptyState, WaterLevel;
import 'offline_cache.dart';
import 'onboarding.dart';
import 'progression.dart' show Pain, LiftProgress, liftProgress, painFromNotes, painLately, setLabel, welcomeBack;
import 'reminders.dart';
import 'level.dart';
import 'level_up.dart';
import 'run_plan.dart';
import 'rewards.dart';
import 'session.dart';
import 'share_card.dart';
import 'coach_day.dart';
import 'steps.dart' show StepsCard, healthPermissionScreenRequested, onHealthRationale;
import 'supplement_guide.dart';
import 'swaps.dart';
import 'tab_names.dart' show newTabNames;
import 'theme.dart';
import 'training_evidence.dart';
import 'tools.dart';
import 'update_check.dart';
import 'weekly_report.dart';
import 'workout_prefs.dart' show WorkoutPrefsSection;
import 'week_schedule.dart' show HybridBalance, WeekPlan, addOnLine, firstWeekTarget, goalKind, hybridBalance, hybridSwitch, kindWord, trainingTimeLabel, trainingTimeOptions, weekSessions, weekPlan;

part 'dashboard_calendar.dart';
part 'dashboard_diet.dart';
part 'dashboard_hybrid.dart';
part 'dashboard_progress.dart';
part 'dashboard_menu.dart';
part 'dashboard_tabs.dart';
part 'dashboard_today.dart';

typedef _Json = Map<String, dynamic>;

const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

DateTime _day(DateTime d) => DateTime(d.year, d.month, d.day);
DateTime _monday(DateTime d) => _day(d).subtract(Duration(days: d.weekday - 1));
String _iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';


/// Weekday (1 = Monday) to the session trained that day; rest days are absent.
/// Every planned session, including the engine's extra strength sessions, gets a day (week_schedule.dart).
Map<int, _Json?> _schedule(_Json plan) => weekPlan(plan).days;

const _weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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

/// Every page of the shell. The shell swaps the body; the bar stays the same everywhere.
enum _Tab { home, more, workout, coach, hybrid, evidence, protocol, diet, hydration, habits, calendar, progress, foods, foodDiary, bmi, handbook, library, glossary, reminders, settings, profile, talks }

/// A back arrow on every page that is not on the bottom bar; the bar's own tabs need none.
class _ShellMenu extends StatelessWidget {
  const _ShellMenu();

  @override
  Widget build(BuildContext context) {
    final back = _BackScope.of(context);
    return back == null ? const SizedBox.shrink() : Center(child: BackButton(onPressed: back));
  }
}

class _BackScope extends InheritedWidget {
  const _BackScope({required this.onBack, required super.child});
  final VoidCallback? onBack;

  static VoidCallback? of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_BackScope>()?.onBack;

  @override
  bool updateShouldNotify(_BackScope old) => old.onBack != onBack;
}

/// The bottom bar: five places, always in the same spot, always named. Pages above it never slide under it.
const _barTabs = [(_Tab.home, 'Today', LvIcons.house), (_Tab.workout, 'Train', LvIcons.barbell), (_Tab.diet, 'Food', LvIcons.forkKnife), (_Tab.progress, 'Progress', LvIcons.chartLineUp), (_Tab.more, 'More', LvIcons.list)];

bool _onBar(_Tab tab) => _barTabs.any((b) => b.$1 == tab);

/// The bar tab to light for [tab], given the pages the user came from ([back], oldest first): a bar page lights itself;
/// another page lights the bar page it was opened from (Train's link to Hybrid training keeps Train lit), and otherwise
/// More, where every other page is listed.
_Tab _litBarTab(_Tab tab, List<_Tab> back) => _onBar(tab) ? tab : (back.isNotEmpty && _onBar(back.first) ? back.first : _Tab.more);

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
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.2,
      child: DecoratedBox(
        decoration: BoxDecoration(color: Theme.of(context).scaffoldBackgroundColor, border: Border(top: BorderSide(color: c.outline))),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 64,
            child: Row(children: [
              for (final (tab, label, icon) in _barTabs)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: tab == current,
                    label: label,
                    excludeSemantics: true,
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        onSelect(tab);
                      },
                      // The current page: a filled icon and bold ink. Orange stays for the level and the one action.
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Icon(tab == current ? LvIcons.filled(icon) : icon, size: 24, color: tab == current ? c.onSurface : c.onSurfaceVariant),
                        const SizedBox(height: 3),
                        Text(label, maxLines: 1, style: TextStyle(fontSize: 12.5, height: 1.2, fontWeight: tab == current ? FontWeight.w700 : FontWeight.w500, color: tab == current ? c.onSurface : c.onSurfaceVariant)),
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

/// Levlofit AI, one tap away on every page of the bar: the robot of the earlier versions, small and without words, so it
/// stays out of the way (owner 2026-12-26: no big "Ask your coach" button); it blinks and looks around (owner 2026-12-27).
class _CoachButton extends StatelessWidget {
  const _CoachButton({required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Tooltip(
        message: 'Levlofit AI',
        excludeFromSemantics: true,
        child: Semantics(
          button: true,
          label: 'Ask Levlofit AI, your coach',
          excludeSemantics: true,
          child: InkResponse(
            onTap: () {
              HapticFeedback.selectionClick();
              onTap();
            },
            radius: 28,
            child: const FitBot(size: 48),
          ),
        ),
      );
}

@visibleForTesting
Widget coachButtonForTest({VoidCallback? onTap}) => _CoachButton(onTap: onTap ?? () {});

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
  Set<(DateTime, String)> _habits = {}; // habits ticked by hand, by day
  DateTime? _loadedDay; // the day the data was read for
  bool _coachOpened = false; // from its first opening the chat stays alive: a draft and a reply on its way survive a tab change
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
    coachAsk.addListener(_onCoachAsk);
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
        _go(_Tab.home); // the plan, the coach's question and Start are all here
      case 'coach:workout:start' || 'coach:workout:short':
        _go(_Tab.home);
        startAsked.value = title.endsWith('short'); // Today starts it when it is on screen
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
    if (title == coachTitle) _askCoach('What does today hold for me?');
    if (mealTitles.contains(title)) _go(_Tab.diet);
  }

  /// Asks the coach in its tab. With another screen on top, such as a running session, the chat opens over it instead.
  void _askCoach(String prompt) {
    if (ModalRoute.of(context)?.isCurrent ?? true) {
      coachAsk.value = prompt;
    } else {
      openCoach(context, prompt: prompt);
    }
  }

  void _onCoachAsk() {
    if (coachAsk.value != null) _open(_Tab.coach); // back returns to the page the question came from
  }

  // A log, a new week of meals or coming back to the app: the coach messages are written again. On a new day everything is.
  late final _resumed = AppLifecycleListener(onResume: () {
    if (_loadedDay != null && _loadedDay != _day(DateTime.now())) return _reloadForSwap();
    _replanNudges();
  });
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
    coachAsk.removeListener(_onCoachAsk);
    _resumed.dispose();
    _replan?.cancel();
    Reminders.tapped.removeListener(_onReminderTap);
    super.dispose();
  }

  /// A session started on an earlier day and never finished counts from its sets: what was done counts in full, and a day
  /// someone trained is never shown as missed. A day they removed themselves was finished first, so it stays removed.
  Future<void> _countLeftOpen(_Json plan, DateTime now) async {
    final start = openSessionStart, day = unfinishedDay(start, now);
    if (day == null) return;
    unawaited(setSessionStart(null)); // at once, so a second load does not count it again
    try {
      if (!await sendKeptSets(_uid)) throw StateError('sets not sent');
      final [sets, logs] = await Future.wait([
        for (final table in const ['set_logs', 'workout_logs']) supabase.from(table).select('id').eq('user_id', _uid).eq('performed_on', _iso(day)).limit(1),
      ]).timeout(const Duration(seconds: 8));
      if (sets.isEmpty || logs.isNotEmpty) return;
      final goal = _schedule(plan)[day.weekday]?['goal'] ?? ((plan['goals'] as List).first as Map)['goal'];
      await supabase.from('workout_logs').insert({'user_id': _uid, 'performed_on': _iso(day), 'goal': goal}).timeout(const Duration(seconds: 8));
    } catch (_) {
      if (openSessionStart == null) await setSessionStart(start); // the next load tries again
    }
  }

  /// Everything the dashboard shows, from the server.
  Future<_Rows> _fetchRows(DateTime now) async {
    unawaited(sendKept(_uid).then((_) => _sayRefused())); // logged without a signal
    final [profile, latest, eats] = await Future.wait([
      supabase.from('profiles').select('display_name, sex, birth_year, height_cm, weight_kg, equipment, equipment_items, injuries, health_flags, doctor_cleared, days_per_week, session_minutes, water_target_ml, avatar').eq('id', _uid).single(),
      supabase.from('generated_plans').select('plan, input, created_at').eq('user_id', _uid).order('created_at', ascending: false).limit(1).single(),
      supabase.from('dietary_profiles').select('restrictions, other_restrictions').eq('user_id', _uid).single(),
    ]).timeout(const Duration(seconds: 8)); // a dead network can hang far longer; then the saved copy opens instead
    // Here, so the meals, the food search and the saved copy all leave out what they cannot eat today.
    latest['plan'] = withAllergies(latest['plan'] as _Json, restrictions: ((eats['restrictions'] as List?) ?? const []).cast<String>(), other: ((eats['other_restrictions'] as List?) ?? const []).cast<String>());
    final goals = ((latest['plan'] as _Json)['goals'] as List).cast<_Json>();
    await _countLeftOpen(latest['plan'] as _Json, now);
    final results = await Future.wait<Object?>([
      supabase.from('curriculum_levels').select('goal, level, title, practice, advance_when, coach_recommended, source').inFilter('goal', [for (final g in goals) g['goal']]),
      _proteinSources(latest['plan'] as _Json),
      // A year, so "weeks kept" on Today and on Progress count the same weeks.
      supabase.from('workout_logs').select('performed_on, duration_min, goal, rpe, notes').eq('user_id', _uid).gte('performed_on', _iso(_day(now).subtract(const Duration(days: 371)))),
      supabase.from('goal_levels').select('goal').eq('user_id', _uid),
      supabase.from('water_intake').select('taken_at, ml').eq('user_id', _uid).gte('taken_at', _day(now).subtract(const Duration(days: levelUpWindow - 1)).toUtc().toIso8601String()),
      supabase.from('habit_logs').select('day, habit').eq('user_id', _uid).gte('day', _iso(_day(now).subtract(const Duration(days: levelUpWindow - 1)))),
    ]).timeout(const Duration(seconds: 8));
    return (profile: profile, latest: latest, results: results);
  }

  /// [server]: rows already on their way, when the saved copy opened first.
  Future<_Data> _load({Future<_Rows>? server}) async {
    final now = DateTime.now();
    final kept = await loadKeptLogs(_uid);
    final rowsToCome = server ?? _fetchRows(now);
    late _Json profile, latest;
    late List<Object?> results;
    Map<String, dynamic>? saved;
    try {
      (profile: profile, latest: latest, results: results) = await (_loaded == null ? rowsToCome.timeout(savedCopyAfter) : rowsToCome);
      _offlineAt = null;
    } catch (e) {
      if (serverAnswered(e)) rethrow; // not an offline case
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
        // A copy kept by an older version of the app holds the plan's own exclusions only.
        final then = (latest['input'] as Map?) ?? const {};
        latest['plan'] = withAllergies((latest['plan'] as Map).cast<String, dynamic>(), restrictions: ((then['restrictions'] as List?) ?? const []).cast<String>(), other: ((then['otherRestrictions'] as List?) ?? const []).cast<String>());
        results = copy.rows['results'] as List;
        _offlineAt = copy.at;
        unawaited(rowsToCome.then((_) {
          if (mounted) setState(() { _data = _load(server: rowsToCome); });
        }, onError: (Object _) {}));
      }
    }
    final plan = planForHealth(latest['plan'] as _Json, latest['input'] as _Json?, profile['health_flags'] as List?, profile['doctor_cleared'] as List?);
    final goals = (plan['goals'] as List).cast<_Json>();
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
    for (final r in withKeptWater((results[4] as List).cast<_Json>(), kept)) {
      final d = _day(DateTime.parse(r['taken_at'] as String).toLocal());
      water[d] = (water[d] ?? 0) + (r['ml'] as int);
    }
    final rows = (results[0] as List).cast<_Json>();
    final logs = withKeptWorkouts((results[2] as List).cast<_Json>(), kept);
    _logged = {for (final r in logs) DateTime.parse(r['performed_on'] as String)};
    // Then Today gives no advice about training harder or lighter.
    profile['recent_pain'] = painLately([for (final r in logs) (day: DateTime.parse(r['performed_on'] as String), rpe: null, pain: painFromNotes(r['notes'] as String?))], now);
    profile['runs'] = <RunLog>[for (final r in logs) (day: DateTime.parse(r['performed_on'] as String), goal: r['goal'] as String?, rpe: r['rpe'] as int?, notes: r['notes'] as String?)];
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
      // "No added weight" until a doctor clears them, so the moves are the ones without weights, whatever they own.
      tier: plan['medicalHold'] == true ? Tier.none : tierFor(profile['equipment'] as String?, profile['equipment_items'] as List?),
      assessed: {for (final r in (results[3] as List).cast<_Json>()) r['goal'] as String},
      water: water,
      habits: withKeptHabits({for (final r in (results[5] as List).cast<_Json>()) (DateTime.parse(r['day'] as String), r['habit'] as String)}, kept),
      swaps: swaps,
      lighter: lighter,
      moves: moves,
    );
    _habits = _loaded!.habits;
    _loadedDay = _day(now);
    _shareToday();
    _scheduleReminders(_loaded!);
    try {
      coachMealSheet = coachFoodNote = null; // a new plan has new meals
      coachWeekSheet = _weekSheet(_loaded!);
    } catch (_) {} // the coach then says to open Workout; never blocks the dashboard
    // Only the page redraws when _data is done; the page out of sight that works out today's meals needs this one.
    if (mounted) setState(() {});
    return _loaded!;
  }

  /// Today's session for the coach (what it may swap or move) and for the home screen widget. Again after every log.
  void _shareToday() {
    final d = _loaded;
    if (d == null) return;
    final now = DateTime.now(), monday = _monday(now);
    final perWeek = (d.plan['trainingDaysPerWeek'] as int).clamp(1, 7);
    final week = weekPlan(d.plan, sessionMinutes: d.input['sessionMinutes'] as int?, estimate: _estimatorOf(d));
    final p = _todayPlan(d, week, now);
    final locked = _locked(d); // the widget then says rest day: a home screen can be read by others
    todaySession = locked ? null : p.forCoach;
    final weeksKept = weekStreak(_logged, monday, perWeek).weeks;
    final done = _logged.where((x) => !x.isBefore(monday) && x.isBefore(monday.add(const Duration(days: 7)))).length;
    unawaited(updateHomeWidget(weeksKept: weeksKept, widgetLines(
      session: !locked && p.training ? (p.goal['name'] ?? p.goal['goal']) as String : null,
      done: _logged.contains(_day(now)),
      minutes: locked ? null : p.minutes,
      doneThisWeek: done,
      target: firstWeekTarget(perWeek, done, week.days.keys, monday, joinedDay()), // the same count as Today
      weeksKept: weeksKept,
    )));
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
    final [sets as List, food as List, water as List, raised as List, you as _Json, light as List, tonight as Map?, before as Map?] = await Future.wait<dynamic>([
      supabase.from('set_logs').select('exercise_id, performed_on, reps, kg').eq('user_id', _uid).order('performed_on', ascending: false).limit(300),
      supabase.from('food_log').select('day, meal').eq('user_id', _uid).order('day', ascending: false).limit(30),
      supabase.from('water_intake').select('ml').eq('user_id', _uid).gte('taken_at', today.toUtc().toIso8601String()),
      supabase.from('coach_checkins').select('kind, reason, created_at, answered_at, dismissed_at').eq('user_id', _uid).order('created_at', ascending: false).limit(100),
      supabase.from('profiles').select('body_type, daily_activity, sleep_hours').eq('id', _uid).single(),
      supabase.from('session_changes').select('day').eq('user_id', _uid).eq('kind', 'lighter').eq('status', 'confirmed').gte('day', _iso(today)),
      supabaseCheckIns.load(_iso(today)),
      supabaseCheckIns.load(_iso(DateTime(today.year, today.month, today.day - 1))),
    ]);
    final noTraining = _keepLight(d);
    final lifts = liftFacts(sets.cast<_Json>(), _iso(today));
    final week = weekPlan(d.plan, sessionMinutes: d.input['sessionMinutes'] as int?, estimate: _estimatorOf(d));
    final sessions = <DateTime, NudgeSession>{};
    for (var i = -7; i < 14 && !_locked(d); i++) { // locked: no message asks for a session
      final day = DateTime(monday.year, monday.month, monday.day + i);
      final s = _sessionOn(d, week, day.weekday, i >= 0 && i < 7 ? d.moves : const []);
      if (s == null) continue;
      final ids = checkInjury(s.ids, d.profile['injuries'] as String?).ids;
      final first = ids.isEmpty ? null : (day == today ? d.swaps[ids.first] : null) ?? ids.first;
      sessions[day] = (name: (s.goal['name'] ?? s.goal['goal'] ?? 'Your session') as String, first: moveGuide[first]?.name.replaceAll(RegExp(r'\s*\(.*?\)'), ''), last: lifts.last[first]);
    }
    final active = [..._logged, ...d.water.keys, for (final h in d.habits) h.$1, for (final f in food) DateTime.parse(f['day'] as String), if (water.isNotEmpty) today]..sort();
    return (
      name: d.name,
      sessions: sessions,
      logged: _logged,
      questions: questionDays(raised.cast<_Json>(), _planSince, now, aboutKnown: you.values.every((v) => v != null), noTraining: noTraining),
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
      short: (d.input['sessionMinutes'] as int? ?? 60) > starterMinutes,
      easy: {
        for (final r in light) DateTime.parse(r['day'] as String),
        if ((roughToday(tonight?.cast()) ?? roughDay(before?.cast())) != null) today,
        if (roughDay(tonight?.cast()) != null) DateTime(today.year, today.month, today.day + 1),
      },
      noTraining: noTraining,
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
        final onlyHere = await dropKeptWorkout(_uid, _iso(today));
        try {
          await supabase.from('workout_logs').delete().eq('user_id', _uid).eq('performed_on', _iso(today)).timeout(const Duration(seconds: 8));
        } catch (_) {
          if (!onlyHere) rethrow;
        }
        if (mounted) {
          setState(() {
            _logged = {..._logged}..remove(today);
            _minutes = {..._minutes}..remove(today);
            _goalByDay = {..._goalByDay}..remove(today);
          });
        }
      } else {
        if (!await saveLog(_uid, {'kind': 'workout', 'day': _iso(today), 'goal': goal, 'minutes': minutes})) throw StateError('workout refused');
        if (mounted) {
          if (logsWaiting) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text(keptLine)));
          setState(() {
            _logged = {..._logged, today};
            if (minutes != null) _minutes = {..._minutes, today: minutes};
            _goalByDay = {..._goalByDay, today: goal};
          });
        }
      }
      _shareToday();
      bumpGame();
      return true;
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
      return false;
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  /// Ticks or unticks one of today's habits; put back when it cannot be saved.
  Future<void> _tickHabit(String habit) async {
    final key = (_day(DateTime.now()), habit);
    final on = _habits.contains(key);
    Set<(DateTime, String)> flip(bool add) => add ? {..._habits, key} : ({..._habits}..remove(key));
    HapticFeedback.selectionClick();
    setState(() => _habits = flip(!on));
    try {
      if (!await saveLog(_uid, {'kind': 'habit', 'day': _iso(key.$1), 'habit': habit, 'on': !on})) throw StateError('habit refused');
      bumpGame();
    } catch (_) {
      if (!mounted) return;
      setState(() => _habits = flip(on));
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
    }
  }

  /// Bar navigation: a fresh start, so the back stack is cleared.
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
    if (tab == _tab) return setState(() {});
    FocusManager.instance.primaryFocus?.unfocus(); // the chat's field stays alive behind the other pages
    setState(() {
      _coachOpened |= tab == _Tab.coach;
      // Coming home picks up anything logged on the other tabs.
      if (tab == _Tab.home) _data = _load();
      _tab = tab;
    });
  }

  @override
  Widget build(BuildContext context) => PopScope(
        // The system back gesture returns to the dashboard instead of leaving the app.
        canPop: _tab == _Tab.home && _back.isEmpty,
        onPopInvokedWithResult: (didPop, _) {
          if (didPop) return;
          final chat = _tab == _Tab.coach ? coachTab.currentState : null;
          if (chat?.isDrawerOpen ?? false) return chat!.closeDrawer();
          _back.isNotEmpty ? _pop() : _go(_Tab.home);
        },
        child: Scaffold(
          // Typing needs the room, so the bar steps aside while the keyboard is up.
          bottomNavigationBar: MediaQuery.viewInsetsOf(context).bottom > 0
              ? null
              : _BottomBar(current: _litBarTab(_tab, _back), onSelect: _go),
          floatingActionButton: _onBar(_tab) && MediaQuery.viewInsetsOf(context).bottom == 0 ? _CoachButton(onTap: () => _open(_Tab.coach)) : null,
          floatingActionButtonAnimator: FloatingActionButtonAnimator.noAnimation,
          body: Stack(children: [
            // Out of sight: it plays a new level or badge on any page and keeps the home screen widget's level current.
            const Offstage(child: GameCard()),
            // A plain fade: the old page is gone in the first third, then the new one fades in, never two overlapping.
            AnimatedSwitcher(
              duration: motion(context, Motion.medium),
              switchInCurve: const Interval(0.3, 1, curve: Curves.easeOutCubic),
              switchOutCurve: const Interval(0.7, 1, curve: Curves.easeIn),
              child: KeyedSubtree(
                key: ValueKey(_tab),
                child: _BackScope(onBack: _back.isNotEmpty ? _pop : (_onBar(_tab) ? null : () => _go(_Tab.home)), child: _body(context)),
              ),
            ),
            // Out of sight until the Food tab has been open today: the coach answers "What should I eat today?" with these meals.
            if (_loaded case final d? when _tab != _Tab.diet && _offlineAt == null && !(coachMealSheet?.contains('(today)') ?? false))
              Offstage(child: TickerMode(enabled: false, child: _DietScreen(data: d, onAddWater: _addWater, onOpenWater: () {}, onChanged: () {}))),
            if (_coachOpened)
              Offstage(offstage: _tab != _Tab.coach, child: TickerMode(enabled: _tab == _Tab.coach, child: CoachScreen(inTab: true, onBack: _back.isNotEmpty ? _pop : () => _go(_Tab.home)))),
          ]),
        ),
      );

  Widget _body(BuildContext context) {
    return switch (_tab) {
      _Tab.home => _home(context),
      _Tab.coach => const SizedBox.shrink(), // the chat lives beside the pages (build)
      _Tab.more => _MoreScreen(data: _loaded, onOpen: _open),
      _Tab.glossary => const _GlossaryScreen(),
      _Tab.settings => _AppSettingsScreen(onOpen: _open),
      _Tab.talks => _TalksScreen(since: joinedDay() ?? _planSince, light: _loaded == null || _keepLight(_loaded!)),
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
      _Tab.evidence => const EvidenceScreen(),
      _ => _withData((d) => switch (_tab) {
            _Tab.workout => _WorkoutScreen(
                data: d,
                logged: _logged,
                minutes: _minutes,
                goalByDay: _goalByDay,
                onEditGoals: () => _editGoals(context, d.plan),
                onOpenHybrid: () => _open(_Tab.hybrid),
                onOpenEvidence: () => _open(_Tab.evidence),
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
            _Tab.diet => _DietScreen(data: d, onOpenKitchen: () => _open(_Tab.protocol), onAddWater: _addWater, onOpenWater: () => _open(_Tab.hydration), onOpenDiary: () => _open(_Tab.foodDiary), onChanged: () => setState(() { _data = _load(); })),
            _Tab.protocol => _ProtocolScreen(data: d, onEditGoals: () => _editGoals(context, d.plan), onSaved: () => setState(() { _data = _load(); })),
            _Tab.profile => _ProfileScreen(
                data: d,
                onOpen: _open,
                onSignOut: () => confirmSignOut(context),
                onDelete: () => _confirmDelete(context),
                onEditDetails: () => _editDetails(context, d),
                onAvatarChanged: () => setState(() { _data = _load(); }),
              ),
            _Tab.hydration => _HydrationScreen(data: d),
            _Tab.habits => _HabitsScreen(data: d, logged: _logged),
            _Tab.calendar => _CalendarScreen(plan: d.plan),
            _Tab.progress => _ProgressScreen(data: d, level: _progressCards(d), onPlanChanged: () => setState(() { _data = _load(); })),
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
  // The last data stays on the page while newer data loads: without a signal that takes seconds.
  Widget _withData(Widget Function(_Data d) page) => FutureBuilder(
        initialData: _loaded,
        future: _data,
        builder: (context, snap) => snap.hasData
            ? page(snap.data!)
            : Scaffold(
                appBar: AppBar(leading: const _ShellMenu()),
                body: Center(child: snap.hasError ? const ErrorLine('Could not load your plan. Check your connection.') : const LevloMark(size: 48, animate: true)),
              ),
      );

  Widget _home(BuildContext context) => FutureBuilder(
        initialData: _loaded,
        future: _data,
        builder: (context, snap) {
          if (snap.hasError) {
            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const ErrorLine('Could not load your plan. Check your connection.'),
                  const SizedBox(height: 16),
                  OutlinedButton(onPressed: () => setState(() { _data = _load(); }), child: const Text('Try again')),
                ]),
              ),
            );
          }
          if (!snap.hasData) return const Center(child: LevloMark(size: 56, animate: true));
          final at = _offlineAt;
          return _Today(
            data: snap.data!,
            logged: _logged,
            habits: _habits,
            saving: _saving,
            onToggleToday: _toggleToday,
            onHabit: _tickHabit,
            onAskCoach: _askCoach,
            onOpen: _open,
            planSince: at == null ? _planSince : null, // no plan changes from a read-only offline copy
            onPlanChanged: () => setState(() { _data = _load(); }),
            checkins: at == null ? supabaseCoachCheckins : null,
            onEditGoals: () => _editGoals(context, snap.data!.plan),
            banner: at == null ? null : _OfflineBanner(offlineLine(at, DateTime.now()), onTap: () => setState(() { _data = _load(); })),
          );
        },
      );

  /// What Today no longer carries: the week against the plan, steps, and the levels earned.
  Widget _progressCards(_Data d) {
    final monday = _monday(DateTime.now()), end = monday.add(const Duration(days: 7));
    bool thisWeek(DateTime x) => !x.isBefore(monday) && x.isBefore(end);
    final done = _logged.where(thisWeek).length;
    final born = d.profile['birth_year'] as int?;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _WeekBars(
        days: done,
        daysTarget: firstWeekTarget((d.plan['trainingDaysPerWeek'] as int).clamp(1, 7), done, _schedule(d.plan).keys, monday, joinedDay()),
        minutes: _minutes.entries.where((e) => thisWeek(e.key)).fold(0, (s, e) => s + e.value),
        // WHO 2020: 150 to 300 minutes of moderate activity a week; the plan carries the range.
        minutesTarget: ((d.plan['activityGuideline'] as _Json?)?['moderateMinutesPerWeek'] as List?)?.first as int? ?? 150,
      ),
      StepsCard(target: born != null && DateTime.now().year - born >= 60 ? 6000 : 8000, advise: !_keepLight(d)),
      const GameCard(celebrate: false, hero: 'progress'),
      _challenge(d, _logged),
    ]);
  }

  /// A log that waited on the phone and that the account then did not take: said once, so it can be added again.
  void _sayRefused() {
    if (!mounted) return;
    if (refusedLine() case final line?) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(line)));
  }

  bool _addingWater = false; // one glass at a time: a double tap must not log two

  /// One glass from the dashboard tile.
  Future<void> _addWater() async {
    if (_addingWater) return;
    _addingWater = true;
    HapticFeedback.mediumImpact();
    try {
      if (!await saveLog(_uid, waterLog(250))) throw StateError('water refused');
      bumpGame();
      if (!mounted) return;
      if (logsWaiting) {
        final today = _day(DateTime.now());
        setState(() => _loaded?.water.update(today, (ml) => ml + 250, ifAbsent: () => 250));
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text(keptLine)));
      } else {
        setState(() { _data = _load(); });
      }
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


/// The week sheet Levlofit AI receives, from a plan without Supabase.
@visibleForTesting
String weekSheetForTest(Map<String, dynamic> plan, {List<String> flags = const []}) => _weekSheet(
    (name: 'Asha Rao', profile: {'health_flags': flags}, plan: plan, input: const {'sessionMinutes': 45}, levels: const {}, proteins: const [], tier: Tier.gym, assessed: const {}, water: const {}, habits: const {}, swaps: const {}, lighter: false, moves: const []));


/// The 66-day challenge: which days had the whole daily goal.
Widget _challenge(_Data data, Set<DateTime> logged) {
  final tasks = {for (final h in _habitList(data, logged, data.habits, data.water)) h.$1: h.$5};
  return LevelUpCard(dayComplete: (d) => dayComplete(tasks, defaultDailyTasks, d));
}

/// The sessions that keep a week: one planned day may always be missed.
int weekKeptAt(int perWeek) => math.max(1, perWeek - 1);

/// Weeks kept in a row, counting back from last week ([weekKeptAt]); this week joins once it is kept. One short week a
/// month is let off for illness or travel: it does not end the row or count in it, as long as no other week was let off
/// in the four weeks before it.
@visibleForTesting
({int weeks, bool forgiven}) weekStreak(Set<DateTime> logged, DateTime monday, int perWeek) {
  final need = weekKeptAt(perWeek);
  int daysIn(DateTime start) => logged.where((d) => !d.isBefore(start) && d.isBefore(start.add(const Duration(days: 7)))).length;
  var weeks = daysIn(monday) >= need ? 1 : 0;
  int? letOff, pending; // weeks back of the last week let off; a short week waiting for an older met week
  for (var w = 1;; w++) {
    if (daysIn(monday.subtract(Duration(days: 7 * w))) >= need) {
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

// ---------------------------------------------------------------- parts the pages share

/// This week against the plan and the WHO range, as two plain bars.
class _WeekBars extends StatelessWidget {
  const _WeekBars({required this.days, required this.daysTarget, required this.minutes, required this.minutesTarget});
  final int days, daysTarget, minutes, minutesTarget;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    Widget bar(String label, String value, double share, Color color) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Wrap(alignment: WrapAlignment.spaceBetween, children: [Text(label, style: t.bodyMedium), Text(value, style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600))]),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(3),
              child: LinearProgressIndicator(value: share.clamp(0.0, 1.0), minHeight: 6, color: color, backgroundColor: c.surfaceContainerHighest),
            ),
          ]),
        );
    return Semantics(
      container: true,
      label: '$days of $daysTarget training days and $minutes of $minutesTarget active minutes this week',
      excludeSemantics: true,
      child: _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('This week', style: t.titleMedium),
          bar('Training', '$days of $daysTarget ${daysTarget == 1 ? 'day' : 'days'}', days / daysTarget, c.primary),
          bar('Active', '$minutes of $minutesTarget minutes', minutes / minutesTarget, progressColor(context)),
        ]),
      ),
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
            stop ? 'See a doctor first. Tap for why.' : '${important.length} coach note${important.length == 1 ? '' : 's'} shaped your plan',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
        ),
        Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
      ]),
    );
  }
}

/// Said inside the coloured area while the saved copy shows; a tap tries again.
class _OfflineBanner extends StatelessWidget {
  const _OfflineBanner(this.text, {required this.onTap});
  final String text;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(LvIcons.warningCircle, size: 18),
            const SizedBox(width: 10),
            Expanded(child: Text(text, style: const TextStyle(fontSize: 14, height: 1.4))),
          ]),
        ),
      );
}

/// One part of a page: flat on the page, closed by a hairline. No card, so a page reads as one list.
class _Tile extends StatelessWidget {
  const _Tile({required this.child, this.onTap, this.padding = const EdgeInsets.all(18)});
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final body = Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: padding.top, bottom: padding.bottom),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      child: child,
    );
    // Material: switches, chips and ink inside a part draw on it.
    return Material(type: MaterialType.transparency, child: onTap == null ? body : InkWell(onTap: onTap, child: body));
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
          children: [Text(text, style: Theme.of(context).textTheme.titleMedium), ?trailing],
        ),
      );
}

/// Plays once on first build: 0 to 1 on the brand ease.
class _Grow extends StatelessWidget {
  const _Grow({required this.builder});
  final Widget Function(double v) builder;

  @override
  Widget build(BuildContext context) {
    final d = motion(context, Motion.moment);
    if (d == Duration.zero) return builder(1);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: spring,
      builder: (_, v, _) => builder(v),
    );
  }
}

/// Handbook chapters for Today's read: training ones on a training day, recovery and food ones on a rest day.
/// In the first weeks ([fresh]) none about easing off or a stall: a beginner on day one was given "Deload week".
/// [ownMeals]: kidney disease, where a doctor sets the protein: nothing on protein or supplements.
List<String> readsFor({required bool trainingDay, bool fresh = false, bool ownMeals = false}) => [
      for (final s in _reads(trainingDay, fresh))
        if (!ownMeals || !const {'protein', 'supplements-guide'}.contains(s)) s,
    ];
List<String> _reads(bool trainingDay, bool fresh) => trainingDay
    ? fresh ? const ['exercise-science', 'progressive-overload', 'protein'] : const ['progressive-overload', 'exercise-science', 'protein', 'deload-week', 'plateaus']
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
                    Text("Today's read${r['minutes'] is int ? ', ${r['minutes']} min' : ''}", style: monoLabel(context)),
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
        title: Text('Sources behind your plan', style: monoLabel(context)),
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
              Text('What your coach found', style: monoLabel(context)),
              const SizedBox(height: 12),
              for (final f in review) ...[FindingCard(f), const SizedBox(height: 10)],
            ],
          ),
        ),
      ),
    );

/// Daily targets, supplements and best protein sources; on the Food page.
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
      Text('Best protein sources for you', style: monoLabel(context)),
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
          Text('$goalName, level ${row['level']}', style: monoLabel(context)),
          const SizedBox(height: 6),
          Text(row['title'] as String, style: t.titleLarge),
          const SizedBox(height: 20),
          Text('Practise', style: monoLabel(context)),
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
          Text('Move up when', style: monoLabel(context)),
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

/// The plan as it should be shown for the health answers saved now. When the answers changed after the plan was
/// built (a rebuild failed or was never run), a new medical flag puts the plan on a medical hold and a stop note asks
/// for a rebuild, so an old plan never runs at full dose past a new health flag.
Map<String, dynamic> planForHealth(Map<String, dynamic> plan, Map<String, dynamic>? input, List<dynamic>? savedFlags, [List<dynamic>? cleared]) {
  if (savedFlags == null) return plan;
  bool same(Set<String> a, Set<String> b) => a.length == b.length && a.containsAll(b);
  final allowed = {for (final f in cleared ?? const []) '$f'}, allowedThen = {for (final f in (input?['doctorCleared'] as List?) ?? const []) '$f'};
  final saved = {for (final f in savedFlags) '$f'};
  final used = {for (final f in (input?['healthFlags'] as List?) ?? const []) '$f'};
  if (same(saved, used) && same(allowed, allowedThen)) return plan;
  return {
    ...plan,
    if (saved.any((f) => f != 'pregnancy' && !allowed.contains(f))) 'medicalHold': true,
    if (saved.any((f) => f != 'pregnancy')) 'foodHold': true,
    'review': [
      {
        'level': 'stop',
        'title': 'Your health answers changed',
        'why': 'This plan was built before your latest health answers. Until it is rebuilt, train light only. '
            'With chest pain, fainting or unusual breathlessness, see a doctor before you train at all. '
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
  return 'No connection yet. Showing your plan as of $age ago. What you log on Today and in a workout is kept on this phone. Tap to retry.';
}
