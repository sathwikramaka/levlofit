// Diet: the week's meal plan, the plate choices and Build my plate. Split out of dashboard_menu.dart on 2026-12-03:
// the code is moved, not changed. A part of dashboard.dart so it shares the plan helpers, tiles and sheets.
part of 'dashboard.dart';

class _DietScreen extends StatefulWidget {
  const _DietScreen({required this.data, required this.onChanged, required this.onAddWater, required this.onOpenWater, this.onOpenDiary, this.onOpenKitchen});
  final _Data data;
  final VoidCallback onAddWater, onOpenWater;
  final VoidCallback? onOpenDiary; // add anything that was not on the plan
  final VoidCallback? onOpenKitchen; // the settings with the kitchen and mess answers
  final VoidCallback onChanged; // Build my plate saved new choices and rebuilt the plan

  @override
  State<_DietScreen> createState() => _DietScreenState();
}

/// For a plan whose protein target comes from the older rule and is out of reach for their food: one tap builds it again from
/// the same answers. Without it every day would say that it misses the target.
class OldTargetCard extends StatefulWidget {
  const OldTargetCard({
    super.key,
    required this.onUpdate,
    this.why = 'Your protein target comes from an older rule and asks for more than your food can bring. Update your plan and your meals can reach it. Your answers stay as they are.',
  });
  final String why;
  final Future<void> Function() onUpdate;

  @override
  State<OldTargetCard> createState() => _OldTargetCardState();
}

class _OldTargetCardState extends State<OldTargetCard> {
  bool _busy = false, _failed = false;

  Future<void> _update() async {
    setState(() {
      _busy = true;
      _failed = false;
    });
    try {
      await widget.onUpdate();
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.why, style: Theme.of(context).textTheme.bodyMedium),
          const SizedBox(height: 10),
          OutlinedButton(onPressed: _busy ? null : _update, child: Text(_busy ? 'Updating' : 'Update my plan')),
          if (_failed) ...[
            const SizedBox(height: 6),
            Text('Could not update your plan. Check your connection and try again.', style: Theme.of(context).textTheme.bodySmall),
          ],
        ]),
      );
}

/// Weeks of meal plans already built, shared by every visit to the Diet tab. Keyed by every input that changes
/// the result (diet_plan.dart weekKey), so a rebuild or a day switch never repeats the search.
final _weekCache = WeekCache();

/// The week's meals by name, for the coach messages: written here when Diet has built them, read by [_nudgeMeals].
String get _nudgeMealsKey => 'nudge_meals:${supabase.auth.currentUser?.id}';
final _nudgeMealsChanged = ValueNotifier(0);

/// Weekday -> meal -> foods as Diet last showed them, or nothing when they belong to another plan.
Map<int, Map<String, String>> _nudgeMeals(_Json plan) {
  try {
    final j = jsonDecode(prefs.getString(_nudgeMealsKey) ?? '{}') as _Json;
    if (j['plan'] != jsonEncode(plan['nutrition'])) return const {};
    return {for (final e in (j['meals'] as _Json).entries) int.parse(e.key): (e.value as Map).cast<String, String>()};
  } catch (_) {
    return const {};
  }
}

class _DietScreenState extends State<_DietScreen> {
  Map<String, Food>? _foods;
  int _day = DateTime.now().weekday - 1;
  int _tier = 2;
  String? _region; // cuisine_region: staples preferred in the rotation (diet_plan.dart regionStaples)
  _Json _choices = const {}; // dietary_profiles: diet_type, budget_tier, cuisine_region, diet_pace
  String? _error;
  String? _buildingKey; // the week being built in the background, so it is started only once
  String? _failedKey; // a week that could not be built; not retried on every rebuild
  double? _eaten; // protein in today's diary; null until it is read
  Map<String, Map<String, MealEdit>> _edits = const {}; // day -> meal -> what the person cooked instead (this phone only)
  final _fitted = <String, Rebalanced>{}; // a changed day is worked out once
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
    try {
      _edits = mealEditsFrom(jsonDecode(prefs.getString(_editsKey) ?? '{}') as _Json, isoDay(DateTime.now()));
    } catch (_) {} // an unreadable copy: the planned meals show
    _fetch();
    _readEaten();
  }

  /// A bonus line on top: without it the page shows the planned meals.
  Future<void> _readEaten() async {
    try {
      final entries = await supabaseDiary.load(DateTime.now());
      final sum = diaryTotals(entries, await supabaseDiary.foods({for (final e in entries) e.foodCode})).protein;
      if (mounted) setState(() => _eaten = sum);
    } catch (_) {}
  }

  @override
  void didUpdateWidget(_DietScreen old) {
    super.didUpdateWidget(old);
    if (old.data != widget.data) _fetch(); // a rebuilt plan may come with new budget or region
  }

  Future<void> _openBuilder() async {
    HapticFeedback.selectionClick();
    final changed = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => _BuildMyPlate(data: widget.data, choices: _choices, onSaved: widget.onChanged)));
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

  /// The foods and choices from the server. Until they come, or when they cannot, the saved copy shows (offline_cache.dart).
  Future<void> _fetch() async {
    final uid = supabase.auth.currentUser!.id;
    var fresh = false;
    Future<bool> showSaved() async {
      if (_foods != null) return true;
      final copy = await readOfflineRows(uid, key: offlineDiet);
      if (copy != null && !fresh && _foods == null) _show(copy.rows['foods'] as List, (copy.rows['diet'] as Map?)?.cast<String, dynamic>());
      return copy != null;
    }

    final slow = Timer(savedCopyAfter, showSaved);
    try {
      final [rows as List, diet as _Json?] = await Future.wait<dynamic>([
        supabase.from('foods').select('code, name, tags, kcal, protein_g, carb_g, fat_g, fiber_g, ${microKeys.join(', ')}').inFilter('code', plannerCodes),
        supabase.from('dietary_profiles').select('diet_type, diet_pace, budget_tier, budget_min_inr, budget_max_inr, cuisine_region, restrictions, other_restrictions, supplements, other_supplements, protein_powder, health_conditions, whey_scoops, kitchen, cook_time, kitchen_equipment, kitchen_other, mess_meals').eq('user_id', supabase.auth.currentUser!.id).maybeSingle(),
      ]);
      fresh = true;
      unawaited(saveOfflineRows(uid, {'foods': rows, 'diet': diet}, key: offlineDiet));
      _show(rows, diet, fromServer: true);
    } catch (_) {
      if (!await showSaved() && mounted) setState(() => _error = 'Could not load your meal plan. Check your connection.');
    } finally {
      slow.cancel();
    }
  }

  void _show(List rows, _Json? diet, {bool fromServer = false}) {
      final tier = diet?['budget_tier'] as String?;
      final hi = diet?['budget_max_inr'] as int?;
      if (!mounted) return;
      final plate = plateChoices(diet ?? const {}, localConditions: prefs.getStringList(_conditionsKey), localScoops: prefs.getInt(_scoopsKey));
      if (fromServer && plate.fromPhone && diet != null) unawaited(_movePlateToAccount(plate));
      setState(() {
        _foods = plannerFoods(rows.cast<Map<String, dynamic>>());
        _rowCodes = plannerRowCodes(rows.cast<Map<String, dynamic>>());
        _tier = budgetTier(tier, hi);
        _region = diet?['cuisine_region'] as String?;
        _choices = {...?diet, 'health_conditions': plate.conditions, 'whey_scoops': plate.scoops};
      });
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
      return LevelPage(tone: LevelTone.food, off: 1, leading: _back(context, LevelTone.food.ink), kicker: 'Food', title: _error == null ? 'Getting your meals ready' : 'Your meals did not load', children: [
        if (_error != null) ErrorLine(_error!) else const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: LevloMark(size: 48, animate: true))),
      ]);
    }
    if (foods.isEmpty) {
      // No food source is licensed for this build yet (food_sources): no meal plan rather than one built from nothing.
      return LevelPage(tone: LevelTone.food, off: 0, leading: _back(context, LevelTone.food.ink), kicker: 'Food', title: '${kcal.round()} kcal and ${protein.round()} g protein a day', children: [
        Text(foodDataPendingText, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
      ]);
    }
    final supps = ((food['supplements'] as List?) ?? const []).cast<_Json>();
    final excluded = {...(food['excludedFoodTags'] as List).cast<String>()};
    final conditions = foodConditionsOf(_choices, widget.data.profile);
    // No meals for kidney disease: the planner builds up to a protein target, and measured over whole weeks its days ran up
    // to 60% above a kidney limit (2026-12-25). Protein, salt, potassium and phosphate are a renal dietitian's to set.
    if (conditions.contains('kidney')) {
      coachMealSheet = coachFoodNote = null;
      return LevelPage(
        tone: LevelTone.food,
        off: 0,
        leading: _back(context, LevelTone.food.ink),
        kicker: 'Food',
        title: kidneyFoodTitle,
        actions: [if (widget.onOpenDiary case final open?) LevelButton('Add what you ate', tone: LevelTone.food, onPressed: open)],
        children: [
          Text(kidneyFoodText, style: t.bodyMedium),
          const SizedBox(height: 14),
          _LinkRow(title: 'Not right?', detail: 'Change your food and health answers.', onTap: _openBuilder),
        ],
      );
    }
    final custom = [
      ...((food['customExclusions'] as List?) ?? const []).cast<String>(),
      // The American Diabetes Association puts refined grains such as white bread and sugary cereal among the foods to limit,
      // so breakfasts of corn flakes, semolina and vermicelli stay out. Anything more is a dietitian's call.
      if (conditions.contains('diabetes')) ...['corn flakes', 'upma', 'vermicelli'],
    ];
    // Protein powder: the food is planned around the shakes (Build my plate, or chosen at sign-up).
    final chosenSupps = ((_choices['supplements'] as List?) ?? const []).cast<String>();
    final scoops = effectiveScoops(saved: _choices['whey_scoops'] as int? ?? 0, supplements: chosenSupps, conditions: conditions);
    // Kitchen and mess: meals made at home use only what the equipment and time allow; mess meals are not limited.
    final have = equipmentOf(_choices['kitchen'] as String?, _choices['kitchen_equipment'] as List?, _choices['kitchen_other'] as String?, _choices['mess_meals'] as List?);
    final messMeals = ((_choices['mess_meals'] as List?) ?? const []).cast<String>();
    final cookTime = _choices['cook_time'] as String?;
    final powderAdvised = supps.any((x) => x['name'] == 'Protein powder');
    final request = WeekRequest(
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
      powder: _choices['protein_powder'] as String?,
      sex: widget.data.profile['sex'] as String?,
      trainingDays: {for (final d in weekPlan(widget.data.plan).days.keys) d - 1},
      trainingTime: (widget.data.plan['schedule'] as _Json?)?['trainingTime'] as String?,
      eatMore: ((food['eatMore'] as List?) ?? const []).cast<String>(),
      topUpScoop: powderAdvised && scoops == 0 && _tier >= 2 && !conditions.contains('kidney') && !conditions.contains('pregnancy'),
    );
    final key = weekKey(request);
    final week = _weekCache.get(key);
    if (week == null) {
      _buildWeek(key, request);
      return LevelPage(tone: LevelTone.food, off: 1, leading: _back(context, LevelTone.food.ink), kicker: 'Food', title: _failedKey == key ? 'Your meals did not load' : 'Getting your meals ready', children: [
        if (_failedKey == key)
          const ErrorLine('Could not build your meal plan. Open Food again to try once more.')
        else
          const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: LevloMark(size: 48, animate: true))),
      ]);
    }
    final days = [for (final d in week) addShake(d, scoops, kcal: kcal, protein: protein, plant: excluded.contains('dairy'), powder: _choices['protein_powder'] as String?)];
    List<PlanMeal> mealsOf(int d) => _mealsOf(days, d, key, request, scoops, kcal: kcal, protein: protein).meals;
    _keepForNudges(mealsOf, messMeals);
    final plan = days[_day];
    final swaps = _swapsFor(key, _day);
    final edits = _edits[_dateOf(_day)] ?? const <String, MealEdit>{};
    // A swapped meal is the same meal from another day of this week: same templates, diet, budget and kitchen rules, its
    // portions fitted to this day. A meal the person changed stays as they set it, and the others make up for it.
    final fit = _mealsOf(days, _day, key, request, scoops, kcal: kcal, protein: protein);
    final meals = fit.meals;
    final changed = swaps.isNotEmpty || edits.isNotEmpty;
    double sum(double Function(PlanItem) f) => meals.expand((m) => m.items).fold(0.0, (s, i) => s + f(i));
    final DayPlan shown = (meals: meals, kcal: sum((i) => i.kcal), protein: sum((i) => i.protein), carb: sum((i) => i.carb), fat: sum((i) => i.fat), fiber: sum((i) => i.fiber), check: plan.check);
    final within = !changed ? plan.check.feasible : dayOnTarget(eatenKcal: shown.kcal, eatenProtein: shown.protein, kcal: kcal, protein: protein);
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
    final trainingStart = trainingHour[(widget.data.plan['schedule'] as _Json?)?['trainingTime']] ?? trainingHour['evening']!;
    bool tooLate(Supp? s) => training != null && caffeineTooLate(s, trainingStart);
    final suppMeal = {
      for (final r in suppRef)
        if (r.ref case final s? when !tooLate(s)) r.line.name: mealFor(s.timing, fats, pre: training?.pre, post: training?.post, snacks: snacks),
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
      if (!within && !changed) ...[...plan.check.issues, ...plan.check.options],
      if (!within && changed)
        'With your changes this day comes to ${shown.kcal.round()} kcal and ${shown.protein.round()} g protein. That is fine for one day: eat the other meals as they stand, skip nothing, and go on as planned tomorrow.',
      ...plan.check.guidance,
      if (within && short > protein * 0.05)
        'Food in this plan gives ${shown.protein.round()} g of your ${protein.round()} g protein. '
            '${supps.any((x) => (x['name'] as String).toLowerCase().contains('protein')) ? 'The protein powder in your plan can cover the last ${short.round()} g.' : 'A slightly bigger portion of the protein foods would add about ${short.round()} g, but it may take the day over your calorie target.'}',
      if (training != null) training.note,
      if (dayOilGrams(shown) > 0) dayOilLabel(shown),
      ?kitchenNote(have, cookTime, messMeals),
    ];
    // Someone with a pregnancy or a doctor's hold gets the meals without a protein range or nutrient needs: theirs differ.
    final plain = widget.data.plan['medicalHold'] == true || widget.data.plan['foodHold'] == true ||
        conditions.contains('kidney') || conditions.contains('pregnancy') || ((widget.data.profile['health_flags'] as List?) ?? const []).contains('pregnancy');
    final ownMicros = {for (final e in edits.values) ...e.micros};
    coachFoodNote = plain ? null : weekShortNote(week, request);
    // The day shown, for Levlofit AI: each meal's foods with kcal and macros (coach-chat PLANNED MEALS IN THE APP).
    String g1(double v) => v.toStringAsFixed(v < 10 ? 1 : 0);
    coachMealSheet = [
      '${_days[_day].toUpperCase()}${today ? ' (today)' : ''}, ${dayKind.title.toLowerCase()}; target ${kcal.round()} kcal, ${protein.round()} g protein; planned ${shown.kcal.round()} kcal, ${shown.protein.round()} g protein.',
      for (final m in training?.meals ?? meals) ...[
        '${m.name} (${m.time}): ${m.items.fold(0.0, (s, i) => s + i.kcal).round()} kcal, P ${g1(m.items.fold(0.0, (s, i) => s + i.protein))} C ${g1(m.items.fold(0.0, (s, i) => s + i.carb))} F ${g1(m.items.fold(0.0, (s, i) => s + i.fat))}',
        if (edits.containsKey(m.name)) '  (the person changed this meal to what they cooked)',
        for (final i in m.items) '  ${i.unit == 'oil' ? 'cooking oil ${i.grams.round()} g' : '${servingLabel(i)} (${exactLabel(i)})'}: ${i.kcal.round()} kcal, P ${g1(i.protein)} C ${g1(i.carb)} F ${g1(i.fat)}',
      ],
      if (!plain) nutrientLine(meals, request, own: ownMicros),
      if (suppLines.isNotEmpty) 'Supplements: ${[for (final l in suppLines) '${l.name} (${l.how})'].join('; ')}',
    ].join('\n');
    final daySheet = LevelWeek.names[_day];
    // What was eaten so far, for today only.
    final head = foodHead(
      day: today ? null : daySheet,
      meals: dayMeals.length,
      kcal: shown.kcal,
      protein: shown.protein,
      target: protein,
      eaten: today ? _eaten : null,
      left: dayMeals.where((m) => !logged.contains(m.name)).fold(0.0, (s, m) => s + m.items.fold(0.0, (s, i) => s + i.protein)),
      plain: plain,
    );
    return LevelPage(
      tone: LevelTone.food,
      off: head.off,
      band: head.band ? (from: 0.42, to: 0.62) : null,
      leading: _back(context, LevelTone.food.ink),
      kicker: today ? 'Food today' : 'Food on $daySheet',
      title: head.title,
      subtitle: head.line,
      actions: [
        if (widget.onOpenDiary case final open?) LevelButton('Add what you ate', tone: LevelTone.food, onPressed: open),
        LevelLink('Recipes', tone: LevelTone.food, onPressed: () => coachAsk.value = 'Help me cook today\'s Levlofit meal plan. Suggest simple Indian recipes using these foods and amounts.'),
      ],
      children: [
        if (conditions.isNotEmpty) ...[
          Text(conditionLine(conditions), style: t.bodyMedium),
          const SizedBox(height: 14),
        ],
        // Accounts from before the kitchen question: say what the meals assume, and let them put it right.
        if (((_choices['kitchen_equipment'] as List?) ?? const []).isEmpty && messMeals.isEmpty && widget.onOpenKitchen != null) ...[
          _LinkRow(title: 'What can you cook with?', detail: 'These meals assume a gas stove and a pressure cooker.', onTap: widget.onOpenKitchen!),
          const SizedBox(height: 14),
        ],
        // Day picker: each day rotates the foods so the week does not repeat.
        Row(children: [
          for (var d = 0; d < 7; d++)
            Expanded(
              child: Semantics(
                button: true,
                selected: _day == d,
                label: LevelWeek.names[d],
                excludeSemantics: true,
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _day = d);
                  },
                  child: Container(
                    height: 48,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: _day == d ? c.secondary : null, borderRadius: BorderRadius.circular(14)),
                    child: FittedBox(fit: BoxFit.scaleDown, child: Text(_days[d], textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.2), style: t.labelLarge?.copyWith(color: _day == d ? c.onSecondary : c.onSurface))),
                  ),
                ),
              ),
            ),
        ]),
        const SizedBox(height: 14),
        Text('This day: about ${shown.kcal.round()} kcal and ${shown.protein.round()} g protein. Your plan asks for ${kcal.round()} kcal and ${protein.round()} g.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        if (changed && within && fit.moved.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text('You changed a meal, so ${_nameList(fit.moved)} changed with it. The day still gives you enough.', style: t.bodyMedium),
        ],
        if (oldProteinRule(widget.data.plan['engineVersion']) && week.any((d) => d.check.proteinShare < minProteinShare))
          OldTargetCard(onUpdate: () async {
            await supabase.functions.invoke('generate-plan');
            widget.onChanged();
          })
        else if (!within) ...[
          const SizedBox(height: 4),
          Text(changed ? 'With your changes this day lands off your targets. One day does not matter: skip nothing.' : 'This day misses your targets. See the notes below the meals.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        ],
        if (training != null) ...[
          const SizedBox(height: 4),
          Text(['${dayKind.title}.', for (final l in dayKind.lines) '$l.'].join(' '), style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
        const SizedBox(height: 6),
        for (final (mi, m) in (training?.meals ?? meals).indexed) ...[
          // Training days: the meals around the session get their own section (ISSN nutrient timing, Kerksick 2017), worded as the Handbook and the coach do.
          if (training != null && (mi == training.pre || mi == training.post))
            _SectionHead(
              title: mi == training.pre ? 'Pre-workout meal' : 'Post-workout meal',
              line: mi == training.pre
                  ? 'Easy carbs with a little protein, and not much fat or fibre, so it sits well while you train.'
                  : 'A meal with protein and carbs within the next few hours. There is no rush.',
              supps: [for (final r in suppRef) if (!tooLate(r.ref) && r.ref?.timing == (mi == training.pre ? 'pre' : 'post')) r.line.name],
            ),
          PlateMealCard(
            meal: m,
            tag: switch ([
              if (training != null && mi == training.pre) 'before training',
              if (training != null && mi == training.post) 'after training',
              if (messMeals.contains(_messKeyOf(m.name))) 'from the mess',
              if (edits.containsKey(m.name)) 'as you cooked it' else if (fit.moved.contains(m.name)) 'changed to fit your day',
            ]) {
              [] => null,
              final tags => tags.join(', '),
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
            // A meal in the diary has none either: the diary would keep the old food.
            onSwap: !edits.containsKey(m.name) && !(today && logged.contains(m.name)) && meals.any((x) => x.name == m.name) ? () => _swap(key, days, meals.indexWhere((x) => x.name == m.name), kcal: kcal, protein: protein) : null,
            onEdit: !(today && logged.contains(m.name)) && meals.any((x) => x.name == m.name) ? () => _edit(m, days[_day].meals.firstWhere((x) => x.name == m.name), request) : null,
            onAte: today ? () => _ate(m, plain ? null : protein) : null,
            logged: today && logged.contains(m.name),
          ),
        ],
        const SizedBox(height: 18),
        Builder(builder: (context) {
          final n = DateTime.now(), now = DateTime(n.year, n.month, n.day);
          return _HydrationTile(
            ml: widget.data.water[now] ?? 0,
            target: waterTarget(widget.data.profile, training: _schedule(widget.data.plan).containsKey(now.weekday)),
            onAdd: widget.onAddWater,
            onOpen: widget.onOpenWater,
          );
        }),
        const SizedBox(height: 10),
        // The day against the targets, as the owner's own plan sheet ends: planned totals under the plan's targets.
        Builder(builder: (context) {
          final items = [for (final m in training?.meals ?? meals) ...m.items];
          double sum(double Function(PlanItem) f) => items.fold(0.0, (s, i) => s + f(i));
          final digits = monoNumber(context, size: 13);
          Widget cell(String s, {bool bold = false}) => Padding(
                padding: const EdgeInsets.fromLTRB(0, 8, 4, 8),
                child: Text(s, textAlign: TextAlign.right, style: bold ? digits.copyWith(fontWeight: FontWeight.w700) : digits),
              );
          Widget label(String s, {bool bold = false}) => Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
                child: Text(s, style: bold ? t.labelLarge?.copyWith(fontWeight: FontWeight.w700) : t.bodyMedium),
              );
          return _Tile(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Total for the day', style: t.titleSmall),
              const SizedBox(height: 8),
              Table(
                columnWidths: const {0: FlexColumnWidth(), 1: FixedColumnWidth(50), 2: FixedColumnWidth(44), 3: FixedColumnWidth(44), 4: FixedColumnWidth(40), 5: FixedColumnWidth(44)},
                border: TableBorder(horizontalInside: BorderSide(color: c.outline)),
                children: [
                  TableRow(children: [
                    for (final (i, h) in ['', 'kcal', 'Pro', 'Carb', 'Fat', 'Fibre'].indexed)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(4, 0, 4, 4),
                        child: Text(h, textAlign: i == 0 ? TextAlign.left : TextAlign.right, style: monoLabel(context).copyWith(fontSize: 10)),
                      ),
                  ]),
                  TableRow(children: [label('Target'), cell('${kcal.round()}'), cell('${protein.round()}'), cell('${((kcal * (1 - maxFatEnergyShare) - 4 * protein) / 4).round()}+'), cell('≤${(kcal * maxFatEnergyShare / 9).round()}'), cell('${fiberFloor.round()}+')]),
                  TableRow(
                    decoration: BoxDecoration(color: c.surfaceContainerHighest),
                    children: [
                      label('Planned', bold: true),
                      for (final v in [sum((i) => i.kcal), sum((i) => i.protein), sum((i) => i.carb), sum((i) => i.fat), sum((i) => i.fiber)]) cell('${v.round()}', bold: true),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text('Grams. The plan aims for fat within 30% of your energy and 25 g of fibre or more; carbs bring the rest.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              const SizedBox(height: 14),
              HealthyPlateCheck(meals: training?.meals ?? meals),
              if (!plain) ...[
                const SizedBox(height: 18),
                NutrientCheck(request: request, meals: meals, own: ownMicros),
              ],
            ]),
          );
        }),
        const SizedBox(height: 10),
        if (suppLines.isNotEmpty) ...[
          _Tile(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text('Your supplements', style: t.titleSmall)),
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
                                _ => tooLate(s) ? caffeineLateLine : suppGuide.timings[s.timing] ?? '',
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
              Text('You could consider, optional', style: monoLabel(context)),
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
        _PlateChoices(choices: _choices, onTap: _openBuilder),
        if (notes.isNotEmpty)
          Theme(
            data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
            child: ExpansionTile(
              tilePadding: const EdgeInsets.symmetric(horizontal: 4),
              initiallyExpanded: !within,
              title: Text('Notes for this day, ${notes.length}', style: monoLabel(context)),
              childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
              expandedCrossAxisAlignment: CrossAxisAlignment.start,
              children: [for (final n in notes) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(n, style: t.bodyMedium))],
            ),
          ),
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: const EdgeInsets.symmetric(horizontal: 4),
            title: Text('Targets, supplements and protein foods', style: monoLabel(context)),
            childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            children: _fuelDetails(context, widget.data.plan, widget.data.proteins),
          ),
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

  String get _editsKey => 'diet_edits:${supabase.auth.currentUser?.id}';

  /// The next date that is weekday [d] (0 = Monday), today included.
  String _dateOf(int d) {
    final now = DateTime.now();
    return isoDay(DateTime(now.year, now.month, now.day + (d - (now.weekday - 1)) % 7));
  }

  /// The meals of weekday [d] as they stand: the plan, its swaps, and what the person cooked instead, with the meals still
  /// open fitted around the changed and the eaten ones.
  Rebalanced _mealsOf(List<DayPlan> days, int d, String week, WeekRequest request, int scoops, {required double kcal, required double protein}) {
    final swaps = _swapsFor(week, d), meals = swappedMeals(days, d, swaps, kcal: kcal, protein: protein);
    final edits = _edits[_dateOf(d)] ?? const <String, MealEdit>{};
    if (swaps.isEmpty && edits.isEmpty) return (meals: meals, moved: const {}, onTarget: days[d].check.feasible);
    final eaten = d == DateTime.now().weekday - 1 ? _loggedToday() : const <String>{};
    final fixed = {
      for (final mi in swaps.keys) if (mi < meals.length) meals[mi].name: meals[mi],
      for (final m in meals) if (edits[m.name] case final e?) m.name: (name: m.name, time: m.time, items: e.items),
    };
    final key = '$week|$d|$scoops|$eaten|${fixed.entries.map((e) => '${e.key}:${[for (final i in e.value.items) '${i.code}${i.grams}']}').join()}';
    return _fitted[key] ??= rebalanceDay(request, d, meals, fixed, eaten: eaten, before: days.take(d).toList(), scoops: scoops);
  }

  /// "I cooked something else": the sheet, then the change kept for this one day.
  Future<void> _edit(PlanMeal m, PlanMeal planned, WeekRequest request) async {
    HapticFeedback.selectionClick();
    final day = _dateOf(_day), old = _edits[day]?[m.name];
    final e = await showMealEdit(context, request: request, meal: m, planned: planned, edited: old, search: supabaseDiary.search, tagsOf: foodTagsOf);
    if (e == null || !mounted) return;
    setState(() => _edits = {
          ..._edits,
          day: {...?_edits[day], m.name: e}..removeWhere((_, x) => x.items.isEmpty),
        });
    await prefs.setString(_editsKey, jsonEncode({for (final d in _edits.entries) d.key: {for (final x in d.value.entries) x.key: mealEditJson(x.value)}}));
  }

  /// Another version of meal [mi] from this week, the ones that keep the day on its targets first (nextSwap).
  void _swap(String week, List<DayPlan> days, int mi, {required double kcal, required double protein}) {
    final swaps = _swapsFor(week, _day);
    // The same meal by name, and never an ordinary snack in the place of the one before a session.
    final training = weekPlan(widget.data.plan).days, name = days[_day].meals[mi].name;
    bool sameKind(int d) => (name != 'Evening snack' && name != beforeName) || training.containsKey(d + 1) == training.containsKey(_day + 1);
    String title(int d) => sameKind(d) ? days[d].meals.where((m) => m.name == name).map(mealTitle).firstOrNull ?? '' : '';
    bool fits(int d) {
      final items = swappedMeals(days, _day, {...swaps, mi: d}, kcal: kcal, protein: protein).expand((m) => m.items);
      double sum(double Function(PlanItem) f) => items.fold(0.0, (s, i) => s + f(i));
      return dayOnTarget(eatenKcal: sum((i) => i.kcal), eatenProtein: sum((i) => i.protein), kcal: kcal, protein: protein);
    }

    final src = nextSwap(now: swaps[mi] ?? _day, own: _day, title: title, fits: fits);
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

  /// The week's lunches and so on, with swaps, for the coach messages (coach_nudges.dart). Kept with the plan they belong
  /// to: after a new plan nothing old is named. Mess meals are left out: the mess decides those.
  void _keepForNudges(List<PlanMeal> Function(int day) mealsOf, List<String> messMeals) {
    try {
      final text = jsonEncode({
        'plan': jsonEncode(widget.data.plan['nutrition']),
        'meals': {
          for (var d = 0; d < 7; d++)
            '${d + 1}': {
              for (final m in mealsOf(d))
                if (!messMeals.contains(_messKeyOf(m.name))) m.name: mealSpoken(m),
            },
        },
      });
      if (prefs.getString(_nudgeMealsKey) != text) {
        prefs.setString(_nudgeMealsKey, text);
        WidgetsBinding.instance.addPostFrameCallback((_) => _nudgeMealsChanged.value++);
      }
    } catch (_) {} // the messages then name no meal
  }

  /// Meal names logged with Ate it today.
  Set<String> _loggedToday() {
    final prefix = '${isoDay(DateTime.now())}|';
    return {for (final s in prefs.getStringList(_loggedKey) ?? const <String>[]) if (s.startsWith(prefix)) s.substring(prefix.length)};
  }

  /// Ate it: the meal's foods go into today's diary in one insert (all or none), as the diary's own rows.
  /// The answer names the protein so far; [target] is null where more protein is not better for them.
  Future<void> _ate(PlanMeal m, num? target) async {
    final meal = _messKeyOf(m.name);
    final rows = diaryItems(m, (c) => _rowCodes[c] ?? c);
    if (meal == null || rows.isEmpty) return;
    try {
      final day = isoDay(DateTime.now());
      if (!await saveLog(supabase.auth.currentUser!.id, {'kind': 'food', 'day': day, 'meal': meal, 'items': [for (final (code, grams) in rows) [code, grams]]})) throw StateError('meal refused');
      bumpGame();
      HapticFeedback.lightImpact();
      final kept = (prefs.getStringList(_loggedKey) ?? const <String>[]).where((s) => s.startsWith('$day|'));
      await prefs.setStringList(_loggedKey, [...kept, '$day|${m.name}']);
      final waits = logsWaiting;
      if (!waits) await _readEaten();
      if (!mounted) return;
      setState(() {});
      if (waits) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text(keptLine)));
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('${m.name} is in your food diary.${m.items.any((i) => i.unit == 'scoop') ? ' Log the shake from its label.' : ''}${target == null ? '' : proteinSoFar(_eaten, target.toDouble())}')));
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not log that meal. Nothing was added.')));
    }
  }
}

/// " 62 g protein so far, about 40 g to go." after a logged meal; nothing when the diary could not be read.
@visibleForTesting
String proteinSoFar(double? eaten, double target) {
  final g = (eaten ?? 0).round(), low = (target * minProteinShare).round();
  return g <= 0 ? '' : g >= low ? ' That is enough protein for today: $g g.' : ' $g g protein so far, about ${low - g} g to go.';
}

/// What the Food page says on top. [day] is null for today; [eaten] is the protein in today's diary (null: not read, or
/// nothing in it) and [left] what the meals not eaten yet would add. Never a zero, a limit or a word against eating;
/// [plain] leaves the protein range out.
@visibleForTesting
({String title, String line, double off, bool band}) foodHead({String? day, required int meals, required double kcal, required double protein, required double target, double? eaten, required double left, bool plain = false}) {
  final low = (target * minProteinShare).round();
  final range = 'Enough protein for you is about $low to ${target.round()} g.';
  final n = '${_count(meals)} ${meals == 1 ? 'meal' : 'meals'}';
  if (day != null) return (title: '$n for $day', line: 'About ${kcal.round()} kcal and ${protein.round()} g protein across the day.', off: 0, band: false);
  if (plain) return (title: '$n planned today', line: 'Eat them when it suits you. Swap what you do not like.', off: 0, band: false);
  final g = (eaten ?? 0).round();
  if (g <= 0) return (title: '$n planned today', line: '$range The meals below bring ${protein.round()} g.', off: 1, band: true);
  if (g >= low) return (title: 'Enough protein today', line: '$g g so far. $range Eat the rest of your meals as planned.', off: 0, band: true);
  final to = (g + left).round();
  return (title: '$g g protein so far', line: to >= low ? '$range The meals still to come take you to $to g.' : range, off: (1 - g / low).clamp(0.0, 1.0), band: true);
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
      padding: const EdgeInsets.fromLTRB(0, 18, 0, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 2),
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
    String pick(List<(String, String, String)> options, Object? v) => options.where((o) => o.$1 == v).firstOrNull?.$2 ?? '';
    final line = [
      regionLabel(choices['cuisine_region'] as String?),
      _dietNames[choices['diet_type']] ?? '',
      choices['budget_tier'] == 'custom' && choices['budget_max_inr'] != null
          ? rupeesAMonth(monthlyFromDaily(choices['budget_max_inr'] as int))
          : pick(budgetOptions, choices['budget_tier']),
      '${_paceNames[choices['diet_pace'] ?? 'balanced']} pace',
    ].where((s) => s.isNotEmpty).join(', ');
    return _LinkRow(title: 'Build my plate', detail: line, onTap: onTap);
  }
}

// Before B2 these lived only on the phone; now they are read once, moved to dietary_profiles and removed.
String get _scoopsKey => 'whey_scoops:${supabase.auth.currentUser?.id}';
String get _conditionsKey => 'plate_conditions:${supabase.auth.currentUser?.id}';

/// Build my plate conditions that change the plan itself (plan engine 3.3); the others only add a doctor note.
const planConditions = {'kidney', 'pregnancy', 'hypertension'};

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

/// Health step of Build my plate: not diets Levlofit can plan without a clinician, so the plan shows a see-your-doctor
/// note instead.
const _conditionNames = {
  'heart_condition': 'A heart condition or high blood pressure', // the sign-up screen's own words
  'diabetes': 'Diabetes',
  'pcos': 'PCOD or PCOS',
  'thyroid': 'A thyroid condition',
  'hypertension': 'High blood pressure',
  'cholesterol': 'High cholesterol',
  'kidney': 'Kidney disease',
  'ibs': 'IBS or gut problems',
  'pregnancy': 'Pregnancy',
};

/// Conditions the food page must respect: Build my plate's, and those from the health check at sign-up, which it never read.
@visibleForTesting
List<String> foodConditionsOf(Map<String, dynamic> diet, Map<String, dynamic> profile) {
  final flags = ((profile['health_flags'] as List?) ?? const []).whereType<String>();
  return {...((diet['health_conditions'] as List?) ?? const []).cast<String>(), for (final f in flags) if (const {'heart_condition', 'diabetes', 'thyroid', 'pregnancy'}.contains(f)) f}.toList();
}

const kidneyFoodTitle = 'Your kidney doctor sets your meals';
const kidneyFoodText = 'With kidney disease, the right protein, salt, potassium and phosphate depend on your blood tests, so I do not plan your meals. '
    'Ask your doctor to send you to a renal dietitian, and follow the meals they give you. '
    'Your food diary works as usual: show it at your next visit.';

/// Said above the meals, never only in the notes: these meals are not made for a condition.
@visibleForTesting
String conditionLine(List<String> conditions) =>
    'You told me about ${conditions.map((k) => _conditionNames[k] == 'IBS or gut problems' || _conditionNames[k] == 'PCOD or PCOS' ? _conditionNames[k]! : (_conditionNames[k] ?? k).toLowerCase()).join(', ')}. '
    'These meals are a general plan, not made for ${conditions.length == 1 ? 'it' : 'them'}: show them to your doctor or a registered dietitian before you follow them.';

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
  const _BuildMyPlate({required this.data, required this.choices, required this.onSaved});
  final _Data data;
  final VoidCallback onSaved;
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
  late final _other = [...((widget.choices['other_restrictions'] as List?) ?? const []).cast<String>()];
  final _otherInput = TextEditingController();
  // Starts where the Diet tab is: protein powder chosen at sign-up shows as its scoop, so saving here cannot lose it.
  late int _scoops = effectiveScoops(
      saved: widget.choices['whey_scoops'] as int? ?? 0,
      supplements: _chosenSupps.toList(),
      conditions: ((widget.choices['health_conditions'] as List?) ?? const []).cast<String>());
  late final _monthly = TextEditingController(
      text: widget.choices['budget_max_inr'] == null ? '' : '${monthlyFromDaily(widget.choices['budget_max_inr'] as int)}');
  late String? _powder = widget.choices['protein_powder'] == 'none' ? null : widget.choices['protein_powder'] as String?;
  Set<String> get _keptOut => foodTagsOut(_d['diet_type'] as String?, _restrictions);
  int _step = 0;
  bool _saving = false;
  String? _error;

  int? get _ownMonthly => int.tryParse(_monthly.text.trim());

  @override
  void dispose() {
    _monthly.dispose();
    _ownInput.dispose();
    _otherInput.dispose();
    super.dispose();
  }

  void _addOther() {
    final v = _otherInput.text.trim();
    if (v.length < 2 || _other.length >= 10 || !inEnglishLetters(v)) return;
    setState(() {
      if (!_other.any((o) => o.toLowerCase() == v.toLowerCase())) _other.add(v);
      _otherInput.clear();
    });
  }

  /// An allergy typed without tapping Add still counts; one I do not know stays on this page, with its hint.
  void _next() {
    if (_step == 1 && _otherInput.text.trim().length > 1) {
      _addOther();
      if (_other.isNotEmpty && !knownFood(_other.last)) return;
    }
    setState(() => _step++);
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
        1 => _d['diet_type'] != null && inEnglishLetters(_otherInput.text),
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
        'other_restrictions': _other,
        'supplements': supps.toList(),
        'other_supplements': _own,
        'health_conditions': _conditions.toList(),
        'whey_scoops': _scoops,
        'protein_powder': _scoops == 0 ? 'none' : (powderChoices(_keptOut).contains(_powder) ? _powder : null),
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
      if (saved) widget.onSaved(); // an allergy counts from now on, also when the rebuild failed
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
          Text('Food from', style: monoLabel(context)),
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
          const SizedBox(height: 20),
          Text('Keep out of every meal', style: monoLabel(context)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final MapEntry(key: k, value: title) in allergyNames.entries)
              FilterChip(
                label: Text(title),
                selected: _restrictions.contains(k),
                onSelected: (on) => setState(() => on ? _restrictions.add(k) : _restrictions.remove(k)),
              ),
          ]),
          const SizedBox(height: 14),
          OtherFoods(
            input: _otherInput,
            other: _other,
            onTyped: () => setState(() {}),
            onAdd: _addOther,
            onRemove: (o) => setState(() => _other.remove(o)),
          ),
        ],
      _ => [
          Text('All optional.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 14),
          Text('Health', style: monoLabel(context)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final MapEntry(key: k, value: title) in _conditionNames.entries)
              FilterChip(
                label: Text(title),
                selected: _conditions.contains(k),
                onSelected: (on) => setState(() => on ? _conditions.add(k) : _conditions.remove(k)),
              ),
          ]),
          const SizedBox(height: 6),
          Text('Your meals then come with a note to show them to your doctor.',
              style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('Protein powder a day', style: monoLabel(context)),
          const SizedBox(height: 8),
          SegmentedButton<int>(
            showSelectedIcon: false,
            segments: const [ButtonSegment(value: 0, label: SegmentLabel('None')), ButtonSegment(value: 1, label: SegmentLabel('1 scoop')), ButtonSegment(value: 2, label: SegmentLabel('2')), ButtonSegment(value: 3, label: SegmentLabel('3'))],
            selected: {_scoops},
            onSelectionChanged: (s) => setState(() => _scoops = s.first),
          ),
          if (_scoops > 0) ...[
            const SizedBox(height: 10),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final k in powderChoices(_keptOut))
                ChoiceChip(label: Text(powderShort[k]!), selected: _powder == k, onSelected: (_) => setState(() => _powder = k)),
            ]),
          ],
          const SizedBox(height: 6),
          Text('Added after training on training days, otherwise to your evening snack, with meals planned around it. '
              'A typical 30 g scoop: 120 kcal and 24 g protein; check your tub\'s label.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          const SizedBox(height: 20),
          Text('Other supplements', style: monoLabel(context)),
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
          Text('Pace', style: monoLabel(context)),
          const SizedBox(height: 8),
          SegmentedButton<String>(
            showSelectedIcon: false,
            segments: [for (final (k, title, _) in _paceOptions) ButtonSegment(value: k, label: SegmentLabel(title))],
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
          Text('Step ${_step + 1} of ${_titles.length}', style: monoLabel(context).copyWith(color: c.tertiary)),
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
                onPressed: !_ready || _saving ? null : (last ? _build : _next),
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
String? _messKeyOf(String meal) => switch (meal) { 'Breakfast' => 'breakfast', 'Lunch' => 'lunch', 'Evening snack' || beforeName => 'snack', 'Dinner' => 'dinner', _ => null };

/// "lunch and dinner".
String _nameList(Iterable<String> names) {
  final xs = [for (final n in names) n == beforeName ? 'the pre-workout meal' : n.toLowerCase()];
  return xs.length < 2 ? xs.join() : '${xs.take(xs.length - 1).join(', ')} and ${xs.last}';
}
