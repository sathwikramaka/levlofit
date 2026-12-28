// Hybrid training, a section of its own (owner request 2026-12-02), opened from More and from Workout.
// It shows the person's strength and running week, how it is going, and what the research says, every line tagged
// cited, contested, limited or a Levlofit tip (hybrid_rules.dart; research in docs/content/HYBRID_TRAINING_RESEARCH.md).
// A part of dashboard.dart so it shares the page frame, tiles and plan helpers.
part of 'dashboard.dart';

/// This week's workout logs as the strength and running balance wants them: goal and minutes, Monday to Sunday.
List<({String goal, int? minutes})> _weekLogs(Map<DateTime, String> goalByDay, Map<DateTime, int> minutes, DateTime monday) => [
      for (final e in goalByDay.entries)
        if (!e.key.isBefore(monday) && e.key.isBefore(monday.add(const Duration(days: 7)))) (goal: e.value, minutes: minutes[e.key]),
    ];

class _HybridScreen extends StatelessWidget {
  const _HybridScreen({required this.data, required this.logged, this.minutes = const {}, this.goalByDay = const {}, required this.onSwitch});
  final _Data data;
  final Set<DateTime> logged;
  final Map<DateTime, int> minutes; // minutes trained per logged day, when known
  final Map<DateTime, String> goalByDay; // the goal each logged day was trained for
  final void Function(List<String> goals) onSwitch; // opens Edit goals with these goals

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final plan = data.plan;
    final monday = _monday(DateTime.now());
    final week = weekPlan(plan, sessionMinutes: data.input['sessionMinutes'] as int?, estimate: _estimatorOf(data));
    final balance = hybridBalance(plan, _weekLogs(goalByDay, minutes, monday), days: week.days, monday: monday, since: joinedDay());
    Widget group(String title, List<Widget> body) => Padding(
          padding: const EdgeInsets.only(top: 24),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(title, style: monoLabel(context))),
            ...body,
          ]),
        );
    return _Page(
      title: 'Hybrid training',
      subtitle: 'Strength and running in one week.',
      children: [
        ..._status(context, week, monday, balance),
        if (balance != null) group('From beginner to strong at both', [_path(context)]),
        group('What the research says', [const _RuleList(rules: hybridResearch)]),
        group('Levlofit tips', [const _RuleList(rules: hybridTips)]),
        group('Safety', [const _RuleList(rules: hybridSafety)]),
        group('Go deeper in the Handbook', [
          _Tile(
            padding: EdgeInsets.zero,
            child: Column(children: [
              for (final (i, (slug, title)) in hybridReading.indexed) ...[
                if (i > 0) Divider(height: 1, indent: 18, color: c.outline),
                InkWell(
                  onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(slug: slug))),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 52),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                      child: Row(children: [
                        Expanded(child: Text(title, style: t.bodyLarge)),
                        Icon(LvIcons.caretRight, size: 16, color: c.onSurfaceVariant),
                      ]),
                    ),
                  ),
                ),
              ],
            ]),
          ),
        ]),
        const SizedBox(height: 20),
        Padding(padding: const EdgeInsets.symmetric(horizontal: 4), child: Text(hybridNotReviewed, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: const EdgeInsets.symmetric(horizontal: 4),
            title: Text('Sources', style: monoLabel(context)),
            childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 16),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            children: [for (final s in hybridSourceList()) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(s, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)))],
          ),
        ),
      ],
    );
  }

  /// The top of the page, by what the plan holds: the hybrid week and its balance; strength and running both in the plan
  /// but one waiting for a level; or the way to add what is missing.
  List<Widget> _status(BuildContext context, WeekPlan week, DateTime monday, HybridBalance? balance) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final goals = (data.plan['goals'] as List? ?? const []).cast<_Json>();
    if (balance != null) {
      return [
        Padding(padding: const EdgeInsets.fromLTRB(4, 8, 4, 10), child: Text('Your hybrid week', style: monoLabel(context))),
        _Tile(
          padding: const EdgeInsets.fromLTRB(10, 14, 10, 12),
          child: Row(children: [for (var i = 0; i < 7; i++) _cell(context, i, week, monday)]),
        ),
        for (final a in week.addOns) Padding(padding: const EdgeInsets.fromLTRB(4, 8, 4, 0), child: Text(addOnLine(a), style: t.bodyMedium)),
        for (final n in week.notices) Padding(padding: const EdgeInsets.fromLTRB(4, 6, 4, 0), child: Text(n, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
        const SizedBox(height: 12),
        _HybridCard(balance: balance),
      ];
    }
    final waiting = goals.where((g) => g['status'] == 'queued' && (goalKind(g) == 'endurance' || goalKind(g) == 'strength')).firstOrNull;
    final sw = hybridSwitch(data.plan);
    final String title, body;
    if (waiting != null && sw == null) {
      title = '${waiting['name'] ?? waiting['goal']} is waiting';
      body = 'Your plan holds it back so your basics come first. It starts when ${waiting['unlockWhen'] ?? 'you move up a level'}.';
    } else if (sw == null) {
      title = 'Your plan has six goals';
      body = 'Remove one in Edit goals to make room for strength and running together.';
    } else {
      title = switch (sw.label) {
        'Add running to my plan' => 'Add running to your strength plan',
        'Add strength to my plan' => 'Add strength to your running plan',
        _ => 'Train strength and running together',
      };
      body = switch (sw.label) {
        'Add running to my plan' => 'Running is added to your goals for you. You see them before anything changes, and your plan sets how many runs fit your levels.',
        'Add strength to my plan' => 'Strength is added to your goals for you. You see them before anything changes, and your plan sets how many sessions fit your levels.',
        _ => 'This replaces your current goals. You see them before anything changes.',
      };
    }
    return [
      const SizedBox(height: 8),
      _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: t.titleMedium),
          const SizedBox(height: 6),
          Text(body, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          if (sw != null) ...[
            const SizedBox(height: 14),
            SizedBox(width: double.infinity, child: FilledButton(onPressed: () => onSwitch(sw.goals), child: Text(sw.label))),
          ],
        ]),
      ),
    ];
  }

  /// The three stages, with the one the person is in and what moves them on.
  Widget _path(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final muted = t.bodyMedium?.copyWith(color: c.onSurfaceVariant);
    final strength = (data.plan['goals'] as List).cast<_Json>().where((g) => goalKind(g) == 'strength' && g['status'] != 'queued').firstOrNull;
    final now = hybridStageOf((strength?['startLevel'] as int?) ?? 0, _runOn(data, _day(DateTime.now()))?.step);
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final (i, s) in hybridStages.indexed) ...[
          if (i > 0) Divider(height: 28, color: c.outline),
          Row(children: [
            Expanded(child: Text(s.title, style: t.titleMedium)),
            if (i < now) Icon(LvIcons.check, size: 18, color: c.onSurface, semanticLabel: 'Behind you'),
            if (i == now) Text('You are here', style: monoLabel(context)),
          ]),
          const SizedBox(height: 4),
          Text(s.week, style: t.bodyMedium),
          if (i == now) ...[
            const SizedBox(height: 8),
            Text('Strength: ${s.lift}', style: muted),
            const SizedBox(height: 4),
            Text('Running: ${s.run}', style: muted),
            const SizedBox(height: 8),
            Text('${i == hybridStages.length - 1 ? 'After that' : 'You move on at'}: ${s.next}', style: t.bodyMedium),
          ],
        ],
        const SizedBox(height: 16),
        Text('These weeks are Levlofit\'s own coaching rules. No study has tested which week is best at which level.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ]),
    );
  }

  /// One weekday in the strip: the day, what the plan has on it, and a check once it is logged.
  Widget _cell(BuildContext context, int i, WeekPlan week, DateTime monday) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final day = monday.add(Duration(days: i));
    final s = week.days[i + 1];
    final kind = s?['kind'] as String?;
    final word = s == null ? 'Rest' : kindWord(kind);
    final done = logged.contains(day);
    final today = day == _day(DateTime.now());
    final icon = s == null
        ? null
        : switch (kind) {
            'endurance' => LvIcons.personSimpleRun,
            'mobility' => LvIcons.arrowsClockwise,
            'hybrid' || 'skill' => LvIcons.lightning,
            _ => LvIcons.barbell,
          };
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 2),
        child: Semantics(
          label: '${_days[i]} ${day.day}, ${s == null ? 'rest day' : '$word session'}${done ? ', done' : ''}${today ? ', today' : ''}',
          excludeSemantics: true,
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: BoxDecoration(
              color: s == null ? Colors.transparent : c.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(12),
              border: today ? Border.all(color: c.onSurface, width: 1.5) : null,
            ),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Text(_days[i].substring(0, 1), style: t.labelMedium?.copyWith(color: c.onSurfaceVariant)),
              const SizedBox(height: 6),
              SizedBox(height: 22, child: icon == null ? null : Icon(icon, size: 20, color: c.onSurface)),
              const SizedBox(height: 4),
              FittedBox(fit: BoxFit.scaleDown, child: Text(word, style: t.labelSmall?.copyWith(color: s == null ? c.onSurfaceVariant : c.onSurface))),
              const SizedBox(height: 4),
              SizedBox(height: 16, child: done ? Icon(LvIcons.checkCircle, size: 14, color: progressColor(context)) : null),
            ]),
          ),
        ),
      ),
    );
  }
}

/// A group of rules in one card, each with its evidence tag, a plain sentence or two and the sources it rests on.
class _RuleList extends StatelessWidget {
  const _RuleList({required this.rules, this.citations = hybridCitations});
  final List<HybridRule> rules;
  final Map<String, Citation> citations;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    return _Tile(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final (i, r) in rules.indexed) ...[
          if (i > 0) Divider(height: 28, color: c.outline),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(color: c.surfaceContainerHighest, borderRadius: BorderRadius.circular(6)),
            child: Text(r.evidence.label, style: monoLabel(context)),
          ),
          const SizedBox(height: 8),
          Text(r.title, style: t.titleMedium),
          const SizedBox(height: 4),
          Text(r.body, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          if (r.refs.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(hybridRefLine(r, citations), style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ],
        ],
      ]),
    );
  }
}

/// Every training rule the app follows, how well it is proven and where it comes from (training_evidence.dart).
class EvidenceScreen extends StatelessWidget {
  const EvidenceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    return _Page(
      title: 'The research behind your training',
      bar: 'Research',
      subtitle: 'What we follow, and how sure it is.',
      children: [
        for (final (title, rules) in trainingEvidence) ...[
          const SizedBox(height: 24),
          Text(title, style: monoLabel(context)),
          const SizedBox(height: 10),
          _RuleList(rules: rules, citations: trainingCitations),
        ],
        const SizedBox(height: 20),
        Text(trainingEvidenceNote, style: muted),
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: EdgeInsets.zero,
            title: Text('Sources', style: monoLabel(context)),
            childrenPadding: const EdgeInsets.only(bottom: 16),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            children: [for (final s in trainingSourceList()) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(s, style: muted))],
          ),
        ),
      ],
    );
  }
}
