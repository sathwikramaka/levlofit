// Coach onboarding. Scripted questions (the LLM only adds tone later), answers saved
// with RLS as the user, then generate-plan builds the plan and opens the dashboard.
// Day one asks only what the first plan and safety need (owner decision 2026-12-22, a coach asks little and then
// learns from the logs): name, main goal, other goals (2026-12-28), experience, body numbers, weight direction, days and minutes, the health
// screen, where you train, how you eat, and what you can cook with (2026-12-25: a hostel room was planned as if it had a
// stove). Weekdays, daily activity, sleep, budget, region, cooking time and supplements keep safe defaults until a coach check-in asks for them (coach_checkin.dart); the level is set by the
// quick test in the first workout instead of a chat.
// Goals come from the goal_catalog table; other allowed values mirror plan-engine.ts.
// With goalsOnly, the same screens edit goals after onboarding and rebuild the plan.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'account.dart';
import 'coach_nudges.dart' show lookBackDay, nextLookBack;
import 'country.dart';
import 'diet_plan.dart' show budgetFoods, budgetOptions, cookTimeOptions, dailyFromMonthly, equipmentList, foodTagsOut, kitchenEquipmentOptions, legacyKitchen, messMealOptions, minProteinShare, powderChoices, powderShort, regionOptions, regionSelected, tagsFromWords, toggleRegion;
import 'icons.dart';
import 'level.dart';
import 'main.dart';
import 'session.dart' show inEnglishLetters, kitFor, readInjury, sessionEstimator, tierFor;
import 'theme.dart';
import 'week_schedule.dart' show trainingTimeOptions, weekPlan;

typedef _Goal = ({String id, String name, String category});

const _experience = {
  'none': ('None yet', 'Never trained it'),
  'beginner': ('Beginner', 'Learning the basics'),
  'intermediate': ('Intermediate', 'Train it with a plan'),
  'advanced': ('Advanced', 'Years of structured work'),
};

/// Room below a box while typing, so its hint is not hidden behind Continue (emulator walk 2026-12-30).
const _hintRoom = EdgeInsets.fromLTRB(20, 20, 20, 120);
const allergyNames = {
  'lactose': 'Milk allergy or lactose intolerance',
  'gluten': 'Gluten (coeliac or sensitivity)',
  'peanut': 'Peanuts',
  'tree_nut': 'Tree nuts',
  'soy': 'Soy',
  'egg': 'Egg',
  'fish': 'Fish',
  'shellfish': 'Shellfish',
};

const _diets = {
  'vegetarian': ('Vegetarian', 'Dairy, no egg, meat or fish'),
  'eggitarian': ('Eggitarian', 'Vegetarian plus eggs'),
  'vegan': ('Vegan', 'No animal products'),
  'non_vegetarian': ('Non-vegetarian', 'Chicken, mutton, fish and eggs'),
};

const _sexes = {'male': 'Male', 'female': 'Female'};
// Where they start, in their own words (owner request 2026-12-22, from the coach prompt he used: "skinny fat" included).
// Optional; profiles.body_type, read by the plan engine. Never a measurement or a body-type theory.
const buildOptions = {
  'lean': ('Lean, little fat', null),
  'average': ('Average', null),
  'slim_soft': ('Slim but soft ("skinny fat")', 'Slim frame, soft middle, little muscle'),
  'extra_fat': ('Carrying extra fat', null),
  'muscular': ('Already muscular', null),
};
// Training phase; the plan engine may change it after checking your numbers (coach review).
const _phases = {
  'cut': ('Lose fat', 'Cutting: eat a little less and keep your muscle'),
  'bulk': ('Gain muscle', 'Bulking: eat a little more'),
  'gain': ('Gain weight', 'You are thin and want to weigh more: clearly more food, with lifting'),
  'recomp': ('Lose fat, gain muscle', 'Recomposition: both slowly, at about the same weight'),
  'maintain': ('Keep my weight', 'Maintenance: get fitter and stronger'),
  'general': ('Just feel better', 'Move well, no weight target'),
};

// The PAR-Q+ 2024 general questions, plus the India items of Levlofit Encyclopedia doc 01 (diabetes, thyroid,
// breathlessness, a recent birth) and weight lost without trying (MUST, asked when someone is thin or wants to gain). Any "yes" but pregnancy means light training until a doctor clears it.
// Labels match supabase/functions/_shared/checkins.ts HEALTH_LABELS (the health check-in asks the same list).
const _healthScreen = {
  'heart_condition': 'Heart condition or high blood pressure diagnosed by a doctor',
  'chest_pain': 'Chest pain at rest, in daily life or during activity',
  'dizziness': 'Fainted, or lost balance from dizziness, in the last 12 months',
  'other_medical': 'Another long-term medical condition',
  'chronic_medicine': 'Medicine prescribed for a long-term condition',
  'bone_joint': 'A bone, joint or muscle problem that activity could make worse',
  'supervised_only': 'A doctor said to exercise only with medical supervision',
  'diabetes': 'Diabetes or prediabetes',
  'thyroid': 'Thyroid disease',
  'breathless': 'Breathless on stairs, or unusually tired lately',
  'pregnancy': 'Pregnant',
  'recent_birth': 'Gave birth in the last 6 months',
  'unplanned_loss': 'Lost weight without trying in the last 6 months',
};

const _femaleOnlyHealth = {'pregnancy', 'recent_birth'};

/// Conditions that change what someone should eat but are not on the exercise screen above (dietary_profiles.health_conditions).
/// Nobody could name kidney disease at sign-up, so they got the usual high protein (2026-12-25).
const _foodConditions = {'kidney': 'Kidney disease', 'pcos': 'PCOD or PCOS', 'cholesterol': 'High cholesterol', 'ibs': 'IBS or gut problems'};

/// The day outside training: it sets the calories, so it is asked before the first plan.
const _dayActivity = {'sedentary': 'Mostly sitting', 'light': 'Lightly active', 'active': 'On my feet a lot', 'very_active': 'Physical work'};

const _equipment = {
  'none': ('No equipment', 'Bodyweight, anywhere'),
  'home': ('Home setup', 'Dumbbells, bands or a bar'),
  'gym': ('Gym', 'Full equipment'),
  'custom': ('Custom setup', 'Pick exactly what you have'),
};

const _equipmentItems = [
  'Push-up board',
  'Pull-up bar',
  'Dip bars',
  'Resistance bands',
  'Dumbbells',
  'Kettlebell',
  'Skipping rope',
  'Yoga mat',
  'Bench',
  'Barbell and plates',
];

const _minuteOptions = [20, 30, 45, 60, 75, 90];

/// What someone wants for their body: the first of two questions about goals (owner request 2026-12-28; the research is in
/// docs/content/FITNESS_GOALS_RESEARCH.md). It decides the food, and the training they get when they choose no style: [goals] is
/// that one catalogue goal. [weight] is what the weight should do; null when the goal does not say it, and then it is asked.
/// The plan still checks every choice against their numbers.
typedef MainGoal = ({String title, String what, List<String> goals, String? weight});
const mainGoals = <MainGoal>[
  (title: 'Lose fat', what: 'A little less food, and strength training so the muscle stays.', goals: ['general'], weight: 'cut'),
  (title: 'Gain muscle', what: 'Strength training and a little extra food, so you add muscle and not much fat.', goals: ['bodybuilding'], weight: 'bulk'),
  (title: 'Gain weight', what: 'For when you are thin and want to weigh more: clearly more food each day, and lifting so part of it is muscle.', goals: ['bodybuilding'], weight: 'gain'),
  (title: 'Lose fat, gain muscle', what: 'Both slowly, at about the same weight. It works best when you are new to lifting.', goals: ['bodybuilding'], weight: 'recomp'),
  (title: 'Get stronger', what: 'Lift heavier, step by step.', goals: ['strength'], weight: null),
  (title: 'Get fit and healthy', what: 'Move well, feel better, more energy. No weight target.', goals: ['general'], weight: 'general'),
  (title: 'Keep my weight', what: 'Stay where you are and get fitter and stronger.', goals: ['general'], weight: 'maintain'),
];

/// The body goal that saved [goals] and [weight] add up to, or null when nothing is saved yet.
MainGoal? mainGoalOf(List<String> goals, String? weight) {
  if (goals.isEmpty) return null;
  return mainGoals.where((m) => goals.first == 'strength' ? m.weight == null : m.weight != null && m.weight == weight).firstOrNull;
}

/// How someone wants to train, the second question: what each style is, in one line. Each has sessions of its own (session.dart).
const styleWhat = {
  'strength': 'The big lifts, for strength in everything you do.',
  'bodybuilding': 'Bigger muscles all over: chest, back, legs, shoulders and arms.',
  'aesthetic': 'Muscle building with extra work for shoulders and back, for a wider upper body.',
  'calisthenics': 'Your own body weight: push-ups, rows, pull-ups and dips, and harder versions as you improve.',
  'powerlifting': 'The squat, bench press and deadlift, as heavy as you can. Needs a barbell and a bench.',
  'kettlebell': 'Presses, rows and squats with one kettlebell, then swings and cleans. Needs a kettlebell.',
  'hybrid': 'Lifting and running in one week, to build muscle and endurance together. For when you want both, not one at its best.',
  'running': 'Runs on most of your training days, growing with you, and short strength work that supports them.',
};

/// Hybrid training (owner request 2026-12-28) is lifting and running in one plan; Running is the runs alone, and the plan engine adds the
/// strength work a runner needs. Both are saved as the goal 'running', with or without a lifting goal, so nothing else has to know them.
bool isHybrid(List<String> goals) => goals.contains('running') && goals.any(_isLifting);
bool runsOnly(List<String> goals) => goals.contains('running') && !goals.any(_isLifting);

/// The most strength styles the plan trains at once (plan-engine.ts, MAX_BLENDED).
const maxStrengthStyles = 3;
bool _isLifting(String g) => g != 'running' && !retiredGoals.contains(g);

/// The goals the plan trains, main one first: the picked [styles], and [own], the training of the body goal, where it is needed.
/// "General fitness" only stands in until a strength style is picked, so it never takes that style's place; with running alone it
/// stays, so someone losing fat keeps their strength training. [add]: the body goal was just picked, so its own training comes in.
/// Running stands beside the strength styles whatever was tapped first, because the first goal leads and is the only one trained under a
/// health flag. [lead]: the main goal of someone who already trains for running (or a goal no longer offered); it stays first.
List<String> goalsFor(String own, Iterable<String> styles, {bool add = false, String? lead}) {
  final picked = [for (final s in styles) if (s != 'general') s];
  final led = lead != null && !_isLifting(lead) && picked.contains(lead);
  final need = led ? add && own != 'general' : !picked.any(_isLifting) || add && own != 'general';
  return [
    if (led) lead,
    if (need && !picked.contains(own)) own,
    for (final s in picked) if (s != 'running' && !(led && s == lead)) s,
    if (picked.contains('running') && !(led && lead == 'running')) 'running',
  ];
}

/// Goals the app no longer offers, because it cannot train them properly: yoga and mobility need someone who sees the pose, HYROX needs
/// sleds and a SkiErg, functional fitness is a class (owner request 2026-12-27). Someone who already has one keeps it and its sessions.
const retiredGoals = {'yoga', 'mobility', 'hyrox', 'functional_fitness'};

/// Names of the goals the tiles use, for when the list of sports could not load.
const _tileNames = {'general': 'General fitness', 'bodybuilding': 'Muscle building', 'strength': 'Strength', 'running': 'Running'};

enum _Step { name, primary, extras, experience, body, phase, schedule, health, equipment, restrictions, kitchen, diet, assess, build, review }


/// Replaces the person's goals (main goal first) in one database transaction (replace_user_goals, B7), so a failed
/// save keeps the old goals instead of leaving none. [legacy] (delete then insert) runs only when the database does not
/// have the function yet (PGRST202, before migration 20261029400000); every other error is thrown as it is.
Future<void> replaceGoals(
  List<Map<String, Object?>> goals, {
  required Future<Object?> Function(List<Map<String, Object?>> goals) rpc,
  required Future<void> Function(List<Map<String, Object?>> goals) legacy,
}) async {
  try {
    await rpc(goals);
  } on PostgrestException catch (e) {
    if (e.code != 'PGRST202') rethrow;
    await legacy(goals);
  }
}

/// The B6 constraints as onboarding saves them: training weekdays (sorted; empty = any day) and time on profiles,
/// kitchen and cooking time on dietary_profiles. The same columns, values and defaults as the Protocol tab.
({Map<String, Object> profile, Map<String, Object> diet}) constraintFields({
  required Set<int> trainingDays,
  required String trainingTime,
  required Set<String> equipment,
  required String cookTime,
  List<String> messMeals = const [],
  String customEquipment = '',
}) =>
    (
      profile: {'training_days': [for (final d in trainingDays) if (d >= 1 && d <= 7) d]..sort(), 'training_time': trainingTime},
      diet: {
        'kitchen': legacyKitchen(equipment),
        'kitchen_equipment': equipmentList(equipment),
        'mess_meals': [for (final (k, _) in messMealOptions) if (messMeals.contains(k)) k],
        'kitchen_other': ?(customEquipment.trim().isEmpty ? null : customEquipment.trim()),
        'cook_time': cookTime,
      },
    );

class Onboarding extends StatefulWidget {
  const Onboarding({super.key, required this.onDone, this.goalsOnly = false, this.initialGoals = const [], this.initialLevels = const {}});
  final VoidCallback onDone;
  final bool goalsOnly;
  final List<String> initialGoals; // priority order, first is primary
  final Map<String, String> initialLevels;

  @override
  State<Onboarding> createState() => _OnboardingState();
}

class _OnboardingState extends State<Onboarding> {
  // Editing goals runs the same level check: picking a goal is a preference, not a level (owner report 2026-10-29).
  // The weight question is left out when the main goal has answered it; that only changes on the goal screen itself.
  List<_Step> get _steps => [
        if (widget.goalsOnly) ...[_Step.primary, if (!_weightSaid) _Step.phase, _Step.extras, _Step.experience, _Step.assess]
        else ...[_Step.name, _Step.primary, _Step.extras, _Step.experience, _Step.body, if (!_weightSaid) _Step.phase, _Step.schedule, _Step.health, _Step.equipment, _Step.restrictions, _Step.kitchen, _Step.diet],
        _Step.build,
      ];
  late var _step = _steps.first;
  List<_Goal>? _catalog;
  bool _catalogFailed = false;
  final _scroll = ScrollController();
  final _name = TextEditingController();
  final _birthYear = TextEditingController();
  final _height = TextEditingController();
  final _weight = TextEditingController();
  final _bodyForm = GlobalKey<FormState>();
  final _scheduleForm = GlobalKey<FormState>();
  String? _bodyType, _activityLevel;
  int? _days, _minutes;
  final _sleep = TextEditingController();
  final _injuries = TextEditingController();
  final _health = <String>{};
  final _cond = <String>{}; // [_foodConditions]
  bool _noHealth = false;
  final _items = <String>{}; // custom equipment
  final _itemInput = TextEditingController();
  String? _powder; // 'none' or a kind of [powderChoices], saved to dietary_profiles.protein_powder
  Map<String, dynamic>? _plan; // returned by generate-plan, explained on the review step
  final _goals = <String>[]; // order = priority, first is primary
  final _level = <String, String>{};
  final _avoid = <String>{};
  final _other = <String>[]; // free-text allergies, saved to dietary_profiles.other_restrictions
  final _otherInput = TextEditingController();
  bool _noRestrictions = false;
  MainGoal? _main; // what they want for their body
  bool _ownAdded = false; // the body goal brought its own training in; they did not pick that style themselves
  bool get _weightSaid => _main?.weight != null; // the body goal also says what the weight should do
  final _feet = TextEditingController(), _inches = TextEditingController();
  bool _ftIn = false; // height typed in feet and inches; [_height] always holds cm
  bool _noKitchen = false; // said they have nothing to cook with
  String? _diet, _sex, _weightGoal, _gear, _budget;
  String _region = 'any';
  // B6 constraints, with the database defaults preselected so the steps stay quick.
  final Set<int> _trainDays = {}; // none = any day
  String? _trainTime; // the coach's messages and the meals around training go by it from the first day
  final Set<String> _equip = {}; // nothing assumed: they say what they cook with
  final Set<String> _mess = {};
  String _cookTime = 'plenty';
  final _monthly = TextEditingController(); // own monthly food budget, when _budget is 'custom'
  // Level check with Levlofit AI (coach-chat assess): the chat so far, the levels it proposed, or a skip.
  final _assessTurns = <({String role, String content})>[];
  final _assessInput = TextEditingController();
  Map<String, int>? _assessLevels;
  bool _assessBusy = false, _assessSkipped = false;
  String? _assessError;
  bool _busy = false;
  String? _error;

  static final _thisYear = DateTime.now().year;

  @override
  void initState() {
    super.initState();
    // Google sign-in provides the name; the user can still edit it.
    _name.text = (supabase.auth.currentUser?.userMetadata?['full_name'] as String?) ?? '';
    _goals.addAll(widget.initialGoals);
    _level.addAll(widget.initialLevels);
    _loadCatalog();
    if (widget.goalsOnly) _loadSaved();
  }

  /// Editing goals: the level check needs the saved body numbers, schedule and health answers (read only; this mode
  /// saves goals and levels, never the profile). A failed read leaves them out; the plan engine's limits still apply.
  Future<void> _loadSaved() async {
    try {
      final p = await supabase
          .from('profiles')
          .select('birth_year, sex, height_cm, weight_kg, body_type, weight_goal, daily_activity, days_per_week, session_minutes, equipment, health_flags, injuries')
          .eq('id', supabase.auth.currentUser!.id)
          .single();
      if (!mounted) return;
      setState(() {
        _birthYear.text = '${p['birth_year'] ?? ''}';
        _height.text = '${p['height_cm'] ?? ''}';
        _weight.text = '${p['weight_kg'] ?? ''}';
        _injuries.text = (p['injuries'] as String?) ?? '';
        _sex = p['sex'] as String?;
        _bodyType = p['body_type'] as String?;
        _weightGoal ??= p['weight_goal'] as String?;
        if (_main == null) {
          _main = mainGoalOf(_goals, _weightGoal);
          final own = _main?.goals.first;
          _ownAdded = own != 'general' && own == _goals.firstOrNull; // so another body goal replaces it, as at sign-up
        }
        _activityLevel = p['daily_activity'] as String?;
        _days = p['days_per_week'] as int?;
        _minutes = p['session_minutes'] as int?;
        _gear = p['equipment'] as String?;
        _health.addAll(((p['health_flags'] as List?) ?? const []).cast<String>());
      });
    } catch (_) {
      // The check still runs with what it has.
    }
  }

  Future<void> _loadCatalog() async {
    setState(() => _catalogFailed = false);
    try {
      final rows = await supabase.from('goal_catalog').select('id, name, category').order('sort', ascending: true); // postgrest-dart defaults to descending
      if (mounted) {
        setState(() => _catalog = [for (final r in rows) (id: r['id'] as String, name: r['name'] as String, category: r['category'] as String)]);
      }
    } catch (_) {
      if (mounted) setState(() => _catalogFailed = true);
    }
  }

  String _nameOf(String id) => _catalog?.firstWhere((g) => g.id == id, orElse: () => (id: id, name: _tileNames[id] ?? id, category: '')).name ?? _tileNames[id] ?? id;

  @override
  void dispose() {
    for (final c in [_feet, _inches, _name, _birthYear, _height, _weight, _otherInput, _sleep, _injuries, _itemInput, _monthly, _assessInput]) {
      c.dispose();
    }
    _scroll.dispose();
    super.dispose();
  }

  String get _first => _name.text.trim().split(' ').first;

  /// The first answer this page still needs, in plain words, and where it is asked. Null: ready for the next page.
  /// Continue always works: it goes on, or says and shows what is missing (usability audit 2026-12-25).
  ({String part, String what})? get _missing => switch (_step) {
    _Step.name => _name.text.trim().isEmpty ? (part: '', what: 'your name') : null,
    _Step.primary => _main == null ? (part: '', what: 'what you want for your body') : null,
    _Step.extras => null, // optional
    _Step.experience => _goals.every(_level.containsKey) ? null : (part: 'level-${_goals.firstWhere((g) => !_level.containsKey(g))}', what: _goals.length > 1 ? 'your level in ${_trainingName(_goals.firstWhere((g) => !_level.containsKey(g)))}' : 'how much you have trained'),
    _Step.restrictions => !widget.goalsOnly && _diet == null
        ? (part: 'eat', what: 'how you eat')
        : !inEnglishLetters(_otherInput.text) ? (part: 'other', what: 'the food you typed, in English')
        : _other.any((o) => !inEnglishLetters(o)) ? (part: 'other', what: '${_other.firstWhere((o) => !inEnglishLetters(o))} in English. Remove it and add its English name')
        : _noRestrictions || _avoid.isNotEmpty || _other.isNotEmpty ? null : (part: 'allergies', what: 'allergies. Pick None if you have none'),
    _Step.kitchen => _noKitchen || _equip.isNotEmpty || _mess.isNotEmpty ? null : (part: '', what: 'where your food comes from'),
    _Step.diet => _budget == null || (_budget == 'custom' && (int.tryParse(_monthly.text) ?? 0) < 900)
        ? (part: 'budget', what: 'what you spend on food')
        : _asksPowder && !_powderFits ? (part: 'powder', what: 'protein powder, or No, food only') : null,
    _Step.assess => !_assessBusy && (_assessLevels != null || _assessSkipped) ? null : (part: '', what: 'your answer, or tap Skip'),
    _Step.body => _sex == null ? (part: 'sex', what: 'sex, for the energy formula') : null, // the form checks the numbers itself
    _Step.phase => _weightGoal == null ? (part: '', what: 'what you want for your weight') : null,
    _Step.schedule => _days == null
        ? (part: 'days', what: 'days a week')
        : _minutes == null
        ? (part: 'minutes', what: 'time per session')
        : _trainTime == null
        ? (part: 'when', what: 'when you usually train')
        : _activityLevel == null ? (part: 'day', what: 'your day outside training') : null,
    _Step.health => !inEnglishLetters(_injuries.text) ? (part: 'injury', what: 'your injury or pain, in English') : _noHealth || _health.any(_asksHealth) || _cond.isNotEmpty ? null : (part: '', what: 'what applies to you, or None of these'),
    _Step.equipment => _gear == null
        ? (part: '', what: 'where you train')
        : _gear == 'custom' && _items.isEmpty ? (part: 'items', what: 'what you have') : null,
    _Step.build || _Step.review => (part: '', what: ''),
  };
  bool get _canContinue => _missing == null;
  bool _asked = false; // Continue was tapped with something missing: say what, until it is there
  final _parts = <String, GlobalKey>{};
  GlobalKey _part(String id) => _parts.putIfAbsent(id, GlobalKey.new);

  void _continue() {
    if (_step == _Step.body && !_bodyForm.currentState!.validate()) return _toTop();
    // An allergy typed without tapping Add still counts; one I do not know stays on this page, with its hint.
    if (_step == _Step.restrictions && _otherInput.text.trim().length > 1 && inEnglishLetters(_otherInput.text)) {
      _addOther();
      if (_other.isNotEmpty && !knownFood(_other.last)) return _show('other');
    }
    final missing = _missing;
    if (missing == null) return _next();
    setState(() => _asked = true);
    _show(missing.part);
  }

  void _show(String part) {
    final at = _parts[part]?.currentContext;
    if (at == null) return _toTop();
    Scrollable.ensureVisible(at, alignment: 0.2, duration: motion(context, 300), curve: Curves.easeOut);
  }

  /// The question in a few words, and one line of why.
  ({String title, String? why}) get _question => switch (_step) {
    _Step.name => (title: 'What should I call you?', why: "I'm your Levlofit coach. A few questions, then your plan."),
    _Step.primary => widget.goalsOnly
        ? (title: 'What do you want for your body now?', why: 'It decides your food. How you train comes next.')
        : (title: 'What do you want for your body?', why: 'Good to meet you, $_first. This decides your food. How you train comes next.'),
    _Step.extras => (title: 'How do you want to train?', why: 'Pick one or more. They share the same sessions, not a day each: first one base for all of them, then each at your level.'),
    _Step.experience => (title: 'How much have you trained?', why: 'You start where you are, and move up by passing tests.'),
    _Step.restrictions => (title: 'What do you eat, and what must I keep out?', why: 'Allergies stay out of every meal. Levlofit never suggests beef or pork.'),
    _Step.kitchen => (title: 'Where does your food come from?', why: 'I only plan meals you can really get or make where you live.'),
    _Step.diet => (title: 'What can you spend on food?', why: 'Good food does not need a big budget. I plan inside yours.'),
    _Step.assess => (title: 'Let me check where you really are', why: 'A few short questions before I build anything.'),
    _Step.body => (title: 'What are your body numbers?', why: 'Your numbers set your energy and protein. Only you can see them.'),
    _Step.phase => (title: 'And your weight?', why: 'It decides how much you eat. I check it against your numbers before building anything.'),
    _Step.schedule => (title: 'How much time can you give?', why: 'Pick what a normal week allows, not your best one. After your first week I ask how it fits.'),
    _Step.health => (title: 'Does any of these apply to you now?', why: 'A quick safety check. It decides how gently your plan starts.'),
    _Step.equipment => (title: 'Where will you train?', why: null),
    _Step.build => _error == null ? (title: 'Building your plan', why: 'Checking your answers first.') : (title: 'That did not work', why: 'Your answers are safe.'),
    _Step.review => (
        title: _first.isEmpty ? 'Your plan is ready' : '$_first, your plan is ready',
        why: _smaller
            ? 'Smaller now. You can add it back any day, under More, in Your plan.'
            : ((_plan?['review'] as List?) ?? const []).isEmpty
                ? '$_ask Your choices fit your numbers, so nothing needed changing.'
                : _plan?['medicalHold'] == true
                    ? 'Your doctor comes first. Until then we keep it light.'
                    : '$_ask Below is what I found when I checked your answers.',
      ),
  };

  int get _index => _steps.indexOf(_step);
  bool get _lastQuestion => _index == _steps.length - 2; // the step before build

  void _next() {
    if (_step == _Step.body && !_bodyForm.currentState!.validate()) return;
    if (_step == _Step.schedule && !(_scheduleForm.currentState?.validate() ?? true)) return;
    FocusScope.of(context).unfocus();
    if (_lastQuestion) {
      _submit();
    } else {
      setState(() {
        _step = _steps[_index + 1];
        _asked = false;
      });
      _toTop();
      if (_step == _Step.assess && _assessTurns.isEmpty && _assessLevels == null) _assessSend(null);
    }
  }

  /// One turn of the level check: the answers so far go to coach-chat (assess), which replies with its next question
  /// or, at the end, a verdict with a level 0 to 3 for each goal.
  Future<void> _assessSend(String? answer) async {
    if (answer != null) _assessTurns.add((role: 'user', content: answer));
    setState(() {
      _assessBusy = true;
      _assessError = null;
    });
    final birth = int.tryParse(_birthYear.text);
    try {
      final res = await supabase.functions.invoke('coach-chat', body: {
        'country': ?await phoneCountry(),
        'assess': {
          'goals': [for (final g in _goals) {'id': g, 'name': _nameOf(g), 'experience': _level[g]}],
          'body': {
            'sex': _sex,
            if (birth != null) 'age': _thisYear - birth - 1, // youngest possible age, as generate-plan uses
            'heightCm': double.tryParse(_height.text),
            'weightKg': double.tryParse(_weight.text),
            'bodyType': _bodyType,
            'weightGoal': _weightGoal,
            'activity': _activityLevel,
            'daysPerWeek': _days,
            'minutes': _minutes,
            'equipment': _gear,
            'healthFlag': _health.isNotEmpty,
            'injury': _injuries.text.trim().isNotEmpty,
          },
          'turns': [for (final t in _assessTurns) {'role': t.role, 'content': t.content}],
        },
      });
      final data = (res.data as Map).cast<String, dynamic>();
      _assessTurns.add((role: 'assistant', content: data['reply'] as String));
      final levels = data['levels'];
      if (levels is Map) _assessLevels = {for (final e in levels.entries) e.key as String: (e.value as num).toInt()};
    } on FunctionException catch (e) {
      final d = e.details;
      _assessError = d is Map && d['error'] is String ? d['error'] as String : 'Levlofit AI could not answer. Try again, or skip.';
      if (answer != null) _assessTurns.removeLast(); // keep the answer in the box to resend
      if (answer != null) _assessInput.text = answer;
    } catch (_) {
      _assessError = 'Could not reach Levlofit AI. Check your connection, or skip.';
      if (answer != null) {
        _assessTurns.removeLast();
        _assessInput.text = answer;
      }
    } finally {
      if (mounted) setState(() => _assessBusy = false);
    }
  }

  /// A main goal tapped: a tile (with what it says about weight) or a sport. A weight answer that came with the goal before
  /// goes with it; one they gave themselves stays, and so do the extras.
  void _pick(MainGoal m) => setState(() {
        if (m.weight != null) {
          _weightGoal = m.weight;
        } else if (_weightSaid) {
          _weightGoal = null;
        }
        final old = _ownAdded ? _main?.goals.first : null, own = m.goals.first;
        final styles = [for (final g in _goals) if (g != old) g];
        _ownAdded = own != 'general' && !styles.contains(own);
        _main = m;
        _train(goalsFor(own, styles, add: true, lead: runsOnly(_goals) && own == 'general' ? 'running' : widget.initialGoals.firstOrNull));
      });

  /// Lifting and running together: the running comes in beside whatever lifting they do, or goes.
  void _toggleHybrid() => setState(() => _train(goalsFor(_main!.goals.first, [for (final x in _goals) if (x != 'running') x, if (!isHybrid(_goals)) 'running'])));

  /// Running as the main thing, only without a lifting style; off, the body goal's own training is back.
  void _toggleRunning() => setState(() => _train(runsOnly(_goals) ? goalsFor(_main!.goals.first, const []) : goalsFor('general', [..._goals, 'running'], lead: 'running')));

  /// Adds or takes away a way to train. The last strength style off brings the body goal's own training back.
  void _toggleStyle(String g) => setState(() {
        final own = _main!.goals.first;
        final styles = [for (final x in _goals) if (x != g) x, if (!_goals.contains(g)) g];
        final next = goalsFor(own, styles, lead: widget.initialGoals.firstOrNull);
        if (!styles.contains(own)) _ownAdded = next.contains(own);
        _train(next);
      });

  void _train(List<String> goals) => _goals..clear()..addAll(goals);

  /// "General fitness" is no answer to "how much have you trained": the training of a body goal is strength training, so that is asked.
  String _trainingName(String g) => g == 'general' || _goals.length == 1 && g == 'bodybuilding' ? 'Strength training' : _nameOf(g);

  /// Powder is their doctor's call with a condition or a pregnancy, so it is not asked then.
  bool get _asksPowder => _health.where(_asksHealth).isEmpty && _cond.isEmpty;
  Set<String> get _keptOut => foodTagsOut(_diet, _avoid);
  bool get _powderFits => _powder == 'none' || powderChoices(_keptOut).contains(_powder);

  double? get _bmi {
    final cm = double.tryParse(_height.text), kg = double.tryParse(_weight.text);
    return cm == null || kg == null || cm <= 0 ? null : kg / (cm / 100 * cm / 100);
  }

  /// Which health lines are for them: pregnancy and a recent birth only for women; weight lost without trying when they are
  /// thin or want to gain, where a dietitian asks it first.
  bool _asksHealth(String h) => h == 'unplanned_loss' ? _weightGoal == 'gain' || (_bmi ?? 99) < 18.5 : _sex != 'male' || !_femaleOnlyHealth.contains(h);

  /// Feet and inches into the cm the plan uses.
  void _fromFeet() {
    final ft = int.tryParse(_feet.text), inch = double.tryParse(_inches.text.isEmpty ? '0' : _inches.text);
    _height.text = ft == null || inch == null || inch >= 12 ? '' : ((ft * 12 + inch) * 2.54).toStringAsFixed(1);
  }

  void _addOther() {
    final v = _otherInput.text.trim();
    if (v.length < 2 || _other.length >= 10 || !inEnglishLetters(v)) return;
    setState(() {
      if (!_other.any((o) => o.toLowerCase() == v.toLowerCase())) _other.add(v);
      _noRestrictions = false;
      _otherInput.clear();
    });
  }

  void _addItem() {
    final v = _itemInput.text.trim();
    if (v.length < 2 || _items.length >= 20) return;
    setState(() {
      _items.add(v);
      _itemInput.clear();
    });
  }

  /// What the coach took from the answer before this question, in one short sentence: a coach who only asks is a form
  /// (docs/design/COACH_JOURNEY_2027.md). Read from the answers, so it is right after Back too. It says what was heard,
  /// never what the plan will do with it, and nothing about a body or an illness.
  String? get _heard {
    if (widget.goalsOnly || _index < 1) return null;
    return switch (_steps[_index - 1]) {
      _Step.primary => '${_main?.title}: that is what we build on.',
      _Step.extras => _goals.length > 1 ? '${_goals.map(_trainingName).join(' and ')}: we build them together.' : null,
      _Step.experience => switch (_level[_goals.first]) {
          'none' => 'New to this: good to know.',
          'beginner' => 'A little behind you already: good to know.',
          _ => 'Real training behind you: good to know.',
        },
      _Step.body => 'Thanks, I have your numbers.',
      _Step.phase => '${_phases[_weightGoal]?.$1}: noted.',
      _Step.schedule => '$_days ${_days == 1 ? 'day' : 'days'} a week, $_minutes minutes each: I have that.',
      _Step.health => heardHealth(none: _noHealth, injury: _injuries.text),
      _Step.equipment => '${_equipment[_gear]?.$1}: got it.',
      _Step.restrictions => _other.any((o) => !knownFood(o)) ? 'Thank you. I look for those exact words in every meal.' : _avoid.isNotEmpty || _other.isNotEmpty ? 'I keep those out of every meal.' : '${_diets[_diet]?.$1}: got it.',
      _Step.kitchen => _mess.isNotEmpty && _equip.isEmpty ? 'The mess: I plan around it.' : null,
      _ => null,
    };
  }

  /// The part of the talk this question belongs to.
  String get _chapter => switch (_step) {
        _Step.schedule || _Step.health || _Step.equipment => 'Your training',
        _Step.restrictions || _Step.kitchen || _Step.diet => 'Your food',
        _ => 'About you',
      };

  String get _ask => widget.goalsOnly ? 'Here is your week.' : 'Read your week and tell me if you can do it.';

  bool _smaller = false; // they took a smaller week on the plan page
  String? _smallerError;

  /// A smaller week, from the plan page. The plan they have stays when it cannot be rebuilt: never a dead end.
  Future<void> _makeSmaller({int? days, int? minutes}) async {
    final wasDays = _days, wasMinutes = _minutes, wasSmaller = _smaller;
    setState(() {
      _days = days ?? _days;
      _minutes = minutes ?? _minutes;
      _smaller = true;
      _smallerError = null;
    });
    await _submit();
    if (_error == null || !mounted) return;
    setState(() {
      _days = wasDays;
      _minutes = wasMinutes;
      _smaller = wasSmaller;
      _error = null;
      _step = _Step.review;
      _smallerError = 'I could not make it smaller now. Your plan stands as it was. Try again, or change it later under More, in Your plan.';
    });
    try {
      // The new days may be saved already while the plan is not: put back what the plan was built from.
      await supabase.from('profiles').update({'days_per_week': _days, 'session_minutes': _minutes}).eq('id', supabase.auth.currentUser!.id);
    } catch (_) {
      // Offline: then the smaller days did not reach the server either.
    }
  }

  /// When the coach is back. Contact that comes when it was promised is what makes it a coach.
  List<Widget> _whenWeTalk(BuildContext context) {
    final t = Theme.of(context).textTheme, now = DateTime.now();
    final back = nextLookBack(const [], now, now);
    return [
      Text('When we talk', style: t.titleMedium),
      const SizedBox(height: 8),
      _Fact('Every day', 'One thing to do, on Today. Tell me how it went, and I answer.'),
      _Fact('First days', 'A few more short questions, one a day at most.'),
      if (back != null) _Fact('Your week', 'We look back at it around ${lookBackDay(back, now)}, if you logged something in it.'),
      _Fact('Any time', 'Tap the small robot on any main page. That is Levlofit AI, me.'),
      const SizedBox(height: 24),
    ];
  }

  /// Coach review: where you are now, and what the engine found or changed, with sources.
  List<Widget> _reviewAnswers(BuildContext context) {
    final plan = _plan ?? const <String, dynamic>{};
    final snap = (plan['snapshot'] as Map?) ?? const {};
    final bmi = snap['bmi'] as Map?;
    final strengths = ((snap['strengths'] as List?) ?? const []).cast<String>();
    final gaps = ((snap['gaps'] as List?) ?? const []).cast<String>();
    final all = ((plan['review'] as List?) ?? const []).cast<Map<String, dynamic>>();
    // "See a doctor first" comes before the week, not at the end of the page.
    final (stops, findings) = (all.where((f) => f['level'] == 'stop').toList(), all.where((f) => f['level'] != 'stop').toList());
    String phase(Object? k) => _phases[k]?.$1 ?? '$k';
    final food = (plan['nutrition'] as Map?) ?? const {};
    return [
      for (final f in stops) ...[FindingCard(f), const SizedBox(height: 20)],
      // The agreement first: the week, whether it can be done, and when they talk. The numbers and reasons are below it.
      PlanWeek(plan: plan, minutes: _minutes, equipment: _gear, items: _items.toList()),
      if (_smallerError != null) ...[ErrorLine(_smallerError!), const SizedBox(height: 16)],
      if (!widget.goalsOnly) WeekAgreement(plan: plan, minutes: _minutes, onSmaller: _busy ? null : _makeSmaller),
      if (!widget.goalsOnly) ..._whenWeTalk(context),
      if (food['energyKcal'] is num) ...[Text('Your numbers', style: Theme.of(context).textTheme.titleMedium), const SizedBox(height: 10)],
      // The plan's own numbers, counting up as they arrive from the server (never worked out on the phone).
      if (food['energyKcal'] is num)
        Row(children: [
          for (final (value, label) in [
            ('${(food['energyKcal'] as num).round()}', 'kcal a day'),
            // The range the Food page aims for; one number while a doctor decides, where more is not better.
            if (food['proteinG'] case final num g) (plan['medicalHold'] == true || plan['foodHold'] == true || _health.contains('pregnancy') ? '${g.round()}' : '${(g * minProteinShare).round()}–${g.round()}', 'g protein'),
            if (plan['trainingDaysPerWeek'] is num) ('${plan['trainingDaysPerWeek']}', 'days a week'),
          ])
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Padding(padding: const EdgeInsets.only(right: 12), child: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: CountUp(value, style: monoNumber(context, size: 28)))),
                Text(label, style: Theme.of(context).textTheme.bodySmall),
              ]),
            ),
        ]),
      if (planInWords(plan) case final words?) ...[const SizedBox(height: 16), Text(words, style: Theme.of(context).textTheme.bodyLarge?.copyWith(height: 1.45))],
      if (food['energyKcal'] is num) const SizedBox(height: 24),
      PlanAhead(plan: plan),
      Text('Where you are now', style: Theme.of(context).textTheme.titleMedium),
      const SizedBox(height: 8),
      if (bmi != null) _Fact('BMI', '${bmi['value']}, ${bmi['category']}'),
      if (strengths.isNotEmpty) _Fact('Strengths', strengths.join(', ')),
      if (gaps.isNotEmpty) _Fact('Starting points', gaps.join(', ')),
      _Fact(
        'Your weight',
        plan['chosenWeightGoal'] == plan['weightGoal']
            ? phase(plan['weightGoal'])
            : '${phase(plan['weightGoal'])} (you chose ${phase(plan['chosenWeightGoal'])})',
      ),
      if (findings.isNotEmpty) ...[
        const SizedBox(height: 20),
        Text('What I found', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        for (final f in findings) ...[
          FindingCard(f),
          // The coach's advice, taken with one tap instead of a trip through the settings.
          if (f['id'] == 'underweight_gain') ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: _busy ? null : () {
                if (_goals.first == 'general') {
                  // The same as tapping the Gain weight tile: lifting too, at the experience they gave.
                  if (_level['general'] case final exp?) _level.putIfAbsent('bodybuilding', () => exp);
                  _pick(mainGoals.firstWhere((m) => m.weight == 'gain'));
                } else {
                  _weightGoal = 'gain'; // a sport or strength stays their main goal
                }
                _submit();
              },
              child: const Text('Change to Gain weight'),
            ),
          ],
          const SizedBox(height: 10),
        ],
      ],
    ];
  }

  void _back() {
    setState(() {
      _step = _steps[_index - 1];
      _error = null;
    });
    _toTop();
  }

  /// Every question starts at its title.
  void _toTop() {
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  Future<void> _submit() async {
    _toTop();
    setState(() {
      _step = _Step.build;
      _busy = true;
      _error = null;
    });
    final uid = supabase.auth.currentUser!.id;
    try {
      if (!widget.goalsOnly) {
        await _saveProfileAndDiet(uid);
      } else if (_weightGoal != null) {
        // The goals here also say what the weight should do ("Gain weight"), so it is saved with them.
        await supabase.from('profiles').update({'weight_goal': _weightGoal}).eq('id', uid);
      }
      await replaceGoals(
        [for (final g in _goals) {'goal': g, 'experience': _level[g]}],
        rpc: (goals) => supabase.rpc('replace_user_goals', params: {'p_goals': goals}),
        legacy: (goals) async {
          await supabase.from('user_goals').delete().eq('user_id', uid);
          await supabase.from('user_goals').insert([for (final (i, g) in goals.indexed) {...g, 'user_id': uid, 'priority': i + 1}]);
        },
      );
      // Levels from the level check replace the self-rating (0 to 3, as the goal_levels policy allows).
      final assessed = _assessLevels;
      if (assessed != null && !_assessSkipped) {
        await supabase.from('goal_levels').upsert([
          for (final g in _goals)
            if (assessed[g] != null) {'goal': g, 'level': assessed[g]!.clamp(0, 3), 'assessed_at': DateTime.now().toUtc().toIso8601String()},
        ]);
      }
      final res = await supabase.functions.invoke('generate-plan');
      _plan = ((res.data as Map)['plan'] as Map).cast<String, dynamic>();
      _step = _Step.review; // explain the plan before showing it
    } on FunctionException catch (e) {
      final details = e.details;
      _error = details is Map && details['error'] is String ? details['error'] as String : 'Could not build your plan. Try again.';
    } catch (_) {
      _error = 'Could not save your answers. Check your connection and try again.';
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _saveProfileAndDiet(String uid) async {
    final extra = constraintFields(trainingDays: _trainDays, trainingTime: _trainTime ?? 'varies', equipment: _equip, cookTime: _cookTime, messMeals: _mess.toList());
    await supabase
        .from('profiles')
        .update({
          'display_name': _name.text.trim(),
          'birth_year': int.parse(_birthYear.text),
          'sex': _sex,
          'height_cm': double.parse(_height.text),
          'weight_kg': double.parse(_weight.text),
          'weight_goal': _weightGoal,
          'equipment': _gear,
          'equipment_items': _gear == 'custom' ? _items.toList() : <String>[],
          'body_type': _bodyType,
          'days_per_week': _days,
          'session_minutes': _minutes,
          'daily_activity': _activityLevel,
          'sleep_hours': double.tryParse(_sleep.text),
          'health_flags': _health.where(_asksHealth).toList(),
          'injuries': _injuries.text.trim().isEmpty ? null : _injuries.text.trim(),
          ...extra.profile,
        })
        .eq('id', uid);
    await supabase.from('dietary_profiles').upsert({
      'user_id': uid,
      'diet_type': _diet,
      'budget_tier': _budget,
      'budget_max_inr': _budget == 'custom' ? dailyFromMonthly(int.parse(_monthly.text)) : null,
      'cuisine_region': _region,
      if (_cond.isNotEmpty) 'health_conditions': [for (final k in _foodConditions.keys) if (_cond.contains(k) && (k != 'pcos' || _sex != 'male')) k],
      'restrictions': _avoid.toList(),
      'other_restrictions': _other,
      'supplements': [if (_asksPowder && _powder != 'none') 'protein_powder'],
      'protein_powder': _asksPowder ? _powder : 'none', // set: asked at sign-up, so no check-in asks again
      ...extra.diet,
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final questions = _steps.length - 1;
    final canGoBack = _index > 0 && !_busy && _step != _Step.review;
    final canClose = widget.goalsOnly && _index == 0; // editing goals: leave without changes

    return PopScope(
      canPop: _index == 0 && !_busy,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && canGoBack) _back();
      },
      child: Scaffold(
        body: Column(children: [
          Expanded(
            child: LevelPage(
              tone: LevelTone.today,
              live: true,
              controller: _scroll,
              // Each answer brings the plan closer to level.
              off: _step == _Step.review ? 0 : 1 - _index / questions,
              kicker: switch (_step) { _Step.review => 'Your plan', _Step.build => 'Last step', 
                // Some goals answer the weight question too, so the count is only sure once a goal is picked.
                _ when !widget.goalsOnly && _index < 2 => '$_chapter, ${_index + 1} of about 12',
                _ when !widget.goalsOnly => '$_chapter, ${_index + 1} of $questions',
                _ => 'Question ${_index + 1} of $questions' },
              small: true,
              title: _question.title,
              subtitle: switch ([?_heard, ?_question.why].join(' ')) { '' => null, final s => s },
              leading: canGoBack
                  ? IconButton(tooltip: 'Back', color: LevelTone.today.ink, icon: const Icon(LvIcons.arrowLeft), onPressed: _back)
                  : canClose
                  ? IconButton(tooltip: 'Close', color: LevelTone.today.ink, icon: const Icon(LvIcons.x), onPressed: () => Navigator.pop(context))
                  : null,
              // First run only: a way out before the plan exists (Profile, with the same actions, comes after it).
              trailing: widget.goalsOnly
                  ? null
                  : PopupMenuButton<_AccountAction>(
                      tooltip: 'Account',
                      icon: Icon(LvIcons.userCircle, color: LevelTone.today.ink),
                      enabled: !_busy,
                      onSelected: (a) => a == _AccountAction.signOut ? signOutAndClearReminders() : confirmAndDeleteAccount(context),
                      itemBuilder: (_) => const [
                        PopupMenuItem(value: _AccountAction.signOut, child: Text('Sign out')),
                        PopupMenuItem(value: _AccountAction.delete, child: Text('Delete account')),
                      ],
                    ),
              children: [
                Column(key: ValueKey(_step), crossAxisAlignment: CrossAxisAlignment.stretch, children: _answers(context)),
              ],
            ),
          ),
          if (_step != _Step.build)
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 14),
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  if (_asked && _step != _Step.review)
                    if (_missing case final m?) Padding(padding: const EdgeInsets.only(bottom: 10), child: ErrorLine('Still to answer: ${m.what}.')),
                  FilledButton(
                    style: FilledButton.styleFrom(backgroundColor: c.secondary, foregroundColor: c.onSecondary, minimumSize: const Size(64, 54)),
                    onPressed: _step == _Step.review ? widget.onDone : _continue,
                    child: Text(switch (_step) {
                      _Step.review => 'See my first day',
                      _ when _lastQuestion => widget.goalsOnly ? 'Update my plan' : 'Build my plan',
                      _Step.extras when _goals.length == 1 && _goals.first == _main?.goals.first => 'Skip',
                      _ => 'Continue',
                    }),
                  ),
                ]),
              ),
            ),
        ]),
      ),
    );
  }

  /// The goal catalog, grouped by category in catalog order.
  /// The two ways to run. Running alone shows only for a body goal that is not about muscle or strength.
  Widget _runTiles(String own, int lifting) {
    final hybrid = isHybrid(_goals), alone = runsOnly(_goals);
    return Column(children: [
      ChoiceTile(title: 'Hybrid training', subtitle: styleWhat['hybrid'], selected: hybrid, enabled: hybrid || alone || _goals.length < 6, disabledNote: 'Six goals is the most', onTap: _toggleHybrid),
      if (own == 'general' || alone) ...[ // someone who saved running alone sees it ticked, whatever the body goal is now
        const SizedBox(height: 10),
        ChoiceTile(title: 'Running', subtitle: styleWhat['running'], selected: alone, enabled: alone || lifting == 0, disabledNote: 'With a strength style, choose Hybrid training', onTap: _toggleRunning),
      ],
    ]);
  }

  List<Widget> _goalList(BuildContext context, {required String? header, required Set<String> exclude, required Widget Function(_Goal) tileFor}) {
    final catalog = _catalog;
    if (catalog == null) {
      return [
        if (_catalogFailed) ...[
          const ErrorLine('Could not load the training styles. Check your connection, or skip: you can add them later.'),
          const SizedBox(height: 12),
          OutlinedButton(onPressed: _loadCatalog, child: const Text('Try again')),
        ] else
          const LinearProgressIndicator(minHeight: 4),
      ];
    }
    final shown = catalog.where((g) => !exclude.contains(g.id) && (!retiredGoals.contains(g.id) || widget.initialGoals.contains(g.id)));
    final widgets = <Widget>[
      if (header != null) ...[Text(header, style: Theme.of(context).textTheme.bodyMedium), const SizedBox(height: 12)],
    ];
    String? category;
    for (final g in shown) {
      if (g.category != category) {
        category = g.category;
        widgets.addAll([const SizedBox(height: 20), Text(category, style: Theme.of(context).textTheme.titleMedium), const SizedBox(height: 10)]);
      }
      widgets.addAll([tileFor(g), const SizedBox(height: 10)]);
    }
    return widgets;
  }

  List<Widget> _answers(BuildContext context) {
    const gap = SizedBox(height: 10);
    switch (_step) {
      case _Step.name:
        return [
          const FieldLabel('Your name'),
          TextField(
            controller: _name,
            autofocus: true,
            maxLength: 60,
            textCapitalization: TextCapitalization.words,
            autofillHints: const [AutofillHints.givenName],
            textInputAction: TextInputAction.next,
            onChanged: (_) => setState(() {}),
            onSubmitted: (_) => _canContinue ? _next() : null,
            decoration: const InputDecoration(counterText: ''),
          ),
        ];

      case _Step.primary:
        return [
          _Grid2([for (final m in mainGoals) ChoiceTile(compact: true, title: m.title, selected: _main == m, onTap: () => _pick(m))]),
          if (_main case final main?) ...[
            const SizedBox(height: 12),
            Semantics(liveRegion: true, child: Text(main.what, style: Theme.of(context).textTheme.bodyMedium)),
          ],
        ];

      case _Step.extras:
        final own = _main!.goals.first, lifting = _goals.where(_isLifting).where((g) => g != 'general').length;
        return _goalList(
          context,
          header: lifting > maxStrengthStyles
              ? 'I train three strength styles at a time. ${_nameOf(_goals.where(_isLifting).elementAt(maxStrengthStyles))} waits for a place unless you untick another.'
              : own == 'general'
              ? 'Or skip, and I give you full-body strength training.'
              : '${_nameOf(own)} is ${_goals.contains(own) ? 'in already' : 'the usual training'} for "${_main!.title}". Add others if you like.',
          // Strength training is what "Get stronger" and "General fitness" already are, so it is a style only for who has it.
          exclude: {'general', if (own != 'strength' && !_goals.contains('strength') && !widget.initialGoals.contains('strength')) 'strength'},
          tileFor: (g) => g.id == 'running' ? _runTiles(own, lifting) : ChoiceTile(
            title: g.name,
            subtitle: styleWhat[g.id],
            selected: _goals.contains(g.id),
            tag: _goals.length > 1 && _goals.first == g.id ? 'Leads' : null,
            enabled: _goals.contains(g.id) || _goals.length < 6 && (!_isLifting(g.id) || lifting < maxStrengthStyles),
            disabledNote: 'Three strength styles at a time is the most',
            onTap: () => _toggleStyle(g.id),
          ),
        );

      case _Step.experience:
        return [
          for (final g in _goals) ...[
            // "Muscle building" is no answer to "Gain weight": the plan of a body goal is strength training, so that is asked.
            Text(_trainingName(g), key: _part('level-$g'), style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 10),
            for (final MapEntry(key: e, value: (title, sub)) in _experience.entries) ...[
              ChoiceTile(title: title, subtitle: sub, selected: _level[g] == e, onTap: () => setState(() => _level[g] = e)),
              gap,
            ],
            const SizedBox(height: 14),
          ],
        ];

      case _Step.restrictions:
        return [
          if (!widget.goalsOnly) ...[
            FieldLabel('How you eat', key: _part('eat')),
            for (final MapEntry(key: d, value: (title, sub)) in _diets.entries) ...[
              ChoiceTile(
                title: title,
                subtitle: sub,
                selected: _diet == d,
                enabled: !(d == 'eggitarian' && _avoid.contains('egg')),
                disabledNote: 'Not available with an egg allergy',
                onTap: () => setState(() => _diet = d),
              ),
              gap,
            ],
            const SizedBox(height: 20),
            const FieldLabel('The food you eat most (pick one or more)'),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final (k, title, _) in regionOptions) _Pill(title, selected: regionSelected(_region, k), onTap: () => setState(() => _region = toggleRegion(_region, k))),
            ]),
            const SizedBox(height: 20),
            FieldLabel('Allergies or intolerances', key: _part('allergies')),
          ],
          ChoiceTile(
            title: 'None',
            subtitle: 'No allergies or intolerances',
            selected: _noRestrictions,
            onTap: () => setState(() {
              _noRestrictions = !_noRestrictions;
              if (_noRestrictions) {
                _avoid.clear();
                _other.clear();
              }
            }),
          ),
          const SizedBox(height: 20),
          Text('Or pick all that apply', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 12),
          for (final MapEntry(key: r, value: label) in allergyNames.entries) ...[
            ChoiceTile(
              title: label,
              selected: _avoid.contains(r),
              onTap: () => setState(() {
                _avoid.contains(r) ? _avoid.remove(r) : _avoid.add(r);
                _noRestrictions = false;
                if (r == 'egg' && _diet == 'eggitarian') _diet = null;
              }),
            ),
            gap,
          ],
          const SizedBox(height: 10),
          FieldLabel('Something else?', key: _part('other')),
          OtherFoods(
            input: _otherInput,
            other: _other,
            onTyped: () => setState(() {}),
            onAdd: _addOther,
            onRemove: (o) => setState(() => _other.remove(o)),
          ),
        ];

      case _Step.kitchen:
        const home = {'stove', 'pressure_cooker', 'blender', 'fridge'}, mess = {'breakfast', 'lunch', 'dinner'};
        return [
          ChoiceTile(
            title: 'A home kitchen',
            subtitle: 'Gas stove, pressure cooker, mixer and fridge',
            selected: _equip.containsAll(home),
            onTap: () => setState(() {
              _equip.containsAll(home) ? _equip.removeAll(home) : _equip.addAll(home);
              _noKitchen = false;
            }),
          ),
          gap,
          ChoiceTile(
            title: 'A hostel or PG mess',
            subtitle: 'Breakfast, lunch and dinner come from the mess',
            selected: _mess.containsAll(mess),
            onTap: () => setState(() {
              final on = !_mess.containsAll(mess);
              on ? _mess.addAll(mess) : _mess.removeAll(mess);
              _noKitchen = on && _equip.isEmpty; // a kettle or stove picked below still counts
            }),
          ),
          const SizedBox(height: 20),
          const FieldLabel('What you can cook with yourself'),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (k, title) in kitchenEquipmentOptions)
              _Pill(title, selected: _equip.contains(k), onTap: () => setState(() {
                _equip.contains(k) ? _equip.remove(k) : _equip.add(k);
                _noKitchen = false;
              })),
            _Pill('Nothing to cook with', selected: _noKitchen, onTap: () => setState(() {
              _noKitchen = !_noKitchen;
              if (_noKitchen) _equip.clear();
            })),
          ]),
          const SizedBox(height: 20),
          const FieldLabel('Which meals come from a mess'),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (k, title) in messMealOptions)
              _Pill(title, selected: _mess.contains(k), onTap: () => setState(() => _mess.contains(k) ? _mess.remove(k) : _mess.add(k))),
          ]),
        ];

      case _Step.assess:
        final t = Theme.of(context).textTheme;
        final c = Theme.of(context).colorScheme;
        return [
          for (final turn in _assessTurns)
            Align(
              alignment: turn.role == 'user' ? Alignment.centerRight : Alignment.centerLeft,
              child: Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                constraints: const BoxConstraints(maxWidth: 320),
                decoration: BoxDecoration(
                  color: turn.role == 'user' ? c.secondary : c.surfaceContainerHigh,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Text(turn.content, style: t.bodyMedium?.copyWith(color: turn.role == 'user' ? c.onSecondary : c.onSurface, height: 1.4)),
              ),
            ),
          if (_assessBusy) const Padding(padding: EdgeInsets.symmetric(vertical: 8), child: LinearProgressIndicator(minHeight: 3)),
          if (_assessError != null) ...[ErrorLine(_assessError!), gap],
          if (_assessLevels != null) ...[
            Text('Your starting levels', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 6),
            for (final g in _goals) Text('${_nameOf(g)}: Level ${_assessLevels![g]}', style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600)),
            const SizedBox(height: 6),
            Text('You can move up any time by passing the level check in Train.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ] else if (!_assessSkipped) ...[
            Row(children: [
              Expanded(
                child: TextField(
                  controller: _assessInput,
                  enabled: !_assessBusy && _assessTurns.isNotEmpty,
                  textInputAction: TextInputAction.send,
                  maxLength: 600,
                  decoration: const InputDecoration(hintText: 'Your answer', counterText: ''),
                  onSubmitted: (v) {
                    if (v.trim().isEmpty || _assessBusy) return;
                    _assessInput.clear();
                    _assessSend(v.trim());
                  },
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filled(
                tooltip: 'Send',
                onPressed: _assessBusy
                    ? null
                    : () {
                        if (_assessTurns.isEmpty) {
                          _assessSend(null);
                          return;
                        }
                        final v = _assessInput.text.trim();
                        if (v.isEmpty) return;
                        _assessInput.clear();
                        _assessSend(v);
                      },
                icon: Icon(_assessTurns.isEmpty ? LvIcons.arrowsClockwise : LvIcons.arrowUp),
              ),
            ]),
            TextButton(
              onPressed: _assessBusy ? null : () => setState(() => _assessSkipped = true),
              child: const Text('Skip and use my own ratings'),
            ),
          ] else
            Text('Your own ratings will be used. The plan still checks your body numbers.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        ];

      case _Step.diet:
        return [
          FieldLabel('What you spend on food', key: _part('budget')),
          for (final (k, title, sub) in [for (final (k, title, sub) in budgetOptions) (k, title, budgetFoods(sub, _diet)), ('custom', 'My own amount', 'Enter what you spend on food in a month')]) ...[
            ChoiceTile(title: title, subtitle: sub, selected: _budget == k, onTap: () => setState(() => _budget = k)),
            gap,
          ],
          if (_budget == 'custom') ...[
            TextField(
              controller: _monthly,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(labelText: 'Food budget for a month', prefixText: 'Rs ', suffixText: 'a month', helperText: 'At least Rs 900'),
            ),
            gap,
          ],
          if (_equip.isNotEmpty) ...[
            const SizedBox(height: 20),
            const FieldLabel('Time you have to cook a meal'),
            for (final (k, title, sub) in cookTimeOptions) ...[
              ChoiceTile(title: title, subtitle: sub, selected: _cookTime == k, onTap: () => setState(() => _cookTime = k)),
              gap,
            ],
          ],
          if (_asksPowder) ...[
            const SizedBox(height: 20),
            FieldLabel('Do you use a protein powder?', key: _part('powder')),
            Wrap(spacing: 8, runSpacing: 8, children: [
              _Pill('No, food only', selected: _powder == 'none', onTap: () => setState(() => _powder = 'none')),
              for (final k in powderChoices(_keptOut)) _Pill(powderShort[k]!, selected: _powder == k, onTap: () => setState(() => _powder = k)),
            ]),
            const SizedBox(height: 10),
            Text(
              'Food comes first, and you do not need a powder. If you use one, I plan one scoop a day and build your meals around it. You can change this any day.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
            ),
          ],
        ];

      case _Step.body:
        final digits = [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))];
        String? range(String? v, num min, num max, String what) {
          final n = num.tryParse(v ?? '');
          return n == null || n < min || n > max ? 'Enter $what between $min and $max' : null;
        }
        return [
          Form(
            key: _bodyForm,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const FieldLabel('Year of birth'),
                TextFormField(
                  controller: _birthYear,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(4)],
                  decoration: InputDecoration(hintText: '${_thisYear - 25}', helperText: 'For adults 18 to 80. We only ask the year, so we count the youngest age you could be.', helperMaxLines: 3),
                  // Only the year is stored, so 18 is certain only for those born 19 years ago or earlier (generate-plan checks the same).
                  validator: (v) => range(v, _thisYear - 81, _thisYear - 19, 'a year'),
                ),
                const SizedBox(height: 20),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          FieldLabel(_ftIn ? 'Height in feet' : 'Height in cm'),
                          if (_ftIn)
                            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Expanded(
                                child: TextFormField(
                                  key: const ValueKey('feet'),
                                  controller: _feet,
                                  keyboardType: TextInputType.number,
                                  inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(1)],
                                  onChanged: (_) => setState(_fromFeet),
                                  // The unit shows in the empty box too: a suffix alone waits for the first digit.
                                  decoration: InputDecoration(hintText: 'ft', suffixText: _feet.text.isEmpty ? null : 'ft', errorMaxLines: 4),
                                  validator: (_) => range(_height.text, 120, 230, '') == null ? null : 'Enter 4 to 7 ft, and 0 to 11 in',
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: TextFormField(
                                  key: const ValueKey('inches'),
                                  controller: _inches,
                                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                                  inputFormatters: digits,
                                  onChanged: (_) => setState(_fromFeet),
                                  decoration: InputDecoration(hintText: 'in', suffixText: _inches.text.isEmpty ? null : 'in'),
                                ),
                              ),
                            ])
                          else
                            TextFormField(
                              controller: _height,
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                              inputFormatters: digits,
                              decoration: const InputDecoration(suffixText: 'cm'),
                              validator: (v) => range(v, 120, 230, 'cm'),
                            ),
                          TextButton(
                            style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(48, 48), alignment: Alignment.centerLeft),
                            onPressed: () => setState(() {
                              _ftIn = !_ftIn;
                              final total = (double.tryParse(_height.text) ?? 0) / 2.54;
                              if (!_ftIn || total <= 0) return;
                              final inches = total.round();
                              _feet.text = '${inches ~/ 12}';
                              _inches.text = '${inches % 12}';
                            }),
                            child: Text(_ftIn ? 'Use cm' : 'Use feet and inches'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const FieldLabel('Weight in kg'),
                          TextFormField(
                            controller: _weight,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            inputFormatters: digits,
                            decoration: const InputDecoration(suffixText: 'kg'),
                            validator: (v) => range(v, 30, 250, 'kg'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          FieldLabel('Sex, for the energy formula', key: _part('sex')),
          _Grid2([
            for (final MapEntry(key: s, value: label) in _sexes.entries) ChoiceTile(title: label, selected: _sex == s, onTap: () => setState(() => _sex = s)),
          ]),
          const SizedBox(height: 20),
          const FieldLabel('Your build right now (optional, your own words)'),
          for (final MapEntry(key: b, value: (title, sub)) in buildOptions.entries) ...[
            ChoiceTile(title: title, subtitle: sub, selected: _bodyType == b, onTap: () => setState(() => _bodyType = _bodyType == b ? null : b)),
            gap,
          ],
        ];

      case _Step.phase:
        return [
          for (final MapEntry(key: w, value: (title, sub)) in _phases.entries) ...[
            ChoiceTile(title: title, subtitle: sub, selected: _weightGoal == w, onTap: () => setState(() => _weightGoal = w)),
            gap,
          ],
        ];

      case _Step.schedule:
        return [
          FieldLabel('Days a week you can train', key: _part('days')),
          // One row for the whole week, on every phone width.
          Row(children: [
            for (var d = 1; d <= 7; d++) ...[
              if (d > 1) const SizedBox(width: 6),
              Expanded(child: _Pill('$d', tight: true, selected: _days == d, onTap: () => setState(() => _days = d))),
            ],
          ]),
          const SizedBox(height: 20),
          FieldLabel('Time per session', key: _part('minutes')),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [for (final m in _minuteOptions) _Pill('$m min', selected: _minutes == m, onTap: () => setState(() => _minutes = m))],
          ),
          const SizedBox(height: 20),
          FieldLabel('When you usually train', key: _part('when')),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (k, label) in trainingTimeOptions) _Pill(label, selected: _trainTime == k, onTap: () => setState(() => _trainTime = k)),
          ]),
          const SizedBox(height: 20),
          FieldLabel('Outside training, your day is', key: _part('day')),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final MapEntry(key: k, value: label) in _dayActivity.entries) _Pill(label, selected: _activityLevel == k, onTap: () => setState(() => _activityLevel = k)),
          ]),
        ];

      case _Step.health:
        return [
          ChoiceTile(
            title: 'None of these conditions',
            subtitle: 'An injury or pain goes in the box below.',
            selected: _noHealth,
            onTap: () => setState(() {
              _noHealth = !_noHealth;
              if (_noHealth) {
                _health.clear();
                _cond.clear();
              }
            }),
          ),
          const SizedBox(height: 16),
          // Pregnancy and a recent birth are asked only of women (on-screen test 2026-12-22 showed them to men).
          for (final MapEntry(key: h, value: label) in _healthScreen.entries)
            if (_asksHealth(h)) ...[
            ChoiceTile(
              title: label,
              selected: _health.contains(h),
              onTap: () => setState(() {
                _health.contains(h) ? _health.remove(h) : _health.add(h);
                _noHealth = false;
              }),
            ),
            gap,
          ],
          const SizedBox(height: 10),
          const FieldLabel('Any of these? They matter for your food (optional)'),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final MapEntry(key: k, value: label) in _foodConditions.entries)
              if (k != 'pcos' || _sex != 'male')
                _Pill(label, selected: _cond.contains(k), onTap: () => setState(() {
                  _cond.contains(k) ? _cond.remove(k) : _cond.add(k);
                  _noHealth = false;
                  // Kidney disease is a medical condition for the exercise screen too: light training until a doctor agrees.
                  if (k == 'kidney' && _cond.contains(k)) _health.add('other_medical');
                })),
          ]),
          const SizedBox(height: 20),
          FieldLabel('Any injury or pain to work around? (optional)', key: _part('injury')),
          TextField(
            controller: _injuries,
            scrollPadding: _hintRoom,
            maxLength: 300,
            maxLines: 2,
            textCapitalization: TextCapitalization.sentences,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              hintText: 'e.g. left knee hurts on stairs',
              helperText: (readInjury(_injuries.text)?.unmatched ?? false) ? 'Name the body part in English, such as knee, shoulder or lower back.' : null,
              helperMaxLines: 2,
              errorText: inEnglishLetters(_injuries.text) ? null : 'Write this in English, for example: left knee hurts.',
              errorMaxLines: 2,
            ),
          ),
        ];

      case _Step.equipment:
        return [
          for (final MapEntry(key: e, value: (title, sub)) in _equipment.entries) ...[
            ChoiceTile(title: title, subtitle: sub, selected: _gear == e, onTap: () => setState(() => _gear = e)),
            gap,
          ],
          if (_gear == 'custom') ...[
            const SizedBox(height: 10),
            FieldLabel('What do you have?', key: _part('items')),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final item in {..._equipmentItems, ..._items})
                  _Pill(item, selected: _items.contains(item), onTap: () => setState(() => _items.contains(item) ? _items.remove(item) : _items.add(item))),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: TextField(
                    controller: _itemInput,
                    maxLength: 40,
                    textInputAction: TextInputAction.done,
                    onSubmitted: (_) => _addItem(),
                    decoration: const InputDecoration(hintText: 'Something else, e.g. parallettes', counterText: ''),
                  ),
                ),
                const SizedBox(width: 10),
                SizedBox(
                  height: 48,
                  child: OutlinedButton(onPressed: _addItem, child: const Text('Add')),
                ),
              ],
            ),
          ],
        ];

      case _Step.review:
        return _reviewAnswers(context);

      case _Step.build:
        return [
          if (_busy) ...[
            const LinearProgressIndicator(minHeight: 4),
            const SizedBox(height: 24),
            // What happens to their answers now. Each line is a real part of the build; no made-up progress.
            for (final s in [
              'Your health answers, before anything else',
              'Your energy and protein, from your numbers',
              if (_equipment[_gear]?.$1 case final place?) 'Moves for: ${place.toLowerCase()}',
              if (_days != null && _minutes != null) 'What fits in $_days ${_days == 1 ? 'day' : 'days'} of $_minutes minutes',
              if (_avoid.isNotEmpty || _other.isNotEmpty) 'Your allergies, kept out of every meal',
            ])
              Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(s, style: Theme.of(context).textTheme.bodyLarge)),
          ],
          if (_error != null) ...[
            ErrorLine(_error!),
            const SizedBox(height: 20),
            FilledButton(onPressed: _submit, child: const Text('Try again')),
            const SizedBox(height: 8),
            TextButton(onPressed: () => setState(() => _step = _steps[_steps.length - 2]), child: const Text('Review my answers')),
          ],
        ];
    }
  }
}

enum _AccountAction { signOut, delete }

class _Grid2 extends StatelessWidget {
  const _Grid2(this.children);
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (var i = 0; i < children.length; i += 2) ...[
        if (i > 0) const SizedBox(height: 10),
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: children[i]),
              const SizedBox(width: 10),
              Expanded(child: i + 1 < children.length ? children[i + 1] : const SizedBox()),
            ],
          ),
        ),
      ],
    ],
  );
}

/// One answer to pick: a wide row, 56 px or taller; picked = filled dark with an orange tick.
class ChoiceTile extends StatelessWidget {
  const ChoiceTile({
    super.key,
    required this.title,
    required this.selected,
    required this.onTap,
    this.subtitle,
    this.tag,
    this.enabled = true,
    this.disabledNote,
    this.compact = false,
  });
  final String title;
  final String? subtitle, tag, disabledNote;
  final bool selected, enabled;
  final bool compact; // half-width tiles: tighter sides, and the tick only takes room once it shows
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final fg = selected ? c.onSecondary : c.onSurface;
    final sub = selected ? c.onSecondary.withValues(alpha: 0.75) : c.onSurfaceVariant;
    final note = !enabled ? disabledNote : null;

    return Semantics(
      button: true,
      selected: selected,
      enabled: enabled,
      child: Opacity(
        opacity: enabled ? 1 : 0.5,
        child: Pressable(
          child: Material(
            color: selected ? c.secondary : c.surface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(color: selected ? c.secondary : c.outline, width: 1.5),
            ),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: enabled
                  ? () {
                      HapticFeedback.selectionClick();
                      onTap();
                    }
                  : null,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 56),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: compact ? 12 : 16, vertical: compact ? 8 : 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            // One long word (Intermediate) shrinks to fit a narrow tile instead of breaking mid-word.
                            if (title.contains(' ')) Text(title, style: t.titleMedium?.copyWith(color: fg))
                            else FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text(title, maxLines: 1, style: t.titleMedium?.copyWith(color: fg))),
                            if (subtitle != null) Text(subtitle!, style: t.bodySmall?.copyWith(color: sub)),
                            if (note != null) Text(note, style: t.bodySmall?.copyWith(color: sub)),
                          ],
                        ),
                      ),
                      if (tag != null)
                        Container(
                          margin: const EdgeInsets.only(left: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(color: accent, borderRadius: BorderRadius.circular(6)),
                          child: Text(tag!, style: monoLabel(context).copyWith(color: graphite)),
                        ),
                      // The check pops in on the brand ease instead of appearing.
                      if (!compact || selected) AnimatedScale(
                        scale: selected ? 1 : 0,
                        duration: motion(context, Motion.long),
                        curve: selected ? spring : Curves.easeInCubic,
                        child: Padding(
                          padding: EdgeInsets.only(left: compact ? 4 : 8),
                          child: Icon(LvIcons.check, size: compact ? 18 : 22, color: Theme.of(context).brightness == Brightness.dark ? fg : accent),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// One coach-review finding: level tag, title, reason and source. Also used on the dashboard.
class FindingCard extends StatefulWidget {
  const FindingCard(this.finding, {super.key});
  final Map<String, dynamic> finding;

  @override
  State<FindingCard> createState() => _FindingCardState();
}

class _FindingCardState extends State<FindingCard> {
  bool _source = false;

  static const _labels = {'stop': 'See a doctor first', 'change': 'Changed', 'advice': 'Advice', 'info': 'Note'};

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final finding = widget.finding;
    final level = finding['level'] as String? ?? 'info';
    final strong = level == 'stop' || level == 'change';
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: c.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: level == 'stop' ? c.error : (strong ? c.onSurface : c.outline), width: strong ? 1.5 : 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(_labels[level] ?? 'Note', style: monoLabel(context).copyWith(color: level == 'stop' ? c.error : null)),
          const SizedBox(height: 6),
          Text(finding['title'] as String? ?? '', style: t.titleMedium),
          const SizedBox(height: 6),
          Text(finding['why'] as String? ?? '', style: t.bodyMedium),
          if (finding['source'] case final String source)
            _source
                ? Padding(padding: const EdgeInsets.only(top: 8), child: Text('Source: $source', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)))
                : TextButton(
                    style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(48, 48), alignment: Alignment.centerLeft),
                    onPressed: () => setState(() => _source = true),
                    child: const Text('Show source'),
                  ),
        ],
      ),
    );
  }
}

/// The plan was built with a warning sign on the health screen, so no session opens yet (plan-engine.ts, DOCTOR_FIRST).
bool _lockedPlan(Map plan) => ((plan['review'] as List?) ?? const []).any((f) => f is Map && f['id'] == 'medical_clearance' && f['title'] == 'See a doctor before you train');

/// The plan in a coach's words: the goal, what they burn and what they eat, and what to do this week. Every number is the
/// plan's own. Null for a plan without the energy working (before engine 3.5).
String? planInWords(Map<String, dynamic> plan) {
  final food = (plan['nutrition'] as Map?) ?? const {}, burn = (food['energy'] as Map?)?['maintenanceKcal'], eat = food['energyKcal'], goal = plan['weightGoal'];
  if (burn is! num || eat is! num) return null;
  final off = (eat - burn).round();
  final what = off == 0
      ? 'You use about ${burn.round()} kcal a day, and I set your food to the same, so your weight holds while you train.'
      : 'You use about ${burn.round()} kcal a day. I set your food to ${eat.round()}, which is ${off.abs()} ${off > 0 ? 'more, so you gain' : 'less, so the fat goes and the muscle stays'}.';
  // Kidney disease: the Food page plans no meals, so nothing here may send them to eat more.
  if (((plan['review'] as List?) ?? const []).any((f) => f is Map && f['id'] == 'kidney_protein')) return '$what Ask your kidney doctor or a renal dietitian before you change what you eat.';
  final week = _lockedPlan(plan)
      ? 'See a doctor before you train. Your sessions open once you tell me, on Today, that a doctor has cleared you. Until then, eat your meals. That is enough to start.'
      : plan['medicalHold'] == true
      ? 'If you have not seen a doctor yet, do that before you train. Keep every session light until they have cleared you, and eat your meals. That is enough to start.'
      : !const {'cut', 'bulk', 'gain'}.contains(goal)
      ? 'This week, do the sessions and eat your meals. That is enough to start.'
      : goal == 'gain'
          ? 'This week, eat every planned meal, the snack too, and split a meal in two if you get full. Do the sessions, and weigh yourself on two or three mornings.'
          : 'This week, do the sessions, eat your meals, and weigh yourself on two or three mornings.';
  return '$what $week';
}

/// The box for a food that has no tile: at sign-up and in Build my plate.
class OtherFoods extends StatelessWidget {
  const OtherFoods({super.key, required this.input, required this.other, required this.onTyped, required this.onAdd, required this.onRemove});
  final TextEditingController input;
  final List<String> other;
  final VoidCallback onTyped, onAdd;
  final ValueChanged<String> onRemove;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: TextField(
              controller: input,
              scrollPadding: _hintRoom,
              maxLength: 40,
              textCapitalization: TextCapitalization.sentences,
              textInputAction: TextInputAction.done,
              enabled: other.length < 10,
              onChanged: (_) => onTyped(),
              onSubmitted: (_) => onAdd(),
              decoration: InputDecoration(
                hintText: 'e.g. sesame, mustard, kiwi',
                counterText: '',
                helperText: 'Use its English name, so I can find it in every meal.',
                helperMaxLines: 2,
                errorText: inEnglishLetters(input.text) ? null : 'Write the food in English, for example sesame.',
                errorMaxLines: 2,
              ),
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(height: 48, child: OutlinedButton(onPressed: onAdd, child: const Text('Add'))),
        ]),
        if (other.where((o) => !knownFood(o)).firstOrNull case final odd?) ...[
          const SizedBox(height: 8),
          Text('I do not know "$odd". If that is not its English name, remove it and write it in English, so I can keep it out of your meals.', style: Theme.of(context).textTheme.bodySmall),
        ],
        if (other.isNotEmpty) ...[
          const SizedBox(height: 12),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final o in other)
              InputChip(
                label: Text(o),
                onDeleted: () => onRemove(o),
                deleteButtonTooltipMessage: 'Remove $o',
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
          ]),
        ],
      ]);
}

/// Whether an allergy they typed holds an English food name. Not a block: a rare food is kept as they wrote it.
bool knownFood(String text) => tagsFromWords([text]).isNotEmpty || RegExp(
      r'\b(?:milk|dairy|lactose|whey|casein|paneer|curd|dahi|yog(?:h)?urt|cheese|butter|ghee|cream|eggs?|peanuts?|groundnuts?|nuts?|almonds?|cashews?|walnuts?|pistachios?|hazelnuts?|soya?|tofu|gluten|wheat|barley|rye|oats?|maida|roti|bread|rice|corn|maize|millets?|fish|salmon|tuna|sardines?|prawns?|shrimps?|crabs?|lobster|squid|shellfish|seafood|chicken|mutton|lamb|meat|turkey|duck|sesame|mustard|celery|fenugreek|cumin|coriander|turmeric|ginger|garlic|onions?|chil+i(?:es)?|pepper|cinnamon|kiwis?|mango(?:es)?|bananas?|apples?|oranges?|lemons?|citrus|grapes?|papayas?|pineapples?|strawberr(?:y|ies)|berr(?:y|ies)|watermelon|melon|peach(?:es)?|guavas?|pomegranates?|dates?|figs?|raisins?|avocados?|coconuts?|tomato(?:es)?|potato(?:es)?|brinjal|eggplant|aubergine|okra|spinach|mushrooms?|cabbage|cauliflower|broccoli|carrots?|beetroot|cucumber|peas?|beans?|lentils?|dal|chickpeas?|chana|rajma|legumes?|pulses?|seeds?|sunflower|flax(?:seeds?)?|chia|honey|sugar|chocolate|cocoa|coffee|tea|vinegar|yeast|alcohol|msg|spicy|fruits?|vegetables?)\b',
      caseSensitive: false,
    ).hasMatch(text);

/// What the coach says after the health question. "None of those" only when nothing at all was told: an injury goes in a
/// box of its own beside "None of these conditions".
@visibleForTesting
String heardHealth({required bool none, required String injury}) => none && injury.trim().isEmpty ? 'None of those: good to know.' : 'Thank you for telling me.';

/// The plan is agreed, not handed over: a coach asks whether it can be done, and makes it smaller when it cannot. Not where
/// a doctor decides what is safe (medicalHold).
class WeekAgreement extends StatefulWidget {
  const WeekAgreement({super.key, required this.plan, required this.minutes, required this.onSmaller});
  final Map<String, dynamic> plan;
  final int? minutes;
  final void Function({int? days, int? minutes})? onSmaller;

  @override
  State<WeekAgreement> createState() => _WeekAgreementState();
}

class _WeekAgreementState extends State<WeekAgreement> {
  String? _sure; // yes, mostly or no

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final days = widget.plan['trainingDaysPerWeek']; // what it trains, which can be fewer than they offered
    if (widget.plan['medicalHold'] == true || days is! int) return const SizedBox.shrink();
    final shorter = _minuteOptions.where((m) => m < (widget.minutes ?? 0)).lastOrNull, take = widget.onSmaller;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Can you do this week?', style: t.titleMedium),
      const SizedBox(height: 4),
      Text('A normal week, not your best one.', style: t.bodyMedium),
      const SizedBox(height: 10),
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final (k, label) in const [('yes', 'Yes'), ('mostly', 'Mostly'), ('no', 'Not sure')]) _Pill(label, selected: _sure == k, onTap: () => setState(() => _sure = k)),
      ]),
      if (_sure != null) ...[
        const SizedBox(height: 12),
        Semantics(
          liveRegion: true,
          child: Text(
            _sure == 'yes'
                ? 'Good. Then that is what we agreed.'
                : days <= 1 && shorter == null
                    ? 'It is as small as it gets. Do the first session, then tell me how it went.'
                    : _sure == 'mostly'
                        ? 'That is enough to start. Or we make it smaller now.'
                        : 'Then we make it smaller. You can add it back any day.',
            style: t.bodyMedium,
          ),
        ),
        if (_sure != 'yes') ...[
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            if (days > 1) OutlinedButton(onPressed: take == null ? null : () => take(days: days - 1), child: Text('${days - 1} ${days == 2 ? 'day' : 'days'} a week')),
            if (shorter != null) OutlinedButton(onPressed: take == null ? null : () => take(minutes: shorter), child: Text('$shorter minutes a session')),
          ]),
        ],
      ],
      const SizedBox(height: 24),
    ]);
  }
}

/// The first week, day by day, as Train will show it (weekPlan).
class PlanWeek extends StatelessWidget {
  const PlanWeek({super.key, required this.plan, this.minutes, this.equipment, this.items = const []});
  final Map<String, dynamic> plan;
  final int? minutes;
  final String? equipment;
  final List<String> items;

  static const _days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    if (plan['goals'] is! List) return const SizedBox.shrink();
    final week = weekPlan(plan, sessionMinutes: minutes, estimate: sessionEstimator(tierFor(equipment, items), kitFor(equipment, items)));
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Your week', style: t.titleMedium),
      const SizedBox(height: 8),
      for (final d in week.days.keys.toList()..sort())
        _Fact(_days[d - 1], ['${week.days[d]!['name'] ?? week.days[d]!['goal']}', if (minutes != null) '$minutes min'].join(', ')),
      Text(plan['medicalHold'] == true ? 'The other days are for rest and sleep.' : 'The other days are for rest, sleep and an easy walk.', style: t.bodyMedium),
      const SizedBox(height: 24),
    ]);
  }
}

/// What to expect and when, and the first step to reach. Every line is the plan's own (timeline, roadmap); nothing is
/// worked out here.
class PlanAhead extends StatelessWidget {
  const PlanAhead({super.key, required this.plan});
  final Map<String, dynamic> plan;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    if (plan['goals'] is! List) return const SizedBox.shrink();
    final timeline = (plan['timeline'] as Map?) ?? const {};
    final change = timeline['weightChange'] as Map?;
    final expect = ((timeline['expectations'] as List?) ?? const []).cast<Map>();
    final step = (((plan['roadmap'] as Map?)?['steps'] as List?) ?? const []).cast<Map>().firstOrNull;
    final kg = ((change?['kgPerWeek'] as List?) ?? const []).cast<num>();
    String short(num x) => x == 0.25 ? '0.25' : x.toStringAsFixed(1); // the weight gain aim, as the coach says it everywhere else
    Widget line(String s) => Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(s, style: t.bodyMedium));
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      if (kg.length == 2 || expect.isNotEmpty) ...[
        Text('What to expect', style: t.titleMedium),
        const SizedBox(height: 8),
        if (kg.length == 2) line('Weight: about ${short(kg.first)} to ${short(kg.last)} kg ${change!['direction'] == 'loss' ? 'down' : 'up'} a week. ${change['why']}'),
        for (final e in expect) line('${e['text']}'),
        const SizedBox(height: 12),
      ],
      if (step != null) ...[
        Text('Your first step', style: t.titleMedium),
        const SizedBox(height: 8),
        if (_lockedPlan(plan))
          line('See a doctor and show them this plan. Your sessions open once you tell me, on Today, that a doctor has cleared you.')
        else if (plan['medicalHold'] == true)
          line('Ask your doctor which training is safe for you, and show them your meals. Until then keep to these light sessions and add nothing.')
        else ...[
          line('${step['focus']}'),
          line('You move on when: ${step['moveOnWhen']}'),
        ],
        const SizedBox(height: 12),
      ],
    ]);
  }
}

class _Fact extends StatelessWidget {
  const _Fact(this.label, this.value);
  final String label, value;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 130,
            child: Text(label, style: t.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
          ),
          Expanded(
            child: Text(value, style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}

/// Compact choice for short options (days, minutes, equipment items). Min 44 px touch target.
class _Pill extends StatelessWidget {
  const _Pill(this.label, {required this.selected, required this.onTap, this.tight = false});
  final bool tight; // one of several sharing a row: no side padding
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: selected ? c.secondary : c.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: selected ? c.secondary : c.outline),
        ),
        child: InkWell(
          customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48, minWidth: 48),
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: tight ? 0 : 14, vertical: 10),
              // Centred in the 48 dp box, and no wider than its word.
              child: Center(
                widthFactor: tight ? null : 1,
                heightFactor: 1,
                child: Text(
                  label,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.labelLarge?.copyWith(color: selected ? c.onSecondary : c.onSurface),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
