// Calendar: every day trained, weighed, measured or photographed, with a day drawer. Split out of dashboard_menu.dart on
// 2026-12-03: the code is moved, not changed. A part of dashboard.dart so it shares the plan helpers, tiles and sheets.
part of 'dashboard.dart';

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

  /// Logs or removes training on a past day (or today). The future cannot be logged. Returns what to say about it: the day's sheet
  /// shows it itself, since a message at the foot of the page would come up behind the sheet.
  Future<String?> _toggle(DateTime day) async {
    final done = _records[day]?.trained ?? false;
    HapticFeedback.mediumImpact();
    try {
      if (done) {
        await sendKeptLogs(_uid); // one on its way arrives first; then it can be removed
        await supabase.from('workout_logs').delete().eq('user_id', _uid).eq('performed_on', _iso(day));
        await dropKeptWorkout(_uid, _iso(day));
      } else {
        final goal = _dayGoal[day.weekday] ?? (widget.plan['goals'] as List).first as _Json;
        // A day already logged from the dashboard is not logged twice.
        final existing = await supabase.from('workout_logs').select('id').eq('user_id', _uid).eq('performed_on', _iso(day)).limit(1);
        if (existing.isEmpty) await supabase.from('workout_logs').insert({'user_id': _uid, 'performed_on': _iso(day), 'goal': goal['goal']});
      }
      if (mounted) setState(() => _records.putIfAbsent(day, _DayRecord.new).trained = !done);
      return done ? null : 'It counts. Add how it went, so I can plan from it.';
    } catch (_) {
      return 'Could not save. Check your connection and try again.';
    }
  }

  /// Effort (1-10) and pain for a logged day, prefilled with what was saved. Same fields the post-session sheet writes.
  Future<String?> _editHowItWent(DateTime day) async {
    try {
      if (!await sendKeptLogs(_uid)) throw StateError('the workout is not sent yet');
      final row = await supabase.from('workout_logs').select('rpe, notes, duration_min').eq('user_id', _uid).eq('performed_on', _iso(day)).limit(1).maybeSingle();
      if (!mounted) return null;
      final answer = await showModalBottomSheet<({int? rpe, Pain? pain, int? minutes})>(
        context: context,
        isScrollControlled: true,
        builder: (sheet) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(sheet).bottom),
          child: HowItWentSheet(rpe: row?['rpe'] as int?, pain: painFromNotes(row?['notes'] as String?), minutes: row?['duration_min'] as int?, askMinutes: true),
        ),
      );
      if (answer == null) return null;
      await supabase
          .from('workout_logs')
          .update({'rpe': answer.rpe, 'notes': sessionNotes(answer.pain, short: ((row?['notes'] as String?) ?? '').contains(runShortNote), fast: ((row?['notes'] as String?) ?? '').contains(runFastNote)), 'duration_min': answer.minutes})
          .eq('user_id', _uid)
          .eq('performed_on', _iso(day));
      await dropKeptWorkout(_uid, _iso(day)); // what the phone kept is now the older answer
      return 'Saved. I plan from it.';
    } catch (_) {
      return 'Could not save. Check your connection and try again.';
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
    String? said; // what the last tap did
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
                        said = await _toggle(day);
                        if (sheet.mounted) setSheet(() {});
                      },
                      child: Text(trained ? 'Remove' : 'Log it'),
                    ),
                ]),
                if (trained) Align(alignment: Alignment.centerLeft, child: TextButton.icon(style: flushTextButton, onPressed: () async {
                  said = await _editHowItWent(day) ?? said;
                  if (sheet.mounted) setSheet(() {});
                }, icon: const Icon(LvIcons.pencilSimple, size: 16), label: const Text('Edit length, effort and pain'))),
                if (said case final line?) Semantics(liveRegion: true, child: Padding(padding: const EdgeInsets.only(top: 4), child: Text(line, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)))),
                if (measures.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text('Body', style: monoLabel(context)),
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
          segments: const [ButtonSegment(value: false, label: SegmentLabel('Month')), ButtonSegment(value: true, label: SegmentLabel('Week'))],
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
                  Text(_loading ? ' ' : '$training session${training == 1 ? '' : 's'}', style: monoLabel(context).copyWith(fontSize: 10, color: c.tertiary)),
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
