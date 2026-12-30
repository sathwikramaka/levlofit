// The person's own page ("You") and the Workout page, plus the shared page frame. Diet, Calendar and Progress live in dashboard_diet.dart,
// dashboard_calendar.dart and dashboard_progress.dart (split out on 2026-12-03, code unchanged).
// A part of dashboard.dart so the pages share its plan helpers (schedule, tiles, sheets) without exporting them.
// Calendar and Progress take their shape from the owner's earlier APS project (ideas only, rebuilt here):
// a calendar of marks with a day drawer, and a progress page that answers "is this working?" before anything else.
part of 'dashboard.dart';

/// "More", the last place on the bar: the profile, and everything that is not used every day, in plain groups.
/// The other tabs are not repeated here.
class _MoreScreen extends StatelessWidget {
  const _MoreScreen({this.data, required this.onOpen});
  final _Data? data; // null until the plan has loaded
  final ValueChanged<_Tab> onOpen;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    Widget row(String label, String detail, _Tab tab) => _LinkRow(title: label, detail: detail, onTap: () {
          HapticFeedback.selectionClick();
          onOpen(tab);
        });
    Widget group(String title, List<Widget> rows) => Padding(
          padding: const EdgeInsets.only(top: 32),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Text(title, style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)), ...rows]),
        );
    final name = data?.name ?? '';
    return _Page(title: 'More', remember: true, children: [
      InkWell(
        onTap: () => onOpen(_Tab.profile),
        child: Semantics(
          button: true,
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 14),
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
            child: Row(children: [
              UserAvatar(name: name, avatar: data?.profile['avatar'] as String?, photoUrl: data?.profile['avatar_url'] as String?, size: 56),
              const SizedBox(width: 16),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(name.isEmpty ? 'Your profile' : name, style: t.titleMedium),
                  Text(name.isEmpty ? 'Details, picture and account' : 'Your profile: details, picture and account', style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)),
                ]),
              ),
              Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
            ]),
          ),
        ),
      ),
      group('Your coach', [
        row('You and your coach', 'What you agreed, and when you talk next', _Tab.talks),
      ]),
      // What people come here for first (usability audit 2026-12-25): it was called "Protocol", three groups down.
      group('Plan and app', [
        row('Your plan', 'Change goals, days, food and budget', _Tab.protocol),
        row('Reminders', 'Which messages, and when', _Tab.reminders),
        row('Settings', 'Look, privacy and your data', _Tab.settings), // its own row, not inside Profile (owner, 2026-11-12)
      ]),
      group('Learn', [
        row('Handbook', 'Why the plan is built this way', _Tab.handbook),
        row('Exercise library', 'Every move, with pictures', _Tab.library),
        row('Glossary', 'Gym words in plain English', _Tab.glossary),
      ]),
      group('Training', [
        row('Hybrid training', 'Strength and running in one week', _Tab.hybrid),
        row('The research behind your training', 'Every rule, and how sure it is', _Tab.evidence),
        row('Calendar', 'Every day you have logged', _Tab.calendar),
        row('Habits', 'Small things, ticked by the day', _Tab.habits),
      ]),
      group('Food and body', [
        row('Food diary', 'What you ate, in grams', _Tab.foodDiary),
        row('Food library', 'Indian foods with their numbers', _Tab.foods),
        row('Water', 'Glasses today', _Tab.hydration),
        row('BMI calculator', 'And what it cannot tell you', _Tab.bmi),
      ]),
    ]);
  }
}

/// The person's own coach questions and answers, newest first: kinds, dates, and what the coach said back.
Future<List<_Json>> _loadTalks() async => (await supabase
        .from('coach_checkins')
        .select('kind, created_at, answered_at, dismissed_at, answers')
        .eq('user_id', supabase.auth.currentUser!.id)
        .order('created_at', ascending: false)
        .limit(100))
    .cast<_Json>();

/// A doctor's hold, pain in a session lately, or a pregnancy: no line may push, not even what was agreed before it.
bool _keepLight(_Data d) => d.plan['medicalHold'] == true || d.profile['recent_pain'] == true || _pregnant(d);

/// Told at sign-up or under food settings: the plan engine reads both and says so in its review.
bool _pregnant(_Data d) => ((d.profile['health_flags'] as List?) ?? const []).contains('pregnancy') || _reviewHas(d, 'pregnancy');
/// A session's moves for this person. In a pregnancy a painful move is only set aside (checkInjury): the glute bridge that stands in for it
/// is done lying flat.
List<String> _fitted(_Data d, List<String> ids) => _pregnant(d) ? forPregnancy(ids, pregnant: true) : aroundPain(ids, d.profile['injuries'] as String?);
bool _reviewHas(_Data d, String id) => ((d.plan['review'] as List?) ?? const []).any((f) => f is Map && f['id'] == id);

/// When the coach is back, in one sentence. [done]: whether something is logged this week; null when the page does not know.
String _nextTalkLine(List<_Json> talks, DateTime? since, DateTime now, {required bool? done}) {
  final d = since == null ? null : nextLookBack(talks, since, now);
  if (d == null) return 'Ask any time. The coach looks back with you once a month.';
  final on = lookBackDay(d, now), when = on == 'today' ? 'today' : 'around $on', thisWeek = _monday(d) == _monday(now);
  if (!thisWeek || done == null) return 'We look back at your week $when, if you logged something in it.';
  return done ? 'We look back at your week $when.' : 'Log something this week, and we look back at it $when.';
}

/// "You and your coach": what is agreed, when they talk next, and every talk so far. A coach remembers, and so can they.
class _TalksScreen extends StatefulWidget {
  const _TalksScreen({required this.since, required this.light, this.load = _loadTalks, this.now});
  final bool light; // see _keepLight
  final DateTime? since;
  final Future<List<_Json>> Function() load; // tests pass their own
  final DateTime? now; // tests only

  @override
  State<_TalksScreen> createState() => _TalksScreenState();
}

class _TalksScreenState extends State<_TalksScreen> {
  late Future<List<_Json>> _talks = widget.load();

  static const _names = {
    'level_test': 'Your quick test', 'week_one': 'Your first week', 'food_setup': 'How you eat', 'extras_body': 'Where you started',
    'retest': 'Testing again', 'stall': 'A lift that stood still', 'too_hard': 'Sessions that felt too hard', 'pain': 'Pain in a session',
    'low_recovery': 'Sleep and energy', 'food_off': 'Eating less than planned', 'fewer_sessions': 'Fewer sessions', 'stopped_logging': 'A quiet spell',
    'back_after_break': 'Coming back', 'health_refresh': 'Your health answers', 'about_you': 'About you',
    'weekly_review': 'Looking back at the week', 'monthly_review': 'Looking back at the month',
  };

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme, c = Theme.of(context).colorScheme;
    final now = widget.now ?? DateTime.now();
    return _Page(title: 'You and your coach', children: [
      FutureBuilder(
        future: _talks,
        builder: (context, snap) {
          if (snap.hasError) {
            return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const ErrorLine('Could not load your talks. Check your connection.'),
              const SizedBox(height: 16),
              OutlinedButton(onPressed: () => setState(() { _talks = widget.load(); }), child: const Text('Try again')),
            ]);
          }
          final talks = snap.data;
          if (talks == null) return const Center(child: LevloMark(size: 48, animate: true));
          final agreed = widget.light ? null : agreedNow(talks, now), past = [for (final r in talks) if (r['answered_at'] != null) r];
          final why = widget.light ? null : rememberedLine(talks, 'why_line'), badDay = widget.light ? null : rememberedLine(talks, 'bad_day_line');
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (why != null) ...[const LevelHeading('Why you started'), Text(why, style: t.bodyLarge), const SizedBox(height: 24)],
            if (badDay != null) ...[const LevelHeading('Our plan for hard days'), Text(badDay, style: t.bodyLarge), const SizedBox(height: 24)],
            if (agreed != null) ...[const LevelHeading('What we agreed'), Text(agreed, style: t.bodyLarge), const SizedBox(height: 24)],
            const LevelHeading('When we talk next'),
            Text(_nextTalkLine(talks, widget.since, now, done: null), style: t.bodyLarge),
            const SizedBox(height: 24),
            const LevelHeading('What we talked about'),
            if (past.isEmpty) Text('Nothing yet. My questions come on Today, one a day at most, and the answers are kept here.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
            for (final r in past)
              Container(
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text((r['answers'] as Map?)?.keys.any(const {'reason_now', 'worked', 'gets_in_way', 'bad_day'}.contains) ?? false ? 'What this is about for you' : _names[r['kind']] ?? 'A question', style: t.titleMedium),
                  Text(() { final d = DateTime.parse(r['answered_at'] as String).toLocal(); return '${d.day} ${_months[d.month - 1]} ${d.year}'; }(), style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)),
                  if ((r['answers'] as Map?)?['reply'] case final String reply) ...[const SizedBox(height: 6), Text(newTabNames(reply), style: t.bodyMedium)],
                ]),
              ),
          ]);
        },
      ),
    ]);
  }
}

@visibleForTesting
Widget talksForTest(List<Map<String, dynamic>> talks, {required DateTime since, required DateTime now, bool light = false}) => _TalksScreen(since: since, light: light, now: now, load: () async => talks);

// ---------------------------------------------------------------- pages

/// Shared page frame: big title, content, readable width. As the page scrolls, the big title fades away and the
/// same title settles into the top bar, so the page always says where you are (a large-title collapse).
class _Page extends StatefulWidget {
  const _Page({required this.title, required this.children, this.subtitle, this.bar, this.remember = false, this.foot});
  final String title;
  final String? bar; // the short name for the bar once a sentence of a title has scrolled away
  final String? subtitle;
  final Widget? foot; // stays in view below the list, for a page that is lost without it (Save)
  final bool remember; // back from a page opened here returns to the same row
  final List<Widget> children;

  @override
  State<_Page> createState() => _PageState();
}

class _PageState extends State<_Page> {
  final _collapse = ValueNotifier(0.0); // 0 = big title in view, 1 = scrolled past it

  @override
  void dispose() {
    _collapse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final title = widget.title, subtitle = widget.subtitle;
    return Scaffold(
      appBar: AppBar(
        leading: const _ShellMenu(),
        // No back arrow on a bar tab: the small title lines up with the page below it.
        leadingWidth: _BackScope.of(context) == null ? 4 : null,
        title: ValueListenableBuilder(
          valueListenable: _collapse,
          builder: (_, p, child) => Opacity(opacity: p, child: Transform.translate(offset: Offset(0, 8 * (1 - p)), child: child)),
          child: Text(widget.bar ?? title, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        ),
      ),
      bottomNavigationBar: widget.foot == null ? null : Padding(padding: const EdgeInsets.fromLTRB(20, 8, 20, 12), child: widget.foot),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: NotificationListener<Notification>(
            onNotification: (n) {
              // The metrics notification is the only one when the list opens at a remembered place.
              final m = switch (n) { ScrollUpdateNotification(depth: 0) => n.metrics, ScrollMetricsNotification(depth: 0) => n.metrics, _ => null };
              if (m != null && m.axis == Axis.vertical) _collapse.value = (m.pixels / 44).clamp(0.0, 1.0);
              return false;
            },
            child: ListView(
              key: widget.remember ? PageStorageKey(widget.bar ?? title) : null,
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 96), // the last row clears the coach's button
              children: staggered([
                ValueListenableBuilder(
                  valueListenable: _collapse,
                  builder: (_, p, child) => Opacity(opacity: 1 - p, child: child),
                  child: Text(title, style: t.headlineMedium),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 6),
                  Text(subtitle, style: t.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
                ],
                const SizedBox(height: 20),
                ...widget.children,
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

/// Strength and running side by side for a plan that has both. The tips are Levlofit's own; the first line's range is
/// ACSM's (Garber 2011: resistance exercise on 2 to 3 days a week). Research: docs/content/HYBRID_TRAINING_RESEARCH.md.
/// "Your next run: run 4 minutes, ...", counted with today's run and its answers, as the plan stands on the next run day.
String? _nextRun(_Data data, WeekPlan week, DateTime today, int? rpe, String? notes) {
  final g = runGoal(data.plan), goal = g?['goal'] as String?;
  final was = g == null ? null : _runOf(data, g, today);
  if (goal == null || was == null) return null;
  final RunLog done = (day: today, goal: goal, rpe: rpe, notes: notes);
  data.profile['runs'] = [for (final l in (data.profile['runs'] as List<RunLog>?) ?? const <RunLog>[]) if (l.day != today) l, done];
  for (var i = 1; i <= 7; i++) {
    final day = DateTime(today.year, today.month, today.day + i);
    if (week.days[day.weekday]?['goal'] != goal) continue;
    final next = _runOf(data, g!, day)!;
    return '${next == was ? 'Your next run is the same again' : 'Your next run'}: ${runShape(next).replaceFirst('R', 'r')}.';
  }
  return null;
}

/// The running plan: the run now, what comes next and when, and the whole way in steps.
class _RunPlanCard extends StatelessWidget {
  const _RunPlanCard(this.state, {this.easyOnly = false});
  final bool easyOnly; // see _easyOnly
  final RunState state;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    final s = state, need = runsPerStep(s.perWeek), now = runToday(s, quick: easyOnly ? null : s.fast), weeks = weeksToNonstop(s);
    final top = s.step >= nonstop + longestRuns.length - 1;
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Semantics(header: true, child: Text('Your running plan', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700))),
        const SizedBox(height: 8),
        Text('${runShape(now)}.', style: t.bodyLarge),
        const SizedBox(height: 2),
        Text('${runSeconds(now) ~/ 60} minutes, ${roughKm(now)}. The plan counts time; the distance is a rough guess.', style: muted),
        if (runEase(s) < 1) ...[
          const SizedBox(height: 10),
          Text('You were away for two weeks or more, so your runs are shorter for two weeks. Then they are full length again.', style: t.bodyMedium),
        ],
        const SizedBox(height: 10),
        Text(
          top
              ? 'You run ${longestRuns.last} minutes without stopping. Keep it, or set a new goal with the coach.'
              : s.done >= need
                  ? 'All $need runs of this step are done. The next step comes a week after the first one.'
                  : '${s.done} of $need runs done at this step. Then it gets a little longer.',
          style: t.bodyMedium,
        ),
        if (weeks > 0) ...[
          const SizedBox(height: 2),
          Text('About $weeks ${weeks == 1 ? 'week' : 'weeks'} to 30 minutes without stopping, if the runs get done. A missed week only moves it.', style: t.bodyMedium),
        ],
        ExpansionTile(
          shape: const Border(),
          collapsedShape: const Border(),
          tilePadding: EdgeInsets.zero,
          childrenPadding: const EdgeInsets.only(bottom: 8),
          expandedCrossAxisAlignment: CrossAxisAlignment.start,
          title: Text('The whole way', style: t.titleSmall),
          children: [
            for (final (i, step) in runSteps.indexed)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  SizedBox(width: 26, child: i < s.step ? Icon(LvIcons.check, size: 18, color: c.onSurface, semanticLabel: 'Behind you') : Text('${i + 1}', style: t.bodyMedium)),
                  Expanded(child: Text('${i == s.step ? 'Now: ' : ''}${runShape(step)}', style: t.bodyMedium?.copyWith(fontWeight: i == s.step ? FontWeight.w700 : null))),
                ]),
              ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: Text(
                '${s.step > nonstop ? 'Now: ' : 'After that: '}one run a week gets a little longer, up to ${longestRuns.last} minutes or your session length. The others stay at 30.',
                style: t.bodyMedium?.copyWith(fontWeight: s.step > nonstop ? FontWeight.w700 : null),
              ),
            ),
            if (!easyOnly && s.perWeek >= 2)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Text('From 30 minutes on, one run a week also gets fast parts: short bursts first, then a brisk pace, then hard minutes. All other running stays easy.', style: t.bodyMedium),
              ),
            const SizedBox(height: 6),
            Text('An easy run that felt very hard is repeated. After pain or two weeks away the plan goes back a step or more. These steps are Levlofit\'s own, built to grow slowly; no plan can promise you no injury.', style: muted),
          ],
        ),
      ]),
    );
  }
}

class _HybridCard extends StatelessWidget {
  const _HybridCard({required this.balance, this.onOpen});
  final HybridBalance balance;
  final VoidCallback? onOpen; // the Hybrid training section; no link where it is already open

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final b = balance;
    final run = '${b.runDone} of ${b.runPlanned} ${b.runPlanned == 1 ? 'run' : 'runs'}${b.runMinutes > 0 ? ', ${b.runMinutes} min' : ''}';
    return _Tile(
      child: Semantics(
        container: true,
        label: 'Strength and running this week. Strength ${b.strengthDone} of ${b.strengthPlanned}. Running $run.',
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Hybrid training', style: monoLabel(context)),
          const SizedBox(height: 8),
          Text('Strength: ${b.strengthDone} of ${b.strengthPlanned} sessions', style: t.titleMedium),
          const SizedBox(height: 2),
          Text('Running: $run', style: t.titleMedium),
          const SizedBox(height: 8),
          Text('ACSM advises strength training on 2 to 3 days a week.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 4),
          Text('Levlofit tips: keep most runs easy, at a pace you can talk at, and raise your run time in small steps.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          if (onOpen != null) Align(alignment: Alignment.centerLeft, child: TextButton(style: flushTextButton, onPressed: onOpen, child: const Text('Open hybrid training'))),
        ]),
      ),
    );
  }
}

class _WorkoutScreen extends StatefulWidget {
  const _WorkoutScreen({required this.data, required this.logged, this.minutes = const {}, this.goalByDay = const {}, this.onOpenHybrid, this.onOpenEvidence, required this.onEditGoals, required this.onToggleToday, required this.onPlanChanged});
  final _Data data;
  final Set<DateTime> logged;
  final Map<DateTime, int> minutes; // minutes trained per logged day, when known
  final Map<DateTime, String> goalByDay; // the goal each logged day was trained for
  final VoidCallback? onOpenEvidence;
  final VoidCallback? onOpenHybrid; // the Hybrid training section
  final VoidCallback onEditGoals;
  final Future<bool> Function(String goal, int? minutes) onToggleToday;
  final VoidCallback onPlanChanged; // a level check rebuilt the plan

  @override
  State<_WorkoutScreen> createState() => _WorkoutScreenState();
}

class _WorkoutScreenState extends State<_WorkoutScreen> {
  late Set<DateTime> _logged = widget.logged;
  int _sel = DateTime.now().weekday - 1; // the day shown in full, Monday 0; today at first

  Future<void> _checkLevel(_Json g) async {
    final changed = await Navigator.push<bool>(
      context,
      MaterialPageRoute(builder: (_) => _LevelCheckScreen(goal: g['goal'] as String, goalName: (g['name'] ?? g['goal']) as String, current: g['startLevel'] as int)),
    );
    if (changed == true) widget.onPlanChanged();
  }

  /// The session of day [i] (0 = Monday) with its moves and what joins it, or null on a rest day.
  ({_Json goal, String name, int level, List<String> ids, Map<String, List<String>> serves, List<AddOnBlock> blocks})? _session(int i, WeekPlan week) {
    final data = widget.data;
    final s = _sessionOn(data, week, i + 1, data.moves);
    if (s == null) return null;
    return (
      goal: s.goal,
      name: (s.goal['name'] ?? s.goal['goal']) as String,
      level: s.goal['startLevel'] as int,
      ids: s.ids,
      serves: s.serves,
      blocks: s.own ? const [] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), s.ids, pregnant: _pregnant(data)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    final data = widget.data;
    final plan = data.plan;
    final now = DateTime.now();
    final monday = _monday(now);
    final today = _day(now);
    final minutes = data.input['sessionMinutes'] as int?;
    final week = weekPlan(plan, sessionMinutes: minutes, estimate: _estimatorOf(data));
    final goals = (plan['goals'] as List).cast<_Json>();
    final phase = plan['phase'] as _Json?;
    final roadmap = plan['roadmap'] as _Json?;
    final light = plan['medicalHold'] == true, locked = _locked(data);
    final injury = data.profile['injuries'] as String?;

    // The week, and the day picked in it.
    final perWeek = (plan['trainingDaysPerWeek'] as int).clamp(1, 7);
    final doneWeek = _logged.where((d) => !d.isBefore(monday) && d.isBefore(DateTime(monday.year, monday.month, monday.day + 7))).length;
    final target = firstWeekTarget(perWeek, doneWeek, week.days.keys, monday, joinedDay());
    final marks = _weekMarks(logged: _logged, planned: (d) => _sessionOn(data, week, d, data.moves)?.own == false, // a short add-on day is a bonus, never "missed"
        now: now, since: joinedDay());
    final day = DateTime(monday.year, monday.month, monday.day + _sel);
    final isToday = day == today, done = _logged.contains(day);
    final s = _session(_sel, week);
    final movedTo = data.moves.where((m) => m.$1 == _sel + 1).map((m) => m.$2).firstOrNull;
    final kind = s?.goal['kind'] as String? ?? 'strength';

    void open() => Navigator.push(
          context,
          MaterialPageRoute<void>(
            builder: (_) => SessionScreen(
              reps: _repsFor(data, lighter: isToday && (data.lighter || _easySession())),
              run: isToday ? _runOf(data, s!.goal, today, lighter: data.lighter || _easySession()) : _runOf(data, s!.goal, today),
              nextRun: isToday ? (rpe, notes) => _nextRun(data, week, today, rpe, notes) : null,
              title: s.name,
              ids: s.ids,
              serves: s.serves,
              level: s.level,
              blocks: s.blocks,
              done: done,
              preview: !isToday || locked, // locked: to read, and to show the doctor
              injury: injury,
              sessionMinutes: minutes,
              lighter: isToday && (data.lighter || _easySession()),
              medicalHold: light || locked,
              locked: locked,
              push: !_keepLight(data),
              kind: kind,
              gym: data.tier == Tier.gym,
              older: _balance(data),
              onFinish: isToday && !done && !locked
                  ? (spent) async {
                      final saved = await widget.onToggleToday(s.goal['goal'] as String, spent);
                      if (saved && mounted) setState(() => _logged = {..._logged, today});
                      return saved;
                    }
                  : null,
            ),
          ),
        );

    Widget block(AddOnBlock b) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(blockSummary(b), style: t.titleSmall),
            if (b.ids.isNotEmpty) ...[
              const SizedBox(height: 8),
              MoveStrip(reps: _repsFor(data), ids: b.ids, level: b.level, tile: 80, injury: injury, lighter: light),
            ],
          ]),
        );
    final lead = s == null ? const <AddOnBlock>[] : liftFirstBlocks(kind, s.blocks);

    return LevelPage(
      tone: LevelTone.train,
      off: ((target - doneWeek) / target).clamp(0.0, 1.0),
      leading: _back(context, LevelTone.train.ink),
      kicker: '${isToday ? 'Today' : LevelWeek.names[_sel]}, ${day.day} ${_months[day.month - 1]}',
      title: s != null
          ? switch (_dayMinutes(data, s.goal, s.ids, s.blocks, today)) { final m? => '${s.name}, $m\u00a0minutes', _ => s.name }
          : movedTo != null
              ? 'Session moved to ${LevelWeek.names[movedTo - 1]}'
              : 'Rest and recover',
      subtitle: locked
          ? lockedNotice
          : s == null
          ? (movedTo != null ? null : 'Walk, stretch, sleep well and eat your plan.')
          : [
              if (done) 'Done.',
              s.goal['levelAssessed'] == false ? 'Level not checked yet, so the lightest dose.' : 'Level ${s.level} of 5${switch (data.levels[s.goal['goal']]?['title']) { final String l => ', ${l.toLowerCase()}', _ => '' }}.',
              ?switch (trainingTimeLabel(plan)) { final l? => 'You train ${l == 'Night' || l == 'Midday' ? 'at' : 'in the'} ${l.toLowerCase()}.', _ => null },
            ].join(' '),
      actions: [
        if (locked) LevelButton('A doctor has cleared me', tone: LevelTone.train, onPressed: () => _askCleared(context, data, widget.onPlanChanged)),
        if (s != null)
          isToday && !done && !locked
              ? LevelButton(sessionOpen(openSessionStart, now) ? 'Continue' : 'Start workout', tone: LevelTone.train, onPressed: open)
              : LevelLink('View session', tone: LevelTone.train, onPressed: open),
      ],
      children: [
        LevelHeading('This week', fact: locked ? null : weekSessions(doneWeek, target)),
        LevelWeek(
          marks: marks,
          today: now.weekday - 1,
          selected: _sel,
          onDay: (i) {
            HapticFeedback.selectionClick();
            setState(() => _sel = i);
          },
        ),
        const SizedBox(height: 14),
        // The note from sign-up or the pain card had no way back out, so its moves stayed away for good (review 2026-12-29).
        if (!locked && readInjury(injury) != null) Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () => _askHealed(context, injury!), child: const Text('My injury is better'))),
        // Also on a rest day: the first day of a new person often is one (new-user walk 2026-12-29).
        if (_canClear(data)) Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () => _askNormal(context, data, widget.onPlanChanged), child: const Text('My doctor allows normal training'))),
        if (s != null) ...[
          Text(locked ? 'You can read the session and show it to your doctor.' : light ? medicalHoldNotice : kind == 'endurance' ? 'Easy means you can talk in full sentences. When you cannot, slow down or walk. Only the fast parts of the plan are faster. Never run through pain.' : 'Lower the weight slowly, then lift it strongly. Stop each set while you could still do the few more reps shown. Never train through pain.', style: muted),
          // A run day's strength add-on goes first: lift first, then run (liftFirstBlocks).
          for (final b in lead) block(b),
          const SizedBox(height: 18),
          SessionPlanList(reps: _repsFor(data), run: _runOf(data, s.goal, today), ids: s.ids, serves: s.serves, level: s.level, kind: kind, tier: data.tier, kit: kitOf(data.profile), injury: injury, lighter: light, older: _balance(data)),
          for (final b in s.blocks.where((b) => !lead.contains(b))) block(b),
          const SizedBox(height: 8),
        ],
        if (_runOn(data, today) case final run?) _RunPlanCard(run, easyOnly: _easyOnly(data)),
        for (final a in week.addOns) Padding(padding: const EdgeInsets.symmetric(vertical: 2), child: Text(addOnLine(a), style: t.bodyMedium)),
        for (final n in week.notices) Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Text(n, style: muted)),
        if (hybridBalance(plan, _weekLogs(widget.goalByDay, widget.minutes, monday), days: week.days, monday: monday, since: joinedDay()) case final b?) ...[
          const SizedBox(height: 16),
          _HybridCard(balance: b, onOpen: widget.onOpenHybrid),
        ] else if (widget.onOpenHybrid != null) ...[
          const SizedBox(height: 8),
          _LinkRow(title: 'Hybrid training', detail: 'Strength and running in one week', onTap: widget.onOpenHybrid!),
        ],
        if (widget.onOpenEvidence case final open?) _LinkRow(title: 'The research behind your training', detail: 'Every rule, and how sure it is', onTap: open),
        const SizedBox(height: 22),
        // A Wrap, so at large text on a narrow phone the button drops under the heading instead of overflowing.
        Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
          Semantics(header: true, child: Text('Your goals', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700))),
          LevelLink('Edit goals', onPressed: widget.onEditGoals),
        ]),
        if (bodyGoalLine(plan) case final line?) Padding(padding: const EdgeInsets.only(top: 4, bottom: 4), child: Text(line, style: t.bodyMedium)),
        if (separateGoals(plan))
          OldTargetCard(
            why: 'I can now train your strength goals together in the same sessions: one base first, then each goal at your level. Update your plan to start. Your answers stay as they are; your training days and food targets can change with it.',
            onUpdate: () async {
              await supabase.functions.invoke('generate-plan');
              widget.onPlanChanged();
            },
          ),
        for (final (i, g) in goals.indexed)
          _GoalCard(
            goal: g,
            primary: i == 0,
            inside: goals.where((x) => x['goal'] == g['within']).map((x) => (x['name'] ?? x['goal']) as String).firstOrNull,
            levelRow: data.levels[g['goal']],
            assessed: data.assessed.contains(g['goal']),
            onOpen: data.levels[g['goal']] == null ? null : () => _showLevel(context, (g['name'] ?? g['goal']) as String, data.levels[g['goal']]!),
            onCheck: data.levels.containsKey(g['goal']) && g['status'] != 'queued' && !locked ? () => _checkLevel(g) : null,
          ),
        if (roadmap != null || phase != null) ...[
          const SizedBox(height: 16),
          _Roadmap(roadmap: roadmap, phase: phase),
        ],
        const SizedBox(height: 16),
        _Sources(plan: plan),
      ],
    );
  }
}

/// The back arrow of a level page, only when the page was opened from another one.
Widget? _back(BuildContext context, Color ink) {
  final back = context.dependOnInheritedWidgetOfExactType<_BackScope>()?.onBack;
  return back == null ? null : Padding(padding: const EdgeInsets.only(right: 4), child: Transform.translate(offset: const Offset(-12, 0), child: BackButton(color: ink, onPressed: back)));
}

/// A line that opens another page: words, a hairline and a small arrow, no box.
class _LinkRow extends StatelessWidget {
  const _LinkRow({required this.title, this.detail, required this.onTap});
  final String title;
  final String? detail;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
                Text(title, style: t.titleMedium),
                if (detail != null) Text(detail!, style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)),
              ]),
            ),
            const SizedBox(width: 12),
            Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
          ]),
        ),
      ),
    );
  }
}

/// The week as text for Levlofit AI: each day's session as the Workout tab shows it (moves, sets, reps, rest, target
/// muscles, warm-up), rest days, moved sessions and add-on blocks. The same rules as the tab; built on the phone.
/// The session of weekday [day] (1 = Monday) with its moves: the plan's own day after [moves], or a rest day's add-on.
({_Json goal, List<String> ids, Map<String, List<String>> serves, bool own})? _sessionOn(_Data data, WeekPlan week, int day, List<(int, int)> moves) {
  final src = sessionDayFor(day, week.days.keys.toSet(), moves);
  if (src == null) {
    if (moves.any((m) => m.$1 == day) || week.days[day] != null) return null;
    final own = week.addOns.where((a) => a.day == day).firstOrNull;
    if (own == null) return null;
    final block = blocksFor(week, day, data.tier, kitOf(data.profile), const [], pregnant: _pregnant(data)).first;
    return (goal: {...own.session, 'name': '${own.name} add-on', 'startLevel': block.level}, ids: _fitted(data, block.ids), serves: const {}, own: true);
  }
  final g = week.days[src]!;
  final nth = [for (var d = 1; d < src; d++) if (week.days[d]?['goal'] == g['goal']) d].length;
  final (:ids, :serves) = sharedSession(g, data.tier, nth, kit: kitOf(data.profile));
  return (goal: g, ids: _fitted(data, ids), serves: serves, own: false);
}

/// The moves that aim for other reps than 8 to 12 in this plan (session.dart planReps). Heavy sets of few reps wait on a doctor's
/// hold, in a pregnancy, after recent pain, on a lighter day, and from 65 on.
Map<String, Reps> _repsFor(_Data data, {bool lighter = false}) => planReps(data.plan['goals'] as List?,
    light: lighter || _easyOnly(data));

/// No heavy sets of few reps and no fast running: a doctor's hold, a pregnancy, high blood pressure no doctor has cleared, recent pain, or
/// 65 and over.
bool _easyOnly(_Data data) => _keepLight(data) || _age(data) >= 65 || _reviewHas(data, 'blood_pressure');

int _age(_Data data) => DateTime.now().year - ((data.profile['birth_year'] as int?) ?? 2000);
bool _balance(_Data data) => balanceDrills(_age(data), data.profile['health_flags'] as List?);

/// Where the runner is on [day] (run_plan.dart). Null without a run of its own in the plan, and on a doctor's hold or in a pregnancy.
RunState? _runOn(_Data data, DateTime day) {
  if (data.plan['medicalHold'] == true || _pregnant(data)) return null;
  return planRun(data.plan, (data.profile['runs'] as List<RunLog>?) ?? const [], day, sessionMinutes: data.profile['session_minutes'] as int?);
}

/// The run of a session of [goal] on [day]; null for any other session.
RunStep? _runOf(_Data data, _Json goal, DateTime day, {bool lighter = false, bool short = false}) {
  if (goal['goal'] != runGoal(data.plan)?['goal']) return null;
  final s = _runOn(data, day);
  return s == null ? null : runToday(s, quick: _easyOnly(data) ? null : s.fast, lighter: lighter, short: short);
}

/// Minutes of a day's session: the setting, or on a run day what the planned run really takes with its walks, the other moves and
/// the add-on blocks.
int? _dayMinutes(_Data data, _Json goal, List<String> ids, List<AddOnBlock> blocks, DateTime day) {
  final run = _runOf(data, goal, day);
  if (run == null) return data.input['sessionMinutes'] as int?;
  final rest = [for (final id in ids) if (doseFor(id, 0) != runDose(0)) id]; // everything but the run
  return estimateMinutes(rest, goal['startLevel'] as int? ?? 0)! + runSeconds(run) ~/ 60 + 3 + blocks.fold(0, (s, b) => s + b.minutes);
}

/// The planning minutes of a session, for placing add-on blocks. Someone who chose their weekdays gets the block on one of them,
/// so a planned run counts with its real minutes there; without chosen days a run is taken to fill the setting, and the block has its own day.
int? Function(_Json session, int nth) _estimatorOf(_Data data) {
  final base = sessionEstimator(data.tier, kitOf(data.profile)), today = _day(DateTime.now());
  if ((((data.plan['schedule'] as Map?)?['preferredDays'] as List?) ?? const []).isEmpty) return base;
  return (s, nth) => _runOf(data, s, today) == null
      ? base(s, nth)
      : _dayMinutes(data, s, sharedSession(s, data.tier, nth, kit: kitOf(data.profile)).ids, const [], today);
}

String _weekSheet(_Data data) {
  // No moves to read out: the coach has only this line, so it cannot hand over a session the app keeps locked.
  if (_locked(data)) return 'Sessions are locked: they reported warning signs and must see a doctor before any training, light too. Once a doctor has cleared them, they tap "A doctor has cleared me" on Today.';
  final plan = data.plan;
  final now = DateTime.now();
  final monday = _monday(now), today = _day(now);
  final minutes = data.input['sessionMinutes'] as int?;
  final week = weekPlan(plan, sessionMinutes: minutes, estimate: _estimatorOf(data));
  final dayGoal = week.days;
  final light = plan['medicalHold'] == true;
  final injury = data.profile['injuries'] as String?, reps = _repsFor(data);
  String rest(String id) => restFor(id) % 60 == 0 ? '${restFor(id) ~/ 60} min' : '${restFor(id)} s';
  final easyDay = !data.lighter && _easySession(); // a change confirmed in the chat is applied by the server itself
  String move(String id, int level, [RunStep? run, bool easy = false]) => [
        moveGuide[id]?.name ?? id,
        if (moveGuide[id]?.main case final m? when m.isNotEmpty) 'targets ${m.join(', ').toLowerCase()}',
        doseFor(id, level, lighter: light || easy, run: run, reps: reps),
        if (setsFor(id, level, lighter: light || easy) > 0) 'rest ${rest(id)}',
      ].join(' | ');
  final out = <String>[
    'Week of ${monday.day} ${_months[monday.month - 1]}; ${dayGoal.length} training days${minutes == null ? '' : ', $minutes min sessions'}${light ? '; medical hold: lighter dose, no added load' : ''}.',
  ];
  for (var i = 0; i < 7; i++) {
    final day = monday.add(Duration(days: i));
    final head = '${_days[i].toUpperCase()} ${day.day} ${_months[day.month - 1]}${day == today ? ' (today)' : ''}';
    final session = _sessionOn(data, week, i + 1, data.moves);
    if (session == null) {
      final movedTo = data.moves.where((m) => m.$1 == i + 1).map((m) => m.$2).firstOrNull;
      out.add('$head: ${movedTo != null ? 'session moved to ${_days[movedTo - 1].toUpperCase()}' : 'rest day'}');
      continue;
    }
    final (goal: g, :ids, :serves, :own) = session;
    final level = g['startLevel'] as int;
    final kind = g['kind'] as String? ?? 'strength';
    final shown = checkInjury(ids, injury).ids;
    final title = data.levels[g['goal']]?['title'] as String?;
    out.add('$head: ${g['name'] ?? g['goal']}, level $level${title == null ? '' : ' ($title)'}');
    out.add('  Warm-up: ${[for (final w in warmUpFor(kind: kind, level: level, gym: data.tier == Tier.gym, injury: injury, light: light, older: _balance(data))) '${w.move} ${w.dose}'].join('; ')}');
    for (final (n, id) in shown.indexed) {
      out.add('  ${n + 1}. ${move(id, level, own ? null : _runOf(data, g, today, lighter: easyDay && day == today), easyDay && day == today)}${serves[id] == null ? '' : ' | ${servesLine(serves[id]!)}'}');
    }
    for (final b in own ? const <AddOnBlock>[] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), ids, pregnant: _pregnant(data))) {
      out.add('  Add-on: ${blockSummary(b)}${b.ids.isEmpty ? '' : ': ${[for (final id in b.ids) moveGuide[id]?.name ?? id].join(', ')}'}');
    }
  }
  return out.join('\n');
}

/// One goal: where you stand on the ladder, whether it trains now or waits, and the level check.
class _GoalCard extends StatelessWidget {
  const _GoalCard({required this.goal, required this.primary, this.inside, required this.levelRow, required this.assessed, required this.onOpen, required this.onCheck});
  final _Json goal;
  final bool primary, assessed;
  final String? inside; // trained in this goal's sessions
  final _Json? levelRow;
  final VoidCallback? onOpen, onCheck;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant);
    final queued = goal['status'] == 'queued';
    final level = goal['startLevel'] as int;
    final often = goal['sessionsPerWeek'] as int;
    return Container(
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        InkWell(
          onTap: onOpen,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text((goal['name'] ?? goal['goal']) as String, style: t.titleMedium),
                  Text(
                    queued
                        ? 'Waiting. Unlocks when ${goal['unlockWhen']}'
                        : ['${primary ? 'Main goal' : 'Also training'}, ${inside != null ? 'in the same sessions as $inside' : often == 0 ? '20 minutes more' : often == 1 ? 'once a week' : '$often times a week'}', if (levelRow != null) levelRow!['title'] as String].join('. '),
                    style: muted,
                  ),
                  if (!queued) ...[
                    const SizedBox(height: 10),
                    // Six levels, 0 to 5: where you stand on the ladder.
                    Semantics(
                      label: 'Level $level of 5',
                      excludeSemantics: true,
                      child: Row(children: [
                        Text('Level $level', style: t.labelLarge),
                        const SizedBox(width: 12),
                        for (var l = 1; l <= 5; l++)
                          Expanded(
                            child: Container(
                              height: 5,
                              margin: const EdgeInsets.only(right: 4),
                              decoration: BoxDecoration(color: l <= level ? c.onSurface : c.outlineVariant, borderRadius: BorderRadius.circular(3)),
                            ),
                          ),
                      ]),
                    ),
                  ],
                ]),
              ),
              if (onOpen != null) ...[const SizedBox(width: 12), Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant)],
            ]),
          ),
        ),
        if (onCheck != null)
          Transform.translate(offset: const Offset(-10, 0), child: LevelLink(assessed ? 'Ready to level up? Check again' : 'Check my real level', onPressed: onCheck)),
      ]),
    );
  }
}

// The personal step-by-step path, written by Levlofit AI from the plan and the curriculum level checks.
class _Roadmap extends StatelessWidget {
  const _Roadmap({required this.roadmap, required this.phase});
  final _Json? roadmap, phase;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final steps = ((roadmap?['steps'] as List?) ?? const []).cast<_Json>();
    return Material(
      type: MaterialType.transparency,
      child: ExpansionTile(
        tilePadding: EdgeInsets.zero,
        shape: const Border(),
        collapsedShape: const Border(),
        title: Text('Your path', style: t.titleMedium),
        subtitle: phase == null ? null : Text(phase!['title'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        childrenPadding: const EdgeInsets.only(bottom: 16),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (phase?['why'] != null) ...[Text(phase!['why'] as String, style: t.bodyMedium), const SizedBox(height: 14)],
          for (final (i, s) in steps.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(
                  width: 26,
                  height: 26,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: i == 0 ? c.primary : Colors.transparent, shape: BoxShape.circle, border: i == 0 ? null : Border.all(color: c.onSurfaceVariant)),
                  child: Text('${i + 1}', style: monoNumber(context, size: 12).copyWith(color: i == 0 ? c.onPrimary : c.onSurface)),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(s['title'] as String, style: t.titleSmall),
                    const SizedBox(height: 2),
                    Text(s['focus'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                    const SizedBox(height: 4),
                    Text('Move on when: ${s['moveOnWhen']}', style: t.bodySmall),
                  ]),
                ),
              ]),
            ),
          Text('Built on published research, and on our own careful choices where it gives no number. No AI writes your training.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
      ),
    );
  }
}
