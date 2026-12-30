// The finished-session reel: what the session added up to, counted up one fact at a time, the muscles it worked
// lighting up on the body, and the EXP it earned (from the server, after the log). Then a share picture or Done.
// Only what the person logged; nothing is estimated.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

import 'game.dart' show ExpBar, GameState, rankName, syncGame;
import 'muscle_map.dart' show MuscleHeat;
import 'share_card.dart';
import 'theme.dart';

typedef SessionTotals = ({int minutes, int sets, int reps, double kg, int bests, int moves, List<String> groups});

/// Totals for the recap from the sets logged in a session ([today], by move), its personal bests ([bests], set numbers
/// by move) and the guide group of each move ([groupOf], null when unknown). Groups keep the order moves were done.
SessionTotals sessionTotals({
  required int minutes,
  required Map<String, List<({int reps, double? kg})>> today,
  required Map<String, Set<int>> bests,
  required String? Function(String id) groupOf,
  Map<String, int> held = const {}, // sets of a hold or core move that was ticked off without numbers
}) {
  var sets = held.values.fold(0, (n, s) => n + s), reps = 0;
  var kg = 0.0;
  final groups = <String>[];
  for (final e in today.entries) {
    if (e.value.isEmpty) continue;
    for (final s in e.value) {
      sets++;
      reps += s.reps;
      kg += s.reps * (s.kg ?? 0);
    }
    final g = groupOf(e.key);
    if (g != null && g != 'Whole body' && g != 'Mobility' && !groups.contains(g)) groups.add(g);
  }
  return (
    minutes: minutes,
    sets: sets,
    reps: reps,
    kg: kg,
    bests: bests.values.fold(0, (n, s) => n + s.length),
    moves: today.values.where((v) => v.isNotEmpty).length + held.length,
    groups: groups,
  );
}

String _kg(double v) => v >= 1000 ? '${(v / 1000).toStringAsFixed(1)} t' : '${v.round()} kg';

class SessionRecap extends StatefulWidget {
  const SessionRecap({super.key, required this.title, required this.totals, this.words, this.game});
  final String title; // the session's name
  final SessionTotals totals;
  final String? words; // what the coach says about it (progression.dart sessionWords)
  final Future<GameState?> Function()? game; // tests only; the app syncs EXP here

  @override
  State<SessionRecap> createState() => _SessionRecapState();
}

class _SessionRecapState extends State<SessionRecap> {
  GameState? _g;

  @override
  void initState() {
    super.initState();
    (widget.game ?? syncGame)().then((g) {
      if (mounted && g != null) setState(() => _g = g);
    });
  }

  // Each fact lands on its own beat, with a light haptic tap.
  Widget _beat(int i, Widget child) {
    final d = motion(context, 500 + 260 * i);
    if (d == Duration.zero) return child;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: Interval((260 * i / d.inMilliseconds).clamp(0.0, 0.9), 1, curve: spring),
      onEnd: i > 0 ? () => HapticFeedback.selectionClick() : null,
      builder: (_, v, c) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 16 * (1 - v)), child: c)),
      child: child,
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final x = widget.totals;
    final g = _g;
    final workout = g?.earned.where((e) => e['action'] == 'workout' || e['action'] == 'pb').fold<int>(0, (n, e) => n + ((e['exp'] as num?)?.toInt() ?? 0));
    final facts = x.sets == 0 ? const <(String, String)>[] : <(String, String)>[ // a run has no sets: three noughts say nothing
      ('${x.sets}', x.sets == 1 ? 'Set' : 'Sets'),
      if (x.kg > 0) (_kg(x.kg), 'Lifted') else ('${x.reps}', 'Reps'),
      // A personal best is news; none is not: the third fact is then the moves done.
      if (x.bests > 0) ('${x.bests}', x.bests == 1 ? 'Personal best' : 'Personal bests') else ('${x.moves}', x.moves == 1 ? 'Move' : 'Moves'),
    ];
    final unit = x.minutes == 1 ? 'minute' : 'minutes';
    Widget label(String text) => FittedBox(fit: BoxFit.scaleDown, child: Text(text)); // two buttons fit side by side at 200% text
    return Scaffold(
      // Always in reach: the body map alone fills a small phone.
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 12, 24, 12),
          child: Row(children: [
            Expanded(
              child: OutlinedButton(
                onPressed: () => showShareSheet(
                  context,
                  ShareCard(kicker: 'Session done', big: '${x.minutes} min', line: widget.title, facts: facts),
                  fileName: 'session.png',
                  text: '${widget.title}: ${x.minutes} min${x.sets == 0 ? '' : ', ${x.sets} ${x.sets == 1 ? 'set' : 'sets'}'}.',
                ),
                child: label('Share'),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(child: FilledButton(onPressed: () => Navigator.pop(context), child: label('Done'))),
          ]),
        ),
      ),
      body: SafeArea(
        bottom: false,
        child: ListView(padding: const EdgeInsets.fromLTRB(24, 24, 24, 24), children: [
          Text('Session done', style: t.titleMedium),
          const SizedBox(height: 8),
          Semantics(
            label: '${x.minutes} $unit',
            excludeSemantics: true,
            child: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Row(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.end, children: [
              CountUp('${x.minutes}', style: GoogleFonts.unbounded(fontSize: 56, fontWeight: FontWeight.w700, letterSpacing: -1.5, color: c.onSurface, height: 1)),
              Padding(padding: const EdgeInsets.only(left: 8, bottom: 8), child: Text(unit, style: t.titleMedium?.copyWith(color: c.onSurfaceVariant))),
            ])),
          ),
          const SizedBox(height: 4),
          Text(widget.title, style: t.titleMedium),
          if (widget.words case final words?) ...[const SizedBox(height: 16), Text(words, style: t.bodyLarge)],
          const SizedBox(height: 24),
          Row(children: [
            for (final (i, (value, label)) in facts.indexed)
              Expanded(
                child: _beat(
                  i + 1,
                  Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(value, style: monoNumber(context, size: 26).copyWith(color: label.startsWith('Personal') && x.bests > 0 ? c.primary : null)),
                    Text(label, style: monoLabel(context)),
                  ]),
                ),
              ),
          ]),
          const SizedBox(height: 24),
          if (x.groups.isNotEmpty) ...[
            _beat(4, Text('Worked today', style: t.titleMedium)),
            const SizedBox(height: 12),
            SizedBox(height: 260, child: MuscleHeat(groups: x.groups, delay: motion(context, 1100))),
            const SizedBox(height: 8),
            _beat(5, Text(x.groups.join(', '), textAlign: TextAlign.center, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
            const SizedBox(height: 24),
          ],
          AnimatedSwitcher(
            duration: motion(context, Motion.medium),
            child: g == null
                ? const SizedBox(key: ValueKey('none'), height: 0)
                : Container(
                    key: const ValueKey('exp'),
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: c.outline))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Expanded(child: Text((workout ?? 0) > 0 ? '+$workout EXP from this session' : 'Your level', style: t.titleSmall)),
                        Text('Level ${g.level}, ${rankName(g.rank)}', style: monoLabel(context)),
                      ]),
                      const SizedBox(height: 12),
                      ExpBar(into: g.into, need: g.need, level: g.level),
                    ]),
                  ),
          ),
        ]),
      ),
    );
  }
}
