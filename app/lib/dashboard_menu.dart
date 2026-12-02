// The side menu and the pages it opens: Workout, Diet, Calendar, Progress, plus tools and learning.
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
    final src = sessionDayFor(i + 1, dayGoal.keys.toSet(), data.moves);
    final movedTo = data.moves.where((m) => m.$1 == i + 1).map((m) => m.$2).firstOrNull;
    final own = src == null && movedTo == null && dayGoal[i + 1] == null ? week.addOns.where((a) => a.day == i + 1).firstOrNull : null;
    final ownBlock = own == null ? null : blocksFor(week, i + 1, data.tier, kitOf(data.profile), const []).first;
    final g = own == null ? dayGoal[src] : {...own.session, 'name': '${own.name} add-on', 'startLevel': ownBlock!.level};
    if (g == null) {
      out.add('$head: ${movedTo != null ? 'session moved to ${_days[movedTo - 1]}' : 'rest day'}');
      continue;
    }
    final level = g['startLevel'] as int;
    final List<String> ids;
    if (ownBlock != null) {
      ids = ownBlock.ids;
    } else {
      final nth = [for (var d = 1; d < src!; d++) if (dayGoal[d]?['goal'] == g['goal']) d].length;
      ids = sessionIds(g['kind'] as String? ?? 'strength', data.tier, level, nth, goal: g['goal'] as String?, kit: kitOf(data.profile));
    }
    final kind = g['kind'] as String? ?? 'strength';
    final shown = checkInjury(ids, injury).ids;
    final title = data.levels[g['goal']]?['title'] as String?;
    out.add('$head: ${g['name'] ?? g['goal']}, level $level${title == null ? '' : ' ($title)'}');
    out.add('  Warm-up: ${[for (final w in warmUpFor(kind: kind, level: level, gym: data.tier == Tier.gym, injury: injury, light: light)) '${w.move} ${w.dose}'].join('; ')}');
    for (final (n, id) in shown.indexed) {
      out.add('  ${n + 1}. ${move(id, level)}');
    }
    for (final b in own != null ? const <AddOnBlock>[] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), ids)) {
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

class _DietScreen extends StatefulWidget {
  const _DietScreen({required this.data, required this.onChanged});
  final _Data data;
  final VoidCallback onChanged; // Build my plate saved new choices and rebuilt the plan

  @override
  State<_DietScreen> createState() => _DietScreenState();
}

/// Weeks of meal plans already built, shared by every visit to the Diet tab. Keyed by every input that changes
/// the result (diet_plan.dart weekKey), so a rebuild or a day switch never repeats the search.
final _weekCache = WeekCache();

class _DietScreenState extends State<_DietScreen> {
  Map<String, Food>? _foods;
  int _day = DateTime.now().weekday - 1;
  int _tier = 2;
  String? _region; // cuisine_region: staples preferred in the rotation (diet_plan.dart regionStaples)
  _Json _choices = const {}; // dietary_profiles: diet_type, budget_tier, cuisine_region, diet_pace
  String? _error;
  String? _buildingKey; // the week being built in the background, so it is started only once
  String? _failedKey; // a week that could not be built; not retried on every rebuild
  Map<String, String> _rowCodes = const {}; // planner code -> the food table row it was planned from (Ate it)

  /// Builds all seven days for [request] off the UI thread, then rebuilds with the cached result.
  void _buildWeek(String key, WeekRequest request) {
    if (_buildingKey == key || _failedKey == key) return;
    _buildingKey = key;
    planWeekInBackground(request).then((week) {
      // Cached under its own key, so a finished older week can never stand in for the week now requested.
      _weekCache.put(key, week);
      // Only the computation the screen is still waiting for clears the marker and rebuilds; an older one
      // finishing later must not clear the marker of a newer week that is still running.
      if (mounted && _buildingKey == key) setState(() => _buildingKey = null);
    }, onError: (Object _) {
      if (!mounted) return;
      _failedKey = key; // remembered for these inputs only
      if (_buildingKey == key) setState(() => _buildingKey = null);
    });
  }

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  @override
  void didUpdateWidget(_DietScreen old) {
    super.didUpdateWidget(old);
    if (old.data != widget.data) _fetch(); // a rebuilt plan may come with new budget or region
  }

  Future<void> _openBuilder() async {
    HapticFeedback.selectionClick();
    final changed = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => _BuildMyPlate(data: widget.data, choices: _choices)));
    if (changed == true) widget.onChanged();
  }

  /// Choices made before B2 live only on this phone: copy them to the account once, then forget the phone's copy.
  /// Kidney disease and pregnancy change the plan (plan engine 3.3), so the plan is rebuilt for them.
  Future<void> _movePlateToAccount(PlateChoices plate) async {
    try {
      await supabase.from('dietary_profiles').update({'health_conditions': plate.conditions, 'whey_scoops': plate.scoops}).eq('user_id', supabase.auth.currentUser!.id);
      await prefs.remove(_conditionsKey);
      await prefs.remove(_scoopsKey);
      if (plate.conditions.any(planConditions.contains)) {
        await supabase.functions.invoke('generate-plan');
        widget.onChanged();
      }
    } catch (_) {
      // Best effort: the phone's copy stays and is used until a later move succeeds.
    }
  }

  Future<void> _fetch() async {
    try {
      final [rows, diet] = await Future.wait<dynamic>([
        supabase.from('foods').select('code, name, tags, kcal, protein_g, carb_g, fat_g, fiber_g').inFilter('code', plannerCodes),
        supabase.from('dietary_profiles').select('diet_type, diet_pace, budget_tier, budget_min_inr, budget_max_inr, cuisine_region, restrictions, supplements, other_supplements, protein_powder, health_conditions, whey_scoops, kitchen, cook_time, kitchen_equipment, kitchen_other, mess_meals').eq('user_id', supabase.auth.currentUser!.id).maybeSingle(),
      ]);
      final tier = diet?['budget_tier'] as String?;
      final hi = diet?['budget_max_inr'] as int?;
      if (!mounted) return;
      final plate = plateChoices((diet as _Json?) ?? const {}, localConditions: prefs.getStringList(_conditionsKey), localScoops: prefs.getInt(_scoopsKey));
      if (plate.fromPhone && diet != null) unawaited(_movePlateToAccount(plate));
      setState(() {
        _foods = plannerFoods((rows as List).cast<Map<String, dynamic>>());
        _rowCodes = plannerRowCodes(rows.cast<Map<String, dynamic>>());
        _tier = budgetTier(tier, hi);
        _region = diet?['cuisine_region'] as String?;
        _choices = {...?diet, 'health_conditions': plate.conditions, 'whey_scoops': plate.scoops};
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not load your meal plan. Check your connection.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final food = widget.data.plan['nutrition'] as _Json;
    final kcal = (food['energyKcal'] as num).toDouble();
    final protein = (food['proteinG'] as num).toDouble();
    final foods = _foods;
    if (foods == null) {
      return _Page(title: 'Diet', children: [
        if (_error != null) ErrorLine(_error!) else const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: LevloMark(size: 48, animate: true))),
      ]);
    }
    if (foods.isEmpty) {
      // No food source is licensed for this build yet (food_sources): no meal plan rather than one built from nothing.
      return _Page(title: 'Diet', children: [
        Text('${kcal.round()} kcal and ${protein.round()} g protein a day', style: t.titleMedium),
        const SizedBox(height: 8),
        Text(foodDataPendingText, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
      ]);
    }
    final supps = ((food['supplements'] as List?) ?? const []).cast<_Json>();
    final excluded = {...(food['excludedFoodTags'] as List).cast<String>()};
    final custom = ((food['customExclusions'] as List?) ?? const []).cast<String>();
    // Protein powder: the food is planned around the shakes (Build my plate, or chosen at sign-up).
    final chosenSupps = ((_choices['supplements'] as List?) ?? const []).cast<String>();
    final conditions = ((_choices['health_conditions'] as List?) ?? const []).cast<String>();
    final scoops = effectiveScoops(saved: _choices['whey_scoops'] as int? ?? 0, supplements: chosenSupps, conditions: conditions);
    // Kitchen and mess: meals made at home use only what the equipment and time allow; mess meals are not limited.
    final have = equipmentOf(_choices['kitchen'] as String?, _choices['kitchen_equipment'] as List?, _choices['kitchen_other'] as String?);
    final messMeals = ((_choices['mess_meals'] as List?) ?? const []).cast<String>();
    final cookTime = _choices['cook_time'] as String?;
    final powderAdvised = supps.any((x) => x['name'] == 'Protein powder');
    final WeekRequest request = (
      foods: foods,
      kcal: kcal - scoopKcal * scoops,
      protein: protein - scoopProtein * scoops,
      excluded: excluded,
      custom: custom,
      tier: _tier,
      soyaCapG: ((food['maxSoyaChunksDryG'] as num?) ?? 50).toDouble(),
      proteinPowder: supps.any((x) => (x['name'] as String).toLowerCase().contains('protein')),
      region: _region,
      mealCodes: mealCodes(foods.keys, have: have, cookTime: cookTime, messMeals: messMeals),
      // Protein powder only when they said they are open to it (the plan's advice lists it), chose no fixed shakes,
      // the budget is above the lowest band, and they did not tell Build my plate about kidney disease or pregnancy.
      topUpScoop: powderAdvised && scoops == 0 && _tier >= 2 && !conditions.contains('kidney') && !conditions.contains('pregnancy'),
    );
    final key = weekKey(request);
    final week = _weekCache.get(key);
    if (week == null) {
      _buildWeek(key, request);
      return _Page(title: 'Diet', children: [
        if (_failedKey == key)
          const ErrorLine('Could not build your meal plan. Reopen the Diet tab to try again.')
        else
          const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: LevloMark(size: 48, animate: true))),
      ]);
    }
    final days = [for (final d in week) addShake(d, scoops, kcal: kcal, protein: protein, plant: excluded.contains('dairy'), powder: _choices['protein_powder'] as String?)];
    final plan = days[_day];
    final swaps = _swapsFor(key, _day);
    // A swapped meal is the same meal from another day of this week: same templates, diet, budget and kitchen rules.
    final meals = [for (final (mi, m) in plan.meals.indexed) days[swaps[mi] ?? _day].meals.elementAtOrNull(mi) ?? m];
    double sum(double Function(PlanItem) f) => meals.expand((m) => m.items).fold(0.0, (s, i) => s + f(i));
    final DayPlan shown = (meals: meals, kcal: sum((i) => i.kcal), protein: sum((i) => i.protein), carb: sum((i) => i.carb), fat: sum((i) => i.fat), fiber: sum((i) => i.fiber), check: plan.check);
    final within = swaps.isEmpty ? plan.check.feasible : ((shown.kcal - kcal) / kcal).abs() <= kcalTolerance && shown.protein / protein >= minProteinShare;
    // A training day (the week view's days, 1 = Monday): mark the pre- and post-workout meals; no food is added.
    final training = weekPlan(widget.data.plan).days.containsKey(_day + 1)
        ? workoutDay(meals, (widget.data.plan['schedule'] as _Json?)?['trainingTime'] as String?)
        : null;
    final today = _day == DateTime.now().weekday - 1;
    final logged = _loggedToday();
    final dayKind = trainingSummary(training);
    final suppLines = supplementLines(
      advice: supps,
      chosen: chosenSupps,
      own: ((_choices['other_supplements'] as List?) ?? const []).cast<String>(),
      scoops: scoops,
      plant: excluded.contains('dairy'),
      powder: _choices['protein_powder'] as String?,
    );
    final dayMeals = training?.meals ?? meals;
    final own = ((_choices['other_supplements'] as List?) ?? const []).cast<String>();
    // Each supplement line matched to the reference (whey and creatine from the plan, the person's own by name).
    final suppRef = [
      for (final l in suppLines) (line: l, ref: matchSupp(l.name)),
    ];
    final fats = [for (final m in dayMeals) m.items.fold(0.0, (s, i) => s + i.fat)];
    final snacks = {for (var i = 0; i < dayMeals.length; i++) if (dayMeals[i].name.toLowerCase().contains('snack')) i};
    final suppMeal = {
      for (final r in suppRef)
        if (r.ref case final s?) r.line.name: mealFor(s.timing, fats, pre: training?.pre, post: training?.post, snacks: snacks),
    };
    final hidden = () {
      try {
        return (prefs.getStringList('supp_not_for_me') ?? const <String>[]).toSet();
      } catch (_) {
        return <String>{};
      }
    }();
    final suggestions = suggestSupps(
      dietType: _choices['diet_type'] as String?,
      goals: [for (final g in (widget.data.plan['goals'] as List).cast<_Json>()) g['goal'] as String],
      taking: {for (final r in suppRef) ?r.ref?.id},
    ).where((x) => !hidden.contains(x.item.id)).toList();
    final short = protein - shown.protein;
    // Everything that is not a meal sits in one place under the meals; a missed target is also said at the top.
    final notes = [
      if (!within && swaps.isEmpty) ...[...plan.check.issues, ...plan.check.options],
      if (!within && swaps.isNotEmpty)
        'With your swaps this day comes to ${shown.kcal.round()} kcal and ${shown.protein.round()} g protein. Swap a meal back to land on your targets.',
      ...plan.check.guidance,
      if (within && short > protein * 0.05)
        'Food in this plan gives ${shown.protein.round()} g of your ${protein.round()} g protein. '
            '${supps.any((x) => (x['name'] as String).toLowerCase().contains('protein')) ? 'The protein powder in your plan can cover the last ${short.round()} g.' : 'A slightly bigger portion of the protein foods would add about ${short.round()} g, but it may take the day over your calorie target.'}',
      if (training != null) training.note,
      if (dayOilGrams(shown) > 0) dayOilLabel(shown),
      ?kitchenNote(have, cookTime, messMeals),
      if (conditions.isNotEmpty)
        'You told Build my plate about ${conditions.map((k) => _conditionNames[k] ?? k).join(', ').toLowerCase()}. '
            'This plan is not adjusted for ${conditions.length == 1 ? 'it' : 'them'}: show it to your doctor or a registered dietitian before you follow it.',
    ];
    // The day shown, for Levlofit AI: each meal's foods with kcal and macros (coach-chat PLANNED MEALS IN THE APP).
    String g1(double v) => v.toStringAsFixed(v < 10 ? 1 : 0);
    coachMealSheet = [
      '${_days[_day]}${today ? ' (today)' : ''}, ${dayKind.title.toLowerCase()}; target ${kcal.round()} kcal, ${protein.round()} g protein; planned ${shown.kcal.round()} kcal, ${shown.protein.round()} g protein.',
      for (final m in training?.meals ?? meals) ...[
        '${m.name} (${m.time}): ${m.items.fold(0.0, (s, i) => s + i.kcal).round()} kcal, P ${g1(m.items.fold(0.0, (s, i) => s + i.protein))} C ${g1(m.items.fold(0.0, (s, i) => s + i.carb))} F ${g1(m.items.fold(0.0, (s, i) => s + i.fat))}',
        for (final i in m.items) '  ${i.unit == 'oil' ? 'cooking oil ${i.grams.round()} g' : '${servingLabel(i)} (${exactLabel(i)})'}: ${i.kcal.round()} kcal, P ${g1(i.protein)} C ${g1(i.carb)} F ${g1(i.fat)}',
      ],
      if (suppLines.isNotEmpty) 'Supplements: ${[for (final l in suppLines) '${l.name} (${l.how})'].join('; ')}',
    ].join('\n');
    return _Page(
      title: 'Diet',
      children: [
        // Day picker: each day rotates the foods so the week does not repeat.
        Row(children: [
          for (var d = 0; d < 7; d++)
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Semantics(
                  button: true,
                  selected: _day == d,
                  child: Material(
                    color: _day == d ? c.secondary : c.surface,
                    borderRadius: BorderRadius.circular(14),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        setState(() => _day = d);
                      },
                      child: SizedBox(
                        height: 44,
                        child: Center(
                          child: FittedBox(
                            child: Text(_days[d], style: t.labelMedium?.copyWith(fontWeight: FontWeight.w600, color: _day == d ? c.onSecondary : c.onSurface)),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ]),
        const SizedBox(height: 12),
        _Tile(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${shown.kcal.round()} kcal  ·  ${shown.protein.round()} g protein', style: monoNumber(context, size: 22)),
            const SizedBox(height: 2),
            Text('Your target: ${kcal.round()} kcal and ${protein.round()} g protein a day', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
            if (!within)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text('This day misses your targets. See the notes below the meals.', style: t.bodyMedium?.copyWith(color: c.tertiary)),
              ),
            const SizedBox(height: 6),
            Text('Tap a meal for grams and macros.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ]),
        ),
        const SizedBox(height: 10),
        PlateInfoCard(title: dayKind.title, lines: [for (final l in dayKind.lines) (name: null, text: l)]),
        const SizedBox(height: 10),
        for (final (mi, m) in (training?.meals ?? meals).indexed) ...[
          // Training days: the meals around the session get their own section (ISSN nutrient timing, Kerksick 2017).
          if (training != null && (mi == training.pre || mi == training.post))
            _SectionHead(
              title: mi == training.pre ? 'BEFORE TRAINING' : 'AFTER TRAINING',
              line: mi == training.pre
                  ? 'Eat 1 to 3 hours before: carbs for energy, some protein, little fat and fibre so it sits light.'
                  : 'Within about 2 hours after: 20 to 40 g protein to rebuild and carbs to refill.',
              supps: [for (final r in suppRef) if (r.ref?.timing == (mi == training.pre ? 'pre' : 'post')) r.line.name],
            ),
          PlateMealCard(
            meal: m,
            tag: switch ([
              if (training != null && mi == training.pre) 'PRE-WORKOUT',
              if (training != null && mi == training.post) 'POST-WORKOUT',
              if (messMeals.contains(_messKeyOf(m.name))) 'FROM THE MESS',
            ]) {
              [] => null,
              final tags => tags.join('  ·  '),
            },
            notes: [
              if (messMeals.contains(_messKeyOf(m.name)))
                'Take the closest items at the mess. Short on protein? Add an extra serving of ${messProteinHint(excluded, custom)} if served.'
              else
                ?prepNote(m, have),
              if (training != null && mi == training.pre) 'Eat this before you train. It is part of your day\'s food, not extra.',
              if (training != null && mi == training.post) 'Eat this after you train: it brings your protein. It is part of your day\'s food, not extra.',
              if ([for (final e in suppMeal.entries) if (e.value == mi) e.key] case final names when names.isNotEmpty) 'Take with this meal: ${names.join(', ')}.',
            ],
            // The list can hold an added "Before training" fruit, so the plan's own meal is found by name; that fruit has no swap.
            onSwap: meals.any((x) => x.name == m.name) ? () => _swap(key, days, meals.indexWhere((x) => x.name == m.name)) : null,
            onAte: today ? () => _ate(m) : null,
            logged: today && logged.contains(m.name),
          ),
          const SizedBox(height: 10),
        ],
        // The day against the targets, as the owner's own plan sheet ends: planned totals under the plan's targets.
        Builder(builder: (context) {
          final items = [for (final m in training?.meals ?? meals) ...m.items];
          double sum(double Function(PlanItem) f) => items.fold(0.0, (s, i) => s + f(i));
          final digits = monoNumber(context, size: 13);
          Widget cell(String s, {bool bold = false}) => Padding(
                padding: const EdgeInsets.fromLTRB(0, 8, 4, 8),
                child: Text(s, textAlign: TextAlign.right, style: bold ? digits.copyWith(fontWeight: FontWeight.w700, color: c.tertiary) : digits),
              );
          Widget label(String s, {bool bold = false}) => Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
                child: Text(s, style: bold ? t.labelLarge?.copyWith(fontWeight: FontWeight.w700) : t.bodyMedium),
              );
          return _Tile(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('TOTAL FOR THE DAY', style: monoLabel(context)),
              const SizedBox(height: 8),
              Table(
                columnWidths: const {0: FlexColumnWidth(), 1: FixedColumnWidth(50), 2: FixedColumnWidth(44), 3: FixedColumnWidth(44), 4: FixedColumnWidth(40), 5: FixedColumnWidth(44)},
                border: TableBorder(horizontalInside: BorderSide(color: c.outline)),
                children: [
                  TableRow(children: [
                    for (final (i, h) in ['', 'KCAL', 'PRO', 'CARB', 'FAT', 'FIBRE'].indexed)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(4, 0, 4, 4),
                        child: Text(h, textAlign: i == 0 ? TextAlign.left : TextAlign.right, style: monoLabel(context).copyWith(fontSize: 10)),
                      ),
                  ]),
                  TableRow(children: [label('Target'), cell('${kcal.round()}'), cell('${protein.round()}'), cell('–'), cell('–'), cell('–')]),
                  TableRow(
                    decoration: BoxDecoration(color: c.primary.withValues(alpha: 0.08)),
                    children: [
                      label('Planned', bold: true),
                      for (final v in [sum((i) => i.kcal), sum((i) => i.protein), sum((i) => i.carb), sum((i) => i.fat), sum((i) => i.fiber)]) cell('${v.round()}', bold: true),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text('Grams. Your plan sets energy and protein; carbs, fat and fibre follow from the foods.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              const SizedBox(height: 14),
              HealthyPlateCheck(meals: training?.meals ?? meals),
            ]),
          );
        }),
        const SizedBox(height: 10),
        if (suppLines.isNotEmpty) ...[
          _Tile(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text('YOUR SUPPLEMENTS', style: monoLabel(context))),
                TextButton(onPressed: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const SuppGuideScreen())), child: const Text('Guide')),
              ]),
              for (final r in suppRef)
                InkWell(
                  onTap: r.ref == null ? null : () => showSuppSheet(context, r.ref!),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(r.line.name, style: t.titleSmall),
                          if (r.ref case final s?) ...[
                            // When, in a few words (the meal and its time); the full how and why open on a tap.
                            Text(
                              switch (suppMeal[r.line.name]) {
                                final i? => 'With ${dayMeals[i].name.toLowerCase()}, ${dayMeals[i].time}',
                                _ => suppGuide.timings[s.timing] ?? '',
                              },
                              style: t.bodyMedium?.copyWith(color: c.tertiary, fontWeight: FontWeight.w600),
                            ),
                            Text(own.contains(r.line.name) ? s.when : r.line.how, maxLines: 3, overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                          ] else
                            Text(r.line.how, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                        ]),
                      ),
                      if (r.ref != null) Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
                    ]),
                  ),
                ),
            ]),
          ),
          const SizedBox(height: 10),
        ],
        if (suggestions.isNotEmpty) ...[
          _Tile(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('YOU COULD CONSIDER  ·  OPTIONAL', style: monoLabel(context)),
              const SizedBox(height: 4),
              Text('Food comes first and none of these is required. Add one only if it suits you.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              for (final x in suggestions)
                Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    InkWell(onTap: () => showSuppSheet(context, x.item), child: Text(x.item.name, style: t.titleSmall?.copyWith(decoration: TextDecoration.underline))),
                    Text(x.why, style: t.bodyMedium),
                    Row(children: [
                      TextButton(onPressed: () => _addSupp(x.item.name), child: const Text('Add to my list')),
                      TextButton(
                        onPressed: () async {
                          await prefs.setStringList('supp_not_for_me', [...hidden, x.item.id]);
                          if (mounted) setState(() {});
                        },
                        child: const Text('Not for me'),
                      ),
                    ]),
                  ]),
                ),
            ]),
          ),
          const SizedBox(height: 10),
        ],
        const PlateKey(),
        const SizedBox(height: 14),
        _PlateChoices(choices: _choices, onTap: _openBuilder),
        if (notes.isNotEmpty)
          Theme(
            data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
            child: ExpansionTile(
              tilePadding: const EdgeInsets.symmetric(horizontal: 4),
              initiallyExpanded: !within,
              title: Text('NOTES FOR THIS DAY  ·  ${notes.length}', style: monoLabel(context)),
              childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
              expandedCrossAxisAlignment: CrossAxisAlignment.start,
              children: [for (final n in notes) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(n, style: t.bodyMedium))],
            ),
          ),
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: const EdgeInsets.symmetric(horizontal: 4),
            title: Text('TARGETS, SUPPLEMENTS AND PROTEIN FOODS', style: monoLabel(context)),
            childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            children: _fuelDetails(context, widget.data.plan, widget.data.proteins),
          ),
        ),
        const SizedBox(height: 8),
        FilledButton.icon(
          onPressed: () => openCoach(context, prompt: 'Help me cook today\'s Levlofit meal plan. Suggest simple Indian recipes using these foods and amounts.'),
          icon: const Icon(LvIcons.sparkle, size: 18),
          label: const Text('Recipes for today with Levlofit AI'),
        ),
        const SizedBox(height: 12),
        FoodCredit(
            trail: 'Cooking oil: ICMR-NIN Dietary Guidelines for Indians 2024 (27 g at 2000 kcal), scaled to your energy by Levlofit. '
                'Packaged cereals vary by brand: your pack\'s label is exact. Swap like for like and the totals stay close.',
            style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ],
    );
  }

  // Swaps and Ate it marks live on this phone (conveniences, not part of the plan): swaps per weekday for the
  // current week's inputs, so a rebuilt plan starts clean; Ate it marks per date (the diary holds the food itself).
  String get _swapsKey => 'diet_swaps:${supabase.auth.currentUser?.id}';
  String get _loggedKey => 'diet_logged:${supabase.auth.currentUser?.id}';

  /// Meal index -> the weekday it is taken from, for [day] of the week built as [week].
  Map<int, int> _swapsFor(String week, int day) {
    final saved = prefs.getStringList(_swapsKey) ?? const [];
    if (saved.isEmpty || saved.first != week) return {};
    return {
      for (final s in saved.skip(1))
        if (s.split(':') case [final d, final mi, final src] when int.tryParse(d) == day) int.parse(mi): int.parse(src),
    };
  }

  /// The next weekday whose version of meal [mi] differs from the one shown; the day's own meal again after a turn.
  void _swap(String week, List<DayPlan> days, int mi) {
    final swaps = _swapsFor(week, _day);
    String title(int d) => days[d].meals.length > mi ? mealTitle(days[d].meals[mi]) : '';
    final shown = title(swaps[mi] ?? _day);
    var src = swaps[mi] ?? _day;
    for (var k = 0; k < 7; k++) {
      src = (src + 1) % 7;
      if (title(src).isNotEmpty && title(src) != shown) break;
    }
    src == _day ? swaps.remove(mi) : swaps[mi] = src;
    final saved = prefs.getStringList(_swapsKey) ?? const [];
    final others = saved.isNotEmpty && saved.first == week ? saved.skip(1).where((s) => !s.startsWith('$_day:')) : const <String>[];
    setState(() {});
    unawaited(prefs.setStringList(_swapsKey, [week, ...others, for (final e in swaps.entries) '$_day:${e.key}:${e.value}']));
  }

  /// Adds a suggested supplement to the person's own list (dietary_profiles.other_supplements, their row only).
  Future<void> _addSupp(String name) async {
    final own = [...((_choices['other_supplements'] as List?) ?? const []).cast<String>()];
    if (own.contains(name)) return;
    try {
      await supabase.from('dietary_profiles').update({'other_supplements': [...own, name]}).eq('user_id', supabase.auth.currentUser!.id);
      if (!mounted) return;
      setState(() => _choices = {..._choices, 'other_supplements': [...own, name]});
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$name added. Its best time shows under Your supplements.')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not add it just now. Check your connection.')));
    }
  }

  /// Meal names logged with Ate it today.
  Set<String> _loggedToday() {
    final prefix = '${isoDay(DateTime.now())}|';
    return {for (final s in prefs.getStringList(_loggedKey) ?? const <String>[]) if (s.startsWith(prefix)) s.substring(prefix.length)};
  }

  /// Ate it: the meal's foods go into today's diary in one insert (all or none), as the diary's own rows.
  Future<void> _ate(PlanMeal m) async {
    final meal = _messKeyOf(m.name);
    final rows = diaryItems(m, (c) => _rowCodes[c] ?? c);
    if (meal == null || rows.isEmpty) return;
    try {
      final day = isoDay(DateTime.now());
      await supabase.from('food_log').insert([for (final (code, grams) in rows) {'day': day, 'meal': meal, 'food_code': code, 'grams': grams}]);
      HapticFeedback.lightImpact();
      final kept = (prefs.getStringList(_loggedKey) ?? const <String>[]).where((s) => s.startsWith('$day|'));
      await prefs.setStringList(_loggedKey, [...kept, '$day|${m.name}']);
      if (!mounted) return;
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('${m.name} is in your food diary.${m.items.any((i) => i.unit == 'scoop') ? ' Log the shake from its label.' : ''}')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not log that meal. Nothing was added.')));
    }
  }
}

/// A heading over the meal before or after training, with its purpose and the supplements that go there.
class _SectionHead extends StatelessWidget {
  const _SectionHead({required this.title, required this.line, this.supps = const []});
  final String title, line;
  final List<String> supps;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 4, height: 16, decoration: BoxDecoration(color: c.primary, borderRadius: BorderRadius.circular(2))),
          const SizedBox(width: 8),
          Text(title, style: monoLabel(context).copyWith(color: c.tertiary, fontWeight: FontWeight.w700)),
        ]),
        const SizedBox(height: 4),
        Text(line, style: t.bodyMedium),
        if (supps.isNotEmpty) Text('Also now: ${supps.join(', ')}.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ]),
    );
  }
}

/// The plate choices in one line, with the way into Build my plate.
class _PlateChoices extends StatelessWidget {
  const _PlateChoices({required this.choices, required this.onTap});
  final _Json choices;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    String pick(List<(String, String, String)> options, Object? v) => options.where((o) => o.$1 == v).firstOrNull?.$2 ?? '';
    final line = [
      regionLabel(choices['cuisine_region'] as String?),
      _dietNames[choices['diet_type']] ?? '',
      choices['budget_tier'] == 'custom' && choices['budget_max_inr'] != null
          ? rupeesAMonth(monthlyFromDaily(choices['budget_max_inr'] as int))
          : pick(budgetOptions, choices['budget_tier']),
      '${_paceNames[choices['diet_pace'] ?? 'balanced']} pace',
    ].where((s) => s.isNotEmpty).join('  ·  ');
    return _Tile(
      onTap: onTap,
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('BUILD MY PLATE', style: monoLabel(context)),
            const SizedBox(height: 4),
            Text(line, style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600)),
          ]),
        ),
        Icon(LvIcons.pencilSimple, size: 18, color: c.onSurfaceVariant),
      ]),
    );
  }
}

// Before B2 these lived only on the phone; now they are read once, moved to dietary_profiles and removed.
String get _scoopsKey => 'whey_scoops:${supabase.auth.currentUser?.id}';
String get _conditionsKey => 'plate_conditions:${supabase.auth.currentUser?.id}';

/// Build my plate conditions that change the plan itself (plan engine 3.3); the others only add a doctor note.
const planConditions = {'kidney', 'pregnancy'};

typedef PlateChoices = ({List<String> conditions, int scoops, bool fromPhone});

/// Build my plate's health conditions and shake scoops: the account's (dietary_profiles, B2) when it has any, else the
/// ones this phone kept before B2 (fromPhone: they still need moving to the account). Unknown values are dropped,
/// scoops kept to 0 to 3, as the database allows.
PlateChoices plateChoices(Map<String, dynamic> account, {List<String>? localConditions, int? localScoops}) {
  List<String> known(Iterable<Object?> xs) => [for (final x in xs) if (_conditionNames.containsKey(x)) x as String];
  final conditions = known((account['health_conditions'] as List?) ?? const []);
  final scoops = (account['whey_scoops'] as int?) ?? 0;
  final phone = known(localConditions ?? const []);
  final phoneScoops = (localScoops ?? 0).clamp(0, 3);
  final useAccount = conditions.isNotEmpty || scoops > 0 || (phone.isEmpty && phoneScoops == 0);
  return useAccount
      ? (conditions: conditions, scoops: scoops.clamp(0, 3), fromPhone: false)
      : (conditions: phone, scoops: phoneScoops, fromPhone: true);
}

/// Health step of Build my plate. Lactose and gluten change the food list (dietary_profiles.restrictions); the
/// others are not diets Levlofit can plan without a clinician, so the plan shows a see-your-doctor note instead.
const _foodConditions = [
  ('lactose', 'Milk allergy or lactose intolerance', 'No milk, paneer, curd, ghee or whey; a protein shake becomes plant protein'),
  ('gluten', 'Gluten intolerance', 'Wheat is left out: rice, millets, idli and dosa instead'),
];
const _conditionNames = {
  'diabetes': 'Diabetes',
  'pcos': 'PCOD or PCOS',
  'thyroid': 'A thyroid condition',
  'hypertension': 'High blood pressure',
  'cholesterol': 'High cholesterol',
  'kidney': 'Kidney disease',
  'ibs': 'IBS or gut problems',
  'pregnancy': 'Pregnancy',
};

const _dietNames = {'vegetarian': 'Vegetarian', 'eggitarian': 'Eggitarian', 'non_vegetarian': 'Non-vegetarian', 'vegan': 'Vegan'};
const _paceNames = {'easy': 'Easy', 'balanced': 'Balanced', 'hard': 'Hard'};
const _paceOptions = [
  ('easy', 'Easy', 'A small daily gap or surplus. Slowest, and the easiest to keep up.'),
  ('balanced', 'Balanced', 'The usual pace for most people.'),
  ('hard', 'Hard', 'A bigger gap or surplus. Faster, harder to sustain; for short phases.'),
];

/// Build my plate: three short steps (budget; diet and region; health, protein powder and pace), then the plan is
/// rebuilt. Pops true when the choices were saved.
class _BuildMyPlate extends StatefulWidget {
  const _BuildMyPlate({required this.data, required this.choices});
  final _Data data;
  final _Json choices;

  @override
  State<_BuildMyPlate> createState() => _BuildMyPlateState();
}

class _BuildMyPlateState extends State<_BuildMyPlate> {
  late final _Json _d = {
    'cuisine_region': widget.choices['cuisine_region'] ?? 'any',
    'diet_type': widget.choices['diet_type'],
    'budget_tier': widget.choices['budget_tier'],
    'diet_pace': widget.choices['diet_pace'] ?? 'balanced',
  };
  late final Set<String> _restrictions = {...((widget.choices['restrictions'] as List?) ?? const []).cast<String>()};
  late final Set<String> _conditions = {...((widget.choices['health_conditions'] as List?) ?? const []).cast<String>()};
  late final _chosenSupps = {...((widget.choices['supplements'] as List?) ?? const []).cast<String>()};
  late final _own = [...((widget.choices['other_supplements'] as List?) ?? const []).cast<String>()];
  final _ownInput = TextEditingController();
  // Starts where the Diet tab is: protein powder chosen at sign-up shows as its scoop, so saving here cannot lose it.
  late int _scoops = effectiveScoops(
      saved: widget.choices['whey_scoops'] as int? ?? 0,
      supplements: _chosenSupps.toList(),
      conditions: ((widget.choices['health_conditions'] as List?) ?? const []).cast<String>());
  late final _monthly = TextEditingController(
      text: widget.choices['budget_max_inr'] == null ? '' : '${monthlyFromDaily(widget.choices['budget_max_inr'] as int)}');
  int _step = 0;
  bool _saving = false;
  String? _error;

  int? get _ownMonthly => int.tryParse(_monthly.text.trim());

  @override
  void dispose() {
    _monthly.dispose();
    _ownInput.dispose();
    super.dispose();
  }

  void _addOwn() {
    final v = _ownInput.text.trim();
    if (v.length < 2 || _own.length >= 10) return;
    setState(() {
      if (!_own.any((o) => o.toLowerCase() == v.toLowerCase())) _own.add(v);
      _ownInput.clear();
    });
  }

  static const _titles = ['Your food budget', 'How you eat', 'Anything else?'];

  bool get _ready => switch (_step) {
        0 => _d['budget_tier'] != null && (_d['budget_tier'] != 'custom' || (_ownMonthly ?? 0) >= 900),
        1 => _d['diet_type'] != null,
        _ => true,
      };

  Future<void> _build() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    var saved = false;
    try {
      final supps = {..._chosenSupps};
      _scoops > 0 ? supps.add('protein_powder') : supps.remove('protein_powder');
      await supabase.from('dietary_profiles').update({
        ..._d,
        'budget_min_inr': null,
        'budget_max_inr': _d['budget_tier'] == 'custom' ? dailyFromMonthly(_ownMonthly!) : null,
        'restrictions': _restrictions.toList(),
        'supplements': supps.toList(),
        'other_supplements': _own,
        'health_conditions': _conditions.toList(),
        'whey_scoops': _scoops,
      }).eq('user_id', supabase.auth.currentUser!.id);
      await prefs.remove(_scoopsKey); // the account holds them now (B2)
      await prefs.remove(_conditionsKey);
      saved = true;
      await supabase.functions.invoke('generate-plan');
      HapticFeedback.heavyImpact();
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted) {
        setState(() => _error = saved
            ? 'Your choices are saved, but your plan could not be rebuilt. Try again.'
            : 'Could not save. Check your connection and try again.');
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  List<Widget> _tiles(String key, List<(String, String, String)> options) => [
        for (final (k, title, sub) in options) ...[
          key == 'cuisine_region'
              ? ChoiceTile(title: title, subtitle: sub, selected: regionSelected(_d[key] as String?, k), onTap: () => setState(() => _d[key] = toggleRegion(_d[key] as String?, k)))
              : ChoiceTile(title: title, subtitle: sub, selected: _d[key] == k, onTap: () => setState(() => _d[key] = k)),
          const SizedBox(height: 10),
        ],
      ];

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final food = widget.data.plan['nutrition'] as _Json;
    final last = _step == _titles.length - 1;
    final body = switch (_step) {
      0 => [
          Text('Your plan is ${(food['energyKcal'] as num).round()} kcal and ${(food['proteinG'] as num).round()} g protein a day, '
              'from your profile. Pick what you spend on food.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 14),
          ..._tiles('budget_tier', [...budgetOptions, ('custom', 'My own amount', 'Enter what you spend on food in a month')]),
          if (_d['budget_tier'] == 'custom')
            TextField(
              controller: _monthly,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(labelText: 'Food budget for a month', prefixText: 'Rs ', suffixText: 'a month', helperText: 'At least Rs 900'),
            ),
        ],
      1 => [
          ..._tiles('diet_type', [for (final MapEntry(:key, :value) in _dietNames.entries) (key, value, switch (key) {
            'vegetarian' => 'Dairy, no egg, meat or fish',
            'eggitarian' => 'Vegetarian plus eggs',
            'vegan' => 'No animal products',
            _ => 'Chicken, fish and eggs',
          })]),
          const SizedBox(height: 8),
          Text('FOOD FROM', style: monoLabel(context)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (k, title, _) in regionOptions)
              ChoiceChip(
                label: Text(title),
                selected: regionSelected(_d['cuisine_region'] as String?, k),
                onSelected: (_) => setState(() => _d['cuisine_region'] = toggleRegion(_d['cuisine_region'] as String?, k)),
              ),
          ]),
          const SizedBox(height: 6),
          Text('Pick more than one to mix them.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
      _ => [
          Text('All optional.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 14),
          Text('HEALTH', style: monoLabel(context)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (k, title, _) in _foodConditions)
              FilterChip(
                label: Text(title),
                selected: _restrictions.contains(k),
                onSelected: (on) => setState(() => on ? _restrictions.add(k) : _restrictions.remove(k)),
              ),
            for (final MapEntry(key: k, value: title) in _conditionNames.entries)
              FilterChip(
                label: Text(title),
                selected: _conditions.contains(k),
                onSelected: (on) => setState(() => on ? _conditions.add(k) : _conditions.remove(k)),
              ),
          ]),
          const SizedBox(height: 6),
          Text('Milk and gluten change your food. The others add a note to check the plan with your doctor.',
              style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('PROTEIN POWDER A DAY', style: monoLabel(context)),
          const SizedBox(height: 8),
          SegmentedButton<int>(
            showSelectedIcon: false,
            segments: const [ButtonSegment(value: 0, label: Text('None')), ButtonSegment(value: 1, label: Text('1 scoop')), ButtonSegment(value: 2, label: Text('2')), ButtonSegment(value: 3, label: Text('3'))],
            selected: {_scoops},
            onSelectionChanged: (s) => setState(() => _scoops = s.first),
          ),
          const SizedBox(height: 6),
          Text('Added after training on training days, otherwise to your evening snack, with meals planned around it. '
              'A typical 30 g scoop: 120 kcal and 24 g protein; check your tub\'s label.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('OTHER SUPPLEMENTS', style: monoLabel(context)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            FilterChip(
              label: const Text('Creatine'),
              selected: _chosenSupps.contains('creatine'),
              onSelected: (on) => setState(() => on ? _chosenSupps.add('creatine') : _chosenSupps.remove('creatine')),
            ),
            for (final o in _own)
              InputChip(label: Text(o), onDeleted: () => setState(() => _own.remove(o)), deleteButtonTooltipMessage: 'Remove $o'),
          ]),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(
              child: TextField(
                controller: _ownInput,
                maxLength: 40,
                textCapitalization: TextCapitalization.sentences,
                textInputAction: TextInputAction.done,
                enabled: _own.length < 10,
                onSubmitted: (_) => _addOwn(),
                decoration: const InputDecoration(hintText: 'Add your own, e.g. vitamin D, fish oil', counterText: ''),
              ),
            ),
            const SizedBox(width: 10),
            SizedBox(height: 48, child: OutlinedButton(onPressed: _addOwn, child: const Text('Add'))),
          ]),
          const SizedBox(height: 6),
          Text('Your own are listed on your plate. Levlofit does not check them or count them in your targets.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('PACE', style: monoLabel(context)),
          const SizedBox(height: 8),
          SegmentedButton<String>(
            showSelectedIcon: false,
            segments: [for (final (k, title, _) in _paceOptions) ButtonSegment(value: k, label: Text(title))],
            selected: {_d['diet_pace'] as String},
            onSelectionChanged: (s) => setState(() => _d['diet_pace'] = s.first),
          ),
          const SizedBox(height: 6),
          Text(_paceOptions.firstWhere((o) => o.$1 == _d['diet_pace'], orElse: () => _paceOptions[1]).$3, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
    };
    return Scaffold(
      appBar: AppBar(title: const Text('Build my plate')),
      body: SafeArea(
        child: ListView(padding: const EdgeInsets.fromLTRB(24, 8, 24, 32), children: [
          Text('STEP ${_step + 1} OF ${_titles.length}', style: monoLabel(context).copyWith(color: c.tertiary)),
          const SizedBox(height: 6),
          LinearProgressIndicator(value: (_step + 1) / _titles.length, minHeight: 3),
          const SizedBox(height: 18),
          Text(_titles[_step], style: t.headlineSmall),
          const SizedBox(height: 14),
          ...body,
          if (_error != null) Padding(padding: const EdgeInsets.only(top: 8), child: ErrorLine(_error!)),
          const SizedBox(height: 18),
          Row(children: [
            if (_step > 0) ...[
              OutlinedButton(onPressed: _saving ? null : () => setState(() => _step--), child: const Text('Back')),
              const SizedBox(width: 12),
            ],
            Expanded(
              child: FilledButton(
                onPressed: !_ready || _saving ? null : (last ? _build : () => setState(() => _step++)),
                child: Text(_saving ? 'Building your plate...' : (last ? 'Build my 7-day plate' : 'Next')),
              ),
            ),
          ]),
        ]),
      ),
    );
  }
}

/// The mess_meals key of a planner meal name.
String? _messKeyOf(String meal) => switch (meal) { 'Breakfast' => 'breakfast', 'Lunch' => 'lunch', 'Evening snack' => 'snack', 'Dinner' => 'dinner', _ => null };

// ---------------------------------------------------------------- calendar

const _monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/// What happened on one day, from every source the calendar shows.
class _DayRecord {
  bool trained = false;
  _Json? body; // body_metrics row
  int photos = 0;
}

enum _Mark { training, body, photo }

class _CalendarScreen extends StatefulWidget {
  const _CalendarScreen({required this.plan});
  final _Json plan;

  @override
  State<_CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<_CalendarScreen> {
  DateTime _anchor = _day(DateTime.now()); // any day inside the shown month or week
  bool _week = false;
  final _shown = {..._Mark.values}; // the legend is the filter
  Map<DateTime, _DayRecord> _records = {};
  bool _loading = true;
  int _dir = 1;
  late final _dayGoal = _schedule(widget.plan);

  String get _uid => supabase.auth.currentUser!.id;

  (DateTime, DateTime) get _range {
    if (_week) {
      final m = _monday(_anchor);
      return (m, m.add(const Duration(days: 7)));
    }
    return (DateTime(_anchor.year, _anchor.month), DateTime(_anchor.year, _anchor.month + 1));
  }

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  int _fetchSeq = 0; // only the latest month's answer is shown, however the replies arrive

  Future<void> _fetch() async {
    final n = ++_fetchSeq;
    setState(() => _loading = true);
    final (from, to) = _range;
    try {
      final [logs, body, photos] = await Future.wait([
        supabase.from('workout_logs').select('performed_on').eq('user_id', _uid).gte('performed_on', _iso(from)).lt('performed_on', _iso(to)),
        supabase.from('body_metrics').select().eq('user_id', _uid).gte('measured_on', _iso(from)).lt('measured_on', _iso(to)),
        supabase.from('progress_photos').select('taken_on').eq('user_id', _uid).gte('taken_on', _iso(from)).lt('taken_on', _iso(to)),
      ]);
      final records = <DateTime, _DayRecord>{};
      _DayRecord at(String iso) => records.putIfAbsent(DateTime.parse(iso), _DayRecord.new);
      for (final r in logs) {
        at(r['performed_on'] as String).trained = true;
      }
      for (final r in body) {
        at(r['measured_on'] as String).body = r;
      }
      for (final r in photos) {
        at(r['taken_on'] as String).photos++;
      }
      if (n != _fetchSeq) return; // a newer month was asked for meanwhile
      _records = records;
    } catch (_) {
      if (n != _fetchSeq) return;
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not load the calendar. Check your connection.')));
    }
    if (mounted) setState(() => _loading = false);
  }

  void _shift(int n) {
    HapticFeedback.selectionClick();
    setState(() {
      _dir = n;
      _anchor = _week ? _anchor.add(Duration(days: 7 * n)) : DateTime(_anchor.year, _anchor.month + n);
    });
    _fetch();
  }

  void _today() {
    final today = _day(DateTime.now());
    setState(() {
      _dir = _anchor.isBefore(today) ? 1 : -1;
      _anchor = today;
    });
    _fetch();
  }

  /// Logs or removes training on a past day (or today). The future cannot be logged.
  Future<void> _toggle(DateTime day) async {
    final done = _records[day]?.trained ?? false;
    HapticFeedback.mediumImpact();
    try {
      if (done) {
        await supabase.from('workout_logs').delete().eq('user_id', _uid).eq('performed_on', _iso(day));
      } else {
        final goal = _dayGoal[day.weekday] ?? (widget.plan['goals'] as List).first as _Json;
        // A day already logged from the dashboard is not logged twice.
        final existing = await supabase.from('workout_logs').select('id').eq('user_id', _uid).eq('performed_on', _iso(day)).limit(1);
        if (existing.isEmpty) await supabase.from('workout_logs').insert({'user_id': _uid, 'performed_on': _iso(day), 'goal': goal['goal']});
      }
      if (mounted) setState(() => _records.putIfAbsent(day, _DayRecord.new).trained = !done);
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
    }
  }

  /// Effort (1-10) and pain for a logged day, prefilled with what was saved. Same fields the post-session sheet writes.
  Future<void> _editHowItWent(DateTime day) async {
    try {
      final row = await supabase.from('workout_logs').select('rpe, notes, duration_min').eq('user_id', _uid).eq('performed_on', _iso(day)).limit(1).maybeSingle();
      if (!mounted) return;
      final answer = await showModalBottomSheet<({int? rpe, Pain? pain, int? minutes})>(
        context: context,
        isScrollControlled: true,
        builder: (sheet) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(sheet).bottom),
          child: HowItWentSheet(rpe: row?['rpe'] as int?, pain: painFromNotes(row?['notes'] as String?), minutes: row?['duration_min'] as int?, askMinutes: true),
        ),
      );
      if (answer == null) return;
      await supabase
          .from('workout_logs')
          .update({'rpe': answer.rpe, 'notes': answer.pain == null ? null : painNote(answer.pain!), 'duration_min': answer.minutes})
          .eq('user_id', _uid)
          .eq('performed_on', _iso(day));
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Saved.')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
    }
  }

  Set<_Mark> _marks(DateTime d) {
    final r = _records[d];
    if (r == null) return const {};
    return {if (r.trained) _Mark.training, if (r.body != null) _Mark.body, if (r.photos > 0) _Mark.photo}.intersection(_shown);
  }

  Color _markColor(ColorScheme c, _Mark m) => switch (m) {
        _Mark.training => c.primary,
        _Mark.body => c.onSurface,
        _Mark.photo => const Color(0xFFFFB27A),
      };

  void _openDay(DateTime day) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final future = day.isAfter(_day(DateTime.now()));
    final planned = _dayGoal[day.weekday];
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheet) => StatefulBuilder(
        builder: (sheet, setSheet) {
          final r = _records[day];
          final body = r?.body;
          final measures = [
            if (body?['weight_kg'] != null) ('Weight', '${body!['weight_kg']} kg'),
            if (body?['body_fat_pct'] != null) ('Body fat', '${body!['body_fat_pct']} %'),
            for (final (k, label) in _measureFields)
              if (body?[k] != null) (label, '${body![k]} cm'),
          ];
          final trained = r?.trained ?? false;
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
              child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(_days[day.weekday - 1], style: monoLabel(context)),
                const SizedBox(height: 4),
                Text('${day.day} ${_monthNames[day.month - 1]} ${day.year}', style: t.titleLarge),
                const SizedBox(height: 16),
                Row(children: [
                  Container(width: 10, height: 10, decoration: BoxDecoration(color: trained ? c.primary : c.outline, shape: BoxShape.circle)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      trained ? 'Training logged' : (planned != null ? 'Planned: ${planned['name'] ?? planned['goal']}' : 'Rest day'),
                      style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600),
                    ),
                  ),
                  if (!future)
                    TextButton(
                      onPressed: () async {
                        await _toggle(day);
                        setSheet(() {});
                      },
                      child: Text(trained ? 'Remove' : 'Log it'),
                    ),
                ]),
                if (trained) Align(alignment: Alignment.centerLeft, child: TextButton.icon(style: flushTextButton, onPressed: () => _editHowItWent(day), icon: const Icon(LvIcons.pencilSimple, size: 16), label: const Text('Edit length, effort and pain'))),
                if (measures.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text('BODY', style: monoLabel(context)),
                  const SizedBox(height: 6),
                  Wrap(spacing: 18, runSpacing: 6, children: [
                    for (final (label, v) in measures)
                      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(label, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                        Text(v, style: monoNumber(context, size: 16)),
                      ]),
                  ]),
                ],
                if ((r?.photos ?? 0) > 0) ...[
                  const SizedBox(height: 12),
                  Text('${r!.photos} progress photo${r.photos == 1 ? '' : 's'}. See them on Progress.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
                ],
              ])),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final today = _day(DateTime.now());
    final (from, to) = _range;
    final last = to.subtract(const Duration(days: 1));
    final training = _records.values.where((r) => r.trained).length;
    final label = _week ? '${from.day} ${_months[from.month - 1]} to ${last.day} ${_months[last.month - 1]}' : '${_monthNames[_anchor.month - 1]} ${_anchor.year}';
    return _Page(
      title: 'Calendar',
      subtitle: 'Every day you trained, weighed in, measured or took a photo. Tap a day for details.',
      children: [
        SegmentedButton<bool>(
          segments: const [ButtonSegment(value: false, label: Text('Month')), ButtonSegment(value: true, label: Text('Week'))],
          selected: {_week},
          showSelectedIcon: false,
          onSelectionChanged: (s) {
            HapticFeedback.selectionClick();
            setState(() => _week = s.first);
            _fetch();
          },
        ),
        const SizedBox(height: 14),
        _Tile(
          child: Column(children: [
            Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(label, style: t.titleMedium),
                  Text(_loading ? ' ' : '$training SESSION${training == 1 ? '' : 'S'}', style: monoLabel(context).copyWith(fontSize: 10, color: c.tertiary)),
                ]),
              ),
              IconButton(tooltip: 'Previous', onPressed: () => _shift(-1), icon: const Icon(LvIcons.caretLeft, size: 20)),
              TextButton(onPressed: _today, child: const Text('Today')),
              IconButton(tooltip: 'Next', onPressed: () => _shift(1), icon: const Icon(LvIcons.caretRight, size: 20)),
            ]),
            const SizedBox(height: 12),
            AnimatedSwitcher(
              duration: motion(context, Motion.long),
              switchInCurve: spring,
              transitionBuilder: (child, a) => FadeTransition(
                opacity: a,
                child: SlideTransition(position: Tween(begin: Offset(0.08 * _dir, 0), end: Offset.zero).animate(a), child: child),
              ),
              child: KeyedSubtree(key: ValueKey('$_week $from'), child: _week ? _weekList(context, from, today) : _monthGrid(context, from, today)),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        // The legend is the filter: tap to show or hide a source.
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final (m, text) in [(_Mark.training, 'Training'), (_Mark.body, 'Weight and tape'), (_Mark.photo, 'Photos')])
            FilterChip(
              selected: _shown.contains(m),
              showCheckmark: false,
              avatar: Container(width: 10, height: 10, decoration: BoxDecoration(color: _markColor(c, m), shape: BoxShape.circle)),
              label: Text(text),
              onSelected: (on) => setState(() => on ? _shown.add(m) : _shown.remove(m)),
            ),
        ]),
        const SizedBox(height: 10),
        Text('Ringed days are planned sessions. Train on any day; every logged day counts.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ],
    );
  }

  Widget _dots(ColorScheme c, Set<_Mark> marks, {double size = 5}) => Row(mainAxisSize: MainAxisSize.min, children: [
        for (final m in marks)
          Container(width: size, height: size, margin: const EdgeInsets.symmetric(horizontal: 1.5), decoration: BoxDecoration(color: _markColor(c, m), shape: BoxShape.circle)),
      ]);

  Widget _monthGrid(BuildContext context, DateTime first, DateTime today) {
    final c = Theme.of(context).colorScheme;
    final lead = first.weekday - 1;
    final days = DateTime(first.year, first.month + 1, 0).day;
    return Column(children: [
      Row(children: [for (final d in _days) Expanded(child: Text(d.substring(0, 1), textAlign: TextAlign.center, style: monoLabel(context)))]),
      const SizedBox(height: 6),
      GridView.count(
        crossAxisCount: 7,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        childAspectRatio: 0.82,
        children: [
          for (var i = 0; i < lead; i++) const SizedBox(),
          for (var n = 1; n <= days; n++)
            Builder(builder: (context) {
              final day = DateTime(first.year, first.month, n);
              final marks = _marks(day);
              final trained = marks.contains(_Mark.training);
              final planned = _dayGoal.containsKey(day.weekday) && !day.isBefore(today) && !trained;
              final isToday = day == today;
              return Semantics(
                button: true,
                label: '$n ${_monthNames[first.month - 1]}${trained ? ', trained' : planned ? ', planned' : ''}',
                child: InkResponse(
                  onTap: () => _openDay(day),
                  radius: 24,
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    AnimatedContainer(
                      duration: motion(context, Motion.medium),
                      width: 34,
                      height: 34,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: trained ? c.primary : Colors.transparent,
                        shape: BoxShape.circle,
                        border: Border.all(color: trained ? c.primary : (isToday ? c.onSurface : planned ? c.outline : Colors.transparent), width: isToday ? 1.5 : 1),
                      ),
                      child: Text('$n', style: monoNumber(context, size: 13).copyWith(color: trained ? c.onPrimary : (day.isAfter(today) ? c.onSurfaceVariant : c.onSurface))),
                    ),
                    const SizedBox(height: 4),
                    SizedBox(height: 5, child: _dots(c, marks.difference({_Mark.training}))),
                  ]),
                ),
              );
            }),
        ],
      ),
    ]);
  }

  Widget _weekList(BuildContext context, DateTime monday, DateTime today) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Column(children: [
      for (var i = 0; i < 7; i++)
        Builder(builder: (context) {
          final day = monday.add(Duration(days: i));
          final trained = _records[day]?.trained ?? false;
          final planned = _dayGoal[day.weekday];
          return InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => _openDay(day),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
              child: Row(children: [
                SizedBox(
                  width: 48,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(_days[i], style: monoLabel(context).copyWith(color: day == today ? c.tertiary : null)),
                    Text('${day.day}', style: monoNumber(context, size: 20)),
                  ]),
                ),
                Expanded(
                  child: Text(
                    trained ? 'Trained' : (planned != null ? '${planned['name'] ?? planned['goal']}' : 'Rest'),
                    style: t.bodyLarge?.copyWith(color: !trained && planned == null ? c.onSurfaceVariant : null, fontWeight: trained ? FontWeight.w600 : null),
                  ),
                ),
                _dots(c, _marks(day), size: 8),
              ]),
            ),
          );
        }),
    ]);
  }
}

// ---------------------------------------------------------------- progress

const _measureFields = [('waist_cm', 'Waist'), ('chest_cm', 'Chest'), ('hips_cm', 'Hips'), ('arm_cm', 'Arm'), ('thigh_cm', 'Thigh'), ('neck_cm', 'Neck')];

typedef _Photo = ({String id, String path, DateTime day, String? url});

/// Least-squares weight trend as % of body weight per week, or null without enough data
/// (at least 3 weigh-ins spread over 14 days or more).
@visibleForTesting
double? weeklyTrendPct(List<({DateTime day, double kg})> points) {
  if (points.length < 3 || points.last.day.difference(points.first.day).inDays < 14) return null;
  final x = [for (final p in points) p.day.difference(points.first.day).inDays.toDouble()];
  final y = [for (final p in points) p.kg];
  final mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length;
  var num = 0.0, den = 0.0;
  for (var i = 0; i < x.length; i++) {
    num += (x[i] - mx) * (y[i] - my);
    den += (x[i] - mx) * (x[i] - mx);
  }
  return den == 0 ? null : num / den * 7 / my * 100;
}

/// The verdict: is the scale moving the way the plan intends?
/// Cut 0.5 to 1 % a week (ISSN, Aragon 2017); lean gain 0.25 to 0.5 % a week (Iraki 2019); otherwise steady.
@visibleForTesting
({String title, String detail}) verdict(String? weightGoal, double? pct) {
  if (pct == null) return (title: 'Not enough data yet', detail: 'Weigh in at least 3 times over 2 weeks and the trend appears here.');
  final rate = '${pct >= 0 ? '+' : ''}${pct.toStringAsFixed(2)} % of body weight a week';
  return switch (weightGoal) {
    'cut' || 'lose' => pct > -0.5
        ? (title: 'Slower than planned', detail: '$rate. A cut aims for 0.5 to 1 %. Check portions and daily steps before eating less.')
        : pct < -1.0
            ? (title: 'Faster than planned', detail: '$rate. Faster than 1 % risks muscle. Consider eating a little more.')
            : (title: 'On track', detail: '$rate, inside the 0.5 to 1 % range for a cut.'),
    'bulk' || 'gain' => pct < 0.25
        ? (title: 'Slower than planned', detail: '$rate. A lean gain aims for 0.25 to 0.5 %.')
        : pct > 0.5
            ? (title: 'Faster than planned', detail: '$rate. Above 0.5 % adds mostly fat for most people.')
            : (title: 'On track', detail: '$rate, inside the 0.25 to 0.5 % range for a lean gain.'),
    _ => pct.abs() <= 0.25
        ? (title: 'Holding steady', detail: '$rate. Steady weight is the aim; watch strength and the tape.')
        : (title: pct > 0 ? 'Drifting up' : 'Drifting down', detail: '$rate. More than expected while holding weight.'),
  };
}

/// Plan weight change from real weigh-ins (batch B3): the average of the readings in the 7 days up to the newest one,
/// to 0.1 kg, when it is 2 % or more away from the weight the plan uses; null otherwise. One reading alone moves with
/// water and food, so a week's average is used. Only weights the plan engine accepts (30 to 250 kg) are proposed.
double? proposedPlanWeight(num? planKg, List<({DateTime day, double kg})> weighIns) {
  if (planKg == null || planKg <= 0 || weighIns.isEmpty) return null;
  final newest = weighIns.map((w) => w.day).reduce((a, b) => a.isAfter(b) ? a : b);
  final week = [for (final w in weighIns) if (!w.day.isAfter(newest) && newest.difference(w.day).inDays < 7) w.kg];
  final avg = (week.reduce((a, b) => a + b) / week.length * 10).round() / 10;
  if (avg < 30 || avg > 250) return null;
  return (avg - planKg).abs() / planKg >= 0.02 ? avg : null;
}

/// Asks before the plan changes: true only when the person taps Update plan.
Future<bool> confirmPlanWeight(BuildContext context, {required num fromKg, required double toKg}) async =>
    await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(
        title: Text('Update your plan to $toKg kg?'),
        content: Text('Your weigh-ins this week average $toKg kg; your plan still uses $fromKg kg. Calories, protein and '
            'your meal plan are worked out from your weight, so updating recalculates them. Nothing else changes.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Not now')),
          FilledButton(onPressed: () => Navigator.pop(d, true), child: const Text('Update plan')),
        ],
      ),
    ) ??
    false;

class _ProgressScreen extends StatefulWidget {
  const _ProgressScreen({required this.data, this.level, required this.onPlanChanged});
  final Widget? level; // rank, rating and the challenge
  final _Data data;
  final VoidCallback onPlanChanged; // the person confirmed a new plan weight and the plan was rebuilt

  @override
  State<_ProgressScreen> createState() => _ProgressScreenState();
}

class _ProgressScreenState extends State<_ProgressScreen> {
  List<_Json>? _logs;
  List<_Json> _body = [];
  List<_Json> _sets = [];
  Map<DateTime, DayFood>? _food; // logged food per day, last 14 days, for the weekly report; null when the read failed
  Set<DateTime>? _checkinDays; // same window; null when the read failed
  List<_Photo> _photos = [];
  String? _error;
  bool _uploading = false;

  String get _uid => supabase.auth.currentUser!.id;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    try {
      final since = _iso(DateTime.now().subtract(const Duration(days: 15)));
      // Report-only reads: a failure (or daily_checkins not yet migrated) shows as unknown in the report, not a broken page.
      // Same entries and food values as the food diary, summed per day (diaryTotals), so the report and diary agree.
      final foodRead = () async {
        final rows = await supabase.from('food_log').select('id, day, meal, food_code, packaged_food_id, grams').gte('day', since).limit(500);
        final entries = [for (final r in rows) (day: DateTime.parse(r['day'] as String), entry: entryFromRow(r))];
        final foods = await supabaseDiary.foods({for (final e in entries) e.entry.foodCode});
        return <DateTime, DayFood>{
          for (final day in {for (final e in entries) e.day})
            day: () {
              final t = diaryTotals([for (final e in entries) if (e.day == day) e.entry], foods);
              return (kcal: t.kcal, protein: t.protein, unknown: t.unknownFoods);
            }(),
        };
      }().then<Map<DateTime, DayFood>?>((r) => r, onError: (_) => null);
      final checkinRead = supabase.from('daily_checkins').select('day').gte('day', since).limit(20).then<List<_Json>?>((r) => r, onError: (_) => null);
      final [logs, body, photos, sets] = await Future.wait([
        supabase.from('workout_logs').select('performed_on, duration_min').eq('user_id', _uid).order('performed_on', ascending: true).limit(2000),
        supabase.from('body_metrics').select().eq('user_id', _uid).order('measured_on', ascending: true).limit(730),
        supabase.from('progress_photos').select('id, path, taken_on').eq('user_id', _uid).order('taken_on', ascending: false).limit(60),
        // Lift sets of the last 12 weeks for the strength card.
        supabase.from('set_logs').select('exercise_id, performed_on, reps, kg').eq('user_id', _uid)
            .gte('performed_on', _iso(DateTime.now().subtract(const Duration(days: 84)))).limit(2000),
      ]);
      final food = await foodRead;
      final checkins = await checkinRead;
      // Private bucket: each photo gets a short-lived signed link.
      final urls = <String, String>{
        if (photos.isNotEmpty)
          for (final r in await supabase.storage.from('progress-photos').createSignedUrlsResult([for (final p in photos) p['path'] as String], 3600))
            if (r case SignedUrlSuccess(:final path, :final signedUrl)) path: signedUrl,
      };
      if (!mounted) return;
      setState(() {
        _logs = logs;
        _body = body;
        _sets = sets;
        _food = food;
        _checkinDays = checkins == null ? null : {for (final r in checkins) DateTime.parse(r['day'] as String)};
        _photos = [
          for (final p in photos) (id: p['id'] as String, path: p['path'] as String, day: DateTime.parse(p['taken_on'] as String), url: urls[p['path']]),
        ];
        _error = null;
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not load your progress. Check your connection.');
    }
  }

  /// Saves only the given columns for that day; other measurements on the same day stay.
  Future<void> _saveBody(DateTime day, Map<String, num> values) async {
    try {
      await supabase.from('body_metrics').upsert({'user_id': _uid, 'measured_on': _iso(day), ...values}, onConflict: 'user_id,measured_on');
      HapticFeedback.mediumImpact();
      await _fetch();
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check the numbers and your connection.')));
      return;
    }
    if (values.containsKey('weight_kg')) await _offerPlanWeight();
  }

  /// After a weigh-in: propose the week's average as the plan weight; the plan changes only when the person confirms.
  Future<void> _offerPlanWeight() async {
    final planKg = widget.data.profile['weight_kg'] as num?;
    final to = proposedPlanWeight(planKg, [
      for (final b in _body)
        if (b['weight_kg'] != null) (day: DateTime.parse(b['measured_on'] as String), kg: (b['weight_kg'] as num).toDouble()),
    ]);
    if (to == null || !mounted || !await confirmPlanWeight(context, fromKg: planKg!, toKg: to)) return;
    var saved = false;
    try {
      await supabase.from('profiles').update({'weight_kg': to}).eq('id', _uid);
      saved = true;
      await supabase.functions.invoke('generate-plan');
      widget.onPlanChanged();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Plan updated for $to kg.')));
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(saved
              ? 'Your weight is saved, but the plan could not be rebuilt. Save your details in Profile to retry.'
              : 'Could not update your plan. Check your connection.'),
        ));
      }
    }
  }

  Future<void> _logBody({required bool tape}) async {
    final fields = tape ? _measureFields : const [('weight_kg', 'Weight, kg'), ('body_fat_pct', 'Body fat %, only from a real measurement')];
    final lastWeight = _body.lastWhere((b) => b['weight_kg'] != null, orElse: () => const {})['weight_kg'];
    // Every field starts empty: a pre-filled last weight would be saved as a new reading when only body fat is logged.
    final controllers = {for (final (k, _) in fields) k: TextEditingController()};
    var day = _day(DateTime.now());
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (sheet) => StatefulBuilder(
        builder: (sheet, setSheet) {
          final t = Theme.of(sheet).textTheme;
          return Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(sheet).bottom),
            child: SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(tape ? 'MEASUREMENTS' : 'WEIGH-IN', style: monoLabel(sheet)),
                  const SizedBox(height: 6),
                  Text(tape ? 'Log measurements' : 'Log your weight', style: t.titleLarge),
                  const SizedBox(height: 4),
                  Text(
                    tape
                        ? 'Centimetres. Same tape, same spot, same time of day, every 2 to 4 weeks. Fill only what you measured.'
                        : 'Same time of day, before food. One reading means little; the trend over weeks matters.',
                    style: t.bodySmall?.copyWith(color: Theme.of(sheet).colorScheme.onSurfaceVariant),
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton.icon(
                    onPressed: () async {
                      final picked = await showDatePicker(context: sheet, initialDate: day, firstDate: DateTime(2020), lastDate: _day(DateTime.now()));
                      if (picked != null) setSheet(() => day = picked);
                    },
                    icon: const Icon(LvIcons.calendarBlank, size: 18),
                    label: Text(day == _day(DateTime.now()) ? 'Today' : '${day.day} ${_months[day.month - 1]} ${day.year}'),
                  ),
                  const SizedBox(height: 12),
                  Wrap(spacing: 12, runSpacing: 12, children: [
                    for (final (k, label) in fields)
                      SizedBox(
                        width: tape ? 150 : double.infinity,
                        child: TextField(
                          controller: controllers[k],
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'^\d{0,3}(\.\d?)?$'))],
                          style: monoNumber(sheet, size: 18),
                          decoration: InputDecoration(labelText: label, hintText: k == 'weight_kg' && lastWeight != null ? 'Last: $lastWeight' : null),
                        ),
                      ),
                  ]),
                  const SizedBox(height: 20),
                  SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(sheet, true), child: const Text('Save'))),
                ]),
              ),
            ),
          );
        },
      ),
    );
    final values = <String, num>{
      for (final e in controllers.entries) e.key: ?double.tryParse(e.value.text),
    };
    // Not disposed here: the sheet is still animating out (and rebuilding as the keyboard closes) when this runs, and
    // a disposed controller in it throws (found on the phone, 2026-10-28). They hold no resources and are collected
    // with the sheet.
    if (saved == true && values.isNotEmpty) await _saveBody(day, values);
  }

  Future<void> _addPhoto() async {
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1600, imageQuality: 85);
    if (file == null || !mounted) return;
    setState(() => _uploading = true);
    try {
      final png = file.name.toLowerCase().endsWith('.png');
      final path = '$_uid/${DateTime.now().millisecondsSinceEpoch}.${png ? 'png' : 'jpg'}';
      await supabase.storage.from('progress-photos').uploadBinary(path, await file.readAsBytes(), fileOptions: FileOptions(contentType: png ? 'image/png' : 'image/jpeg'));
      await supabase.from('progress_photos').insert({'path': path, 'taken_on': _iso(DateTime.now())});
      HapticFeedback.mediumImpact();
      await _fetch();
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not upload the photo. Use a JPG or PNG under 8 MB.')));
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  Future<void> _deletePhoto(_Photo p) async {
    try {
      await supabase.storage.from('progress-photos').remove([p.path]);
      await supabase.from('progress_photos').delete().eq('id', p.id);
      await _fetch();
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not delete the photo.')));
    }
  }

  void _viewPhoto(_Photo p) => Navigator.push(
        context,
        MaterialPageRoute<void>(
          builder: (route) => Scaffold(
            backgroundColor: Colors.black,
            appBar: AppBar(
              backgroundColor: Colors.black,
              foregroundColor: Colors.white,
              title: Text('${p.day.day} ${_months[p.day.month - 1]} ${p.day.year}'),
              actions: [
                IconButton(
                  tooltip: 'Delete photo',
                  icon: const Icon(LvIcons.trash),
                  onPressed: () async {
                    final ok = await showDialog<bool>(
                      context: route,
                      builder: (d) => AlertDialog(
                        title: const Text('Delete this photo?'),
                        content: const Text('It is removed from your account for good.'),
                        actions: [
                          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Cancel')),
                          FilledButton(onPressed: () => Navigator.pop(d, true), child: const Text('Delete')),
                        ],
                      ),
                    );
                    if (ok != true || !route.mounted) return;
                    Navigator.pop(route);
                    _deletePhoto(p);
                  },
                ),
              ],
            ),
            body: Center(child: InteractiveViewer(child: p.url == null ? const SizedBox() : Image.network(p.url!, webHtmlElementStrategy: WebHtmlElementStrategy.prefer))),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final logs = _logs;
    if (logs == null) {
      return _Page(title: 'Progress', children: [
        if (_error != null) ErrorLine(_error!) else const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: LevloMark(size: 48, animate: true))),
      ]);
    }
    return _Page(
      title: 'Progress',
      children: [
        ..._progressBody(
        context,
        plan: widget.data.plan,
        logs: logs,
        body: _body,
        sets: _sets,
        food: _food,
        checkinDays: _checkinDays,
        photos: _photos,
        uploading: _uploading,
        onLogWeight: () => _logBody(tape: false),
        onLogTape: () => _logBody(tape: true),
        onAddPhoto: _addPhoto,
        onViewPhoto: _viewPhoto,
      ),
        const SizedBox(height: 12),
        ?widget.level,
      ],
    );
  }
}

/// Renders the progress body from rows, without Supabase, so layout can be tested.
@visibleForTesting
Widget progressBodyForTest(Map<String, dynamic> plan, List<Map<String, dynamic>> logs, List<Map<String, dynamic>> body, {List<DateTime> photoDays = const []}) => Builder(
      builder: (context) => _Page(
        title: 'Is this working?',
        children: _progressBody(context, plan: plan, logs: logs, body: body, photos: [for (final (i, d) in photoDays.indexed) (id: '$i', path: '$i', day: d, url: null)], uploading: false, onLogWeight: () {}, onLogTape: () {}, onAddPhoto: () {}, onViewPhoto: (_) {}),
      ),
    );

List<Widget> _progressBody(
  BuildContext context, {
  required _Json plan,
  required List<_Json> logs,
  required List<_Json> body,
  List<_Json> sets = const [],
  Map<DateTime, DayFood>? food = const {},
  Set<DateTime>? checkinDays = const {},
  required List<_Photo> photos,
  required bool uploading,
  required VoidCallback onLogWeight,
  required VoidCallback onLogTape,
  required VoidCallback onAddPhoto,
  required void Function(_Photo) onViewPhoto,
}) {
  final c = Theme.of(context).colorScheme;
  final t = Theme.of(context).textTheme;
  final now = DateTime.now();
  final monday = _monday(now);
  final perWeek = (plan['trainingDaysPerWeek'] as int).clamp(1, 7);
  final days = {for (final l in logs) DateTime.parse(l['performed_on'] as String)};
  final minutes = logs.fold<int>(0, (s, l) => s + ((l['duration_min'] as int?) ?? 0));
  // Sessions in each of the last 12 weeks, oldest first.
  final weeks = [
    for (var w = 11; w >= 0; w--) days.where((d) => !d.isBefore(monday.subtract(Duration(days: 7 * w))) && d.isBefore(monday.subtract(Duration(days: 7 * (w - 1))))).length,
  ];
  // Adherence over the last 4 full weeks since joining.
  final adherence = adherencePct(days, monday, perWeek, joinedDay()); // null until a full week has passed since joining

  final weights = [
    for (final b in body)
      if (b['weight_kg'] != null) (day: DateTime.parse(b['measured_on'] as String), kg: (b['weight_kg'] as num).toDouble()),
  ];
  final trend = weeklyTrendPct([for (final w in weights) if (now.difference(w.day).inDays <= 42) w]);
  final v = verdict(plan['weightGoal'] as String?, trend);
  final change = weights.length > 1 ? weights.last.kg - weights.first.kg : null;
  final lifts = liftProgress(sets);
  final fat = body.lastWhere((b) => b['body_fat_pct'] != null, orElse: () => const {})['body_fat_pct'];
  final tape = [
    for (final (k, label) in _measureFields)
      if (body.where((b) => b[k] != null).toList() case final rows when rows.isNotEmpty)
        (label: label, now: (rows.last[k] as num).toDouble(), from: (rows.first[k] as num).toDouble()),
  ];
  Widget photo(_Photo p, {double radius = 10}) => GestureDetector(
        onTap: () => onViewPhoto(p),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(radius),
          child: p.url == null ? ColoredBox(color: c.surfaceContainerHighest) : Image.network(p.url!, fit: BoxFit.cover, webHtmlElementStrategy: WebHtmlElementStrategy.prefer),
        ),
      );
  final grid = GridView.count(
    crossAxisCount: 4,
    shrinkWrap: true,
    physics: const NeverScrollableScrollPhysics(),
    mainAxisSpacing: 6,
    crossAxisSpacing: 6,
    childAspectRatio: 3 / 4,
    children: [for (final p in photos) photo(p)],
  );

  final report = weeklyReport(
    // Sunday shows the week now ending (the Sunday recap opens here); other days, the last full week.
    monday: DateTime.now().weekday == DateTime.sunday ? monday : monday.subtract(const Duration(days: 7)),
    plannedPerWeek: perWeek,
    trained: days,
    food: food,
    checkinDays: checkinDays,
    weights: weights,
    kcalTarget: (plan['nutrition'] as _Json?)?['energyKcal'] as num?,
    proteinTarget: (plan['nutrition'] as _Json?)?['proteinG'] as num?,
    sets: sets,
  );

  final weightTile = _Tile(
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('WEIGHT TREND  ·  LAST 6 WEEKS', style: monoLabel(context)),
      const SizedBox(height: 8),
      Text(v.title, style: t.titleLarge),
      const SizedBox(height: 4),
      Text(v.detail, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
    ]),
  );

  return [
    // The week leads the page, with its story one tap away: the reward for showing up, before the numbers.
    if (!weekBeforeJoin(report.monday, joinedDay())) WeeklyReportCard(
      report: report,
      story: _WeekStoryButton(report: report),
      // Only a week with training in it is offered for sharing.
      onShare: report.done == 0 ? null : () => showShareSheet(context, weekShareCard(report, streakWeeks: weekStreak(days, monday, perWeek).weeks),
          fileName: 'levlofit-week.png', text: 'My week on Levlofit'),
    ),
    // The verdict, as the answer to the page's question, right under the week once there is a trend to judge.
    if (trend != null) ...[const SizedBox(height: 12), weightTile],
    const SizedBox(height: 12),
    IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Expanded(child: _Stat(value: adherence == null ? '–' : '$adherence', label: 'ADHERENCE %')),
        const SizedBox(width: 10),
        Expanded(child: _Stat(value: '${days.length}', label: 'SESSIONS')),
        const SizedBox(width: 10),
        Expanded(child: _Stat(value: '${weekStreak(days, monday, perWeek).weeks}', label: 'WEEK STREAK')),
      ]),
    ),
    const SizedBox(height: 10),
    IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Expanded(child: _Stat(value: '${days.where((d) => d.year == now.year && d.month == now.month).length}', label: 'THIS MONTH')),
        const SizedBox(width: 10),
        Expanded(child: _Stat(value: '${minutes ~/ 60}', label: 'HOURS TRAINED')),
        const SizedBox(width: 10),
        Expanded(
          child: _Stat(
            value: switch (weightChange(weights, now, 30)) { final d? => '${d > 0 ? '+' : ''}${d.toStringAsFixed(1)}', _ => '–' },
            label: 'KG, 30 DAYS',
          ),
        ),
      ]),
    ),
    // No trend yet: the "weigh in more" card waits here instead of leading the page with an empty answer.
    if (trend == null) ...[const SizedBox(height: 12), weightTile],
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label(joinedDay() == null ? 'ACTIVITY  ·  LAST 12 MONTHS' : 'ACTIVITY  ·  SINCE YOU JOINED'),
        const SizedBox(height: 8),
        ActivityHeatmap(minutes: minutesByDay(logs), today: _day(now), since: joinedDay()),
      ]),
    ),
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const _Label('STRENGTH  ·  LAST 12 WEEKS'),
        if (lifts.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text('Log your sets in a session, on two or more days, and your best set for each lift shows here.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          )
        else ...[
          for (final l in lifts.take(6))
            Container(
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(border: Border(top: BorderSide(color: c.outline))),
              child: Row(children: [
                Expanded(child: Text(moveName({'id': l.id, 'name': l.id.replaceAll('_', ' ')}), style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600))),
                Text('${setLabel(l.first)}  →  ', style: monoNumber(context, size: 13).copyWith(color: c.onSurfaceVariant)),
                Text(setLabel(l.latest), style: monoNumber(context, size: 15)),
              ]),
            ),
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text('Best set on your first and latest day. A flat week is normal; look at the change over a month.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ),
        ],
      ]),
    ),
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label('BODY WEIGHT', trailing: TextButton.icon(onPressed: onLogWeight, icon: const Icon(LvIcons.plus, size: 16), label: const Text('Log'))),
        if (weights.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text('Weigh in once a week, same time of day, and the trend appears here.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          )
        else ...[
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            CountUp(weights.last.kg.toStringAsFixed(1), style: monoNumber(context, size: 34)),
            const SizedBox(width: 6),
            Padding(padding: const EdgeInsets.only(bottom: 5), child: Text('kg', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
            const SizedBox(width: 12),
            if (change != null) Expanded(child: Text('${change >= 0 ? '+' : ''}${change.toStringAsFixed(1)} KG SINCE START', textAlign: TextAlign.right, style: monoLabel(context))),
          ]),
          if (fat != null) Text('Body fat $fat %', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          if (weights.length > 1) ...[
            const SizedBox(height: 14),
            _WeightChart(weights: weights, color: c.primary),
          ],
        ],
      ]),
    ),
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label('MEASUREMENTS', trailing: TextButton.icon(onPressed: onLogTape, icon: const Icon(LvIcons.ruler, size: 16), label: const Text('Log'))),
        if (tape.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text('Waist, chest, hips, arm, thigh and neck, every 2 to 4 weeks. The tape shows change the scale hides.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          )
        else
          for (final m in tape)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(border: Border(top: BorderSide(color: c.outline))),
              child: Row(children: [
                Expanded(child: Text(m.label, style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600))),
                if (m.now != m.from) ...[
                  Icon(m.now < m.from ? LvIcons.trendDown : LvIcons.trendUp, size: 16, color: c.onSurfaceVariant),
                  const SizedBox(width: 4),
                  Text('${m.now >= m.from ? '+' : ''}${(m.now - m.from).toStringAsFixed(1)}', style: monoNumber(context, size: 13).copyWith(color: c.onSurfaceVariant)),
                  const SizedBox(width: 16),
                ],
                Text('${m.now.toStringAsFixed(1)} cm', style: monoNumber(context, size: 15)),
              ]),
            ),
      ]),
    ),
    const SizedBox(height: 12),
    const BodyCheckCard(),
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label(
          'PHOTOS',
          trailing: TextButton.icon(
            onPressed: uploading ? null : onAddPhoto,
            icon: uploading ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(LvIcons.camera, size: 16),
            label: const Text('Add'),
          ),
        ),
        if (photos.isEmpty)
          const EmptyState(
            art: EmptyArt.photo,
            text: 'Same light, pose, distance and time of day, every few weeks. Private to your account. At 4, 8 and 12 weeks, Levlofit shows the first and the latest side by side.',
          )
        else ...[
          const SizedBox(height: 8),
          if (photos.length > 1) ...[
            // First and latest side by side: change you cannot see day to day. At 4, 8 and 12 weeks apart, a one-time reveal.
            // The grid sits inside the reveal too, so the covered pair is not shown below it.
            _PhotoReveal(weeks: photoMilestone(photos.last.day, photos.first.day), child: Column(children: [Row(children: [
              for (final (label, p) in [('FIRST', photos.last), ('LATEST', photos.first)]) ...[
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    AspectRatio(aspectRatio: 3 / 4, child: photo(p, radius: 14)),
                    const SizedBox(height: 4),
                    Text('$label  ·  ${p.day.day} ${_months[p.day.month - 1].toUpperCase()}', style: monoLabel(context).copyWith(fontSize: 10)),
                  ]),
                ),
                if (label == 'FIRST') const SizedBox(width: 10),
              ],
            ]), const SizedBox(height: 12), grid])),
          ],
          if (photos.length == 1) grid,
        ],
      ]),
    ),
    const SizedBox(height: 12),
    _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Label('TRAINING, LAST 12 WEEKS', trailing: Text('TARGET $perWeek / WK', style: monoLabel(context))),
        const SizedBox(height: 16),
        Semantics(
          label: 'Sessions a week for the last 12 weeks, oldest first: ${weeks.join(', ')}. Target $perWeek a week.',
          excludeSemantics: true,
          child: SizedBox(
            height: 120,
            width: double.infinity,
            child: _Grow(builder: (g) => CustomPaint(painter: _WeeksPainter(weeks: weeks, target: perWeek, grow: g, bar: c.primary, track: c.surfaceContainerHighest, line: c.onSurfaceVariant))),
          ),
        ),
        const SizedBox(height: 8),
        Row(children: [Text('12 WK AGO', style: monoLabel(context)), const Spacer(), Text('THIS WEEK', style: monoLabel(context))]),
        if (minutes > 0) ...[
          const SizedBox(height: 12),
          Text('${(minutes / 60).toStringAsFixed(1)} hours trained in total', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        ],
      ]),
    ),
    const SizedBox(height: 12),
    Text('Trend targets: ISSN position stand on diets and body composition (Aragon et al., 2017); off-season gain rates (Iraki et al., 2019).',
        style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
  ];
}

/// The photo milestone reached between the first and latest photo: 12, 8 or 4 weeks apart, else null.
int? photoMilestone(DateTime first, DateTime latest) {
  final weeks = latest.difference(first).inDays ~/ 7;
  return [12, 8, 4].where((m) => weeks >= m).firstOrNull;
}

/// Covers the first-and-latest pair once per milestone; a tap reveals it, remembered on this phone.
class _PhotoReveal extends StatefulWidget {
  const _PhotoReveal({required this.weeks, required this.child});
  final int? weeks;
  final Widget child;

  @override
  State<_PhotoReveal> createState() => _PhotoRevealState();
}

class _PhotoRevealState extends State<_PhotoReveal> {
  String get _key => 'photo_reveal_${widget.weeks}';
  bool get _hidden => widget.weeks != null && prefs.getBool(_key) != true;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      if (widget.weeks case final w?) ...[
        Text('$w WEEKS APART', style: monoLabel(context).copyWith(color: c.tertiary)),
        const SizedBox(height: 8),
      ],
      AnimatedSwitcher(
        duration: motion(context, Motion.long),
        child: _hidden
            ? SizedBox(
                key: const ValueKey('cover'),
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: () async {
                    await prefs.setBool(_key, true);
                    HapticFeedback.mediumImpact();
                    if (mounted) setState(() {});
                  },
                  icon: const Icon(LvIcons.camera, size: 18),
                  label: Text('See your ${widget.weeks}-week change'),
                ),
              )
            : KeyedSubtree(key: const ValueKey('shown'), child: widget.child),
      ),
    ]);
  }
}

/// Logged minutes per day (a day with sessions but no minutes counts as 1, so it still shows).
Map<DateTime, int> minutesByDay(List<Map<String, dynamic>> logs) {
  final out = <DateTime, int>{};
  for (final l in logs) {
    final d = DateTime.parse(l['performed_on'] as String);
    out[d] = (out[d] ?? 0) + ((l['duration_min'] as int?) ?? 0).clamp(1, 600);
  }
  return out;
}

/// Weight now minus weight [days] ago: the latest weigh-in against the last one on or before that day. Null without both.
double? weightChange(List<({DateTime day, double kg})> weights, DateTime now, int days) {
  if (weights.length < 2) return null;
  final cut = DateTime(now.year, now.month, now.day).subtract(Duration(days: days));
  final before = weights.where((w) => !w.day.isAfter(cut)).lastOrNull;
  return before == null ? null : weights.last.kg - before.kg;
}

/// The local day the account was created, or null (signed out, or in tests).
DateTime? joinedDay() {
  try {
    final d = DateTime.parse(supabase.auth.currentUser!.createdAt).toLocal();
    return DateTime(d.year, d.month, d.day);
  } catch (_) {
    return null;
  }
}

/// Training since the account was created as squares, one per day, Monday on top, darker for more minutes (0, under
/// 20, under 40, under 60, 60 and over). Without a join date, the last 52 weeks. Squares keep a readable size: a long
/// history scrolls sideways, opening on this week.
class ActivityHeatmap extends StatelessWidget {
  const ActivityHeatmap({super.key, required this.minutes, required this.today, this.since});
  final Map<DateTime, int> minutes;
  final DateTime today;
  final DateTime? since;

  static int level(int m) => m <= 0 ? 0 : m < 20 ? 1 : m < 40 ? 2 : m < 60 ? 3 : 4;

  /// The Monday the grid starts on: the week of [since], or 52 weeks back.
  static DateTime startFor(DateTime today, DateTime? since) {
    final from = since != null && !since.isAfter(today) ? since : today.subtract(const Duration(days: 7 * 52));
    return DateTime(from.year, from.month, from.day - (from.weekday - 1));
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final green = progressColor(context);
    final start = startFor(today, since);
    final weeks = DateTime(today.year, today.month, today.day).difference(start).inDays ~/ 7 + 1;
    final total = minutes.entries.where((e) => !e.key.isBefore(start)).fold<int>(0, (s, e) => s + e.value);
    final active = minutes.keys.where((d) => !d.isBefore(start) && !d.isAfter(today)).length;
    final label = monoLabel(context).copyWith(fontSize: 10);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Semantics(
        label: 'Trained on $active ${active == 1 ? 'day' : 'days'} since ${since == null ? 'the last 12 months' : 'you joined'}, about ${total ~/ 60} hours.',
        excludeSemantics: true,
        child: LayoutBuilder(builder: (context, box) {
          final cell = (box.maxWidth / weeks).clamp(12.0, 20.0);
          final labelH = (TextPainter(text: TextSpan(text: 'Mg', style: label), textDirection: TextDirection.ltr)..layout()).height + 4;
          final grid = CustomPaint(
            size: Size(cell * weeks, labelH + cell * 7),
            painter: _HeatPainter(minutes: minutes, start: start, weeks: weeks, cell: cell, labelH: labelH, today: today, empty: c.surfaceContainerHighest, on: green, ring: c.tertiary, month: label),
          );
          return cell * weeks <= box.maxWidth ? grid : SingleChildScrollView(scrollDirection: Axis.horizontal, reverse: true, child: grid);
        }),
      ),
      const SizedBox(height: 8),
      Row(children: [
        Expanded(child: Text('$active ${active == 1 ? 'day' : 'days'}  ·  ${total ~/ 60} h', style: monoLabel(context))),
        Text('Less', style: label),
        const SizedBox(width: 4),
        for (var l = 0; l <= 4; l++)
          Container(
            width: 10,
            height: 10,
            margin: const EdgeInsets.only(left: 2),
            decoration: BoxDecoration(color: l == 0 ? c.surfaceContainerHighest : green.withValues(alpha: 0.25 + 0.1875 * l), borderRadius: BorderRadius.circular(2)),
          ),
        const SizedBox(width: 4),
        Text('More', style: label),
      ]),
    ]);
  }
}

class _HeatPainter extends CustomPainter {
  _HeatPainter({required this.minutes, required this.start, required this.weeks, required this.cell, required this.labelH, required this.today, required this.empty, required this.on, required this.ring, required this.month});
  final Map<DateTime, int> minutes;
  final DateTime start, today;
  final int weeks;
  final double cell, labelH;
  final Color empty, on, ring;
  final TextStyle month;

  @override
  void paint(Canvas canvas, Size size) {
    final gap = cell * 0.18;
    var lastMonth = -1, labelEnd = double.negativeInfinity;
    for (var w = 0; w < weeks; w++) {
      for (var d = 0; d < 7; d++) {
        final day = DateTime(start.year, start.month, start.day + 7 * w + d);
        if (day.isAfter(today)) continue;
        // A month label sits in its own row above the squares, at the first week the month appears in.
        if (d == 0 && day.month != lastMonth) {
          lastMonth = day.month;
          final tp = TextPainter(text: TextSpan(text: _months[day.month - 1], style: month), textDirection: TextDirection.ltr)..layout();
          if (w * cell >= labelEnd + 4 && w * cell + tp.width <= size.width) {
            tp.paint(canvas, Offset(w * cell, 0));
            labelEnd = w * cell + tp.width;
          }
        }
        final l = ActivityHeatmap.level(minutes[day] ?? 0);
        final r = RRect.fromRectAndRadius(Rect.fromLTWH(w * cell + gap / 2, labelH + d * cell + gap / 2, cell - gap, cell - gap), Radius.circular(cell * 0.2));
        canvas.drawRRect(r, Paint()..color = l == 0 ? empty : on.withValues(alpha: 0.25 + 0.1875 * l));
        if (day == today) {
          canvas.drawRRect(r, Paint()
            ..color = ring
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.2);
        }
      }
    }
  }

  @override
  bool shouldRepaint(_HeatPainter old) => old.minutes != minutes || old.today != today || old.on != on || old.cell != cell || old.weeks != weeks;
}

/// Body weight over a chosen range (1 month, 3 months, a year, all), with the person's goal weight as a line. The goal
/// is kept on this phone and only drawn; it never changes the plan.
class _WeightChart extends StatefulWidget {
  const _WeightChart({required this.weights, required this.color});
  final List<({DateTime day, double kg})> weights;
  final Color color;

  @override
  State<_WeightChart> createState() => _WeightChartState();
}

class _WeightChartState extends State<_WeightChart> {
  int _days = 90; // 0 = all
  double? _goal = () {
    try {
      return prefs.getDouble('goal_weight_kg');
    } catch (_) {
      return null;
    }
  }();

  Future<void> _setGoal() async {
    final ctl = TextEditingController(text: _goal?.toStringAsFixed(1) ?? '');
    final v = await showDialog<String>(
      context: context,
      builder: (d) => AlertDialog(
        title: const Text('Goal weight'),
        content: TextField(controller: ctl, autofocus: true, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(suffixText: 'kg', helperText: 'Shown as a line on the chart. Your plan does not change.')),
        actions: [
          if (_goal != null) TextButton(onPressed: () => Navigator.pop(d, ''), child: const Text('Remove')),
          TextButton(onPressed: () => Navigator.pop(d), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(d, ctl.text), child: const Text('Save')),
        ],
      ),
    );
    ctl.dispose();
    if (v == null) return;
    final kg = double.tryParse(v.trim().replaceAll(',', '.'));
    if (v.isNotEmpty && (kg == null || kg < 25 || kg > 300)) return;
    setState(() => _goal = v.isEmpty ? null : kg);
    v.isEmpty ? await prefs.remove('goal_weight_kg') : await prefs.setDouble('goal_weight_kg', kg!);
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final last = widget.weights.last.day;
    final shown = _days == 0 ? widget.weights : widget.weights.where((w) => last.difference(w.day).inDays <= _days).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Expanded(
          child: SegmentedButton<int>(
            showSelectedIcon: false,
            style: const ButtonStyle(visualDensity: VisualDensity.compact),
            segments: const [ButtonSegment(value: 30, label: Text('1M')), ButtonSegment(value: 90, label: Text('3M')), ButtonSegment(value: 365, label: Text('1Y')), ButtonSegment(value: 0, label: Text('All'))],
            selected: {_days},
            onSelectionChanged: (s) => setState(() => _days = s.first),
          ),
        ),
        const SizedBox(width: 8),
        TextButton(onPressed: _setGoal, child: Text(_goal == null ? 'Goal' : 'Goal ${_goal!.toStringAsFixed(1)}')),
      ]),
      const SizedBox(height: 10),
      if (shown.length < 2)
        Text('One weigh-in in this range. Pick a longer range or log another.', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: c.onSurfaceVariant))
      else
        Semantics(
          label: 'Weight from ${shown.first.kg} kg to ${shown.last.kg} kg over ${shown.length} weigh-ins${_goal == null ? '' : ', goal $_goal kg'}.',
          excludeSemantics: true,
          child: SizedBox(
            height: 110,
            width: double.infinity,
            child: CustomPaint(painter: _WeightPainter(values: [for (final w in shown) w.kg], goal: _goal, color: widget.color, goalColor: c.tertiary)),
          ),
        ),
    ]);
  }
}

class _WeightPainter extends CustomPainter {
  _WeightPainter({required this.values, required this.goal, required this.color, required this.goalColor});
  final List<double> values;
  final double? goal;
  final Color color, goalColor;

  @override
  void paint(Canvas canvas, Size size) {
    final all = [...values, ?goal];
    final lo = all.reduce(math.min) - 0.5, hi = all.reduce(math.max) + 0.5;
    double y(double v) => size.height * (1 - (v - lo) / (hi - lo));
    if (goal case final g?) {
      final pen = Paint()
        ..color = goalColor
        ..strokeWidth = 1.2;
      for (var x = 0.0; x < size.width; x += 8) {
        canvas.drawLine(Offset(x, y(g)), Offset(math.min(x + 4, size.width), y(g)), pen);
      }
    }
    final path = Path();
    for (var i = 0; i < values.length; i++) {
      final p = Offset(size.width * i / (values.length - 1), y(values[i]));
      i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
    }
    canvas.drawPath(path, Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round);
  }

  @override
  bool shouldRepaint(_WeightPainter old) => old.values != values || old.goal != goal;
}

class _Stat extends StatelessWidget {
  const _Stat({required this.value, required this.label});
  final String value, label;

  @override
  Widget build(BuildContext context) => _Tile(
        padding: const EdgeInsets.fromLTRB(14, 16, 14, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          CountUp(value, style: monoNumber(context, size: 28)),
          const SizedBox(height: 4),
          FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text(label, maxLines: 1, style: monoLabel(context).copyWith(fontSize: 10))),
        ]),
      );
}

class _WeeksPainter extends CustomPainter {
  _WeeksPainter({required this.weeks, required this.target, required this.grow, required this.bar, required this.track, required this.line});
  final List<int> weeks;
  final int target;
  final double grow;
  final Color bar, track, line;

  @override
  void paint(Canvas canvas, Size size) {
    final top = math.max(7, math.max(target, weeks.fold(0, math.max))).toDouble();
    const gap = 6.0;
    final w = (size.width - gap * (weeks.length - 1)) / weeks.length;
    for (final (i, n) in weeks.indexed) {
      final x = i * (w + gap);
      canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x, 0, w, size.height), const Radius.circular(6)), Paint()..color = track);
      final h = size.height * (n / top) * grow;
      if (h > 0) canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x, size.height - h, w, h), const Radius.circular(6)), Paint()..color = bar);
    }
    // Dashed target line.
    final y = size.height * (1 - target / top);
    final pen = Paint()
      ..color = line
      ..strokeWidth = 1;
    for (var x = 0.0; x < size.width; x += 8) {
      canvas.drawLine(Offset(x, y), Offset(math.min(x + 4, size.width), y), pen);
    }
  }

  @override
  bool shouldRepaint(_WeeksPainter old) => old.grow != grow || old.weeks != weeks || old.bar != bar;
}


/// "Play your week": the weekly report as a story (story.dart), with the streak and level from the game. Opens by
/// itself once when the Sunday recap notification brought the person here.
class _WeekStoryButton extends StatefulWidget {
  const _WeekStoryButton({required this.report});
  final WeekReport report;

  @override
  State<_WeekStoryButton> createState() => _WeekStoryButtonState();
}

class _WeekStoryButtonState extends State<_WeekStoryButton> {
  bool _opening = false;

  @override
  void initState() {
    super.initState();
    if (openWeekStory.value) {
      openWeekStory.value = false;
      WidgetsBinding.instance.addPostFrameCallback((_) => _open());
    }
  }

  Future<void> _open() async {
    if (_opening) return;
    setState(() => _opening = true);
    final r = widget.report;
    final game = await syncGame();
    int? weekExp;
    try {
      final rows = await supabase
          .from('exp_ledger')
          .select('exp')
          .gte('day', _iso(r.monday))
          .lte('day', _iso(r.monday.add(const Duration(days: 6))));
      weekExp = rows.fold<int>(0, (s, e) => s + (e['exp'] as int));
    } catch (_) {}
    if (!mounted) return;
    setState(() => _opening = false);
    await Navigator.push(context, MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => StoryViewer(cards: weekStory(r, game: game, weekExp: weekExp))));
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final r = widget.report;
    // A quiet row inside the week's report: the orange play disc is the page's one action.
    return Semantics(
      button: true,
      label: 'Play your week as a story, ${r.done} of ${r.planned} sessions',
      excludeSemantics: true,
      child: Pressable(
        child: Material(
          color: c.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: _opening ? null : _open,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: const BoxDecoration(color: accent, shape: BoxShape.circle),
                  child: _opening
                      ? const Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(strokeWidth: 2, color: graphite))
                      : Icon(LvIcons.filled(LvIcons.play), size: 18, color: graphite),
                ),
                const SizedBox(width: 12),
                Expanded(child: Text('Play your week as a story', style: t.titleSmall)),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}
