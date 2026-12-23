// The side menu and the Workout page, plus the shared page frame. Diet, Calendar and Progress live in dashboard_diet.dart,
// dashboard_calendar.dart and dashboard_progress.dart (split out on 2026-12-03, code unchanged).
// A part of dashboard.dart so the pages share its plan helpers (schedule, tiles, sheets) without exporting them.
// Calendar and Progress take their shape from the owner's earlier APS project (ideas only, rebuilt here):
// a calendar of marks with a day drawer, and a progress page that answers "is this working?" before anything else.
part of 'dashboard.dart';

/// Three lines of unequal length; the short ones stretch under the finger.
/// Levlofit AI, from the top of the main pages. It never floats over content.
/// Whether the floating Levlofit AI button shows (Settings); Levlofit AI stays in More either way.
final coachFabShown = ValueNotifier<bool>(() {
  try {
    return prefs.getBool('coach_fab_shown') ?? true;
  } catch (_) {
    return true;
  }
}());

/// The floating Levlofit AI button on Today, Workout, Diet and Progress: the Levlofit AI robot (FitBotPainter, the
/// same one that greets you in the chat) on a round dark badge, bobbing and blinking, with a soft orange ring that
/// pulses out now and then (owner request 2026-11-12: the AI icon as before, no text). Still with reduced motion.
class CoachFab extends StatefulWidget {
  const CoachFab({super.key});

  @override
  State<CoachFab> createState() => _CoachFabState();
}

class _CoachFabState extends State<CoachFab> with SingleTickerProviderStateMixin {
  late final _loop = AnimationController(vsync: this, duration: const Duration(milliseconds: 3200));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    MediaQuery.disableAnimationsOf(context) ? _loop.stop() : _loop.repeat();
  }

  @override
  void dispose() {
    _loop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    const size = 62.0;
    return Tooltip(
      message: 'Levlofit AI',
      child: Semantics(
        button: true,
        label: 'Ask Levlofit AI',
        excludeSemantics: true,
        child: SizedBox(
          width: size + 22,
          height: size + 22,
          child: AnimatedBuilder(
            animation: _loop,
            builder: (context, _) {
              final p = (_loop.value * 2).clamp(0.0, 1.0); // the ring grows in the first half of each loop
              return Stack(alignment: Alignment.center, children: [
                Container(
                  width: size + 20 * p,
                  height: size + 20 * p,
                  decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: accent.withValues(alpha: 0.5 * (1 - p)), width: 2)),
                ),
                Material(
                  color: c.secondary,
                  shape: const CircleBorder(),
                  elevation: 6,
                  shadowColor: Colors.black.withValues(alpha: 0.4),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: () {
                      HapticFeedback.lightImpact();
                      openCoach(context);
                    },
                    child: SizedBox(
                      width: size,
                      height: size,
                      child: CustomPaint(painter: FitBotPainter(t: _loop.value, face: c.surface, ink: c.secondary)),
                    ),
                  ),
                ),
              ]);
            },
          ),
        ),
      ),
    );
  }
}

/// Everything that is not used every day, in plain groups. Tabs on the bottom bar are not repeated here.
class _MoreScreen extends StatelessWidget {
  const _MoreScreen({required this.onOpen});
  final ValueChanged<_Tab> onOpen;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    Widget row(IconData icon, String label, VoidCallback onTap, [Area area = Area.neutral]) => InkWell(
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(children: [
              IconTile(icon, area: area, size: 36),
              const SizedBox(width: 14),
              Expanded(child: Text(label, style: Theme.of(context).textTheme.bodyLarge)),
              Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
            ]),
          ),
        );
    Widget group(String title, List<Widget> rows) => Padding(
          padding: const EdgeInsets.only(bottom: 20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(padding: const EdgeInsets.fromLTRB(4, 0, 4, 8), child: Text(title, style: monoLabel(context))),
            Material(
              color: c.surface,
              borderRadius: BorderRadius.circular(cardRadius),
              clipBehavior: Clip.antiAlias,
              child: Column(children: [
                for (final (i, r) in rows.indexed) ...[
                  if (i > 0) Divider(height: 1, indent: 66, color: c.outline),
                  r,
                ],
              ]),
            ),
          ]),
        );
    return _Page(title: 'More', children: [
      group('COACH AND LEARN', [
        row(LvIcons.sparkle, 'Levlofit AI', () => openCoach(context), Area.reward),
        row(LvIcons.bookOpen, 'Handbook', () => onOpen(_Tab.handbook), Area.sleep),
        row(LvIcons.personSimpleRun, 'Exercise library', () => onOpen(_Tab.library), Area.move),
        row(LvIcons.lightbulb, 'Glossary', () => onOpen(_Tab.glossary), Area.mind),
      ]),
      group('TRAINING', [
        row(LvIcons.notePencil, 'Protocol', () => onOpen(_Tab.protocol), Area.move),
        row(LvIcons.barbell, 'Hybrid training', () => onOpen(_Tab.hybrid), Area.move),
        row(LvIcons.calendarBlank, 'Calendar', () => onOpen(_Tab.calendar), Area.move),
        row(LvIcons.checkCircle, 'Habits', () => onOpen(_Tab.habits), Area.mind),
      ]),
      group('FOOD AND BODY', [
        row(LvIcons.forkKnife, 'Food diary', () => onOpen(_Tab.foodDiary), Area.food),
        row(LvIcons.bowlFood, 'Food library', () => onOpen(_Tab.foods), Area.food),
        row(LvIcons.drop, 'Water', () => onOpen(_Tab.hydration), Area.water),
        row(LvIcons.scales, 'BMI calculator', () => onOpen(_Tab.bmi), Area.water),
      ]),
      group('ACCOUNT', [
        row(LvIcons.timer, 'Reminders', () => onOpen(_Tab.reminders)),
        row(LvIcons.userCircle, 'Profile', () => onOpen(_Tab.profile)),
        row(LvIcons.gear, 'Settings', () => onOpen(_Tab.settings)), // its own row, not inside Profile (owner, 2026-11-12)
      ]),
    ]);
  }
}

// ---------------------------------------------------------------- pages

/// Shared page frame: big title, content, readable width. As the page scrolls, the big title fades away and the
/// same title settles into the top bar, so the page always says where you are (a large-title collapse).
class _Page extends StatefulWidget {
  const _Page({required this.title, required this.children, this.subtitle});
  final String title;
  final String? subtitle;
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
    final onBar = context.dependOnInheritedWidgetOfExactType<_BackScope>()?.onBar ?? false;
    return Scaffold(
      appBar: AppBar(
        leading: const _ShellMenu(),
        title: ValueListenableBuilder(
          valueListenable: _collapse,
          builder: (_, p, child) => Opacity(opacity: p, child: Transform.translate(offset: Offset(0, 8 * (1 - p)), child: child)),
          child: Text(title, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        ),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: NotificationListener<ScrollUpdateNotification>(
            onNotification: (n) {
              if (n.depth == 0 && n.metrics.axis == Axis.vertical) _collapse.value = (n.metrics.pixels / 44).clamp(0.0, 1.0);
              return false;
            },
            child: ListView(
              // Room at the end for the floating Levlofit AI button on the bar's pages.
              padding: EdgeInsets.fromLTRB(20, 0, 20, onBar && title != 'More' ? 104 : 32),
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
          Text('STRENGTH + RUNNING', style: monoLabel(context)),
          const SizedBox(height: 8),
          Text('Strength: ${b.strengthDone} of ${b.strengthPlanned} sessions', style: t.titleMedium),
          const SizedBox(height: 2),
          Text('Running: $run', style: t.titleMedium),
          const SizedBox(height: 8),
          Text('ACSM advises strength training on 2 to 3 days a week.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 4),
          Text('Levlofit tips: keep runs easy, at a pace you can talk at, and raise your run time in small steps.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          if (onOpen != null) Align(alignment: Alignment.centerLeft, child: TextButton(style: flushTextButton, onPressed: onOpen, child: const Text('Open hybrid training'))),
        ]),
      ),
    );
  }
}

class _WorkoutScreen extends StatefulWidget {
  const _WorkoutScreen({required this.data, required this.logged, this.minutes = const {}, this.goalByDay = const {}, this.onOpenHybrid, required this.onEditGoals, required this.onToggleToday, required this.onPlanChanged});
  final _Data data;
  final Set<DateTime> logged;
  final Map<DateTime, int> minutes; // minutes trained per logged day, when known
  final Map<DateTime, String> goalByDay; // the goal each logged day was trained for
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

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final data = widget.data;
    final plan = data.plan;
    final now = DateTime.now();
    final monday = _monday(now);
    final today = _day(now);
    final minutes = data.input['sessionMinutes'] as int?;
    final week = weekPlan(plan, sessionMinutes: minutes, estimate: sessionEstimator(data.tier, kitOf(data.profile)));
    final dayGoal = week.days;
    final goals = (plan['goals'] as List).cast<_Json>();
    final phase = plan['phase'] as _Json?;
    final roadmap = plan['roadmap'] as _Json?;
    return _Page(
      title: 'Workout',
      children: [
        Text('THIS WEEK  ·  ${dayGoal.length} DAYS${minutes == null ? '' : '  ·  $minutes MIN'}${switch (trainingTimeLabel(plan)) { final l? => '  ·  ${l.toUpperCase()}', _ => '' }}',
            style: monoLabel(context)),
        const SizedBox(height: 8),
        // Day picker, as on the owner's own workout page: any day opens its whole plan below.
        Row(children: [
          for (var i = 0; i < 7; i++)
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Semantics(
                  button: true,
                  selected: _sel == i,
                  label: '${_days[i]} ${monday.add(Duration(days: i)).day}${dayGoal.containsKey(i + 1) ? ', training' : ', rest'}',
                  excludeSemantics: true,
                  child: Material(
                    color: _sel == i ? c.secondary : c.surface,
                    borderRadius: BorderRadius.circular(14),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        setState(() => _sel = i);
                      },
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 60), // grows with large text instead of overflowing
                        child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Text(_days[i].substring(0, 1), style: t.labelMedium?.copyWith(fontWeight: FontWeight.w600, color: _sel == i ? c.onSecondary : c.onSurfaceVariant)),
                          Text('${monday.add(Duration(days: i)).day}', style: t.titleSmall?.copyWith(color: _sel == i ? c.onSecondary : c.onSurface)),
                          const SizedBox(height: 3),
                          Container(
                            width: 6,
                            height: 6,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: _logged.contains(monday.add(Duration(days: i)))
                                  ? progressColor(context)
                                  : dayGoal.containsKey(i + 1)
                                  ? c.primary
                                  : Colors.transparent,
                            ),
                          ),
                        ])),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ]),
        const SizedBox(height: 10),
        _dayTile(context, _sel, week, monday, today, minutes),
        const SizedBox(height: 8),
        for (final a in week.addOns)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
            child: Text(addOnLine(a), style: t.bodyMedium),
          ),
        for (final n in week.notices)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
            child: Text(n, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ),
        if (hybridBalance(plan, _weekLogs(widget.goalByDay, widget.minutes, monday), days: week.days, monday: monday, since: joinedDay()) case final b?) ...[
          const SizedBox(height: 12),
          _HybridCard(balance: b, onOpen: widget.onOpenHybrid),
        ] else if (widget.onOpenHybrid != null) ...[
          const SizedBox(height: 12),
          _Tile(
            onTap: widget.onOpenHybrid,
            child: Row(children: [
              const IconTile(LvIcons.barbell, area: Area.move, size: 36),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Hybrid training', style: t.titleMedium),
                  Text('Strength and running in one week', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                ]),
              ),
              Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
            ]),
          ),
        ],
        const SizedBox(height: 16),
        // A Wrap, so at large text on a narrow phone the button drops under the label instead of overflowing.
        SizedBox(
          width: double.infinity,
          child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Text('YOUR GOALS', style: monoLabel(context)),
            TextButton.icon(onPressed: widget.onEditGoals, icon: const Icon(LvIcons.pencilSimple, size: 16), label: const Text('Edit goals')),
          ]),
        ),
        const SizedBox(height: 4),
        for (final (i, g) in goals.indexed) ...[
          _GoalCard(
            goal: g,
            primary: i == 0,
            levelRow: data.levels[g['goal']],
            assessed: data.assessed.contains(g['goal']),
            onOpen: data.levels[g['goal']] == null ? null : () => _showLevel(context, (g['name'] ?? g['goal']) as String, data.levels[g['goal']]!),
            onCheck: data.levels.containsKey(g['goal']) && g['status'] != 'queued' ? () => _checkLevel(g) : null,
          ),
          const SizedBox(height: 8),
        ],
        if (roadmap != null || phase != null) ...[
          const SizedBox(height: 16),
          _Roadmap(roadmap: roadmap, phase: phase),
        ],
        const SizedBox(height: 16),
        _Sources(plan: plan),
      ],
    );
  }

  /// Today gets the full card with its moves and Start; every other day is one line that opens the session.
  Widget _dayTile(BuildContext context, int i, WeekPlan week, DateTime monday, DateTime today, int? minutes) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final data = widget.data;
    final dayGoal = week.days;
    final day = monday.add(Duration(days: i));
    final done = _logged.contains(day);
    final isToday = day == today;
    // A session moved with Levlofit AI shows on its new day; the day it left says where it went (swaps.dart).
    final src = sessionDayFor(i + 1, dayGoal.keys.toSet(), data.moves);
    final movedTo = data.moves.where((m) => m.$1 == i + 1).map((m) => m.$2).firstOrNull;
    // A rest day may carry an add-on as its own short session; a training day may carry blocks after it.
    final own = src == null && movedTo == null && dayGoal[i + 1] == null ? week.addOns.where((a) => a.day == i + 1).firstOrNull : null;
    final ownBlock = own == null ? null : blocksFor(week, i + 1, data.tier, kitOf(data.profile), const []).first;
    final g = own == null ? dayGoal[src] : {...own.session, 'name': '${own.name} add-on', 'startLevel': ownBlock!.level};
    final label = '${isToday ? 'TODAY' : _days[i].toUpperCase()}  ·  ${day.day} ${_months[day.month - 1].toUpperCase()}';
    if (g == null) {
      final line = movedTo != null ? 'Session moved to ${_days[movedTo - 1]}' : dayGoal.containsKey(i + 1) ? 'Open session' : 'Rest and recover';
      return _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: monoLabel(context)),
          const SizedBox(height: 6),
          Row(children: [
            Expanded(child: Text(line, style: t.titleLarge)),
            if (done) Icon(LvIcons.checkCircle, size: 20, color: progressColor(context)),
          ]),
          if (movedTo == null && !dayGoal.containsKey(i + 1)) ...[
            const SizedBox(height: 4),
            Text('Walk, stretch, sleep well and eat your plan. Training anyway still counts: log it from Today.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          ],
        ]),
      );
    }
    final name = (g['name'] ?? g['goal']) as String;
    final level = g['startLevel'] as int;
    final List<String> ids;
    if (ownBlock != null) {
      ids = ownBlock.ids;
    } else {
      // Which session of this goal it is (by its planned day), so A and B alternate as on the dashboard.
      final nth = [for (var d = 1; d < src!; d++) if (dayGoal[d]?['goal'] == g['goal']) d].length;
      ids = sessionIds(g['kind'] as String? ?? 'strength', data.tier, level, nth, goal: g['goal'] as String?, kit: kitOf(data.profile));
    }
    final blocks = own != null ? const <AddOnBlock>[] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), ids);
    final levelRow = data.levels[g['goal']];
    final meta = [g['levelAssessed'] == false ? 'Level not assessed, lightest dose' : 'Level $level', if (levelRow != null) levelRow['title'] as String, if (minutes != null) '$minutes min'].join('  ·  ');
    void open() => Navigator.push(
          context,
          MaterialPageRoute<void>(
            builder: (_) => SessionScreen(
              title: name,
              ids: ids,
              level: level,
              blocks: blocks,
              done: done,
              injury: data.profile['injuries'] as String?,
              sessionMinutes: minutes,
              medicalHold: data.plan['medicalHold'] == true,
              kind: g['kind'] as String? ?? 'strength',
              gym: data.tier == Tier.gym,
              onFinish: isToday && !done
                  ? (spent) async {
                      final saved = await widget.onToggleToday(g['goal'] as String, spent);
                      if (saved && mounted) setState(() => _logged = {..._logged, today});
                      return saved;
                    }
                  : null,
            ),
          ),
        );
    final light = data.plan['medicalHold'] == true;
    final lead = liftFirstBlocks(g['kind'] as String? ?? 'strength', blocks);
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: monoLabel(context)),
        const SizedBox(height: 6),
        Row(children: [
          Expanded(child: Text(name, style: t.titleLarge)),
          if (done) Text('DONE', style: monoLabel(context).copyWith(color: successColor(context))),
        ]),
        const SizedBox(height: 2),
        Text(meta, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 6),
        Text(light ? medicalHoldNotice : 'Lower each rep under control and lift with intent. Stop every set with the reps in reserve shown; never train through pain.',
            style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 16),
        // A run day's strength add-on goes first: lift first, then run (liftFirstBlocks).
        for (final b in lead) ...[
          Text(blockSummary(b).toUpperCase(), style: monoLabel(context)),
          const SizedBox(height: 6),
          MoveStrip(ids: b.ids, level: b.level, tile: 80, injury: data.profile['injuries'] as String?, lighter: light),
          const SizedBox(height: 14),
        ],
        if (lead.isNotEmpty) ...[
          Text('THEN  ·  ${name.toUpperCase()}', style: monoLabel(context)),
          const SizedBox(height: 8),
        ],
        SessionPlanList(
          ids: ids,
          level: level,
          kind: g['kind'] as String? ?? 'strength',
          gym: data.tier == Tier.gym,
          injury: data.profile['injuries'] as String?,
          lighter: light,
        ),
        for (final b in blocks.where((b) => !lead.contains(b))) ...[
          const SizedBox(height: 10),
          Text(blockSummary(b).toUpperCase(), style: monoLabel(context)),
          if (b.ids.isNotEmpty) ...[
            const SizedBox(height: 6),
            MoveStrip(ids: b.ids, level: b.level, tile: 80, injury: data.profile['injuries'] as String?, lighter: light),
          ],
        ],
        const SizedBox(height: 14),
        SizedBox(
          width: double.infinity,
          child: isToday && !done ? FilledButton(onPressed: open, child: const Text('Start workout')) : OutlinedButton(onPressed: open, child: const Text('View session')),
        ),
      ]),
    );
  }
}

/// The week as text for Levlofit AI: each day's session as the Workout tab shows it (moves, sets, reps, rest, target
/// muscles, warm-up), rest days, moved sessions and add-on blocks. The same rules as the tab; built on the phone.
/// The session of weekday [day] (1 = Monday) with its moves: the plan's own day after [moves], or a rest day's add-on.
({_Json goal, List<String> ids, bool own})? _sessionOn(_Data data, WeekPlan week, int day, List<(int, int)> moves) {
  final src = sessionDayFor(day, week.days.keys.toSet(), moves);
  if (src == null) {
    if (moves.any((m) => m.$1 == day) || week.days[day] != null) return null;
    final own = week.addOns.where((a) => a.day == day).firstOrNull;
    if (own == null) return null;
    final block = blocksFor(week, day, data.tier, kitOf(data.profile), const []).first;
    return (goal: {...own.session, 'name': '${own.name} add-on', 'startLevel': block.level}, ids: block.ids, own: true);
  }
  final g = week.days[src]!;
  final nth = [for (var d = 1; d < src; d++) if (week.days[d]?['goal'] == g['goal']) d].length;
  return (goal: g, ids: sessionIds(g['kind'] as String? ?? 'strength', data.tier, g['startLevel'] as int, nth, goal: g['goal'] as String?, kit: kitOf(data.profile)), own: false);
}

String _weekSheet(_Data data) {
  final plan = data.plan;
  final now = DateTime.now();
  final monday = _monday(now), today = _day(now);
  final minutes = data.input['sessionMinutes'] as int?;
  final week = weekPlan(plan, sessionMinutes: minutes, estimate: sessionEstimator(data.tier, kitOf(data.profile)));
  final dayGoal = week.days;
  final light = plan['medicalHold'] == true;
  final injury = data.profile['injuries'] as String?;
  String rest(String id) => restFor(id) % 60 == 0 ? '${restFor(id) ~/ 60} min' : '${restFor(id)} s';
  String move(String id, int level) => [
        moveGuide[id]?.name ?? id,
        if (moveGuide[id]?.main case final m? when m.isNotEmpty) 'targets ${m.join(', ').toLowerCase()}',
        doseFor(id, level, lighter: light),
        if (setsFor(id, level, lighter: light) > 0) 'rest ${rest(id)}',
      ].join(' | ');
  final out = <String>[
    'Week of ${monday.day} ${_months[monday.month - 1]}; ${dayGoal.length} training days${minutes == null ? '' : ', $minutes min sessions'}${light ? '; medical hold: lighter dose, no added load' : ''}.',
  ];
  for (var i = 0; i < 7; i++) {
    final day = monday.add(Duration(days: i));
    final head = '${_days[i]} ${day.day} ${_months[day.month - 1]}${day == today ? ' (today)' : ''}';
    final session = _sessionOn(data, week, i + 1, data.moves);
    if (session == null) {
      final movedTo = data.moves.where((m) => m.$1 == i + 1).map((m) => m.$2).firstOrNull;
      out.add('$head: ${movedTo != null ? 'session moved to ${_days[movedTo - 1]}' : 'rest day'}');
      continue;
    }
    final (goal: g, :ids, :own) = session;
    final level = g['startLevel'] as int;
    final kind = g['kind'] as String? ?? 'strength';
    final shown = checkInjury(ids, injury).ids;
    final title = data.levels[g['goal']]?['title'] as String?;
    out.add('$head: ${g['name'] ?? g['goal']}, level $level${title == null ? '' : ' ($title)'}');
    out.add('  Warm-up: ${[for (final w in warmUpFor(kind: kind, level: level, gym: data.tier == Tier.gym, injury: injury, light: light)) '${w.move} ${w.dose}'].join('; ')}');
    for (final (n, id) in shown.indexed) {
      out.add('  ${n + 1}. ${move(id, level)}');
    }
    for (final b in own ? const <AddOnBlock>[] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), ids)) {
      out.add('  Add-on: ${blockSummary(b)}${b.ids.isEmpty ? '' : ': ${[for (final id in b.ids) moveGuide[id]?.name ?? id].join(', ')}'}');
    }
  }
  return out.join('\n');
}

/// One goal: where you stand on the ladder, whether it trains now or waits, and the level check.
class _GoalCard extends StatelessWidget {
  const _GoalCard({required this.goal, required this.primary, required this.levelRow, required this.assessed, required this.onOpen, required this.onCheck});
  final _Json goal;
  final bool primary, assessed;
  final _Json? levelRow;
  final VoidCallback? onOpen, onCheck;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final queued = goal['status'] == 'queued';
    final level = goal['startLevel'] as int;
    return Opacity(
      opacity: queued ? 0.72 : 1,
      child: _Tile(
        onTap: onOpen,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(primary ? 'MAIN GOAL' : (queued ? 'WAITING' : 'ALSO TRAINING'), maxLines: 1, overflow: TextOverflow.ellipsis, style: monoLabel(context).copyWith(color: primary ? c.tertiary : null))),
            if (!queued) Text((goal['sessionsPerWeek'] as int) > 0 ? '${goal['sessionsPerWeek']}x / WK' : '+20 MIN', style: monoLabel(context)),
          ]),
          const SizedBox(height: 8),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text('L', style: monoNumber(context, size: 16).copyWith(color: c.onSurfaceVariant)),
            Text('$level', style: monoNumber(context, size: 30)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text((goal['name'] ?? goal['goal']) as String, style: t.titleMedium),
                if (levelRow != null) Text(levelRow!['title'] as String, maxLines: 1, overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ]),
            ),
          ]),
          const SizedBox(height: 10),
          // Six levels, 0 to 5: where you stand on the ladder.
          Row(children: [
            for (var l = 0; l <= 5; l++) ...[
              Expanded(
                child: Container(
                  height: 4,
                  decoration: BoxDecoration(color: l <= level && !queued ? c.primary : c.surfaceContainerHighest, borderRadius: BorderRadius.circular(2)),
                ),
              ),
              if (l < 5) const SizedBox(width: 3),
            ],
          ]),
          if (queued) ...[
            const SizedBox(height: 10),
            Row(children: [
              Icon(LvIcons.timer, size: 16, color: c.onSurfaceVariant),
              const SizedBox(width: 8),
              Expanded(child: Text('Unlocks when ${goal['unlockWhen']}', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
            ]),
          ],
          if (onCheck != null) ...[
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                style: flushTextButton,
                onPressed: onCheck,
                icon: Icon(assessed ? LvIcons.trendUp : LvIcons.checkCircle, size: 16),
                label: Text(assessed ? 'Ready to level up? Check again' : 'Check my real level'),
              ),
            ),
          ],
        ]),
      ),
    );
  }
}

/// The personal step-by-step path, written by Levlofit AI from the plan and the curriculum level checks.
class _Roadmap extends StatelessWidget {
  const _Roadmap({required this.roadmap, required this.phase});
  final _Json? roadmap, phase;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final steps = ((roadmap?['steps'] as List?) ?? const []).cast<_Json>();
    return Material(
      color: c.surface,
      borderRadius: BorderRadius.circular(cardRadius),
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        shape: const Border(),
        collapsedShape: const Border(),
        title: Text('Your path', style: t.titleMedium),
        subtitle: phase == null ? null : Text(phase!['title'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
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
          Text('Built by Levlofit coaching rules from the curriculum level checks. No AI writes your training.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
      ),
    );
  }
}
