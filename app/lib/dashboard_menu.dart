// The person's own page ("You") and the Workout page, plus the shared page frame. Diet, Calendar and Progress live in dashboard_diet.dart,
// dashboard_calendar.dart and dashboard_progress.dart (split out on 2026-12-03, code unchanged).
// A part of dashboard.dart so the pages share its plan helpers (schedule, tiles, sheets) without exporting them.
// Calendar and Progress take their shape from the owner's earlier APS project (ideas only, rebuilt here):
// a calendar of marks with a day drawer, and a progress page that answers "is this working?" before anything else.
part of 'dashboard.dart';

/// "You", behind the profile button on Today: the profile, and everything that is not used every day, in plain groups.
/// The five tabs are not repeated here.
class _MoreScreen extends StatelessWidget {
  const _MoreScreen({this.data, required this.onOpen});
  final _Data? data; // null until the plan has loaded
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
    final name = data?.name ?? '';
    return _Page(title: 'You', children: [
      Material(
        color: c.surface,
        borderRadius: BorderRadius.circular(cardRadius),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => onOpen(_Tab.profile),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(children: [
              UserAvatar(name: name, avatar: data?.profile['avatar'] as String?, photoUrl: data?.profile['avatar_url'] as String?, size: 56),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(name.isEmpty ? 'Your profile' : name, style: Theme.of(context).textTheme.titleLarge),
                  Text('Details, picture and account', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                ]),
              ),
              Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
            ]),
          ),
        ),
      ),
      const SizedBox(height: 20),
      group('Learn', [
        row(LvIcons.bookOpen, 'Handbook', () => onOpen(_Tab.handbook), Area.sleep),
        row(LvIcons.personSimpleRun, 'Exercise library', () => onOpen(_Tab.library), Area.move),
        row(LvIcons.lightbulb, 'Glossary', () => onOpen(_Tab.glossary), Area.mind),
      ]),
      group('Training', [
        row(LvIcons.notePencil, 'Protocol', () => onOpen(_Tab.protocol), Area.move),
        row(LvIcons.barbell, 'Hybrid training', () => onOpen(_Tab.hybrid), Area.move),
        row(LvIcons.calendarBlank, 'Calendar', () => onOpen(_Tab.calendar), Area.move),
        row(LvIcons.checkCircle, 'Habits', () => onOpen(_Tab.habits), Area.mind),
      ]),
      group('Food and body', [
        row(LvIcons.forkKnife, 'Food diary', () => onOpen(_Tab.foodDiary), Area.food),
        row(LvIcons.bowlFood, 'Food library', () => onOpen(_Tab.foods), Area.food),
        row(LvIcons.drop, 'Water', () => onOpen(_Tab.hydration), Area.water),
        row(LvIcons.scales, 'BMI calculator', () => onOpen(_Tab.bmi), Area.water),
      ]),
      group('App', [
        row(LvIcons.timer, 'Reminders', () => onOpen(_Tab.reminders)),
        row(LvIcons.gear, 'Settings', () => onOpen(_Tab.settings)), // its own row, not inside Profile (owner, 2026-11-12)
      ]),
    ]);
  }
}

// ---------------------------------------------------------------- pages

/// Shared page frame: big title, content, readable width. As the page scrolls, the big title fades away and the
/// same title settles into the top bar, so the page always says where you are (a large-title collapse).
class _Page extends StatefulWidget {
  const _Page({required this.title, required this.children, this.subtitle, this.bar});
  final String title;
  final String? bar; // the short name for the bar once a sentence of a title has scrolled away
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
    return Scaffold(
      appBar: AppBar(
        leading: const _ShellMenu(),
        title: ValueListenableBuilder(
          valueListenable: _collapse,
          builder: (_, p, child) => Opacity(opacity: p, child: Transform.translate(offset: Offset(0, 8 * (1 - p)), child: child)),
          child: Text(widget.bar ?? title, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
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
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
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
          Text('Strength + running', style: monoLabel(context)),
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

  /// The session of day [i] (0 = Monday) with its moves and what joins it, or null on a rest day.
  ({_Json goal, String name, int level, List<String> ids, List<AddOnBlock> blocks})? _session(int i, WeekPlan week) {
    final data = widget.data;
    final s = _sessionOn(data, week, i + 1, data.moves);
    if (s == null) return null;
    return (
      goal: s.goal,
      name: (s.goal['name'] ?? s.goal['goal']) as String,
      level: s.goal['startLevel'] as int,
      ids: s.ids,
      blocks: s.own ? const [] : blocksFor(week, i + 1, data.tier, kitOf(data.profile), s.ids),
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
    final week = weekPlan(plan, sessionMinutes: minutes, estimate: sessionEstimator(data.tier, kitOf(data.profile)));
    final goals = (plan['goals'] as List).cast<_Json>();
    final phase = plan['phase'] as _Json?;
    final roadmap = plan['roadmap'] as _Json?;
    final light = plan['medicalHold'] == true;
    final injury = data.profile['injuries'] as String?;

    // The week, and the day picked in it.
    final perWeek = (plan['trainingDaysPerWeek'] as int).clamp(1, 7);
    final doneWeek = _logged.where((d) => !d.isBefore(monday) && d.isBefore(DateTime(monday.year, monday.month, monday.day + 7))).length;
    final target = firstWeekTarget(perWeek, doneWeek, week.days.keys, monday, joinedDay());
    final marks = _weekMarks(logged: _logged, planned: (d) => _sessionOn(data, week, d, data.moves) != null, now: now, since: joinedDay());
    final day = DateTime(monday.year, monday.month, monday.day + _sel);
    final isToday = day == today, done = _logged.contains(day);
    final s = _session(_sel, week);
    final movedTo = data.moves.where((m) => m.$1 == _sel + 1).map((m) => m.$2).firstOrNull;
    final kind = s?.goal['kind'] as String? ?? 'strength';

    void open() => Navigator.push(
          context,
          MaterialPageRoute<void>(
            builder: (_) => SessionScreen(
              title: s!.name,
              ids: s.ids,
              level: s.level,
              blocks: s.blocks,
              done: done,
              injury: injury,
              sessionMinutes: minutes,
              medicalHold: light,
              kind: kind,
              gym: data.tier == Tier.gym,
              onFinish: isToday && !done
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
              MoveStrip(ids: b.ids, level: b.level, tile: 80, injury: injury, lighter: light),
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
          ? (minutes == null ? s.name : '${s.name}, $minutes minutes')
          : movedTo != null
              ? 'Session moved to ${LevelWeek.names[movedTo - 1]}'
              : 'Rest and recover',
      subtitle: s == null
          ? (movedTo != null ? null : 'Walk, stretch, sleep well and eat your plan.')
          : [
              if (done) 'Done.',
              s.goal['levelAssessed'] == false ? 'Level not checked yet, so the lightest dose.' : 'Level ${s.level} of 5${switch (data.levels[s.goal['goal']]?['title']) { final String l => ', ${l.toLowerCase()}', _ => '' }}.',
              ?switch (trainingTimeLabel(plan)) { final l? => 'You train ${l.toLowerCase()}.', _ => null },
            ].join(' '),
      actions: [
        if (s != null)
          isToday && !done
              ? LevelButton(sessionOpen(openSessionStart, now) ? 'Continue' : 'Start workout', tone: LevelTone.train, onPressed: open)
              : LevelLink('View session', tone: LevelTone.train, onPressed: open),
      ],
      children: [
        LevelHeading('This week', fact: '$doneWeek of $target ${target == 1 ? 'session' : 'sessions'}'),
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
        if (s != null) ...[
          Text(light ? medicalHoldNotice : 'Lower each rep under control and lift with intent. Stop every set with the reps in reserve shown; never train through pain.', style: muted),
          // A run day's strength add-on goes first: lift first, then run (liftFirstBlocks).
          for (final b in lead) block(b),
          const SizedBox(height: 18),
          SessionPlanList(ids: s.ids, level: s.level, kind: kind, gym: data.tier == Tier.gym, injury: injury, lighter: light),
          for (final b in s.blocks.where((b) => !lead.contains(b))) block(b),
          const SizedBox(height: 8),
        ],
        for (final a in week.addOns) Padding(padding: const EdgeInsets.symmetric(vertical: 2), child: Text(addOnLine(a), style: t.bodyMedium)),
        for (final n in week.notices) Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Text(n, style: muted)),
        if (hybridBalance(plan, _weekLogs(widget.goalByDay, widget.minutes, monday), days: week.days, monday: monday, since: joinedDay()) case final b?) ...[
          const SizedBox(height: 16),
          _HybridCard(balance: b, onOpen: widget.onOpenHybrid),
        ] else if (widget.onOpenHybrid != null) ...[
          const SizedBox(height: 8),
          _LinkRow(title: 'Hybrid training', detail: 'Strength and running in one week', onTap: widget.onOpenHybrid!),
        ],
        const SizedBox(height: 22),
        // A Wrap, so at large text on a narrow phone the button drops under the heading instead of overflowing.
        Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
          Semantics(header: true, child: Text('Your goals', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700))),
          LevelLink('Edit goals', onPressed: widget.onEditGoals),
        ]),
        for (final (i, g) in goals.indexed)
          _GoalCard(
            goal: g,
            primary: i == 0,
            levelRow: data.levels[g['goal']],
            assessed: data.assessed.contains(g['goal']),
            onOpen: data.levels[g['goal']] == null ? null : () => _showLevel(context, (g['name'] ?? g['goal']) as String, data.levels[g['goal']]!),
            onCheck: data.levels.containsKey(g['goal']) && g['status'] != 'queued' ? () => _checkLevel(g) : null,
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
    final head = '${_days[i].toUpperCase()} ${day.day} ${_months[day.month - 1]}${day == today ? ' (today)' : ''}';
    final session = _sessionOn(data, week, i + 1, data.moves);
    if (session == null) {
      final movedTo = data.moves.where((m) => m.$1 == i + 1).map((m) => m.$2).firstOrNull;
      out.add('$head: ${movedTo != null ? 'session moved to ${_days[movedTo - 1].toUpperCase()}' : 'rest day'}');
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
                        : ['${primary ? 'Main goal' : 'Also training'}, ${often == 0 ? '20 minutes more' : often == 1 ? 'once a week' : '$often times a week'}', if (levelRow != null) levelRow!['title'] as String].join('. '),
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
