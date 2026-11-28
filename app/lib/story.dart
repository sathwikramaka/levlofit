// Stories: a week or a season told as full-screen cards, one fact each, that advance on their own (bars at the top),
// pause while held, and step back or forward with a tap on the left or right. Each card can be shared as a picture.
// Only logged numbers; a card with nothing to say is left out rather than shown as zero.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

import 'game.dart' show GameState, RankReveal, StreakFlame, badges, monthName, rankName;
import 'icons.dart';
import 'share_card.dart';
import 'theme.dart';
import 'weekly_report.dart' show WeekReport, weekSpan;

typedef StoryCard = ({String kicker, String big, String line, Widget? art, ShareCard? share});

/// Set by the Sunday recap notification: Progress opens the week's story when it next shows.
final openWeekStory = ValueNotifier(false);

/// The week as cards: sessions, lifts, check-ins, streak and level, then what to do next.
List<StoryCard> weekStory(WeekReport r, {GameState? game, int? weekExp}) {
  final span = weekSpan(r.monday);
  final sessions = (
    kicker: 'YOUR WEEK  ·  $span',
    big: '${r.done} of ${r.planned}',
    line: r.done >= r.planned ? 'Every planned session done.' : (r.done == 0 ? 'No session logged this week.' : 'Sessions logged against your plan.'),
    art: _Ring(share: r.planned == 0 ? 0 : r.done / r.planned),
    share: ShareCard(kicker: 'MY WEEK  ·  $span', big: '${r.done} of ${r.planned} sessions', line: 'Showing up, one session at a time.'),
  );
  return [
    sessions,
    if (r.strength case final s?)
      (
        kicker: 'LIFTS',
        big: '${s.up} up',
        line: '${s.same} held, ${s.down} down, each against its last session.',
        art: _Lifts(up: s.up, same: s.same, down: s.down),
        share: ShareCard(kicker: 'MY LIFTS  ·  $span', big: '${s.up} lifts up', line: 'Stronger than last time.', facts: [('${s.up}', 'UP'), ('${s.same}', 'HELD')]),
      ),
    if (r.checkinDays case final d? when d > 0) (kicker: 'CHECK-INS', big: '$d of 7', line: 'Days you told the app how it went.', art: _Days(done: d), share: null),
    if (game != null)
      (
        kicker: 'STREAK',
        big: '${game.streak} days',
        line: game.freezes > 0 ? 'Days in a row with EXP. ${game.freezes} ${game.freezes == 1 ? 'freeze' : 'freezes'} held.' : 'Days in a row with EXP.',
        art: StreakFlame(days: game.streak, lit: true, size: 96),
        share: ShareCard(kicker: 'MY STREAK', big: '${game.streak} days', line: 'In a row, and counting.'),
      ),
    if (game != null)
      (
        kicker: 'WHERE YOU ARE',
        big: 'Level ${game.level}',
        line: '${rankName(game.rank)} rank${weekExp != null && weekExp > 0 ? '. +$weekExp EXP this week.' : '.'}',
        art: RankReveal(rank: game.rank, size: 110, delay: const Duration(milliseconds: 200)),
        share: ShareCard(kicker: 'MY LEVEL', big: 'Level ${game.level}', line: '${rankName(game.rank)} rank', facts: [if (weekExp != null) ('$weekExp', 'EXP THIS WEEK')]),
      ),
    (kicker: 'NEXT WEEK', big: 'One thing', line: r.nextStep, art: null, share: null),
  ];
}

/// A finished month as cards: its EXP, its season rank (drawn), the badges earned in it.
List<StoryCard> seasonStory(GameState g, String month) {
  final t = g.trophies.where((x) => x['month'] == month).firstOrNull;
  if (t == null) return const [];
  final exp = (t['exp'] as num).toInt(), rank = t['rank'] as String;
  final earned = [
    for (final b in g.raw['badges'] as List? ?? const [])
      if ((b['day'] as String).startsWith(month.substring(0, 7)) && badges[b['code']] != null) badges[b['code']]!.$1,
  ];
  final name = monthName(month);
  return [
    (kicker: 'SEASON  ·  ${name.toUpperCase()}', big: '$exp EXP', line: 'Everything you logged in $name, counted.', art: null, share: null),
    (
      kicker: 'SEASON RANK',
      big: rankName(rank),
      line: 'Your $name rank. The new season starts from zero; your level does not.',
      art: RankReveal(rank: rank, size: 110, delay: const Duration(milliseconds: 200)),
      share: ShareCard(kicker: 'MY SEASON  ·  ${name.toUpperCase()}', big: '${rankName(rank)} rank', line: '$exp EXP in $name.'),
    ),
    if (earned.isNotEmpty) (kicker: 'BADGES', big: '${earned.length} new', line: earned.join(', '), art: null, share: null),
  ];
}

class StoryViewer extends StatefulWidget {
  const StoryViewer({super.key, required this.cards, this.perCard = const Duration(seconds: 5)});
  final List<StoryCard> cards;
  final Duration perCard;

  @override
  State<StoryViewer> createState() => _StoryViewerState();
}

class _StoryViewerState extends State<StoryViewer> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: widget.perCard)..addStatusListener(_onDone);
  int _i = 0;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    // Under reduced motion nothing advances by itself: the bars fill only by tapping.
    if (!MediaQuery.disableAnimationsOf(context)) _c.forward();
  }

  void _onDone(AnimationStatus s) {
    if (s == AnimationStatus.completed) _go(1);
  }

  void _go(int by) {
    final next = _i + by;
    if (next >= widget.cards.length) {
      Navigator.maybePop(context);
      return;
    }
    HapticFeedback.selectionClick();
    setState(() => _i = next.clamp(0, widget.cards.length - 1));
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 0;
    } else {
      _c.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final card = widget.cards[_i];
    return Theme(
      data: darkTheme,
      child: Builder(builder: (context) {
        final c = Theme.of(context).colorScheme;
        final t = Theme.of(context).textTheme;
        return Scaffold(
          backgroundColor: graphite,
          body: SafeArea(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapUp: (d) => _go(d.localPosition.dx < MediaQuery.sizeOf(context).width / 3 ? -1 : 1),
              onLongPressStart: (_) => _c.stop(),
              onLongPressEnd: (_) => MediaQuery.disableAnimationsOf(context) ? null : _c.forward(),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 8, 0),
                  child: Row(children: [
                    for (var k = 0; k < widget.cards.length; k++) ...[
                      Expanded(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(2),
                          child: AnimatedBuilder(
                            animation: _c,
                            builder: (_, _) => LinearProgressIndicator(
                              value: k < _i ? 1 : (k == _i ? _c.value : 0),
                              minHeight: 3,
                              color: cloud,
                              backgroundColor: cloud.withValues(alpha: 0.2),
                            ),
                          ),
                        ),
                      ),
                      if (k < widget.cards.length - 1) const SizedBox(width: 4),
                    ],
                    IconButton(tooltip: 'Close', icon: const Icon(LvIcons.x, size: 22, color: cloud), onPressed: () => Navigator.pop(context)),
                  ]),
                ),
                Expanded(
                  child: AnimatedSwitcher(
                    duration: motion(context, Motion.long),
                    switchInCurve: spring,
                    transitionBuilder: (child, a) => FadeTransition(
                      opacity: a,
                      child: SlideTransition(position: Tween(begin: const Offset(0, 0.04), end: Offset.zero).animate(a), child: child),
                    ),
                    child: Padding(
                      key: ValueKey(_i),
                      padding: const EdgeInsets.fromLTRB(28, 24, 28, 24),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Spacer(),
                        if (card.art != null) ...[Center(child: card.art!), const SizedBox(height: 32)],
                        Text(card.kicker, style: monoLabel(context).copyWith(color: c.tertiary)),
                        const SizedBox(height: 12),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Text(card.big, style: GoogleFonts.unbounded(fontSize: 52, fontWeight: FontWeight.w700, letterSpacing: -1.5, color: cloud, height: 1.05)),
                        ),
                        const SizedBox(height: 16),
                        Text(card.line, style: t.titleMedium?.copyWith(color: cloud.withValues(alpha: 0.75), fontWeight: FontWeight.w400)),
                        const Spacer(),
                      ]),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
                  child: card.share == null
                      ? const SizedBox(height: 52)
                      : OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(foregroundColor: cloud, side: BorderSide(color: cloud.withValues(alpha: 0.3))),
                          icon: const Icon(LvIcons.shareNetwork, size: 18),
                          label: const Text('Share this'),
                          onPressed: () async {
                            _c.stop();
                            final still = MediaQuery.disableAnimationsOf(context);
                            await showShareSheet(context, card.share!, fileName: 'levlofit-story.png', text: card.big);
                            if (mounted && !still) _c.forward();
                          },
                        ),
                ),
              ]),
            ),
          ),
        );
      }),
    );
  }
}

class _Ring extends StatelessWidget {
  const _Ring({required this.share});
  final double share;

  @override
  Widget build(BuildContext context) => SizedBox.square(
        dimension: 140,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: share.clamp(0.0, 1.0)),
          duration: motion(context, Motion.moment),
          curve: spring,
          builder: (_, v, _) => CircularProgressIndicator(value: v, strokeWidth: 12, strokeCap: StrokeCap.round, color: accent, backgroundColor: cloud.withValues(alpha: 0.12)),
        ),
      );
}

/// Lifts as three columns of chevrons: up (green, pointing up), held, down. Drawn, not an icon.
class _Lifts extends StatelessWidget {
  const _Lifts({required this.up, required this.same, required this.down});
  final int up, same, down;

  @override
  Widget build(BuildContext context) {
    Widget col(int n, IconData icon, Color color) => Column(mainAxisSize: MainAxisSize.min, children: [
          for (var i = 0; i < n.clamp(0, 4); i++) Icon(icon, size: 34, color: color),
          if (n == 0) Icon(icon, size: 34, color: cloud.withValues(alpha: 0.15)),
        ]);
    return Row(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.end, children: [
      col(up, LvIcons.arrowUp, progressColor(context)),
      const SizedBox(width: 28),
      col(same, LvIcons.minus, cloud.withValues(alpha: 0.6)),
      const SizedBox(width: 28),
      col(down, LvIcons.trendDown, cloud.withValues(alpha: 0.35)),
    ]);
  }
}

/// The week as seven dots, filled for each day counted.
class _Days extends StatelessWidget {
  const _Days({required this.done});
  final int done;

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        for (var i = 0; i < 7; i++) ...[
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: i < done ? 1 : 0),
            duration: motion(context, Motion.long + 60 * i),
            curve: spring,
            builder: (_, v, _) => Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Color.lerp(cloud.withValues(alpha: 0.12), accent, v),
              ),
            ),
          ),
          if (i < 6) const SizedBox(width: 10),
        ],
      ]);
}
