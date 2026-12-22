// The game layer: EXP level, rank, daily streak, quests, weekly challenge, badges, monthly season and the opt-in
// friends board. The phone only shows it: the server (game_sync, migration 20261129100000_game_exp) works the EXP out
// from the logs, so nothing typed or ticked here can add EXP twice. Numbers below mirror that migration.
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import 'home_widget.dart' show updateWidgetGame;
import 'icons.dart';
import 'icon_tile.dart';
import 'level_up.dart' show LevelUpMoment;
import 'motion_widgets.dart' show DrawnCheck, Skeleton;
import 'main.dart' show prefs, supabase;
import 'share_card.dart';
import 'story.dart' show StoryViewer, seasonStory;
import 'theme.dart';

typedef GameJson = Map<String, dynamic>;

/// Bumped after anything that can earn EXP on the current screen (water, a session, a check-in, a habit), so the card
/// syncs again. Screens opened on top rebuild the card when they close anyway.
final gameRefresh = ValueNotifier(0);
void bumpGame() => gameRefresh.value++;

/// The phone's UTC offset in minutes: the server decides what "today" is from it.
int get tzOffsetMinutes => DateTime.now().timeZoneOffset.inMinutes.clamp(-720, 840);

/// Brings EXP up to date and returns the game state; null when offline or the server has no game yet.
Future<GameState?> syncGame() async {
  try {
    final r = await supabase.rpc('game_sync', params: {'p_tz_offset_min': tzOffsetMinutes}).timeout(const Duration(seconds: 8));
    return GameState((r as Map).cast<String, dynamic>());
  } catch (_) {
    return null;
  }
}

/// A Handbook chapter read to the end. Never fails the reader.
Future<void> markChapterRead(int chapter) async {
  try {
    await supabase.rpc('game_read_chapter', params: {'p_chapter': chapter, 'p_tz_offset_min': tzOffsetMinutes});
    bumpGame();
  } catch (_) {}
}

// ---------------------------------------------------------------- rules shown to the person

const rankOrder = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'elite', 'legend'];
const rankFromLevel = [1, 5, 10, 20, 35, 50, 75, 100];
String rankName(String id) => id.isEmpty ? '' : id[0].toUpperCase() + id.substring(1);
int rankIndex(String id) => rankOrder.indexOf(id).clamp(0, rankOrder.length - 1);

/// Season ranks by a month's EXP (game_season_rank): iron below 500.
const seasonFrom = {'bronze': 500, 'silver': 1500, 'gold': 3000, 'platinum': 4500, 'diamond': 6000};

typedef Quest = ({String id, String label, int exp, int most});

/// What earns EXP each day (game_award_day). [most]: how many count in a day.
const quests = <Quest>[
  (id: 'train', label: 'Train, or check in "Rest" on a planned rest day', exp: 50, most: 1),
  (id: 'diet', label: 'Eat within 10% of your calorie target', exp: 40, most: 1),
  (id: 'water', label: 'Drink your water target', exp: 15, most: 1),
  (id: 'steps', label: 'Walk your step goal', exp: 15, most: 1),
  (id: 'checkin', label: 'Do the daily check-in', exp: 10, most: 1),
  (id: 'habit', label: 'Tick a habit: sleep, protein, mobility, no sugary drinks', exp: 5, most: 4),
  (id: 'read', label: 'Finish a Handbook chapter', exp: 10, most: 2),
  (id: 'pb', label: 'Set a personal best', exp: 10, most: 3),
];

/// Each quest's icon and area colour, for its tile.
const questLook = <String, (IconData, Area)>{
  'train': (LvIcons.barbell, Area.move),
  'diet': (LvIcons.forkKnife, Area.food),
  'water': (LvIcons.drop, Area.water),
  'steps': (LvIcons.sneakerMove, Area.move),
  'checkin': (LvIcons.notePencil, Area.mind),
  'habit': (LvIcons.moonStars, Area.sleep),
  'read': (LvIcons.bookOpen, Area.sleep),
  'pb': (LvIcons.trophy, Area.reward),
};

/// How many times [q] counted today, from the day's ledger rows.
int questCount(Quest q, List<GameJson> earned) => earned.where((e) {
      final a = e['action'], ref = e['ref'];
      return switch (q.id) {
        'train' => a == 'workout' || a == 'rest',
        'steps' => a == 'habit' && ref == 'steps',
        'habit' => a == 'habit' && ref != 'steps',
        'read' => a == 'handbook',
        _ => a == q.id,
      };
    }).length;

const challengeText = {
  'train': 'Train, or rest as planned, on 5 days',
  'water': 'Hit your water target on 5 days',
  'diet': 'Eat within 10% of your calories on 4 days',
  'checkin': 'Check in on 6 days',
  'habit': 'Tick 15 habits',
  'read': 'Finish 3 Handbook chapters',
};

/// Badge code -> (name, how it is earned), in the order shown.
const badges = <String, (String, String)>{
  'first_workout': ('First session', 'Log a session'),
  'workouts_10': ('10 sessions', 'Log 10 sessions'),
  'workouts_50': ('50 sessions', 'Log 50 sessions'),
  'workouts_100': ('100 sessions', 'Log 100 sessions'),
  'streak_7': ('7-day streak', 'Earn EXP 7 days in a row'),
  'streak_30': ('30-day streak', 'Earn EXP 30 days in a row'),
  'streak_100': ('100-day streak', 'Earn EXP 100 days in a row'),
  'checkins_30': ('30 check-ins', 'Check in on 30 days'),
  'water_30': ('30 water days', 'Hit your water target on 30 days'),
  'diet_30': ('30 days on target', 'Eat within 10% of your calories on 30 days'),
  'pb_10': ('10 personal bests', 'Set 10 personal bests'),
  'first_level': ('First level check', 'Pass a level check'),
  'reader_10': ('10 chapters', 'Finish 10 Handbook chapters'),
  'reader_all': ('The whole Handbook', 'Finish every chapter'),
  'challenges_4': ('4 weekly challenges', 'Complete 4 weekly challenges'),
  'rank_gold': ('Gold rank', 'Reach level 20'),
  'rank_diamond': ('Diamond rank', 'Reach level 50'),
  'first_friend': ('First friend', 'Add a friend on the board'),
};

const _months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
String monthName(String iso) {
  final d = DateTime.tryParse(iso);
  return d == null ? iso : '${_months[d.month - 1]} ${d.year}';
}

String _n(int v) => v.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

// ---------------------------------------------------------------- state

/// game_sync's answer, read safely: a missing field reads as zero or empty.
class GameState {
  GameState(this.raw);
  final GameJson raw;

  int _i(Object? v) => (v as num?)?.toInt() ?? 0;
  GameJson _m(String k) => (raw[k] as Map?)?.cast<String, dynamic>() ?? const {};
  List<GameJson> _l(String k) => [for (final e in (raw[k] as List?) ?? const []) (e as Map).cast<String, dynamic>()];

  int get total => _i(raw['total']);
  int get level => _i(raw['level']).clamp(1, 1 << 20);
  int get into => _i(raw['into']);
  int get need => _i(raw['need']).clamp(1, 1 << 20);
  String get rank => raw['rank'] as String? ?? 'iron';
  int get todayExp => _i(raw['today_exp']);
  List<GameJson> get earned => _l('earned');
  int get streak => _i(_m('streak')['days']);
  int get freezes => _i(_m('streak')['freezes']);
  int get bestStreak => _i(_m('streak')['best']);
  bool get doneToday => _m('streak')['done_today'] == true;
  int get bonusPct => _i(raw['bonus_pct']);
  GameJson get challenge => _m('challenge');
  GameJson get season => _m('season');
  List<GameJson> get trophies => _l('trophies');
  Set<String> get badgeCodes => {for (final b in _l('badges')) b['code'] as String};
  GameJson? get board => raw['board'] == null ? null : _m('board');
}

/// What changed since the person last saw the game on this phone: a new level, a new rank, new badges.
/// Null [seen] (first look on this phone) celebrates nothing.
({bool levelUp, bool rankUp, List<String> newBadges}) gameNews(GameJson? seen, GameState now) {
  if (seen == null) return (levelUp: false, rankUp: false, newBadges: const []);
  final before = ((seen['badges'] as List?) ?? const []).cast<String>().toSet();
  return (
    levelUp: now.level > ((seen['level'] as num?)?.toInt() ?? now.level),
    rankUp: rankIndex(now.rank) > rankIndex(seen['rank'] as String? ?? now.rank),
    newBadges: [for (final c in badges.keys) if (now.badgeCodes.contains(c) && !before.contains(c)) c],
  );
}

GameJson seenOf(GameState s) => {'level': s.level, 'rank': s.rank, 'badges': s.badgeCodes.toList()};

// ---------------------------------------------------------------- pieces

/// A rank's badge: a shield with one to four chevrons. The four lower ranks are drawn in outline, the four upper ones
/// filled, with the orange bubble on top. No second colour and no gradient (DESIGN.md).
class RankBadge extends StatelessWidget {
  const RankBadge({super.key, required this.rank, this.size = 44, this.progress = 1, this.locked = false});
  final String rank;
  final double size;
  final double progress; // 0 to 1: how far the badge has drawn itself (RankReveal); 1 is the finished badge
  final bool locked; // not reached yet: a quiet outline, no fill and no bubble

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Semantics(
      label: '${rankName(rank)} rank${locked ? ', not reached yet' : ''}',
      child: SizedBox(
        width: size,
        height: size * 1.15,
        child: CustomPaint(painter: _ShieldPainter(rankIndex(rank), locked ? c.onSurfaceVariant.withValues(alpha: 0.45) : c.onSurface, c.surface, progress, locked)),
      ),
    );
  }
}

/// Where each step of a badge's drawing ends, as a share of [RankReveal]'s run: the outline, the fill, each chevron,
/// then the bubble.
const _outlineEnd = 0.45, _fillEnd = 0.55, _chevronsEnd = 0.9;
double _chevronAt(int i, int count) => _fillEnd + (_chevronsEnd - _fillEnd) * (i + 1) / count;

class _ShieldPainter extends CustomPainter {
  _ShieldPainter(this.tier, this.ink, this.paper, [this.p = 1, this.locked = false]);
  final int tier;
  final Color ink, paper;
  final double p;
  final bool locked;

  static double _part(double p, double from, double to) => ((p - from) / (to - from)).clamp(0.0, 1.0);

  @override
  void paint(Canvas canvas, Size s) {
    final w = s.width, h = s.height;
    final top = h * 0.12;
    final shield = Path()
      ..moveTo(w * 0.5, top)
      ..lineTo(w * 0.9, top)
      ..lineTo(w * 0.9, h * 0.5)
      ..quadraticBezierTo(w * 0.9, h * 0.82, w * 0.5, h * 0.97)
      ..quadraticBezierTo(w * 0.1, h * 0.82, w * 0.1, h * 0.5)
      ..lineTo(w * 0.1, top)
      ..close();
    final filled = tier >= 4 && !locked;
    final stroke = (w * 0.05).clamp(1.5, 3.0);
    final outline = Paint()
      ..color = ink
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    // The outline traces itself from the top centre, all the way round.
    final traced = p >= _outlineEnd
        ? shield
        : () {
            final m = shield.computeMetrics().first;
            return m.extractPath(0, m.length * _part(p, 0, _outlineEnd));
          }();
    if (filled && p > _outlineEnd) canvas.drawPath(shield, Paint()..color = ink.withValues(alpha: _part(p, _outlineEnd, _fillEnd)));
    canvas.drawPath(traced, outline);
    final count = tier % 4 + 1;
    final gap = h * 0.11;
    final y0 = h * 0.5 - (count - 1) * gap / 2;
    for (var i = 0; i < count; i++) {
      // Each chevron stamps in: it lands from a little larger and settles.
      final k = _part(p, _chevronAt(i, count) - (_chevronsEnd - _fillEnd) / count, _chevronAt(i, count));
      if (k == 0) continue;
      final y = y0 + i * gap;
      final grow = 1 + 0.4 * (1 - spring.transform(k));
      canvas.save();
      canvas.translate(w * 0.5, y);
      canvas.scale(grow);
      canvas.drawPath(
          Path()
            ..moveTo(-w * 0.2, -h * 0.06)
            ..lineTo(0, h * 0.04)
            ..lineTo(w * 0.2, -h * 0.06),
          Paint()
            ..color = (filled ? paper : ink).withValues(alpha: k)
            ..style = PaintingStyle.stroke
            ..strokeWidth = stroke
            ..strokeCap = StrokeCap.round
            ..strokeJoin = StrokeJoin.round);
      canvas.restore();
    }
    if (filled) {
      final b = _part(p, _chevronsEnd, 1);
      if (b > 0) canvas.drawCircle(Offset(w * 0.5, top - h * 0.25 * (1 - spring.transform(b))), w * 0.11, Paint()..color = accent.withValues(alpha: b));
    }
  }

  @override
  bool shouldRepaint(_ShieldPainter old) => old.tier != tier || old.ink != ink || old.paper != paper || old.p != p || old.locked != locked;
}

/// The eight ranks in a row with the level each starts at: reached ones in ink, the current one marked with an orange
/// dot under it, the rest in quiet outline. On the level screen and the level-up moment.
class RankLadder extends StatelessWidget {
  const RankLadder({super.key, required this.rank, this.size = 26});
  final String rank;
  final double size;

  @override
  Widget build(BuildContext context) {
    final at = rankIndex(rank);
    return Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.center, children: [
      for (final (i, r) in rankOrder.indexed)
        Column(mainAxisSize: MainAxisSize.min, children: [
          RankBadge(rank: r, size: size, locked: i > at),
          Text('${rankFromLevel[i]}', style: monoLabel(context).copyWith(fontSize: 10)),
          const SizedBox(height: 3),
          Container(width: 5, height: 5, decoration: BoxDecoration(shape: BoxShape.circle, color: i == at ? accent : Colors.transparent)),
        ]),
    ]);
  }
}

/// A rank badge drawing itself for the rank-up moment: the outline traces round, the upper ranks fill, the chevrons
/// stamp in one by one with a tap of haptics each, then the bubble drops onto the top. Finished at once under reduced
/// motion.
class RankReveal extends StatefulWidget {
  const RankReveal({super.key, required this.rank, this.size = 96, this.delay = const Duration(milliseconds: 500)});
  final String rank;
  final double size;
  final Duration delay; // lets the level settle first

  @override
  State<RankReveal> createState() => _RankRevealState();
}

class _RankRevealState extends State<RankReveal> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600));
  int _taps = 0;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
      return;
    }
    final count = rankIndex(widget.rank) % 4 + 1;
    _c.addListener(() {
      // One light tap as each chevron lands, a firmer one for the bubble.
      while (_taps < count && _c.value >= _chevronAt(_taps, count)) {
        _taps++;
        HapticFeedback.lightImpact();
      }
      if (_taps == count && _c.value >= 1 && rankIndex(widget.rank) >= 4) {
        _taps++;
        HapticFeedback.mediumImpact();
      }
    });
    Future<void>.delayed(widget.delay, () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _c,
        builder: (_, _) => RankBadge(rank: widget.rank, size: widget.size, progress: _c.value),
      );
}

/// EXP through the current level, in the progress colour on a quiet track. When the level goes up while it is on
/// screen, the bar fills to the end, empties and fills again to the new level's share.
class ExpBar extends StatefulWidget {
  const ExpBar({super.key, required this.into, required this.need, this.level = 1});
  final int into, need, level;

  @override
  State<ExpBar> createState() => _ExpBarState();
}

class _ExpBarState extends State<ExpBar> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this);
  double _from = 0, _to = 0;
  bool _started = false;

  double get _share => (widget.into / widget.need).clamp(0.0, 1.0);
  double get _value => _from + (_to - _from) * spring.transform(_c.value);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      _run(0, _share);
    }
  }

  @override
  void didUpdateWidget(ExpBar old) {
    super.didUpdateWidget(old);
    if (widget.level > old.level) {
      _run(_value, 1, then: _share); // overflow into the new level
    } else if (widget.into != old.into || widget.need != old.need) {
      _run(_value, _share);
    }
  }

  Future<void> _run(double from, double to, {double? then}) async {
    final d = motion(context, Motion.reveal);
    if (d == Duration.zero) {
      _from = _to = then ?? to;
      _c.value = 1;
      if (mounted) setState(() {});
      return;
    }
    _from = from;
    _to = to;
    _c.duration = d;
    await _c.forward(from: 0).orCancel.catchError((_) {});
    if (then != null && mounted) {
      _from = 0;
      _to = then;
      await _c.forward(from: 0).orCancel.catchError((_) {});
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
        label: '${widget.into} of ${widget.need} EXP to the next level',
        child: ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: AnimatedBuilder(
            animation: _c,
            builder: (_, _) => LinearProgressIndicator(
              value: _value,
              minHeight: 8,
              color: progressColor(context),
              backgroundColor: Theme.of(context).colorScheme.surfaceContainerHighest,
            ),
          ),
        ),
      );
}

/// The streak flame, drawn: it flickers while today counts, grows at 3, 7, 30 and 100 days (a second and third tongue
/// at 30 and 100), shows a ring for each freeze held, and burns low in the evening when nothing has counted yet.
class StreakFlame extends StatefulWidget {
  const StreakFlame({super.key, required this.days, required this.lit, this.freezes = 0, this.size = 26, this.now});
  final int days, freezes;
  final bool lit; // something counted today
  final double size;
  final DateTime Function()? now; // tests only

  static double scaleFor(int days) => days >= 100 ? 1.2 : days >= 30 ? 1.1 : days >= 7 ? 1.0 : days >= 3 ? 0.9 : 0.8;

  @override
  State<StreakFlame> createState() => _StreakFlameState();
}

class _StreakFlameState extends State<StreakFlame> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400));

  bool get _burning => widget.lit && widget.days > 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(StreakFlame old) {
    super.didUpdateWidget(old);
    _sync();
  }

  void _sync() {
    if (_burning && !MediaQuery.disableAnimationsOf(context)) {
      if (!_c.isAnimating) _c.repeat();
    } else {
      _c.stop();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final hour = (widget.now ?? DateTime.now)().hour;
    final low = !widget.lit && widget.days > 0 && hour >= 18; // at risk tonight
    final f = widget.freezes;
    return Semantics(
      label: '${widget.days}-day streak${widget.lit ? '' : ', nothing counted yet today'}${f > 0 ? ', $f ${f == 1 ? 'freeze' : 'freezes'} held' : ''}',
      excludeSemantics: true,
      child: SizedBox.square(
        dimension: widget.size,
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, _) => CustomPaint(
            painter: _FlamePainter(
              t: _c.value,
              scale: StreakFlame.scaleFor(widget.days),
              tongues: widget.days >= 100 ? 3 : widget.days >= 30 ? 2 : 1,
              fill: _burning ? c.primary : null,
              line: low ? c.onSurfaceVariant.withValues(alpha: 0.5) : c.onSurfaceVariant,
              paper: c.surface,
              freezes: f.clamp(0, 2),
            ),
          ),
        ),
      ),
    );
  }
}

class _FlamePainter extends CustomPainter {
  _FlamePainter({required this.t, required this.scale, required this.tongues, required this.fill, required this.line, required this.paper, required this.freezes});
  final double t, scale;
  final int tongues, freezes;
  final Color? fill;
  final Color line, paper;

  // A teardrop flame standing on its base point, the tip swaying by [sway] (a share of the width).
  Path _flame(Size s, double w, double h, double sway) {
    final cx = s.width / 2, base = s.height * 0.94;
    final tip = Offset(cx + w * sway, base - h);
    return Path()
      ..moveTo(tip.dx, tip.dy)
      ..cubicTo(cx + w * 0.55, base - h * 0.55, cx + w * 0.62, base - h * 0.1, cx, base)
      ..cubicTo(cx - w * 0.62, base - h * 0.1, cx - w * 0.55, base - h * 0.55, tip.dx, tip.dy)
      ..close();
  }

  @override
  void paint(Canvas canvas, Size s) {
    // Two waves at unrelated speeds read as a flicker rather than a swing.
    final a = t * 2 * math.pi;
    final sway = 0.08 * (0.6 * math.sin(a) + 0.4 * math.sin(a * 3 + 1));
    final lift = 1 + 0.04 * math.sin(a * 2 + 0.5);
    final w = s.width * 0.62 * scale, h = s.height * 0.8 * scale * lift;
    for (var i = 0; i < freezes; i++) {
      canvas.drawCircle(
          Offset(s.width / 2, s.height * 0.6),
          s.width * (0.52 + 0.1 * i),
          Paint()
            ..color = line.withValues(alpha: 0.45)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1);
    }
    final outer = _flame(s, w, h, sway);
    if (fill == null) {
      canvas.drawPath(
          outer,
          Paint()
            ..color = line
            ..style = PaintingStyle.stroke
            ..strokeWidth = (s.width * 0.06).clamp(1.2, 2.0)
            ..strokeJoin = StrokeJoin.round);
      return;
    }
    canvas.drawPath(outer, Paint()..color = fill!);
    // Inner tongues cut in the card colour: one flame, no second colour.
    for (var i = 0; i < tongues; i++) {
      final k = 0.5 - i * 0.12;
      canvas.drawPath(_flame(s, w * k, h * (k + 0.05), -sway * (1.4 + i * 0.4)), Paint()..color = paper.withValues(alpha: 0.85 - i * 0.2));
    }
  }

  @override
  bool shouldRepaint(_FlamePainter o) =>
      o.t != t || o.scale != scale || o.tongues != tongues || o.fill != fill || o.line != line || o.freezes != freezes || o.paper != paper;
}

class _Streak extends StatelessWidget {
  const _Streak({required this.days, required this.lit, this.freezes = 0});
  final int days, freezes;
  final bool lit; // something counted today

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        StreakFlame(days: days, lit: lit, freezes: freezes),
        const SizedBox(width: 4),
        ExcludeSemantics(child: RollingNumber(days, style: monoNumber(context, size: 22))),
      ]);
}

Widget _tile(BuildContext context, {required Widget child, VoidCallback? onTap}) {
  final body = Padding(padding: const EdgeInsets.all(18), child: child);
  return Material(
    color: Theme.of(context).colorScheme.surface,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(cardRadius)),
    clipBehavior: Clip.antiAlias,
    child: onTap == null ? body : InkWell(onTap: onTap, child: body),
  );
}

// ---------------------------------------------------------------- Today and profile card

/// Level, rank, EXP bar, streak and the next quest. Syncs on open, when [gameRefresh] is bumped and when the app comes
/// back to the front; plays the level-up moment and badge banners for anything new since the last look on this phone.
class GameCard extends StatefulWidget {
  const GameCard({super.key, this.load, this.celebrate = true, this.hero = 'today'});
  final Future<GameState?> Function()? load; // tests only
  final bool celebrate; // the profile copy shows the same card without playing anything
  final String hero; // shared-element tag prefix: one card per screen

  @override
  State<GameCard> createState() => _GameCardState();
}

class _GameCardState extends State<GameCard> with WidgetsBindingObserver {
  GameState? _s;
  bool _loading = true;
  int _run = 0;
  int _gain = 0, _gainKey = 0; // EXP earned since the last sync on screen, shown as a chip that rises into the bar

  String get _seenKey => 'game_seen:${supabase.auth.currentUser?.id ?? ''}';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    gameRefresh.addListener(_sync);
    _sync();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    gameRefresh.removeListener(_sync);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _sync();
  }

  Future<void> _sync() async {
    final run = ++_run;
    // A short pause lets the log that bumped the card reach the server first, and folds bursts into one sync.
    if (widget.load == null) await Future<void>.delayed(const Duration(milliseconds: 400));
    if (run != _run) return;
    final s = await (widget.load ?? syncGame)();
    if (!mounted || run != _run) return;
    final before = _s?.todayExp;
    setState(() {
      if (s != null && before != null && s.todayExp > before) {
        _gain = s.todayExp - before;
        _gainKey++;
      }
      _s = s ?? _s;
      _loading = false;
    });
    if (s != null && widget.load == null) {
      updateWidgetGame(level: s.level, rank: rankName(s.rank), into: s.into, need: s.need, streak: s.streak, lit: s.doneToday, day: s.raw['today'] as String? ?? '');
    }
    if (s != null && widget.celebrate && widget.load == null) _celebrate(s);
  }

  void _celebrate(GameState s) {
    final raw = prefs.getString(_seenKey);
    GameJson? seen;
    try {
      seen = raw == null ? null : (jsonDecode(raw) as Map).cast<String, dynamic>();
    } catch (_) {}
    final news = gameNews(seen, s);
    prefs.setString(_seenKey, jsonEncode(seenOf(s)));
    if (news.levelUp) {
      HapticFeedback.heavyImpact();
      Navigator.of(context).push(MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => gameUpMoment(context, s, news.rankUp, news.newBadges)));
    } else if (news.newBadges.isNotEmpty) {
      HapticFeedback.mediumImpact();
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text('Badge unlocked: ${news.newBadges.map((b) => badges[b]!.$1).join(', ')}  ·  +${50 * news.newBadges.length} EXP')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final s = _s;
    if (s == null) {
      // Offline or not migrated yet: a quiet line while loading, nothing at all after.
      return _loading ? _tile(context, child: const Skeleton(lines: 3)) : const SizedBox.shrink();
    }
    final left = quests.where((q) => questCount(q, s.earned) == 0).length; // the bonus and the quest list live on the game screen
    final card = _tile(
      context,
      onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => GameScreen(initial: s, hero: widget.hero))).then((_) => _sync()),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Hero(tag: 'game-rank-${widget.hero}', child: RankBadge(rank: s.rank)),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('EXP LEVEL ${s.level}  ·  ${rankName(s.rank).toUpperCase()}', style: monoLabel(context)),
              const SizedBox(height: 8),
              ExpBar(into: s.into, need: s.need, level: s.level),
              const SizedBox(height: 8),
              Text('${_n(s.need - s.into)} EXP to level ${s.level + 1}', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
            ]),
          ),
          const SizedBox(width: 16),
          _Streak(days: s.streak, lit: s.doneToday, freezes: s.freezes),
        ]),
        const SizedBox(height: 12),
        // Under large text both labels wrap inside their share of the row instead of overflowing it.
        Row(children: [
          RollingNumber(s.todayExp, prefix: '+', style: t.titleSmall!),
          Expanded(child: Text(' EXP today', style: t.titleSmall)),
          Expanded(
            child: Text(left == 0 ? 'All quests done' : '$left ${left == 1 ? 'quest' : 'quests'} left',
                textAlign: TextAlign.end, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ),
          Icon(LvIcons.caretRight, size: 14, color: c.onSurfaceVariant),
        ]),
        // The first week of a month: last month's season, once, as a story.
        if (_lastSeason(s) case final month?) ...[
          const SizedBox(height: 8),
          InkWell(
            onTap: () {
              prefs.setBool('season_seen:$month', true);
              openSeason(context, s, month).then((_) => mounted ? setState(() {}) : null);
            },
            child: Row(children: [
              Icon(LvIcons.trophy, size: 16, color: c.primary),
              const SizedBox(width: 8),
              Expanded(child: Text('Your ${monthName(month)} season is in. See it.', style: t.bodySmall?.copyWith(fontWeight: FontWeight.w600))),
            ]),
          ),
        ],
        if (!s.doneToday && s.streak > 0) ...[
          const SizedBox(height: 4),
          Text(s.freezes > 0 ? 'Nothing counted yet today. A freeze covers one missed day.' : 'Nothing counted yet today. Do one quest to keep your ${s.streak}-day streak.',
              style: t.bodySmall?.copyWith(color: c.tertiary)),
        ],
      ]),
    );
    if (_gainKey == 0 || motion(context) == Duration.zero) return card;
    // The chip starts over the today line and rises into the EXP bar, fading as it lands.
    return Stack(clipBehavior: Clip.none, children: [
      card,
      Positioned(
        right: 18,
        top: 30,
        child: IgnorePointer(
          child: TweenAnimationBuilder<double>(
            key: ValueKey(_gainKey),
            tween: Tween(begin: 0, end: 1),
            duration: motion(context, Motion.moment),
            builder: (_, v, child) => Opacity(
              opacity: v < 0.15 ? v / 0.15 : (1 - (v - 0.15) / 0.85).clamp(0.0, 1.0),
              child: Transform.translate(offset: Offset(0, 40 * (1 - spring.transform(v))), child: child),
            ),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: ShapeDecoration(color: progressColor(context), shape: const StadiumBorder()),
              child: Text('+$_gain EXP', style: t.labelLarge?.copyWith(color: graphite)),
            ),
          ),
        ),
      ),
    ]);
  }
}

/// Last month's season while it is new (the first 7 days of a month) and not yet seen on this phone.
String? _lastSeason(GameState s) {
  final today = DateTime.tryParse(s.raw['today'] as String? ?? '');
  if (today == null || today.day > 7 || s.trophies.isEmpty) return null;
  final month = s.trophies.first['month'] as String;
  final d = DateTime.tryParse(month);
  final previous = DateTime(today.year, today.month - 1);
  if (d == null || d.year != previous.year || d.month != previous.month) return null;
  try {
    if (prefs.getBool('season_seen:$month') == true) return null;
  } catch (_) {} // tests without local storage
  return month;
}

Future<void> openSeason(BuildContext context, GameState s, String month) {
  final cards = seasonStory(s, month);
  if (cards.isEmpty) return Future.value();
  return Navigator.push(context, MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => StoryViewer(cards: cards)));
}

/// The level-up moment (the level check's screen, level_up.dart), with a share picture.
Widget gameUpMoment(BuildContext context, GameState s, bool rankUp, List<String> newBadges) => LevelUpMoment(
      goalName: '${rankName(s.rank)} rank',
      level: s.level,
      kicker: rankUp ? 'RANK UP' : 'LEVEL UP', // the kicker already says it is a new rank
      emblem: rankUp ? RankReveal(rank: s.rank, size: 140) : null,
      burstAt: rankUp ? const Duration(milliseconds: 2100) : const Duration(milliseconds: 520), // as the badge's bubble lands
      footer: RankLadder(rank: s.rank),
      practiceLabel: 'WHAT IS NEW', // a game level-up lists news, not training, with or without a new rank
      practice: [
        if (rankUp) 'You reached ${rankName(s.rank)}. Next rank at level ${rankFromLevel.firstWhere((l) => l > s.level, orElse: () => s.level)}.',
        for (final b in newBadges) 'Badge: ${badges[b]!.$1}',
        '${_n(s.total)} EXP in all, ${s.streak}-day streak',
      ],
      onShare: () => showShareSheet(
        context,
        ShareCard(
          kicker: rankUp ? 'RANK UP' : 'LEVEL UP',
          big: 'Level ${s.level}',
          line: '${rankName(s.rank)} rank',
          facts: [('${s.streak}', 'DAY STREAK'), ('${s.badgeCodes.length}', 'BADGES'), (_n(s.total), 'EXP')],
        ),
        fileName: 'level-${s.level}.png',
        text: 'Level ${s.level}, ${rankName(s.rank)} rank.',
      ),
    );

// ---------------------------------------------------------------- the game screen

class GameScreen extends StatefulWidget {
  const GameScreen({super.key, required this.initial, this.hero = 'today'});
  final GameState initial;
  final String hero; // the card's tag prefix, so its badge flies into this header

  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> {
  late GameState _s = widget.initial;

  Future<void> _refresh() async {
    final s = await syncGame();
    if (s != null && mounted) setState(() => _s = s);
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final s = _s;
    final ch = s.challenge;
    final chTarget = ((ch['target'] as num?) ?? 1).toInt().clamp(1, 1000);
    final chProgress = ((ch['progress'] as num?) ?? 0).toInt();
    final seasonExp = ((s.season['exp'] as num?) ?? 0).toInt();
    final seasonRank = s.season['rank'] as String? ?? 'iron';
    final nextSeason = seasonFrom.entries.where((e) => e.value > seasonExp).firstOrNull;
    Widget label(String text) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(text, style: monoLabel(context)));
    return Scaffold(
      appBar: AppBar(title: Text('LEVEL AND RANK', style: monoLabel(context))),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 760),
            child: ListView(padding: const EdgeInsets.fromLTRB(20, 8, 20, 32), children: staggered([
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Hero(tag: 'game-rank-${widget.hero}', child: RankBadge(rank: s.rank, size: 64)),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Level ${s.level}', style: t.headlineMedium),
                      Text('${rankName(s.rank)} rank  ·  ${_n(s.total)} EXP', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
                    ]),
                  ),
                ]),
                const SizedBox(height: 16),
                ExpBar(into: s.into, need: s.need, level: s.level),
                const SizedBox(height: 8),
                Text('${_n(s.into)} of ${_n(s.need)} EXP to level ${s.level + 1}', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                const SizedBox(height: 16),
                Align(alignment: Alignment.centerLeft, child: RankLadder(rank: s.rank)),
              ])),
              const SizedBox(height: 16),
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('DAILY STREAK'),
                Row(children: [
                  _Streak(days: s.streak, lit: s.doneToday, freezes: s.freezes),
                  const SizedBox(width: 8),
                  Expanded(child: Text(s.doneToday ? 'Today counts.' : 'Do one quest today to keep it.', style: t.bodyMedium)),
                ]),
                const SizedBox(height: 8),
                Text(
                    'Best ${s.bestStreak} days  ·  ${s.freezes} ${s.freezes == 1 ? 'freeze' : 'freezes'} held  ·  bonus +${s.bonusPct}%',
                    style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                const SizedBox(height: 4),
                Text('Every 7 days in a row adds 10% to the day\'s EXP, up to 50%, and earns a freeze (2 at most) that covers one missed day.',
                    style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ])),
              const SizedBox(height: 16),
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('TODAY\'S QUESTS  ·  +${s.todayExp} EXP'),
                _QuestList(earned: s.earned),
                const SizedBox(height: 8),
                Text('EXP is counted from what you log, once a day each. Eating under your target earns nothing.',
                    style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ])),
              const SizedBox(height: 16),
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('WEEKLY CHALLENGE  ·  +100 EXP'),
                Text(challengeText[ch['kind']] ?? 'This week\'s challenge', style: t.titleSmall),
                const SizedBox(height: 12),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(value: chProgress / chTarget, minHeight: 8, color: progressColor(context), backgroundColor: c.surfaceContainerHighest),
                ),
                const SizedBox(height: 8),
                Text(ch['done'] == true ? 'Done. A new challenge starts on Monday.' : '$chProgress of $chTarget  ·  ends Sunday',
                    style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ])),
              const SizedBox(height: 16),
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('SEASON  ·  ${monthName(s.season['month'] as String? ?? '').toUpperCase()}'),
                Row(children: [
                  RankBadge(rank: seasonRank, size: 32),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text('${rankName(seasonRank)}  ·  ${_n(seasonExp)} EXP this month', style: t.titleSmall),
                  ),
                ]),
                const SizedBox(height: 8),
                Text(nextSeason == null ? 'Top of the season ladder.' : '${_n(nextSeason.value - seasonExp)} EXP to ${rankName(nextSeason.key)}. The season starts again on the 1st; your level never resets.',
                    style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                if (s.trophies.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  for (final tr in s.trophies)
                    InkWell(
                      borderRadius: BorderRadius.circular(10),
                      onTap: () => openSeason(context, s, tr['month'] as String),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(children: [
                          Icon(LvIcons.trophy, size: 18, color: c.onSurfaceVariant),
                          const SizedBox(width: 12),
                          Expanded(child: Text(monthName(tr['month'] as String), style: t.bodyMedium)),
                          Text('${rankName(tr['rank'] as String)}  ·  ${_n((tr['exp'] as num).toInt())}', style: monoLabel(context)),
                          const SizedBox(width: 8),
                          Icon(LvIcons.play, size: 14, color: c.onSurfaceVariant),
                        ]),
                      ),
                    ),
                ],
              ])),
              const SizedBox(height: 16),
              _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('BADGES  ·  ${s.badgeCodes.length} OF ${badges.length}'),
                for (final e in badges.entries)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 5),
                    child: Row(children: [
                      // Earned: an orange medal tile. Still to earn: the same medal, quiet.
                      Opacity(
                        opacity: s.badgeCodes.contains(e.key) ? 1 : 0.45,
                        child: IconTile(LvIcons.medal, area: s.badgeCodes.contains(e.key) ? Area.reward : Area.neutral, size: 34),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(e.value.$1, style: t.bodyMedium?.copyWith(fontWeight: s.badgeCodes.contains(e.key) ? FontWeight.w600 : null)),
                          Text(e.value.$2, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                        ]),
                      ),
                      Text('+50', style: monoLabel(context)),
                    ]),
                  ),
              ])),
              const SizedBox(height: 16),
              FriendsBoard(board: s.board, onChanged: _refresh),
            ])),
          ),
        ),
      ),
    );
  }
}

/// Open quests first; finished ones fold into a "done" line that opens on a tap. Each check draws itself in turn.
class _QuestList extends StatefulWidget {
  const _QuestList({required this.earned});
  final List<GameJson> earned;

  @override
  State<_QuestList> createState() => _QuestListState();
}

class _QuestListState extends State<_QuestList> {
  bool _showDone = false;

  Widget _row(BuildContext context, Quest q, int n, int i) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final done = n >= q.most;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(children: [
        IconTile(questLook[q.id]!.$1, area: questLook[q.id]!.$2, size: 34),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(q.label, style: t.bodyMedium?.copyWith(color: done ? c.onSurfaceVariant : null)),
            Text(q.most > 1 ? '$n of ${q.most}  ·  +${q.exp} EXP each' : '+${q.exp} EXP', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ]),
        ),
        const SizedBox(width: 8),
        DrawnCheck(done: n > 0, size: 20, delay: Duration(milliseconds: 200 + 90 * i)),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final counted = [for (final q in quests) (q, questCount(q, widget.earned))];
    final open = [for (final x in counted) if (x.$2 < x.$1.most) x];
    final done = [for (final x in counted) if (x.$2 >= x.$1.most) x];
    var i = 0;
    return AnimatedSize(
      duration: motion(context, Motion.medium),
      curve: spring,
      alignment: Alignment.topCenter,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final (q, n) in open) _row(context, q, n, i++),
        if (open.isEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Text('Every quest done today.', style: t.titleSmall)),
        if (done.isNotEmpty) ...[
          TextButton.icon(
            style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 40)),
            onPressed: () => setState(() => _showDone = !_showDone),
            icon: AnimatedRotation(turns: _showDone ? 0.25 : 0, duration: motion(context, Motion.short), child: const Icon(LvIcons.caretRight, size: 16)),
            label: Text('${done.length} done', style: t.labelLarge),
          ),
          if (_showDone)
            for (final (q, n) in done) _row(context, q, n, i++),
        ],
      ]),
    );
  }
}

// ---------------------------------------------------------------- friends board

/// Opt-in: off until the person joins with a name of their choosing. Friends add each other by an 8-character code.
class FriendsBoard extends StatefulWidget {
  const FriendsBoard({super.key, required this.board, required this.onChanged});
  final GameJson? board; // {on, name, code} or null when never joined
  final Future<void> Function() onChanged;

  @override
  State<FriendsBoard> createState() => _FriendsBoardState();
}

class _FriendsBoardState extends State<FriendsBoard> {
  final _name = TextEditingController();
  final _code = TextEditingController();
  List<GameJson>? _rows;
  String? _note;
  bool _busy = false;

  bool get _on => widget.board?['on'] == true;

  @override
  void initState() {
    super.initState();
    _name.text = widget.board?['name'] as String? ?? '';
    if (_on) _list();
  }

  @override
  void didUpdateWidget(FriendsBoard old) {
    super.didUpdateWidget(old);
    if (_on && old.board?['on'] != true) _list();
  }

  @override
  void dispose() {
    _name.dispose();
    _code.dispose();
    super.dispose();
  }

  Future<void> _list() async {
    try {
      final r = await supabase.rpc('board_list', params: {'p_tz_offset_min': tzOffsetMinutes});
      if (mounted) setState(() => _rows = [for (final e in r as List) (e as Map).cast<String, dynamic>()]);
    } catch (_) {
      if (mounted) setState(() => _note = 'Could not load the board. Check your connection.');
    }
  }

  Future<void> _do(Future<void> Function() f) async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _note = null;
    });
    try {
      await f();
    } catch (_) {
      if (mounted) setState(() => _note = 'That did not work. Check your connection and try again.');
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _join() => _do(() async {
        final name = _name.text.trim();
        if (name.length < 2 || name.length > 24) {
          setState(() => _note = 'Pick a name of 2 to 24 characters.');
          return;
        }
        await supabase.rpc('board_join', params: {'p_name': name});
        await widget.onChanged();
      });

  Future<void> _add() => _do(() async {
        final r = await supabase.rpc('board_add', params: {'p_code': _code.text.trim()}) as String;
        setState(() => _note = switch (r) {
              'added' => 'Friend added.',
              'already' => 'You are already friends.',
              'self' => 'That is your own code.',
              'limit' => 'Too many tries today. Try again tomorrow.',
              'full' => 'A board holds 50 friends at most.',
              _ => 'No one on the board has that code.',
            });
        if (r == 'added') {
          _code.clear();
          await _list();
          bumpGame();
        }
      });

  Future<void> _remove(GameJson row) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(
        title: Text('Remove ${row['name']}?'),
        content: const Text('You will no longer see each other on the board. You can add them again with their code.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Remove')),
        ],
      ),
    );
    if (ok == true) {
      await _do(() async {
        await supabase.rpc('board_remove', params: {'p_code': row['code']});
        await _list();
      });
    }
  }

  Future<void> _leave() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(
        title: const Text('Leave the board?'),
        content: const Text('Your friends list is cleared and nobody sees your level any more. Your own EXP and badges stay.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(d, true), style: TextButton.styleFrom(foregroundColor: Theme.of(context).colorScheme.error), child: const Text('Leave')),
        ],
      ),
    );
    if (ok == true) {
      await _do(() async {
        await supabase.rpc('board_leave');
        _rows = null;
        await widget.onChanged();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final code = widget.board?['code'] as String?;
    return _tile(context, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('FRIENDS BOARD', style: monoLabel(context)),
      const SizedBox(height: 12),
      if (!_on) ...[
        Text('Compare levels and this month\'s EXP with friends. Off unless you join. Friends see only the name you pick here, your level, rank, month EXP and streak.',
            style: t.bodyMedium),
        const SizedBox(height: 12),
        TextField(controller: _name, maxLength: 24, decoration: const InputDecoration(labelText: 'Name on the board')),
        const SizedBox(height: 8),
        FilledButton(onPressed: _busy ? null : _join, child: const Text('Join the board')),
      ] else ...[
        Row(children: [
          Expanded(child: Text('Your code  $code', style: monoNumber(context, size: 18))),
          IconButton(
            tooltip: 'Copy code',
            icon: const Icon(LvIcons.copy, size: 20),
            onPressed: () {
              Clipboard.setData(ClipboardData(text: code ?? ''));
              ScaffoldMessenger.maybeOf(context)?.showSnackBar(const SnackBar(content: Text('Code copied')));
            },
          ),
          IconButton(
            tooltip: 'Share code',
            icon: const Icon(LvIcons.shareNetwork, size: 20),
            onPressed: () => SharePlus.instance.share(ShareParams(text: 'Add me on the friends board: $code')),
          ),
        ]),
        const SizedBox(height: 8),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: TextField(
              controller: _code,
              textCapitalization: TextCapitalization.characters,
              maxLength: 8,
              decoration: const InputDecoration(labelText: 'Friend\'s code', counterText: ''),
            ),
          ),
          const SizedBox(width: 12),
          Padding(padding: const EdgeInsets.only(top: 4), child: OutlinedButton(onPressed: _busy ? null : _add, child: const Text('Add'))),
        ]),
        const SizedBox(height: 12),
        if (_rows == null)
          const LinearProgressIndicator(minHeight: 2)
        else ...[
          if (_rows!.length == 1) Text('Share your code to add your first friend.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          for (final (i, r) in _rows!.indexed)
            Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(children: [
                  SizedBox(width: 24, child: Text('${i + 1}', style: monoLabel(context))),
                  RankBadge(rank: r['rank'] as String? ?? 'iron', size: 22),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(r['me'] == true ? '${r['name']} (you)' : r['name'] as String,
                        style: t.bodyMedium?.copyWith(fontWeight: r['me'] == true ? FontWeight.w700 : null)),
                  ),
                  Text('Lv ${r['level']}  ·  ${_n((r['season_exp'] as num).toInt())}', style: monoLabel(context)),
                  const SizedBox(width: 8),
                  Icon(LvIcons.flame, size: 16, color: c.onSurfaceVariant),
                  Text('${r['streak']}', style: monoLabel(context)),
                  if (r['me'] != true)
                    IconButton(tooltip: 'Remove ${r['name']}', visualDensity: VisualDensity.compact, icon: const Icon(LvIcons.x, size: 16), onPressed: () => _remove(r)),
                ]),
            ),
          const SizedBox(height: 4),
          Text('Ranked by this month\'s EXP.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
        const SizedBox(height: 8),
        Align(alignment: Alignment.centerLeft, child: TextButton(style: flushTextButton, onPressed: _busy ? null : _leave, child: const Text('Leave the board'))),
      ],
      if (_note != null) ...[const SizedBox(height: 8), Text(_note!, style: t.bodySmall?.copyWith(color: c.tertiary))],
    ]));
  }
}
