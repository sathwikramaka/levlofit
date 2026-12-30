// Progress: the weekly report, stats, weight, measurements, photos and the 12-week chart. Split out of dashboard_menu.dart
// on 2026-12-03: the code is moved, not changed. A part of dashboard.dart so it shares the plan helpers, tiles and sheets.
part of 'dashboard.dart';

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
/// Cut 0.5 to 1 % a week (ISSN, Aragon 2017); lean gain 0.25 to 0.5 % a week (Iraki 2019); otherwise steady. A weight
/// gain aims in kg, so its range in % is the plan's own ([band], timeline.weightChange.percentPerWeek).
@visibleForTesting
({String title, String detail}) verdict(String? weightGoal, double? pct, {List<dynamic>? band}) {
  if (pct == null) return (title: 'Not enough data yet', detail: 'Weigh in at least 3 times over 2 weeks and the trend appears here.');
  final rate = '${pct >= 0 ? '+' : ''}${pct.toStringAsFixed(2)} % of body weight a week';
  final (lo, hi) = band != null && band.length == 2 && band.every((x) => x is num) ? ((band[0] as num).toDouble(), (band[1] as num).toDouble()) : (0.3, 1.1);
  return switch (weightGoal) {
    'cut' || 'lose' => pct > -0.5
        ? (title: 'Slower than planned', detail: '$rate. A cut aims for 0.5 to 1 %. Check portions and daily steps before eating less.')
        : pct < -1.0
            ? (title: 'Faster than planned', detail: '$rate. Faster than 1 % risks muscle. Consider eating a little more.')
            : (title: 'On track', detail: '$rate, inside the 0.5 to 1 % range for a cut.'),
    'bulk' || 'gain' when pct < -0.25 => (title: 'Going down', detail: '$rate, while your plan adds food. If you eat to the plan and still lose weight, see a doctor.'),
    'gain' => pct < lo
        ? (title: 'Slower than planned', detail: '$rate. Your plan aims for $lo to $hi %. Add a snack before you make your plates bigger.')
        : pct > hi
            ? (title: 'Faster than planned', detail: '$rate. Your plan aims for $lo to $hi %. Faster adds mostly fat.')
            : (title: 'On track', detail: '$rate, inside the $lo to $hi % your plan aims for.'),
    'bulk' => pct < 0.25
        ? (title: 'Slower than planned', detail: '$rate. A lean gain aims for 0.25 to 0.5 %.')
        : pct > 0.5
            ? (title: 'Faster than planned', detail: '$rate. Above 0.5 % adds mostly fat for most people.')
            : (title: 'On track', detail: '$rate, inside the 0.25 to 0.5 % range for a lean gain.'),
    _ => pct.abs() <= 0.25
        ? (title: 'Holding steady', detail: '$rate. Steady weight is the aim; watch strength and the tape.')
        : (title: pct > 0 ? 'Drifting up' : 'Drifting down', detail: '$rate. More than expected while holding weight.'),
  };
}

/// The coach's answer to a weigh-in: what the scale says over weeks, never a word about one morning's number. [plain]: a doctor's
/// hold, a pregnancy or recent pain, where the trend is not judged.
@visibleForTesting
String weighInReply(String? weightGoal, List<({DateTime day, double kg})> points, {List<dynamic>? band, bool plain = false}) {
  if (plain || !const {'cut', 'lose', 'bulk', 'gain'}.contains(weightGoal)) return 'Saved.';
  final sorted = [...points]..sort((a, b) => a.day.compareTo(b.day)), pct = weeklyTrendPct(sorted);
  if (pct == null) {
    return sorted.length < 2
        ? 'Saved. One reading says little. Weigh in on 2 or 3 mornings a week, and in two weeks I can read the trend.'
        : 'Saved, ${sorted.length} so far. After two weeks of them I can read the trend, so do not judge today\'s number.';
  }
  final v = verdict(weightGoal, pct, band: band);
  return switch (v.title) {
    'On track' => 'Saved. Your trend is on track, so change nothing.',
    'Going down' => 'Saved. Your trend is going down while your plan adds food. If you eat to the plan and still lose weight, see a doctor.',
    _ => 'Saved. Your trend is ${v.title.toLowerCase()}. One morning changes nothing; we look at it together in your weekly review.',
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

/// Set by "Add photos" on the coach's card: Progress opens once with its photos in view.
bool _openPhotos = false;

/// Set by "Weigh in this morning" on Today: Progress opens once with the weight sheet up.
bool _openWeighIn = false;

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
  _Json? _coach; // the coach's last weekly or monthly reply
  List<_Photo> _photos = [];
  String? _error;
  bool _uploading = false;
  final _photosOpen = _openPhotos;

  String get _uid => supabase.auth.currentUser!.id;

  @override
  void initState() {
    super.initState();
    _openPhotos = false;
    final weigh = _openWeighIn;
    _openWeighIn = false;
    _fetch().then((_) {
      if (weigh && mounted) _logBody(tape: false);
    });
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
      final coachRead = supabase.from('coach_checkins').select('answers, answered_at').inFilter('kind', ['weekly_review', 'monthly_review'])
          .not('answered_at', 'is', null).order('answered_at', ascending: false).limit(1).maybeSingle().then<_Json?>((r) => r, onError: (_) => null);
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
      final coach = await coachRead;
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
        _coach = coach;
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
    final points = [
      for (final b in _body)
        if (b['weight_kg'] != null) (day: DateTime.parse(b['measured_on'] as String), kg: (b['weight_kg'] as num).toDouble()),
    ];
    final to = proposedPlanWeight(planKg, points), plan = widget.data.plan;
    if (to == null && mounted) {
      final text = weighInReply(plan['weightGoal'] as String?, [for (final p in points) if (DateTime.now().difference(p.day).inDays <= 42) p],
          band: ((plan['timeline'] as Map?)?['weightChange'] as Map?)?['percentPerWeek'] as List?, plain: _keepLight(widget.data));
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text), duration: const Duration(seconds: 6)));
    }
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
    final fields = tape ? _measureFields : const [('weight_kg', 'Weight, kg'), ('body_fat_pct', 'Body fat %')];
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
                          decoration: InputDecoration(
                            labelText: label,
                            hintText: k == 'weight_kg' && lastWeight != null ? 'Last: $lastWeight' : null,
                            helperText: k == 'body_fat_pct' ? 'Only if you had it measured' : null,
                            helperMaxLines: 3,
                          ),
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
    final head = progressHead(liftProgress(_sets), logs.length);
    return _Page(
      title: head.title,
      bar: 'Progress',
      subtitle: head.line,
      children: [
        ..._progressBody(
        context,
        plan: widget.data.plan,
        profile: _pregnant(widget.data) ? const {} : widget.data.profile,
        logs: logs,
        body: _body,
        sets: _sets,
        food: _food,
        checkinDays: _checkinDays,
        coach: _coach,
        photos: _photos,
        photosOpen: _photosOpen,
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
Widget progressBodyForTest(Map<String, dynamic> plan, List<Map<String, dynamic>> logs, List<Map<String, dynamic>> body, {List<DateTime> photoDays = const [], List<Map<String, dynamic>> sets = const [], Map<String, dynamic> profile = const {}}) => Builder(
      builder: (context) => _Page(
        title: progressHead(liftProgress(sets), logs.length).title,
        bar: 'Progress',
        children: _progressBody(context, plan: plan, profile: profile, logs: logs, body: body, sets: sets, photos: [for (final (i, d) in photoDays.indexed) (id: '$i', path: '$i', day: d, url: null)], uploading: false, onLogWeight: () {}, onLogTape: () {}, onAddPhoto: () {}, onViewPhoto: (_) {}),
      ),
    );

/// What Progress says on top, from the best gain in the logged lifts; without one, what has been done so far.
@visibleForTesting
({String title, String line, LiftProgress? lift}) progressHead(List<LiftProgress> lifts, int sessions) {
  String kg(double v) => '${v.toStringAsFixed(v % 1 == 0 ? 0 : 1)}\u00a0kg'; // the unit never drops to the next line alone
  String since(DateTime d) => '${d.day} ${_monthNames[d.month - 1]}';
  if (lifts.firstOrNull case final l?) {
    final name = moveName({'id': l.id, 'name': l.id.replaceAll('_', ' ')});
    final a = l.first.kg ?? 0, b = l.latest.kg ?? 0;
    if (a > 0 && b > a) return (title: '$name: ${kg(b - a)} more', line: 'From ${kg(a)} to ${kg(b)} since ${since(l.from)}.', lift: l);
    final more = l.latest.reps - l.first.reps;
    if (b >= a && more > 0) return (title: '$name: $more more ${more == 1 ? 'rep' : 'reps'}', line: 'From ${l.first.reps} to ${l.latest.reps}${a > 0 ? ' at ${kg(a)}' : ''} since ${since(l.from)}.', lift: l);
  }
  return sessions == 0
      ? (title: 'Your first session starts this page', line: 'What gets stronger and easier shows here, from what you log.', lift: null)
      : (title: '${_count(sessions)} ${sessions == 1 ? 'session' : 'sessions'} done', line: lifts.isEmpty ? 'Log the same lift on two days and you see it grow here.' : 'Holding steady. A flat week is normal; look at the change over a month.', lift: null);
}

/// The best set of [id] on each day it was logged: the weight, or the reps where it has none.
List<({DateTime day, double value})> _liftDays(List<_Json> sets, LiftProgress l) {
  final byKg = (l.latest.kg ?? 0) > (l.first.kg ?? 0);
  final best = <DateTime, double>{};
  for (final r in sets.where((r) => r['exercise_id'] == l.id)) {
    final d = DateTime.parse(r['performed_on'] as String);
    final v = ((byKg ? r['kg'] : r['reps']) as num?)?.toDouble() ?? 0;
    if (v > (best[d] ?? 0)) best[d] = v;
  }
  return [for (final d in best.keys.toList()..sort()) (day: d, value: best[d]!)];
}

/// One lift over time: a single line that ends in the ball.
class _LiftLine extends StatelessWidget {
  const _LiftLine({required this.points, required this.unit});
  final List<({DateTime day, double value})> points;
  final String unit;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    String at(double v) => '${v.toStringAsFixed(v % 1 == 0 ? 0 : 1)} $unit';
    String on(DateTime d) => '${d.day} ${_months[d.month - 1]}';
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    return Semantics(
      label: 'From ${at(points.first.value)} on ${on(points.first.day)} to ${at(points.last.value)} on ${on(points.last.day)}',
      excludeSemantics: true,
      child: Column(children: [
        SizedBox(
          height: 120,
          width: double.infinity,
          child: _Grow(builder: (g) => CustomPaint(painter: _LiftPainter([for (final p in points) p.value], g, ink: c.onSurface, line: c.outline))),
        ),
        const SizedBox(height: 6),
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('${on(points.first.day)}, ${at(points.first.value)}', style: muted),
          Text('${on(points.last.day)}, ${at(points.last.value)}', style: muted?.copyWith(color: c.onSurface, fontWeight: FontWeight.w700)),
        ]),
      ]),
    );
  }
}

class _LiftPainter extends CustomPainter {
  _LiftPainter(this.values, this.grow, {required this.ink, required this.line});
  final List<double> values;
  final double grow; // 0 to 1, once: the line lifts from flat to its real shape
  final Color ink, line;

  @override
  void paint(Canvas canvas, Size s) {
    const r = 11.0;
    final lo = values.reduce(math.min), hi = values.reduce(math.max);
    Offset at(int i) => Offset(
          r + (s.width - 2 * r) * (values.length == 1 ? 1 : i / (values.length - 1)),
          s.height - r - 4 - (s.height - 2 * r - 8) * (hi == lo ? 0.5 : (values[i] - lo) / (hi - lo)) * grow,
        );
    canvas.drawLine(Offset(0, s.height - 1), Offset(s.width, s.height - 1), Paint()..color = line);
    final path = Path()..moveTo(at(0).dx, at(0).dy);
    for (var i = 1; i < values.length; i++) {
      path.lineTo(at(i).dx, at(i).dy);
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = ink
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..strokeJoin = StrokeJoin.round
        ..strokeCap = StrokeCap.round,
    );
    canvas.drawCircle(at(values.length - 1), r, Paint()..color = accent);
  }

  @override
  bool shouldRepaint(_LiftPainter o) => o.grow != grow || o.values != values || o.ink != ink;
}

/// The last eight weeks since joining, one column each, filled up to the week's sessions; green once the week is kept.
class _WeeksKept extends StatelessWidget {
  const _WeeksKept({required this.weeks, required this.perWeek});
  final List<int> weeks; // sessions per week, oldest first, this week last
  final int perWeek;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final keep = weekKeptAt(perWeek), kept = weeks.where((n) => n >= keep).length;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      LevelHeading('Weeks kept', fact: kept == 0 ? null : '$kept of ${weeks.length}'),
      Semantics(
        label: 'Sessions a week, oldest first: ${weeks.join(', ')}. $keep ${keep == 1 ? 'session keeps' : 'sessions keep'} a week.',
        excludeSemantics: true,
        child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          for (final n in weeks)
            Expanded(
              child: Padding(
                padding: const EdgeInsets.only(right: 5),
                child: Column(children: [
                  for (var k = perWeek; k >= 1; k--)
                    Container(
                      height: math.min(12, 60 / perWeek),
                      margin: const EdgeInsets.only(top: 3),
                      decoration: BoxDecoration(color: k <= n ? (n >= keep ? progressColor(context) : c.onSurfaceVariant) : c.surfaceContainerHighest, borderRadius: BorderRadius.circular(3)),
                    ),
                ]),
              ),
            ),
          // Fewer than eight weeks so far: the columns keep their size.
          for (var i = weeks.length; i < 8; i++) const Expanded(child: SizedBox()),
        ]),
      ),
      const SizedBox(height: 8),
      Text(
        perWeek == 1 ? 'One session keeps a week.' : '${_count(keep)} of $perWeek sessions ${keep == 1 ? 'keeps' : 'keep'} a week, so one missed session is fine.',
        style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant),
      ),
    ]);
  }
}

/// A part of the page that stays closed until someone wants it.
class _Closed extends StatelessWidget {
  const _Closed({required this.title, this.fact, this.open = false, required this.children});
  final String title;
  final String? fact; // what matters inside, readable without opening it
  final bool open;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final line = BorderSide(color: Theme.of(context).colorScheme.outline);
    return ExpansionTile(
      initiallyExpanded: open,
      tilePadding: EdgeInsets.zero,
      childrenPadding: const EdgeInsets.only(top: 6, bottom: 14),
      shape: children.last is _Tile ? const Border() : Border(bottom: line), // a part ends with its own line
      collapsedShape: Border(bottom: line),
      title: Text(title, style: Theme.of(context).textTheme.titleMedium),
      subtitle: fact == null ? null : Text(fact!, style: Theme.of(context).textTheme.bodySmall?.copyWith(fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant)),
      children: children,
    );
  }
}

/// The health note under a waist at or over the consensus limit for Asian Indians (owner 2026-12-30): 90 cm for men, 80 cm for women
/// (Misra and Shrivastava 2013, doi:10.3390/nu5072708). The coach's reviews.ts holds the same numbers. Null in a pregnancy or after a birth.
@visibleForTesting
String? waistNote(double cm, Map<String, dynamic> profile) {
  final man = profile['sex'] == 'male', limit = man ? 90 : 80;
  final flags = (profile['health_flags'] as List?) ?? const [];
  if (!const {'male', 'female'}.contains(profile['sex']) || cm < limit || flags.contains('pregnancy') || flags.contains('recent_birth')) return null;
  return 'For Indian ${man ? 'men' : 'women'}, a waist of $limit cm or more goes with a higher risk of diabetes and heart disease. It is a sign, not a diagnosis. '
      'If your blood pressure, sugar and cholesterol were not checked in the last year, ask a doctor for that. (Misra and Shrivastava, 2013)';
}

List<Widget> _progressBody(
  BuildContext context, {
  required _Json plan,
  required List<_Json> logs,
  required List<_Json> body,
  List<_Json> sets = const [],
  Map<DateTime, DayFood>? food = const {},
  Set<DateTime>? checkinDays = const {},
  _Json? coach,
  required List<_Photo> photos,
  bool photosOpen = false,
  _Json profile = const {},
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
  // Sessions in each of the last 8 weeks since joining, oldest first.
  final joined = joinedDay();
  final weeks = [
    for (var w = 7; w >= 0; w--)
      if (DateTime(monday.year, monday.month, monday.day - 7 * w) case final from when w == 0 || joined == null || !_monday(joined).isAfter(from))
        days.where((d) => !d.isBefore(from) && d.isBefore(DateTime(from.year, from.month, from.day + 7))).length,
  ];
  final head = progressHead(liftProgress(sets), logs.length);

  final weights = [
    for (final b in body)
      if (b['weight_kg'] != null) (day: DateTime.parse(b['measured_on'] as String), kg: (b['weight_kg'] as num).toDouble()),
  ];
  final trend = weeklyTrendPct([for (final w in weights) if (now.difference(w.day).inDays <= 42) w]);
  final v = verdict(plan['weightGoal'] as String?, trend, band: ((plan['timeline'] as Map?)?['weightChange'] as Map?)?['percentPerWeek'] as List?);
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

  // Sunday shows the week now ending (the Sunday recap opens here); other days, the last full week.
  final reported = now.weekday == DateTime.sunday ? monday : DateTime(monday.year, monday.month, monday.day - 7);
  final reportedDone = days.where((d) => !d.isBefore(reported) && d.isBefore(DateTime(reported.year, reported.month, reported.day + 7))).length;
  final report = weeklyReport(
    monday: reported,
    // The week someone joined in counts only the sessions that were still ahead, as on Today.
    plannedPerWeek: firstWeekTarget(perWeek, reportedDone, _schedule(plan).keys, reported, joined),
    coachAt: (coach?['answers'] as Map?)?['reply'] is String ? DateTime.tryParse('${coach?['answered_at']}')?.toLocal() : null,
    trained: days,
    food: food,
    checkinDays: checkinDays,
    weights: weights,
    kcalTarget: (plan['nutrition'] as _Json?)?['energyKcal'] as num?,
    proteinTarget: (plan['nutrition'] as _Json?)?['proteinG'] as num?,
    sets: sets,
  );

  return [
    if (head.lift case final l?) ...[
      _LiftLine(points: _liftDays(sets, l), unit: (l.latest.kg ?? 0) > (l.first.kg ?? 0) ? 'kg' : 'reps'),
      const SizedBox(height: 26),
    ],
    if (lifts.length > 1 || (head.lift == null && lifts.isNotEmpty)) ...[
      LevelHeading(head.lift == null ? 'Your lifts' : 'Also since you began'),
      for (final l in lifts.where((l) => l.id != head.lift?.id).take(5))
        Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
          child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 12, children: [
            Text(moveName({'id': l.id, 'name': l.id.replaceAll('_', ' ')}), style: t.bodyLarge),
            Text.rich(TextSpan(children: [
              if (setLabel(l.first) != setLabel(l.latest)) TextSpan(text: '${setLabel(l.first)} to ', style: TextStyle(color: c.onSurfaceVariant)),
              TextSpan(text: setLabel(l.latest), style: const TextStyle(fontWeight: FontWeight.w700)),
            ]), style: t.bodyLarge),
          ]),
        ),
      const SizedBox(height: 26),
    ],
    _WeeksKept(weeks: weeks, perWeek: perWeek),
    const SizedBox(height: 26),
    // The week with its story one tap away.
    if (!weekBeforeJoin(report.monday, joinedDay(), done: reportedDone)) WeeklyReportCard(
      report: report,
      story: _WeekStoryButton(report: report),
      // Only a week with training in it is offered for sharing.
      onShare: report.done == 0 ? null : () => showShareSheet(context, weekShareCard(report, streakWeeks: weekStreak(days, monday, perWeek).weeks),
          fileName: 'levlofit-week.png', text: 'My week on Levlofit'),
    ),
    if (((coach?['answers'] as Map?)?['reply'], coach?['answered_at']) case (final String reply, final String at)) ...[
      const SizedBox(height: 26),
      LevelHeading('From your coach', fact: '${DateTime.parse(at).toLocal().day} ${_monthNames[DateTime.parse(at).toLocal().month - 1]}'),
      Text(newTabNames(reply), style: t.bodyLarge),
      const SizedBox(height: 14),
    ],
    const SizedBox(height: 12),
    if (logs.isNotEmpty)
      _Closed(title: joined == null ? 'Your training days, last 12 months' : 'Your training days since you joined', children: [
        ActivityHeatmap(minutes: minutesByDay(logs), today: _day(now), since: joined),
      ]),
    // Weight waits until someone wants it: it moves with water and food. With a goal to lose or gain, the closed row says how it goes, in words, never the number (usability audit 2026-12-25).
    _Closed(title: 'Weight and measurements', fact: !const {'cut', 'bulk', 'gain'}.contains(plan['weightGoal'])
        ? null
        : weights.isEmpty ? 'No weigh-in yet. 2 or 3 mornings a week are enough.' : v.title, children: [
      _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Weight trend, last 6 weeks', style: t.titleSmall),
          const SizedBox(height: 8),
          Text(v.title, style: t.titleLarge),
          const SizedBox(height: 4),
          Text(v.detail, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        ]),
      ),
      const SizedBox(height: 12),
      _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _Label('Body weight', trailing: TextButton.icon(onPressed: onLogWeight, icon: const Icon(LvIcons.plus, size: 16), label: const Text('Log'))),
          if (weights.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Text('Weigh in on 2 or 3 mornings a week, before breakfast, and the trend appears here.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
            )
          else ...[
            Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              CountUp(weights.last.kg.toStringAsFixed(1), style: monoNumber(context, size: 34)),
              const SizedBox(width: 6),
              Padding(padding: const EdgeInsets.only(bottom: 5), child: Text('kg', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
              const SizedBox(width: 12),
              if (change != null) Expanded(child: Text('${change >= 0 ? '+' : ''}${change.toStringAsFixed(1)} kg since start', textAlign: TextAlign.right, style: monoLabel(context))),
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
          _Label('Measurements', trailing: TextButton.icon(onPressed: onLogTape, icon: const Icon(LvIcons.ruler, size: 16), label: const Text('Log'))),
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
          if (tape.where((m) => m.label == 'Waist').firstOrNull case final m?)
            if (waistNote(m.now, profile) case final note?)
              Padding(padding: const EdgeInsets.only(top: 10), child: Text(note, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant))),
        ]),
      ),
      const SizedBox(height: 12),
      Text('Trend targets: ISSN position stand on diets and body composition (Aragon et al., 2017); off-season gain rates (Iraki et al., 2019).', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
    ]),
    _Closed(title: 'Photos and body check', open: photosOpen, children: [
      _Tile(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _Label(
            'Photos',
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
                for (final (label, p) in [('First', photos.last), ('Latest', photos.first)]) ...[
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      AspectRatio(aspectRatio: 3 / 4, child: photo(p, radius: 14)),
                      const SizedBox(height: 4),
                      Text('$label, ${p.day.day} ${_months[p.day.month - 1]}', style: monoLabel(context).copyWith(fontSize: 10)),
                    ]),
                  ),
                  if (label == 'First') const SizedBox(width: 10),
                ],
              ]), const SizedBox(height: 12), grid])),
            ],
            if (photos.length == 1) grid,
          ],
        ]),
      ),
      const SizedBox(height: 12),
      const BodyCheckCard(),
    ]),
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
        Text('$w weeks apart', style: monoLabel(context).copyWith(color: c.tertiary)),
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
        Expanded(child: Text('$active ${active == 1 ? 'day' : 'days'}, ${total ~/ 60} hours', style: monoLabel(context))),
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
    final ctl = TextEditingController(text: _goal?.toStringAsFixed(1) ?? ''); // not disposed: the closing dialog still reads it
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
            segments: const [ButtonSegment(value: 30, label: SegmentLabel('1M')), ButtonSegment(value: 90, label: SegmentLabel('3M')), ButtonSegment(value: 365, label: SegmentLabel('1Y')), ButtonSegment(value: 0, label: SegmentLabel('All'))],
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
    openWeekStory.addListener(_asked); // the weekly message, tapped while this page is already open
    _asked();
  }

  @override
  void dispose() {
    openWeekStory.removeListener(_asked);
    super.dispose();
  }

  void _asked() {
    if (!openWeekStory.value) return;
    openWeekStory.value = false;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _open();
    });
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
