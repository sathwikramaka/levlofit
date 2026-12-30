// Training sessions with real moves: which exercises a goal's session uses, how much of each, and the screens
// that show them as animated GIFs. Doses follow the Handbook chapter "Sets, reps and progress" (ACSM 2026):
// 2 to 3 sets per lift, a rep range such as 8 to 12, ending sets with 1 to 3 reps in reserve ([repsLeft]).
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show PostgrestException;
import 'package:wakelock_plus/wakelock_plus.dart';

import 'exercise_guide.dart';
import 'exercises.dart';
import 'icons.dart';
import 'kept_logs.dart';
import 'kept_sets.dart';
import 'main.dart';
import 'progression.dart';
import 'reminders.dart';
import 'level.dart';
import 'run_plan.dart';
import 'run_screen.dart';
import 'motion_widgets.dart' show RestRing;
import 'plates.dart';
import 'session_recap.dart';
import 'theme.dart';
import 'week_schedule.dart' show Json, WeekPlan, addOnMinutes;
import 'workout_prefs.dart';

enum Tier { none, home, gym }

/// What the user trains with: gym, home dumbbells, or nothing.
Tier tierFor(String? equipment, List<dynamic>? items) => switch (equipment) {
      'gym' => Tier.gym,
      'home' => Tier.home,
      'custom' => (kitFor(equipment, items) ?? const {}).any((k) => k == Kit.dumbbells || k == Kit.kettlebell) ? Tier.home : Tier.none,
      _ => Tier.none,
    };

/// Single pieces of kit the sessions care about, read from the user's own kit list.
enum Kit { dumbbells, kettlebell, pullUpBar, dipBars, bands, bench, barbell }

/// The kit a user listed. Null when it is unknown (gym, the home preset, or no answer): sessions then stay exactly
/// as they were. 'none' means no kit at all. Custom items are matched case-insensitively ("Pull-up bar", "dumbbells").
Set<Kit>? kitFor(String? equipment, List<dynamic>? items) => switch (equipment) {
      'none' => <Kit>{},
      'custom' => {for (final i in items ?? const []) ?_kitWord('$i'.toLowerCase())},
      _ => null,
    };

/// [kitFor] from a profile row.
Set<Kit>? kitOf(Map<String, dynamic> profile) => kitFor(profile['equipment'] as String?, profile['equipment_items'] as List?);

Kit? _kitWord(String s) => s.contains('dumbbell')
    ? Kit.dumbbells
    : s.contains('kettlebell')
        ? Kit.kettlebell
        : RegExp(r'pull[- ]?up|chin[- ]?up').hasMatch(s)
            ? Kit.pullUpBar
            : s.contains('dip')
                ? Kit.dipBars
                : s.contains('band')
                    ? Kit.bands
                    : s.contains('bench')
                        ? Kit.bench
                        : s.contains('barbell')
                            ? Kit.barbell
                            : null;

/// Moves that need one piece of kit, and the swap used when the user's kit list does not include it. Every swap is a
/// move these sessions already use, so it has a working animation, and it trains the same pattern.
const kitSwaps = {
  'lBDjFxJ': (Kit.pullUpBar, 'bZGHsAZ'), // pull-up -> inverted row (a sturdy table or low bar)
  '9WTm7dq': (Kit.dipBars, 'x6KpKpq'), // dip -> close-grip push-up (the triceps again; an incline one was easier than the person can do)
  'SpYC0Kp': (Kit.bench, 'I4hDWkc'), // dumbbell bench press -> push-up
  'ns0SIbU': (Kit.bench, 'B1EVP9F'), // dumbbell incline bench press -> incline push-up (a table or wall will do)
  'I3tsCnC': (Kit.pullUpBar, 'iny3m5y'), // hanging leg raise -> dead bug (core, without a bar)
  'uTBt1HV': (Kit.pullUpBar, 'wd4ds3s'), // scapular pull-up -> standing row
  'HMzLjXx': (Kit.pullUpBar, 'bZGHsAZ'), // weighted pull-up -> inverted row
  'K1vlode': (Kit.dipBars, 'x6KpKpq'), // weighted dip -> close-grip push-up
};

/// [ids] with each move the user cannot do swapped out, keeping order and dropping any repeat a swap creates.
List<String> fitKit(List<String> ids, Set<Kit>? kit) {
  if (kit == null) return ids;
  final out = <String>[];
  for (final id in ids) {
    final swap = kitSwaps[id];
    final use = swap == null || kit.contains(swap.$1) ? id : swap.$2;
    if (!out.contains(use)) out.add(use);
  }
  return out;
}

/// Whether someone who trains with [tier] and [kit] can do move [id]: "No equipment" was offered a seated row and a dumbbell
/// row as another way (walk of 2026-12-25). Gym lifts need a gym, dumbbell lifts dumbbells, the rest their one piece of kit.
bool canDoMove(String id, Tier tier, Set<Kit>? kit) {
  if (tier == Tier.gym) return true;
  if (_barbellMoves.contains(id)) return kit != null && kit.contains(Kit.barbell);
  if (_bellMoves.contains(id)) return kit == null ? tier == Tier.home : kit.contains(Kit.kettlebell);
  Set<String> of(Tier t) => {for (final s in [..._strength[t]!, ..._growthExtras[t]!, ..._aestheticExtras[t]!]) ...s};
  // The carry and the triceps extension need dumbbells, not a gym; the home sessions stopped using them on 2026-12-28.
  final body = of(Tier.none), home = {...of(Tier.home), 'qPEzJjA', 'kont8Ut'};
  if (of(Tier.gym).difference(home).difference(body).contains(id)) return false;
  if (tier == Tier.none && home.difference(body).contains(id)) return false;
  return fitKit([id], kit ?? (tier == Tier.none ? const {} : null)).first == id;
}

// ExerciseDB ids (public.exercises), all with working animations. Two sessions, A and B, alternate within a week.
const _strength = {
  Tier.gym: [
    ['qXTaZnJ', 'EIeI8Vf', 'fUBheHs', 'wQ2c4XD', 'iny3m5y'], // squat, bench, seated row, RDL, dead bug
    ['ila4NZS', 'znQUdHY', 'RVwzP10', 'RRWFUcw', 'qPEzJjA'], // deadlift, shoulder press, pulldown, lunge, carry
  ],
  Tier.home: [
    ['yn8yg1r', 'SpYC0Kp', 'BJ0Hz5L', 'rR0LJzx', 'iny3m5y'], // goblet squat, DB bench, DB row, DB RDL, dead bug
    // step-up, overhead press, dumbbell row, push-up, side bridge. The row replaced a carry on 2026-12-28: this session had no pull, so
    // the back trained in every second session only (ACSM 2026: twice a week or more, and 10 or more sets a week for growth).
    ['aXtJhlg', 'A6wtbuL', 'BJ0Hz5L', 'I4hDWkc', 'RKjH6Lt'],
  ],
  Tier.none: [
    ['QChZi3x', 'I4hDWkc', 'bZGHsAZ', 'u0cNiij', 'iny3m5y'], // squat, push-up, inverted row, glute bridge, dead bug
    ['9E25EOx', 'B1EVP9F', 'wd4ds3s', 'IZVHb27', 'RKjH6Lt'], // split squat, incline push-up, row, lunge, side bridge
  ],
};
// Muscle building and Aesthetic physique add two accessory moves to each of the two sessions from Level 2 (owner-approved
// 2026-12-03, docs/content/MUSCLE_VOLUME_PROPOSAL.md). The full-body sessions alone give chest and shoulders about 6 hard
// sets a week at four sessions, and arms none directly; ACSM 2026 (Currier et al., Med Sci Sports Exerc 58(4):851-872)
// found muscle growth was enhanced at 10 or more sets a week. The extras come last, so a shortened session drops them
// before any main lift ([fitToTime]); the foundation levels 0 and 1 stay as they were.
const _growthGoals = {'bodybuilding', 'aesthetic'};
const growthFromLevel = 2;
const _growthDumbbell = [
  ['ns0SIbU', 'NbVPDMW'], // incline dumbbell press, dumbbell curl
  ['DsgkuIt', 'kont8Ut'], // lateral raise, seated triceps extension
];
const _growthExtras = {
  Tier.gym: _growthDumbbell,
  Tier.home: [
    ['ns0SIbU', 'NbVPDMW'], // incline dumbbell press, dumbbell curl
    ['DsgkuIt', 'rR0LJzx'], // lateral raise, dumbbell Romanian deadlift: the hamstrings had one session in two
  ],
  Tier.none: [
    ['x6KpKpq'], // close-grip push-up
    ['X6C6i5Y'], // triceps dip
  ],
};
// Aesthetic physique had the same two moves as Muscle building until 2026-12-28: one training under two names. It now puts them where
// the look is made (Handbook, "The V-taper"): side shoulders every session, then the back and the upper chest, instead of the arms.
// The amount per muscle drives growth (Pelland 2026, Currier 2026); which muscles come first is a Levlofit coaching rule.
const _aestheticExtras = {
  Tier.gym: [
    ['DsgkuIt', 'RVwzP10'], // lateral raise, pulldown
    ['DsgkuIt', 'ns0SIbU'], // lateral raise, incline dumbbell press
  ],
  Tier.home: [
    ['DsgkuIt', 'ns0SIbU'], // lateral raise, incline dumbbell press
    ['DsgkuIt', 'rR0LJzx'], // lateral raise, dumbbell Romanian deadlift
  ],
  Tier.none: [
    ['i5cEhka'], // decline push-up: upper chest and shoulders
    ['bZGHsAZ'], // inverted row
  ],
};
/// From Level 3 one more small move a session, where the week has the fewest sets: more weekly sets give more growth, each a little less
/// (Pelland 2026). It comes last, so it needs a session length of about 60 minutes ([fitToTime]). The week gets a fifth session too
/// when the person has five days (plan-engine.ts).
const _thirdExtra = {
  'bodybuilding': ['DsgkuIt', 'NbVPDMW'], // lateral raise, dumbbell curl
  'aesthetic': ['NbVPDMW', 'NbVPDMW'], // dumbbell curl: no direct arm work until here
};

/// Without kit there is no weight to add, so from Level 3 each move becomes its next harder version ([harderMove]); harder push-ups
/// raised strength like the bench press did (Kotarsky 2018, 23 men). Not the ones that need a bar, and pistol squats stay with
/// calisthenics; a version that is in the session already changes nothing.
List<String> _stepUp(List<String> ids) => [
      for (final id in ids)
        if (harderMove[id] case final next? when !const {'lBDjFxJ', 'HMzLjXx', 'nqs5HGV'}.contains(next) && !ids.contains(next)) next else id,
    ];

// Sessions of their own for the sports the app trains (owner request 2026-12-27; docs/content/HYBRID_TRAINING_RESEARCH.md, section
// "The other sports"). Until then calisthenics, powerlifting and kettlebell all got the general strength session. The exercises and
// their order are Levlofit coaching rules; the studies behind them cover the kind of training, not these lists.
/// Calisthenics by level: first control and rows, then strict pull-ups, dips and push-ups, then the same patterns made harder.
const _calisthenics = [
  [
    ['bZGHsAZ', 'B1EVP9F', 'QChZi3x', 'uTBt1HV', 'iny3m5y'], // inverted row, incline push-up, squat, scapular pull-up, dead bug
    ['wd4ds3s', 'I4hDWkc', '9E25EOx', 'u0cNiij', 'RKjH6Lt'], // standing row, push-up, split squat, glute bridge, side bridge
  ],
  [
    ['lBDjFxJ', 'I4hDWkc', '9E25EOx', 'rmEukuS', 'I3tsCnC'], // pull-up, push-up, split squat, one-leg bridge, hanging leg raise
    ['9WTm7dq', 'bZGHsAZ', 'i5cEhka', 'IZVHb27', 'RKjH6Lt'], // dip, inverted row, decline push-up, lunge, side bridge
  ],
  [
    ['HMzLjXx', 'A9qxk2F', 'nqs5HGV', 'rmEukuS', 'UpWmA5E'], // weighted pull-up, archer push-up, pistol squat, one-leg bridge, L-sit
    ['K1vlode', 'lBDjFxJ', 'i5cEhka', '9E25EOx', 'I3tsCnC'], // weighted dip, pull-up, decline push-up, split squat, hanging leg raise
  ],
];
/// The next harder version of a bodyweight move, named when every set reaches the top of its reps.
const harderMove = {
  'B1EVP9F': 'I4hDWkc', 'I4hDWkc': 'i5cEhka', 'i5cEhka': 'A9qxk2F', 'wd4ds3s': 'bZGHsAZ', 'bZGHsAZ': 'lBDjFxJ', 'uTBt1HV': 'lBDjFxJ', 'lBDjFxJ': 'HMzLjXx',
  '9WTm7dq': 'K1vlode', 'QChZi3x': '9E25EOx', '9E25EOx': 'nqs5HGV', 'u0cNiij': 'rmEukuS',
};
/// Kettlebell: slow lifts and the hip hinge first (levels 0 and 1), swings and cleans once the hinge is there.
const _kettlebell = [
  [
    ['ZA8b5hc', 'rg59QCH', 'g9AsZ8P', 'u0cNiij', 'iny3m5y'], // goblet squat, floor press, row, glute bridge, dead bug
    ['rR0LJzx', 'yCvYdi7', 'IZVHb27', 'qPEzJjA', 'RKjH6Lt'], // Romanian deadlift, overhead press, lunge, carry, side bridge
  ],
  [
    ['UHJlbu3', 'ZA8b5hc', 'yCvYdi7', 'g9AsZ8P', 'iny3m5y'], // swing, goblet squat, overhead press, row, dead bug
    ['LHWF7us', 'rg59QCH', 'IZVHb27', 'qPEzJjA', 'RKjH6Lt'], // clean, floor press, lunge, carry, side bridge
  ],
];
/// Powerlifting: the three lifts, each on its own day from level 2; the bench comes back every session because it recovers fastest.
const _powerlifting = [
  ['qXTaZnJ', 'EIeI8Vf', 'eZyBC3j', 'iny3m5y'], // squat, bench press, barbell row, dead bug
  ['ila4NZS', 'J6Dx1Mu', 'RVwzP10', '9E25EOx', 'RKjH6Lt'], // deadlift, close-grip bench, pulldown, split squat, side bridge
  ['zG0zs85', 'EIeI8Vf', 'wQ2c4XD', 'RVwzP10', 'iny3m5y'], // front squat, bench press, Romanian deadlift, pulldown, dead bug
];
const _barbellMoves = {'zG0zs85', 'J6Dx1Mu', 'eZyBC3j'};
const _bellMoves = {'ZA8b5hc', 'rg59QCH', 'g9AsZ8P', 'yCvYdi7', 'LHWF7us'};

/// The session of a sport with its own list; null where the person's kit does not allow it (the general session then trains the same
/// patterns) or the goal has none.
List<String>? _sportIds(String? goal, Tier tier, int level, int index, Set<Kit>? kit) {
  final gym = tier == Tier.gym;
  switch (goal) {
    case 'calisthenics':
      // The home preset is dumbbells and bands: no bar to hang from.
      return fitKit(_calisthenics[level <= 1 ? 0 : level == 2 ? 1 : 2][index % 2], kit ?? (gym ? null : const {}));
    case 'kettlebell' when gym || (kit == null ? tier == Tier.home : kit.contains(Kit.kettlebell)):
      return _kettlebell[level <= 1 ? 0 : 1][index % 2];
    case 'powerlifting' when gym || (kit != null && kit.containsAll({Kit.barbell, Kit.bench})):
      return [for (final id in _powerlifting[index % (level <= 1 ? 2 : 3)]) id == 'RVwzP10' && !gym ? 'bZGHsAZ' : id];
  }
  return null;
}

// ---- how many reps -------------------------------------------------------------------------------------------------
/// The reps a set aims for: work up from [lo], and more weight (or a harder version) once every set reaches [hi].
typedef Reps = ({int lo, int hi});
const Reps usualReps = (lo: 8, hi: 12);

/// A set at this many reps or fewer was too heavy, and at this many or more too light (5 and 15 for 8 to 12).
int heavyAt(Reps r) => r.lo > 4 ? r.lo - 3 : 1;
int lightAt(Reps r) => r.hi + 3;

/// The moves of this plan that aim for other reps than 8 to 12. Heavy sets of few reps build strength best in trained people
/// (Schoenfeld 2017, Currier 2023, Androulakis-Korakakis 2021), so the barbell lifts go to 3 to 6 for strength from level 3 and for
/// powerlifting from level 2, and hard bodyweight moves to 3 to 8 in calisthenics from level 2: the same numbers as the plan's dose
/// table (plan-engine.ts DOSE_TABLE). One range per move and plan, so its history always means the same. [light]: a doctor's hold, a
/// pregnancy, recent pain, a lighter day or 65 and over keep 8 to 12.
Map<String, Reps> planReps(List<dynamic>? goals, {bool light = false}) {
  final out = <String, Reps>{'UHJlbu3': (lo: 10, hi: 15)};
  if (light) return out;
  for (final g in (goals ?? const []).cast<Map<String, dynamic>>()) {
    final goal = g['goal'], level = g['startLevel'] as int? ?? 0;
    if (g['status'] == 'queued' || (g['kind'] ?? 'strength') != 'strength') continue;
    if (goal == 'calisthenics') {
      if (level >= 2) for (final id in const ['lBDjFxJ', '9WTm7dq', 'HMzLjXx', 'K1vlode', 'A9qxk2F', 'nqs5HGV']) { out[id] = (lo: 3, hi: 8); }
    } else if (goal == 'powerlifting' ? level >= 2 : level >= 3 && goal != 'kettlebell' && !_growthGoals.contains(goal)) {
      for (final id in const ['qXTaZnJ', 'EIeI8Vf', 'ila4NZS', 'znQUdHY']) { out[id] = (lo: 3, hi: 6); }
      for (final id in _barbellMoves.difference(const {'eZyBC3j'})) { out[id] = (lo: 5, hi: 8); }
    }
  }
  return out;
}

const _skillBasics = ['bZGHsAZ', 'B1EVP9F', '9RT8oQW', 'QChZi3x', 'iny3m5y']; // levels 0 and 1
const _skillBuilt = ['lBDjFxJ', 'I4hDWkc', '9WTm7dq', '9E25EOx', 'I3tsCnC']; // pull-up, push-up, dip, split squat, leg raise
const _endurance = ['ealLwvX', 'DFGXwZr', 'oLrKqDH', 'bJYHBIN', '0mB6wHO']; // drills, run, calf raise, stretch
// Levels 0 and 1 as Curriculum ch. 21 has them (squat, lunge, push-up, carry, easy running). Until 2026-12-25 a beginner, also one
// waiting for a doctor's yes, got swings, burpees and jump squats on day one.
const _hybridBasics = ['QChZi3x', 'IZVHb27', 'I4hDWkc', 'qPEzJjA', 'oLrKqDH'];
const _hybridKit = ['UHJlbu3', 'IZVHb27', 'dK9394r', 'qPEzJjA', 'oLrKqDH']; // swing, lunge, burpee, carry, run
const _hybridBody = ['LIlE5Tn', 'IZVHb27', 'dK9394r', 'RJgzwny', 'oLrKqDH']; // jump squat, lunge, burpee, climber, run
const _mobility = ['DFGXwZr', '0mB6wHO', '99rWm7w', 'DeDThfG', 'f38OEuO', 'JbC2iaV'];
// Yoga: catalogue poses (seven asanas and a rocking frog stretch), ordered as a floor flow (backbends, hip openers, then twists to finish).
const _yoga = ['DIVyqrU', '01qpYSe', 'bWlZvXh', 'HIgYKAB', '2Dk4xQV', 'K5xgdvI', '2jl9K55', '6sYyrRX'];
const _poseNames = {
  'DIVyqrU': 'Sphinx pose (Salamba Bhujangasana)',
  '01qpYSe': 'Upward-facing dog (Urdhva Mukha Svanasana)',
  'bWlZvXh': 'Butterfly pose (Baddha Konasana)',
  'HIgYKAB': 'Seated wide-angle fold (Upavistha Konasana)',
  '2Dk4xQV': 'Rocking frog stretch', // the catalogue row (looked up 2026-10-16); not Mandukasana
  'K5xgdvI': 'Reclining big toe pose (Supta Padangusthasana), use a strap or towel',
  '2jl9K55': 'Seated twist (Ardha Matsyendrasana)',
  '6sYyrRX': 'Reclining twist (Supta Matsyendrasana)',
};

const _stretches = {'DFGXwZr', '0mB6wHO', '99rWm7w', 'DeDThfG', 'f38OEuO', 'JbC2iaV'};
const _drills = {'ealLwvX'};
const _carries = {'qPEzJjA'};
const _core = {'iny3m5y', 'RKjH6Lt', 'I3tsCnC', 'UpWmA5E'};
const _run = 'oLrKqDH';
// Multi-joint lifts get the longer rest.
const _compounds = {'qXTaZnJ', 'EIeI8Vf', 'fUBheHs', 'wQ2c4XD', 'ila4NZS', 'znQUdHY', 'RVwzP10', 'yn8yg1r', 'SpYC0Kp', 'BJ0Hz5L', 'rR0LJzx', 'A6wtbuL', 'lBDjFxJ', '9WTm7dq',
  'zG0zs85', 'J6Dx1Mu', 'eZyBC3j', 'ZA8b5hc', 'rg59QCH', 'g9AsZ8P', 'yCvYdi7', 'LHWF7us', 'HMzLjXx', 'K1vlode', 'A9qxk2F', 'nqs5HGV'};

/// Rest after a set, in seconds: trained people gained most strength with 2 min or more (Grgic 2018), though ACSM 2026 found no sure
/// difference; over 60 s gives a small, uncertain edge for muscle size and nothing more past 90 s (Singer 2024), so 90 s for the rest.
int restFor(String id) => _compounds.contains(id) ? 120 : 90;

// ---- injury check ---------------------------------------------------------------------------------------------
// The user's injury note is free text (profiles.injuries, up to 300 characters). The check reads five body areas
// from it and compares them with the joints each named move clearly loads. It is a conservative screen, not
// medical advice and not reviewed by a physiotherapist:
//   set aside   moves that put body weight or a heavy load straight through that area (jumping and landing,
//               push-ups on the wrists, overhead pressing and hanging, loaded hip hinges); they leave the session.
//   take care   moves that load the area less directly; they stay, with a note to use a pain-free range or skip.
// Moves not listed below, and injury notes that name no known area, are reported as not checked, never as safe.

enum BodyArea { knee, ankle, wrist, shoulder, lowerBack }

String areaName(BodyArea a) => a == BodyArea.lowerBack ? 'lower back' : a.name;

const _k = BodyArea.knee, _a = BodyArea.ankle, _w = BodyArea.wrist, _s = BodyArea.shoulder, _b = BodyArea.lowerBack;

/// Named moves (names as in the session lists above) -> (label, set aside for, take care with).
const moveLoads = <String, (String, Set<BodyArea>, Set<BodyArea>)>{
  'LIlE5Tn': ('Jump squat', {_k, _a}, {}),
  'dK9394r': ('Burpee', {_k, _a, _w}, {_s}),
  'RJgzwny': ('Mountain climber', {_w}, {_s}),
  'I4hDWkc': ('Push-up', {_w}, {_s}),
  'B1EVP9F': ('Incline push-up', {}, {_w, _s}),
  'znQUdHY': ('Shoulder press', {_s}, {_w}),
  'A6wtbuL': ('Overhead press', {_s}, {_w}),
  '9WTm7dq': ('Dip', {_s}, {_w}),
  'lBDjFxJ': ('Pull-up', {_s}, {}),
  'ila4NZS': ('Deadlift', {_b}, {}),
  'wQ2c4XD': ('Romanian deadlift', {_b}, {}),
  'rR0LJzx': ('Dumbbell Romanian deadlift', {_b}, {}),
  'UHJlbu3': ('Kettlebell swing', {_b}, {}),
  'qXTaZnJ': ('Squat', {}, {_k, _b}),
  'yn8yg1r': ('Goblet squat', {}, {_k}),
  'QChZi3x': ('Squat', {}, {_k}),
  'RRWFUcw': ('Lunge', {}, {_k, _a}),
  'IZVHb27': ('Lunge', {}, {_k, _a}),
  '9E25EOx': ('Split squat', {}, {_k}),
  'aXtJhlg': ('Step-up', {}, {_k, _a}),
  'oLrKqDH': ('Run', {}, {_k, _a}),
  'bJYHBIN': ('Calf raise', {}, {_a}),
  'qPEzJjA': ('Loaded carry', {}, {_b, _w}),
  'EIeI8Vf': ('Bench press', {}, {_s, _w}),
  'SpYC0Kp': ('Dumbbell bench press', {}, {_s, _w}),
  'RVwzP10': ('Pulldown', {}, {_s}),
  // Identified in the catalogue on 2026-10-16 (exercise_guide.dart); loads mirror the closest move above.
  // Hands behind on the floor take body weight with the wrists bent back and the shoulders extended: both set aside.
  '9RT8oQW': ('Bench dip on the floor', {_s, _w}, {}),
  'ealLwvX': ('High knees', {}, {_k, _a}),
  // Leaning back from a hold loads grip and shoulders less than a pull-up, but still loads them.
  'wd4ds3s': ('Standing row', {}, {_w, _s}),
  // 2026-10-17: the rest of the prescribed moves. Hanging from a bar loads the shoulders like a pull-up; the others
  // load an area only lightly, so they keep a care note and never leave the session.
  'I3tsCnC': ('Hanging leg raise', {_s}, {_b}),
  'bZGHsAZ': ('Inverted row', {}, {_s, _w}),
  'BJ0Hz5L': ('Dumbbell row', {}, {_b}),
  'RKjH6Lt': ('Side bridge', {}, {_s}),
  '01qpYSe': ('Upward-facing dog', {}, {_w, _b}),
  'DIVyqrU': ('Sphinx pose', {}, {_b}),
  '2Dk4xQV': ('Rocking frog stretch', {}, {_k}),
  'DFGXwZr': ("World's greatest stretch", {}, {_k}),
  'f38OEuO': ('Kneeling lat stretch', {}, {_k, _s}),
  'JbC2iaV': ('Spine stretch', {}, {_b}),
  'HIgYKAB': ('Seated wide-angle fold', {}, {_b}),
  '2jl9K55': ('Seated twist', {}, {_b}),
  '6sYyrRX': ('Reclining twist', {}, {_b}),
  // Checked and not loading any of the five areas directly:
  '0mB6wHO': ("Runner's stretch", {}, {}),
  '99rWm7w': ('Hamstring stretch', {}, {}),
  'DeDThfG': ('Seated glute stretch', {}, {}),
  'bWlZvXh': ('Butterfly pose', {}, {}),
  'K5xgdvI': ('Reclining big toe pose', {}, {}),
  'fUBheHs': ('Seated row', {}, {}),
  'u0cNiij': ('Glute bridge', {}, {}),
  'iny3m5y': ('Dead bug', {}, {}),
  // 2026-12-03: the muscle-building accessories (names, muscles and equipment read from the catalogue). The elbow is not one
  // of the five areas this check reads, so a note naming only the elbow is reported as not checked, never as safe.
  'ns0SIbU': ('Dumbbell incline bench press', {}, {_s, _w}),
  'NbVPDMW': ('Dumbbell biceps curl', {}, {_w}),
  'DsgkuIt': ('Dumbbell lateral raise', {}, {_s}),
  'kont8Ut': ('Dumbbell seated triceps extension', {}, {_s, _w}),
  'x6KpKpq': ('Close-grip push-up', {_w}, {_s}),
  // Hands behind and body weight through the wrists and shoulders, like the dip on the floor above: both set aside.
  'X6C6i5Y': ('Triceps dip', {_s, _w}, {}),
  // 2026-12-27: the moves of the kettlebell, calisthenics and powerlifting sessions (each animation looked at before use). Loads
  // mirror the closest move above.
  'ZA8b5hc': ('Kettlebell goblet squat', {}, {_k}),
  'rg59QCH': ('Kettlebell floor press', {}, {_s, _w}),
  'g9AsZ8P': ('Kettlebell row', {}, {_b}),
  'yCvYdi7': ('Kettlebell overhead press', {_s}, {_w}),
  'LHWF7us': ('Kettlebell clean', {_b, _w}, {_s}),
  'uTBt1HV': ('Scapular pull-up', {_s}, {}),
  'rmEukuS': ('One-leg glute bridge', {}, {_b}),
  'HMzLjXx': ('Weighted pull-up', {_s}, {}),
  'i5cEhka': ('Decline push-up', {_w}, {_s}),
  'A9qxk2F': ('Archer push-up', {_w, _s}, {}),
  'nqs5HGV': ('Pistol squat', {_k}, {_a}),
  'UpWmA5E': ('L-sit', {_w}, {_s}),
  'K1vlode': ('Weighted dip', {_s}, {_w}),
  'zG0zs85': ('Front squat', {_w}, {_k, _b}),
  'J6Dx1Mu': ('Close-grip bench press', {}, {_s, _w}),
  'eZyBC3j': ('Barbell row', {_b}, {}),
};

final _areaWords = <BodyArea, RegExp>{
  BodyArea.knee: RegExp(r'\bknees?\b|\bacl\b|\bmcl\b|menisc|patell'),
  BodyArea.ankle: RegExp(r'\bankles?\b|achilles'),
  BodyArea.wrist: RegExp(r'\bwrists?\b|carpal'),
  BodyArea.shoulder: RegExp(r'\bshoulders?\b|rotator|\bcuff\b'),
  BodyArea.lowerBack: RegExp(r'(?<!upper )\bback\b|backache|\bdisc\b|herniat|sciatica|lumbar|\bspine\b|spinal'),
};
// Body parts the check does not cover; a note naming one is reported as only partly checked.
final _otherWords = RegExp(r'\bhips?\b|\bnecks?\b|\belbows?\b|upper back|\bfoot\b|\bfeet\b|\btoes?\b|hamstring|groin|\bcalf\b|\bcalves\b|'
    r'quad|\bchest\b|\bribs?\b|\bhands?\b|\bfingers?\b|\bthumb|\bhead\b|\bjaw\b|\bgluteal|\bshin|\bheel|plantar|\btendon|\bligament|\bfracture|\bsurgery|\bthigh');
final _noInjury = RegExp(r'^(no|none|nil|na|n/a|nothing|no injur(y|ies)|no pain|not really|-+|\.+)\.?$');

/// Allergy and injury checks match English words, so a note in another script would pass them unseen.
bool inEnglishLetters(String text) => !RegExp(r'(?!\p{Script=Latin})\p{L}', unicode: true).hasMatch(text);

/// What the free-text note names: the areas the check covers, and whether it also says something it cannot map.
/// Null when there is no note. A negated area ("no knee pain") still counts, so the check errs toward caution.
({Set<BodyArea> areas, bool unmatched})? readInjury(String? text) {
  final t = (text ?? '').toLowerCase().replaceAll(RegExp(r'\s+'), ' ').trim();
  if (t.isEmpty || _noInjury.hasMatch(t)) return null;
  final areas = {for (final e in _areaWords.entries) if (e.value.hasMatch(t)) e.key};
  return (areas: areas, unmatched: areas.isEmpty || _otherWords.hasMatch(t));
}

/// Areas the person told the coach hurt during most sessions or in daily life ("shoulder pain (during)", checkins.ts): the coach
/// said a doctor comes before training them again, so the moves that only touch them go too (new-user walk 2026-12-29).
Set<BodyArea> _restAreas(String? text) => {
  for (final part in (text ?? '').toLowerCase().split(';'))
    if (RegExp(r'pain \((?:during|daily)\)').hasMatch(part)) ...?readInjury(part)?.areas,
};

/// What the note says brings the pain on: the words for it, its name, and the moves that are that same action (labels above).
/// ponytail: leg actions only, because arm notes already set the hard presses, dips and hangs aside.
final _painActions = <(RegExp, String, RegExp)>[
  (RegExp(r'\b(?:stairs?|steps?|climb\w*)\b'), 'stairs', RegExp('Step-up')),
  (RegExp(r'\b(?:squat\w*|sit(?:ting)? down|(?:get|getting|stand|standing) up|chair)\b'), 'squatting', RegExp('squat', caseSensitive: false)),
  (RegExp(r'\blung\w*'), 'lunges', RegExp('Lunge|Split squat')),
  (RegExp(r'\b(?:run|runs|running|jog\w*)\b'), 'going for a run', RegExp(r'^Run$|High knees')),
];
final _hurts = RegExp(r"\b(?:hurt(?:s|ing)?|pain(?:s|ful)?|ach(?:es|ing|e)|sore|can(?:no|')?t)\b");
final _isFine = RegExp(r"\b(?:fine|ok|okay|no (?:pain|problem)|(?:does not|doesn'?t|do not|don'?t|not|never) hurt|pain[- ]free|without pain)\b");

/// The actions the note says hurt ("left knee hurts on stairs"). Read clause by clause, so "stairs are fine" sets nothing aside.
List<(RegExp, String, RegExp)> _painfulActions(String? note) {
  final clauses = (note ?? '').toLowerCase().replaceAll('\u2019', "'").split(RegExp(r'[.;,\n]|\bbut\b')).where((c) => _hurts.hasMatch(c) && !_isFine.hasMatch(c));
  return [for (final a in _painActions) if (clauses.any(a.$1.hasMatch)) a];
}

/// The move is the very action the person said hurts, and it loads the area they named.
bool _isPainful(String id, Set<BodyArea> areas, List<(RegExp, String, RegExp)> actions) {
  final load = moveLoads[id];
  return load != null && load.$3.intersection(areas).isNotEmpty && actions.any((a) => a.$3.hasMatch(load.$1));
}

const _gluteBridge = 'u0cNiij';

/// The session with the first move that is the painful action swapped for a glute bridge, which loads none of the five areas, so the
/// hips still get their work ("another exercise for the same muscle", Handbook 93). [checkInjury] sets any other one aside.
/// New-user walk 2026-12-30: "left knee hurts on stairs" got a step-up as the first move of the first session.
List<String> aroundPain(List<String> ids, String? injury) {
  final areas = readInjury(injury)?.areas ?? const <BodyArea>{}, actions = _painfulActions(injury);
  final i = ids.indexWhere((id) => _isPainful(id, areas, actions));
  return i < 0 || ids.contains(_gluteBridge) ? ids : ([...ids]..[i] = _gluteBridge);
}

/// In a pregnancy (plan engine 3.17): what jumps, asks for balance on one leg or lies flat gets an upright move for the same muscles; null leaves
/// it out. The Canadian guideline (Mottola 2018) says no risk of falling, and to change position when lying flat feels bad; leaving
/// those moves out from the start is the careful Levlofit reading of it.
const _pregnancySwaps = <String, String?>{
  'LIlE5Tn': 'QChZi3x', 'nqs5HGV': '9E25EOx', // jump squat to squat, pistol squat to split squat
  'dK9394r': 'B1EVP9F', 'rg59QCH': 'B1EVP9F', // burpee and floor press to incline push-up
  'EIeI8Vf': 'ns0SIbU', 'J6Dx1Mu': 'ns0SIbU', 'SpYC0Kp': 'ns0SIbU', // the flat presses to the incline press
  'iny3m5y': 'RKjH6Lt', // dead bug to side bridge
  'u0cNiij': 'QChZi3x', 'rmEukuS': 'QChZi3x', // bridges to squat
  'DIVyqrU': null, '01qpYSe': null, 'K5xgdvI': null, '6sYyrRX': null, // poses on the belly or the back
};
List<String> forPregnancy(List<String> ids, {required bool pregnant}) =>
    pregnant ? {for (final id in ids) if (_pregnancySwaps.containsKey(id)) ?_pregnancySwaps[id] else id}.toList() : ids;

typedef InjuryCheck = ({
  List<String> ids, // the session after setting moves aside
  List<String> setAside,
  Map<String, Set<BodyArea>> care, // kept moves that load a reported area less directly
  List<String> notAssessed, // kept moves this check has no information about
  ({Set<BodyArea> areas, bool unmatched})? note,
});

/// Applies the injury note to a session. With no note the session is returned unchanged.
InjuryCheck checkInjury(List<String> ids, String? injury) {
  final note = readInjury(injury), rest = _restAreas(injury), actions = _painfulActions(injury);
  if (note == null) return (ids: ids, setAside: const [], care: const {}, notAssessed: const [], note: null);
  final setAside = <String>[], kept = <String>[], care = <String, Set<BodyArea>>{}, notAssessed = <String>[];
  for (final id in ids) {
    final load = moveLoads[id];
    if (load == null) {
      kept.add(id);
      notAssessed.add(id);
    } else if (load.$2.intersection(note.areas).isNotEmpty || load.$3.intersection(rest).isNotEmpty || _isPainful(id, note.areas, actions)) {
      setAside.add(id);
    } else {
      kept.add(id);
      final c = load.$3.intersection(note.areas);
      if (c.isNotEmpty) care[id] = c;
    }
  }
  return (ids: kept, setAside: setAside, care: care, notAssessed: notAssessed, note: note);
}

/// The lines the session shows about the injury check; empty when there is no note.
List<String> injuryNotice(InjuryCheck c, [String? injury]) {
  final note = c.note;
  if (note == null) return const [];
  final areas = note.areas.map(areaName).join(', ');
  return [
    if (note.areas.isEmpty)
      'Your injury note does not name a body part Levlofit can check (knee, ankle, wrist, shoulder or lower back), so these moves were not checked against it.'
    else
      'You told me about your $areas. This is a simple check, not medical advice.',
    if (note.areas.isNotEmpty && note.unmatched) 'Part of your note names something Levlofit cannot check, so not every risk is covered.',
    if (note.areas.isNotEmpty)
      if (_painfulActions(injury).map((a) => a.$2).join(', ') case final said when said.isNotEmpty) 'You said this hurts: $said. Moves like that are left out for now.',
    if (c.setAside.isNotEmpty) 'Set aside today: ${c.setAside.map((id) => moveLoads[id]!.$1).join(', ')}.',
    if (note.areas.isNotEmpty && c.notAssessed.isNotEmpty)
      '${c.notAssessed.length} ${c.notAssessed.length == 1 ? 'move was' : 'moves were'} not checked against your injury.',
    'Stop any move that hurts, and see a physiotherapist or doctor for pain that persists.',
  ];
}

/// The note on a kept move that loads a reported area.
String careNote(Set<BodyArea> areas) => 'Loads your ${areas.map(areaName).join(' and ')}: use a pain-free range, or skip it.';

/// Exercise ids for one session of [kind] at [level]. [index] is which session of that goal this is in the week.
/// [kit] (from [kitFor]) swaps out moves that need kit the user does not have; null keeps the lists unchanged.
List<String> sessionIds(String kind, Tier tier, int level, int index, {String? goal, Set<Kit>? kit}) => _sportIds(goal, tier, level, index, kit) ?? fitKit(
      switch (kind) {
        _ when goal == 'yoga' => _yoga,
        'skill' => level <= 1 ? _skillBasics : _skillBuilt,
        'endurance' => _endurance,
        'hybrid' when level <= 1 => [for (final id in _hybridBasics) if (tier != Tier.none || !_carries.contains(id)) id],
        'hybrid' => tier == Tier.none ? _hybridBody : _hybridKit,
        'mobility' => _mobility,
        _ => switch ([
            ..._strength[tier]![index % 2],
            if (_growthGoals.contains(goal) && level >= growthFromLevel) ...(goal == 'aesthetic' ? _aestheticExtras : _growthExtras)[tier]![index % 2],
            if (_growthGoals.contains(goal) && level >= 3 && tier != Tier.none) _thirdExtra[goal]![index % 2],
          ]) {
            final ids when tier == Tier.none && level >= 3 => _stepUp(ids),
            final ids => ids,
          },
      },
      kit,
    );

/// A session's moves, and for one that trains several strength goals together (plan engine 3.15, `blend`) the goals each move
/// serves, main goal first. A plan with one strength goal gives exactly [sessionIds] and no labels.
typedef SharedSession = ({List<String> ids, Map<String, List<String>> serves});

/// What a move trains in a shared session: the base of a goal up to Level 1, the goal itself from Level 2. The week names the whole
/// session after its goals (weekPlan) and keeps the lead goal's own name as `leadName`.
String _serving(Json g) => '${g['leadName'] ?? g['name'] ?? g['goal']}${(g['startLevel'] as int? ?? 0) <= 1 ? ' base' : ''}';

/// What a move is for in a full-body session: a push, a pull, a knee move (squats, lunges), a hip move (deadlifts, bridges, swings), a
/// small extra for arms or shoulders, or the core.
@visibleForTesting
String movePattern(String id) {
  if (_core.contains(id)) return 'core';
  if (id == 'J6Dx1Mu') return 'push'; // the close-grip bench is powerlifting's press on deadlift day
  if (id == 'DsgkuIt') return 'extra'; // the lateral raise
  final m = moveGuide[id];
  return switch (m?.group) {
    'Chest' || 'Shoulders' => 'push',
    'Back' => 'pull',
    'Thighs' => m!.main.contains('Hamstrings') ? 'hip' : 'knee',
    'Hips and glutes' => 'hip',
    'Arms' => 'extra',
    _ => 'core',
  };
}

/// The moves of session [s] of the plan's week. The first strength goal leads; every other strength goal brings moves from its own
/// list at its own level (two of them, or one each when two goals join). A move takes the place of a lead move of the same kind
/// ([movePattern]), so the session keeps every push, pull, knee and hip move it had and stays about as long. From Level 2 a goal
/// brings the moves it did not have at the base first. Levlofit coaching rule: no study tests how to share a session between goals.
// ponytail: sets follow the lead goal's level; give each move its own goal's level when people report the dose is off.
SharedSession sharedSession(Json s, Tier tier, int nth, {Set<Kit>? kit}) {
  final ids = [...sessionIds(s['kind'] as String? ?? 'strength', tier, s['startLevel'] as int? ?? 0, nth, goal: s['goal'] as String?, kit: kit)];
  final blend = ((s['blend'] as List?) ?? const []).cast<Json>();
  if (blend.isEmpty) return (ids: ids, serves: const {});
  final most = ids.length > 6 ? ids.length : 6;
  final serves = {for (final id in ids) if (movePattern(id) != 'core') id: [_serving(s)]};
  bool leadOnly(String id) => serves[id]?.length == 1 && serves[id]!.first == _serving(s);
  int count(String pattern) => ids.where((id) => movePattern(id) == pattern).length;
  /// A move that serves two goals can go when each of them keeps another one.
  bool covered(String id) => serves[id]?.every((g) => serves.values.where((v) => v.contains(g)).length > 1) ?? false;
  for (final (k, b) in blend.indexed) {
    final first = (nth + k).isEven ? 'pull' : 'push'; // alternates, so every goal gets both over the week and two goals never both row
    final goal = b['goal'] as String?, level = b['startLevel'] as int? ?? 0;
    final theirs = [for (final id in sessionIds('strength', tier, level, nth, goal: goal, kit: kit)) if (movePattern(id) != 'core') id];
    final both = [for (final id in theirs) if (ids.contains(id)) id];
    for (final id in both) {
      serves[id] = [...?serves[id], _serving(b)];
    }
    // The base is common ground, so a move both goals want counts for both; from Level 2 a goal gets moves of its own.
    final want = (blend.length == 1 ? 2 : 1) - (level <= 1 ? both.length : 0);
    if (want <= 0) continue;
    final base = {for (var i = 0; i < 2; i++) ...sessionIds('strength', tier, 1, i, goal: goal, kit: kit)};
    int rank(String id) => (level >= 2 && !base.contains(id) ? 0 : 2) + (movePattern(id) == first ? 0 : 1);
    final own = [for (final id in theirs) if (!ids.contains(id)) id];
    final takes = [for (var r = 0; r < 4; r++) for (final id in own) if (rank(id) == r) id].take(want);
    for (final (n, id) in takes.indexed) {
      final twice = count(movePattern(id)) > 1; // two of a kind is enough for one session
      final alike = [for (var i = 1; i < ids.length; i++) if (movePattern(ids[i]) == movePattern(id)) i];
      var same = alike.where((i) => leadOnly(ids[i])).toList();
      // Every push already serves two goals: one of them goes, as long as those goals keep another move.
      if (same.isEmpty && twice) same = alike.where((i) => covered(ids[i])).toList();
      if (same.isNotEmpty && (n == 0 || twice)) {
        serves.remove(ids[same.last]);
        ids[same.last] = id;
      } else {
        final end = ids.indexWhere((x) => const {'core', 'extra'}.contains(movePattern(x)), 1);
        ids.insert(end < 0 ? ids.length : end, id);
      }
      serves[id] = [_serving(b)];
    }
  }
  while (ids.length > most) {
    // Too long: a second lead move of one kind goes first, then the core, never the only move of its kind.
    var drop = ids.lastIndexWhere((id) => id != ids.first && leadOnly(id) && count(movePattern(id)) > 1);
    if (drop < 0) drop = ids.lastIndexWhere((id) => serves[id] == null);
    if (drop < 0) drop = ids.lastIndexWhere((id) => id != ids.first && covered(id) && count(movePattern(id)) > 1);
    if (drop < 0) break;
    serves.remove(ids.removeAt(drop));
  }
  return (ids: ids, serves: serves);
}

bool _isLeg(String id) => const {'knee', 'hip'}.contains(movePattern(id));

/// One move for every goal in a shared session, of different kinds where it can and one of them for the legs: what a shorter day
/// keeps, so no goal drops out of it and what is left is not two rows.
Set<String> keyMoves(List<String> ids, Map<String, List<String>> serves) {
  final keep = <String, String>{}; // goal -> its move
  for (final goal in {for (final g in serves.values) ...g}) {
    final its = ids.where((id) => serves[id]?.contains(goal) ?? false);
    final other = its.where((id) => !keep.values.any((k) => movePattern(k) == movePattern(id)));
    if (other.firstOrNull ?? its.firstOrNull case final id?) keep[goal] = id;
  }
  if (!keep.values.any(_isLeg)) {
    for (final goal in keep.keys.toList().reversed) {
      if (ids.where((id) => _isLeg(id) && serves[id]!.contains(goal)).firstOrNull case final leg?) {
        keep[goal] = leg;
        break;
      }
    }
  }
  return keep.values.toSet();
}

/// "Trains: Calisthenics, Muscle building base" beside a move of a shared session.
String servesLine(List<String> goals) => 'Trains: ${goals.join(', ')}';

/// Lifts log reps and kilograms per set; everything else is just ticked.
bool isLift(String id) => setsFor(id, 1) > 0 && !_carries.contains(id) && !_core.contains(id);

typedef SetLog = ({int reps, double? kg});

/// Minutes from opening a session to finishing it, so the week's active minutes are what was done, not what was
/// planned. At least 1; capped at 4 hours in case the screen was left open.
/// When today's session started: a start saved earlier today (the person left the screen and came back), or [now].
/// A start over 4 hours old is a session left open, not this one.
DateTime sessionStart(String? saved, DateTime now) {
  final s = saved == null ? null : DateTime.tryParse(saved);
  final sameDay = s != null && s.year == now.year && s.month == now.month && s.day == now.day;
  return sameDay && !s.isAfter(now) && now.difference(s).inHours < 4 ? s : now;
}

/// What a failed set save says. Only a network failure is about the connection; the server turning the set down (a move
/// missing from the catalogue, say) is not, so it says to try again.
@visibleForTesting
String setSaveError(Object error) =>
    error is PostgrestException ? 'Could not save the set. Try again in a moment.' : 'Could not save the set. Check your connection.';

const _startKey = 'session_started';

/// The earlier day of a session that was started and never finished; null when there is none. As in [sessionStart], only
/// after 4 hours: a workout that runs past midnight is still going on, and counts once, when it is finished.
DateTime? unfinishedDay(String? saved, DateTime now) {
  final s = saved == null ? null : DateTime.tryParse(saved);
  if (s == null || now.difference(s).inHours < 4) return null;
  final day = DateTime(s.year, s.month, s.day);
  return day.isBefore(DateTime(now.year, now.month, now.day)) ? day : null;
}

/// Takes the start of an unfinished session off the phone, or puts it back.
Future<void> setSessionStart(String? start) async => start == null ? await prefs.remove(_startKey) : await prefs.setString(_startKey, start);

/// A session opened today and not finished: Today then says "Continue", also after the phone closed the app.
bool sessionOpen(String? saved, DateTime now) => sessionStart(saved, now) != now;
String? get openSessionStart {
  try {
    return prefs.getString(_startKey);
  } catch (_) {
    return null; // no storage: nothing is open
  }
}
const _ticksKey = 'session_ticks';
const _runCutKey = 'session_run_cut'; // the day a guided run was ended early, until that session is finished

/// Ticks on moves that are not lifts (a lift's sets are saved to the database one by one, these are not until the
/// session is finished), as JSON for the phone's storage; null when there is nothing to keep.
String? packTicks(DateTime now, String title, Map<String, int> ticked) {
  final keep = {for (final e in ticked.entries) if (e.value > 0 && !isLift(e.key)) e.key: e.value};
  return keep.isEmpty ? null : jsonEncode({'at': now.toIso8601String(), 'title': title, 'ticks': keep});
}

/// The ticks saved by [packTicks] for this session, when it is the same session reopened: the same title, saved earlier
/// today and under 4 hours ago (the same rule as [sessionStart]). Anything else, or anything unreadable, is none.
Map<String, int> restoreTicks(String? saved, DateTime now, String title) {
  try {
    final m = jsonDecode(saved ?? '') as Map;
    final at = DateTime.parse(m['at'] as String);
    final fresh = at.year == now.year && at.month == now.month && at.day == now.day && !at.isAfter(now) && now.difference(at).inHours < 4;
    if (!fresh || m['title'] != title) return const {};
    return {for (final e in (m['ticks'] as Map).entries) if (e.value is int && (e.value as int) > 0) e.key as String: e.value as int};
  } catch (_) {
    return const {};
  }
}

int sessionMinutesSpent(DateTime opened, DateTime finished) => (finished.difference(opened).inSeconds / 60).round().clamp(1, 240);

/// Set rows newest day first, split into today's sets and each lift's most recent earlier session. A set number logged
/// twice today keeps its latest entry.
({Map<String, List<SetLog>> last, Map<String, List<SetLog>> today, Map<String, List<SetLog>> earlier, Map<String, String> on, Map<String, int> left}) splitSetLogs(List<Map<String, dynamic>> rows, String today) {
  final last = <String, List<SetLog>>{};
  final earlier = <String, List<SetLog>>{}; // every set before today, for personal bests
  final day = <String, String>{};
  final now = <String, Map<int, SetLog>>{};
  final left = <String, int>{}; // what they said was left in the last set of that day
  for (final r in rows) {
    final id = r['exercise_id'] as String;
    final on = r['performed_on'] as String;
    final log = (reps: r['reps'] as int, kg: (r['kg'] as num?)?.toDouble());
    if (on == today) {
      (now[id] ??= {})[r['set_no'] as int] = log;
      continue;
    }
    (earlier[id] ??= []).add(log);
    day.putIfAbsent(id, () => on);
    if (day[id] != on) continue;
    (last[id] ??= []).add(log);
    if (r['reps_left'] case final int n) left[id] = n;
  }
  return (last: last, earlier: earlier, on: day, left: left, today: {for (final e in now.entries) e.key: (e.value.keys.toList()..sort()).map((k) => e.value[k]!).toList()});
}

/// A new personal best for this lift, or null: the heaviest weight ever, or the most repetitions ever at a weight
/// lifted before (bodyweight counts as one weight). Nothing counts as a best the first time a lift is logged.
String? personalBest(List<SetLog> before, SetLog set) {
  if (before.isEmpty) return null;
  final kg = set.kg ?? 0;
  final heaviest = before.map((s) => s.kg ?? 0).reduce((a, b) => a > b ? a : b);
  if (kg > heaviest) return 'heaviest';
  final atWeight = before.where((s) => (s.kg ?? 0) == kg).map((s) => s.reps);
  if (atWeight.isNotEmpty && set.reps > atWeight.reduce((a, b) => a > b ? a : b)) return 'reps';
  return null;
}

/// The next weight up or down that a gym or a pair of dumbbells has: 2.5 kg, or 1 kg below 10. Down is about 10%.
double stepUp(double kg) => kg < 10 ? kg + 1 : kg + 2.5;
double stepDown(double kg) => kg <= 1 ? kg : kg < 12.5 ? kg - 1 : ((kg * 0.9) / 2.5).floor() * 2.5;
String kgLabel(double kg) => '${kg % 1 == 0 ? kg.toInt() : kg} kg';

/// The sets the next session starts from: without the first ones the coach corrected at once (5 reps or fewer, then less weight;
/// 15 or more, then more, where 8 to 12 are aimed for), so "too heavy" today is not where the next session opens.
List<SetLog> settled(List<SetLog> sets, [Reps r = usualReps]) {
  double kg(SetLog s) => s.kg ?? 0;
  var from = 0;
  while (from + 1 < sets.length && kg(sets[from]) > 0 && (sets[from].reps <= heavyAt(r) && kg(sets[from + 1]) < kg(sets[from]) || sets[from].reps >= lightAt(r) && kg(sets[from + 1]) > kg(sets[from]))) {
    from++;
  }
  return sets.sublist(from);
}

/// Every set with a weight ended at 5 reps or fewer, where 8 to 12 are aimed for.
bool tooHeavy(List<SetLog> sets, [Reps r = usualReps]) => sets.isNotEmpty && sets.every((s) => (s.kg ?? 0) > 1 && s.reps <= heavyAt(r));

/// The weight after every set reached the top of its reps. Usually one step. Sets far above a low range (a lift that just went from
/// 8 to 12 reps to 3 to 6) take the weight the same strength allows at the top of the new range (Epley), rounded down.
double heavier(double kg, int reps, Reps r) {
  final up = stepUp(kg);
  if (r.hi >= usualReps.hi || reps < lightAt(r)) return up;
  final same = (kg * (1 + reps / 30) / (1 + r.hi / 30) / 2.5).floor() * 2.5;
  return same > up ? same : up;
}

/// The coach's next step for a lift, from last session's sets, by double progression (Handbook,
/// "Sets, reps and progress", ACSM 2026): stay at a weight until every set reaches the top of its
/// reps (12), then add the smallest weight step you have and work back up from the bottom (8). [harder]: the name of the next
/// harder version of a bodyweight move ([harderMove]).
String nextStep(List<SetLog> last, {Reps r = usualReps, String? harder}) {
  last = settled(last, r);
  if (last.isEmpty) return 'First time: do ${r.lo} to ${r.hi}. With a weight, pick one that leaves 2 to 3 reps. Without one, stop with 1 to 2 reps left and log how many you did.';
  final kg = last.first.kg;
  final at = kg == null || kg == 0 ? 'bodyweight' : '${kg % 1 == 0 ? kg.toInt() : kg} kg';
  final reps = last.map((x) => x.reps).join(', ');
  if (last.every((x) => x.reps >= r.hi)) {
    // A bodyweight move has no weight step to add: the Handbook's calisthenics chapter makes it harder by changing the
    // position (a push-up on the knees, then on the toes), which changes the work without adding weight.
    if (kg == null || kg == 0) {
      return 'Last time $reps at bodyweight. Every set hit ${r.hi}: move to ${harder == null ? 'the next harder version of the move (see its page and the calisthenics ladders in the Handbook)' : 'the harder version, the ${harder.toLowerCase()}'}, or add weight if you have it, and aim for ${r.lo} or more.';
    }
    final least = last.map((x) => x.reps).reduce((a, b) => a < b ? a : b), to = heavier(kg, least, r);
    if (to > stepUp(kg)) return 'Last time $reps at $at. This lift is ${r.lo} to ${r.hi} reps now, so go heavier: ${kgLabel(to)}, and aim for ${r.lo} or more.';
    return 'Last time $reps at $at. Every set hit ${r.hi}: add the smallest weight step today, ${kgLabel(to)}, and aim for ${r.lo} or more.';
  }
  if (tooHeavy(last, r)) return 'Last time $reps at $at. That was too heavy: start at ${kgLabel(stepDown(kg!))} today and aim for ${r.lo} clean reps.';
  if (kg == null || kg == 0) return 'Last time: $reps reps. Same move today; beat at least one of those numbers.';
  return 'Last time $reps at $at. Same weight today; beat at least one of those numbers.';
}

/// Sets to tick on the session screen; 0 when the move is done once (run, stretch, drill).
int setsFor(String id, int level, {bool lighter = false}) {
  final sets = _stretches.contains(id) || _poseNames.containsKey(id) || _drills.contains(id) || id == _run ? 0 : (level <= 1 ? 2 : 3);
  // A lighter day the person confirmed with Levlofit AI (batch 3b): one set fewer, never below one.
  return lighter && sets > 1 ? sets - 1 : sets;
}

/// Sets the session asks for: every move that loaded, so a missing move never leaves the session unfinishable.
int totalSets(List<String> ids, List<String> missing, int level) =>
    ids.where((id) => !missing.contains(id)).fold(0, (s, id) => s + setsFor(id, level));

/// Rough minutes for a session as prescribed: 5 min warm-up, about 40 s of work per set plus the rest shown after
/// it, 1 min per hold or drill. A Levlofit planning estimate, not a measured time. Null when the session has a run
/// block, whose length the session does not set.
int? estimateMinutes(List<String> ids, int level, {bool lighter = false}) {
  if (ids.contains(_run)) return null;
  return ((300 + ids.fold(0, (s, id) => s + _moveSeconds(id, level, lighter: lighter))) / 60).round();
}

/// The notice when the estimate runs past the person's session length (5 min of slack), else null.
String? overTimeNotice(int? estimate, int? sessionMinutes) => estimate == null || sessionMinutes == null || estimate <= sessionMinutes + 5
    ? null
    : 'With the rests shown, this session takes about $estimate min, longer than your $sessionMinutes-minute setting.';

/// A session fitted to the person's session length: the moves to show, the ones left out (in session order) and the
/// estimate for what is shown.
typedef TimeFit = ({List<String> ids, List<String> leftOut, int? estimate});

/// The first-session starter's length setting: short, and every strength session at levels 1 and 2 fits it once
/// lighter (test/session_time_test.dart).
const starterMinutes = 25;

/// Never trims a session below this many moves (a full-body session keeps a lower-body, a push and a pull).
const minMovesWhenShortened = 3;

/// Fits [ids] to [sessionMinutes]. Our careful default, no study behind it (training_evidence.dart): when the estimate runs past the setting (the over-time notice), leave out the
/// lowest-priority moves, last listed first (core, carries and accessory work come last in every session), until it
/// fits. Main multi-joint lifts (the ones with the longer rest) are never left out, a session keeps at least
/// [minMovesWhenShortened] moves, and no set or dose changes. Unchanged when it already fits, when there is no
/// setting, or when the session cannot be estimated (a run block). It may still run over when only protected moves
/// are left; the over-time notice then still shows. [keep]: moves a shared session never loses ([keyMoves]).
TimeFit fitToTime(List<String> ids, int level, int? sessionMinutes, {bool lighter = false, Set<String> keep = const {}}) {
  var estimate = estimateMinutes(ids, level, lighter: lighter);
  bool over() => overTimeNotice(estimate, sessionMinutes) != null;
  if (!over()) return (ids: ids, leftOut: const [], estimate: estimate);
  final kept = [...ids];
  final leftOut = <String>[];
  void leaveOut(bool Function(String id) may) {
    for (var i = kept.length - 1; i >= 0 && over() && kept.length > minMovesWhenShortened; i--) {
      if (!may(kept[i])) continue;
      leftOut.add(kept.removeAt(i));
      estimate = estimateMinutes(kept, level, lighter: lighter);
    }
  }

  if (keep.isEmpty) {
    // The moves of Muscle building and Aesthetic physique come sixth and later. The core and the carry go before them, or at 45 minutes
    // both would be the general session under another name.
    if (ids.length > 5) leaveOut((id) => _core.contains(id) || _carries.contains(id));
    leaveOut((id) => !_compounds.contains(id) || ids.indexOf(id) >= 5); // five moves are the session; what follows is extra
  } else {
    // A shared session can hold more big lifts than one goal's, so its order is another: the core and small extras, then the second
    // move of a kind, then any other, but never a goal's key move or the last leg move.
    bool spare(String id) => !keep.contains(id) && (!_isLeg(id) || kept.where(_isLeg).length > 1);
    leaveOut((id) => spare(id) && const {'core', 'extra'}.contains(movePattern(id)));
    leaveOut((id) => spare(id) && kept.where((x) => movePattern(x) == movePattern(id)).length > 1);
    leaveOut(spare);
  }
  leftOut.sort((a, b) => ids.indexOf(a) - ids.indexOf(b)); // in session order
  return (ids: kept, leftOut: leftOut, estimate: estimate);
}

/// The line above a shortened session. [names] are the left-out moves' names, in session order.
String shortenedNotice(List<String> names, int? estimate, int sessionMinutes, {bool shared = false}) =>
    'Shortened to fit your $sessionMinutes-minute setting: ${names.join(', ')} ${names.length == 1 ? 'is' : 'are'} left out today'
    '${estimate == null ? '' : ' (about $estimate min now)'}. ${shared ? 'Each of your goals keeps its first move' : 'The main lifts stay as planned'}.';

// ---- add-on blocks ---------------------------------------------------------------------------------------------
// The plan engine turns lower-priority goals (and the strength days missing for the WHO minimum) into 20-minute
// add-on blocks. A block is real moves from that goal's own session, at that goal's level, with the person's kit.
// Our careful default, no study behind it (training_evidence.dart): first-listed moves
// first (main lifts lead every session list), as many as the 20 minutes hold; an endurance block is the warm-up drill
// and an easy run filling the time; moves already in the day's main session are not repeated.

/// One add-on block. [minutes] is its estimate when it follows a warmed-up session (no warm-up of its own).
typedef AddOnBlock = ({String name, String goal, String kind, int level, List<String> ids, int minutes});

/// Seconds a move takes as prescribed: about 40 s of work per set plus the rest after it; 1 min per hold or drill.
int _moveSeconds(String id, int level, {bool lighter = false}) {
  final sets = setsFor(id, level, lighter: lighter);
  return sets == 0 ? 60 : sets * (40 + restFor(id));
}

/// Minutes for a block of [ids] at [level]; a block with the easy run always takes the whole add-on time.
int blockMinutes(List<String> ids, int level, {bool lighter = false}) =>
    ids.contains(_run) ? addOnMinutes : (ids.fold(0, (s, id) => s + _moveSeconds(id, level, lighter: lighter)) / 60).round();

/// The block for the session [spec] (a plan goal, or the extra-strength session), never repeating [exclude]. The
/// week's other session variant fills in when the first one is already in the day. Empty (0 min) only when every
/// move of the goal is already in the day.
AddOnBlock addOnBlock(Json spec, Tier tier, {Set<Kit>? kit, List<String> exclude = const [], int index = 0}) {
  final kind = spec['kind'] as String? ?? 'strength';
  final goal = spec['goal'] as String? ?? kind;
  final level = spec['startLevel'] as int? ?? 0;
  final sets = [for (var i = 0; i < 2; i++) sharedSession({...spec, 'kind': kind, 'goal': goal, 'startLevel': level}, tier, index + i, kit: kit)];
  final candidates = <String>{
    for (final s in sets)
      for (final id in {...keyMoves(s.ids, s.serves), ...s.ids}) // shared goals first: a block has room for few moves
        if (!exclude.contains(id)) id,
  }.toList();
  final ids = <String>[];
  if (kind == 'endurance' && candidates.contains(_run)) {
    ids.addAll([if (candidates.contains('ealLwvX')) 'ealLwvX', _run]);
  } else {
    var seconds = 0;
    for (final id in candidates.where((id) => id != _run)) {
      final s = _moveSeconds(id, level);
      if (ids.isNotEmpty && seconds + s > addOnMinutes * 60) continue;
      ids.add(id);
      seconds += s;
    }
  }
  return (name: (spec['name'] ?? goal) as String, goal: goal, kind: kind, level: level, ids: ids, minutes: ids.isEmpty ? 0 : blockMinutes(ids, level));
}

/// The strength add-on blocks that go BEFORE a run session: lift first, then run. Eddens 2018 and Gao 2023: lower-body strength gains were a little larger with strength before endurance, and the order made no
/// difference to aerobic gains. A run day's add-on used to follow the run. Empty for any other main session.
List<AddOnBlock> liftFirstBlocks(String mainKind, List<AddOnBlock> blocks) =>
    mainKind == 'endurance' ? [for (final b in blocks) if (b.kind == 'strength' && b.ids.isNotEmpty) b] : const [];

const liftFirstNotice =
    'Lift first, then run. Leg strength grew a little more that way (Eddens 2018, Gao 2023). The effect is small, so the other order is fine too.';

/// The block's header line on the session screen.
String blockSummary(AddOnBlock b) => b.ids.isEmpty
    ? 'Add-on: ${b.name}. Every move is already covered by today\'s session.'
    : b.ids.contains(_run)
        ? 'Add-on: ${b.name}, about ${b.minutes} min: the drill, then an easy run for the rest of the time'
        : 'Add-on: ${b.name}, about ${b.minutes} min';

/// A day fitted to the person's session length: the main session's fit, the blocks as kept, the block moves left out
/// (in block order) and the estimate for everything shown.
typedef DayFit = ({TimeFit main, List<AddOnBlock> blocks, List<String> blockLeftOut, int? estimate});

/// Fits a day: the main session and its add-on blocks against [sessionMinutes] (5 min of slack, as [overTimeNotice]).
/// The main session first gives up its accessories under [fitToTime] (budget: the setting less the blocks' minutes);
/// then blocks lose moves, last block and last move first, keeping one move each. Main lifts and doses never change.
/// A run session cannot be estimated, so nothing is trimmed then. Still over afterwards: the over-time notice shows.
DayFit fitDay(List<String> ids, int level, List<AddOnBlock> blocks, int? sessionMinutes, {bool lighter = false, Set<String> keep = const {}}) {
  int blocksTotal(List<AddOnBlock> bs) => bs.fold(0, (s, b) => s + b.minutes);
  final main = fitToTime(ids, level, sessionMinutes == null || blocks.isEmpty ? sessionMinutes : sessionMinutes - blocksTotal(blocks), lighter: lighter, keep: keep);
  final kept = [...blocks];
  final leftOut = <String>[];
  int? total() => main.estimate == null ? null : main.estimate! + blocksTotal(kept);
  for (var i = kept.length - 1; i >= 0 && overTimeNotice(total(), sessionMinutes) != null; i--) {
    var b = kept[i];
    while (b.ids.length > 1 && !b.ids.contains(_run) && overTimeNotice(total(), sessionMinutes) != null) {
      final ids = b.ids.sublist(0, b.ids.length - 1);
      leftOut.insert(0, b.ids.last);
      b = (name: b.name, goal: b.goal, kind: b.kind, level: b.level, ids: ids, minutes: blockMinutes(ids, b.level));
      kept[i] = b;
    }
  }
  return (main: main, blocks: kept, blockLeftOut: leftOut, estimate: total());
}

/// What a session's row remembers beside its numbers: the pain answer, and a run cut [short], which does not move the running plan on.
String? sessionNotes(Pain? pain, {bool short = false, bool fast = false}) {
  final n = [if (pain != null) painNote(pain), if (short) runShortNote else if (fast) runFastNote].join('; ');
  return n.isEmpty ? null : n;
}

/// The planning estimate of a goal's main session, for placing add-on blocks in the week (no injury check: it can
/// only make a session shorter).
int? Function(Json session, int nth) sessionEstimator(Tier tier, Set<Kit>? kit) => (s, nth) => estimateMinutes(sharedSession(s, tier, nth, kit: kit).ids, s['startLevel'] as int? ?? 0);

/// The add-on blocks of [day] with their moves. [mainIds] is that day's main session (empty on a rest day), whose
/// moves the blocks do not repeat; each block also avoids the moves of the blocks before it.
List<AddOnBlock> blocksFor(WeekPlan week, int day, Tier tier, Set<Kit>? kit, List<String> mainIds, {bool pregnant = false}) {
  final taken = [...mainIds];
  final out = <AddOnBlock>[];
  for (final (i, a) in week.addOns.indexed) {
    if (a.day != day) continue;
    // A goal's second block in the week starts from its other session variant, as its sessions alternate.
    final nth = week.addOns.take(i).where((x) => x.name == a.name && x.session['goal'] == a.session['goal']).length;
    final b = addOnBlock(a.session, tier, kit: kit, exclude: taken, index: nth);
    taken.addAll(b.ids);
    out.add((name: a.name, goal: b.goal, kind: b.kind, level: b.level, ids: forPregnancy(b.ids, pregnant: pregnant), minutes: b.minutes)); // named as the week lists it
  }
  return out;
}

/// The line above a session the person made lighter with Levlofit AI.
const lighterNotice = 'Lighter day: one set fewer on each move, and finish every set with 3 or more reps in reserve.';

/// One warm-up step: what to do, how much, and how.
typedef WarmUpStep = ({String move, String dose, String how});

/// Warning signs, or a doctor's own rule: a doctor before any training, light too (DOCTOR_FIRST in plan-engine.ts, Riebe 2015).
bool doctorFirst(List<dynamic>? healthFlags) => (healthFlags ?? const []).any(const {'chest_pain', 'dizziness', 'breathless', 'supervised_only'}.contains);

/// What a session page and Today say while sessions are locked (owner choice 2026-12-29).
const lockedNotice = 'Your sessions are locked until a doctor has seen you about the warning signs you told us, light ones too. '
    'With chest pain, fainting or trouble breathing right now, call your local emergency number (112 in India).';

/// The health answers once a doctor has cleared someone: the warning signs go. [lightOnly] leaves a long-term condition in
/// their place, which keeps the plan light.
List<String> clearedFlags(List<dynamic>? healthFlags, {required bool lightOnly}) => {
      for (final f in healthFlags ?? const []) if (!doctorFirst([f])) '$f',
      if (lightOnly) 'other_medical',
    }.toList();

/// What a doctor's yes to normal training would clear (DOCTOR_CLEARS in plan-engine.ts), or nothing where the plan has another
/// reason to stay light: a warning sign, weight lost without trying, or a body mass index under 17.
List<String> clearable(List<dynamic>? healthFlags, double? bmi) {
  final flags = [for (final f in healthFlags ?? const []) if (f != 'pregnancy') '$f'];
  if (doctorFirst(flags) || flags.contains('unplanned_loss') || (bmi != null && bmi < 17)) return const [];
  return [...flags, if (bmi != null && bmi >= 40) 'high_bmi'];
}

/// Balance drills are for 65 and over, but not for someone who told us about dizziness, fainting or losing their balance.
bool balanceDrills(int age, List<dynamic>? healthFlags) => age >= 65 && !(healthFlags ?? const []).contains('dizziness');

/// The warm-up before the main moves (owner request 2026-10-29), about the 5 minutes [estimateMinutes] already counts:
/// easy pulse-raising work, joint movement, then lighter ramp-up sets of the first lift. Not part of the session's sets
/// and never ticked. Short holds only: the Handbook's warming-up chapter keeps static stretches under 60 s (Behm 2016).
/// Adapted to the session kind, the equipment ([gym]), the level, a lighter day or medical hold, and an injury note.
List<WarmUpStep> warmUpFor({required String kind, required int level, bool gym = false, String? injury, bool light = false, bool older = false}) {
  final hurt = (injury ?? '').toLowerCase();
  bool has(List<String> words) => words.any(hurt.contains);
  final knee = has(['knee', 'ankle', 'hip']), upper = has(['shoulder', 'wrist', 'elbow']), back = has(['back', 'spine', 'disc']);
  final pulse = (
    move: 'Easy cardio',
    dose: light ? '3 minutes' : '2–3 minutes',
    how: gym
        ? 'Walk briskly, or use a bike, rower or treadmill at an easy pace, until you feel warm and breathe a little faster.'
        : 'Brisk walking or marching on the spot at an easy pace, until you feel warm and breathe a little faster.',
  );
  final joints = [
    if (kind != 'endurance') (move: 'Arm circles', dose: '10 forward, 10 back', how: 'Arms out to the sides, small circles growing bigger. Keep it pain-free.'),
    (move: 'Hip circles', dose: '5 each way', how: 'Hands on hips, feet apart, draw slow circles with your hips.'),
    if (back)
      (move: 'Cat-cow', dose: '6 slow reps', how: 'On hands and knees, gently round then arch your back within a comfortable range.')
    else
      (move: 'Hip hinge', dose: '8 slow reps', how: 'Hands on hips, push your hips back with a flat back, then stand tall.'),
    if (knee)
      (move: 'Glute bridge', dose: '10 slow reps', how: 'Lying on your back, knees bent, lift your hips and lower slowly. Skips deep knee bending.')
    else
      (move: 'Bodyweight squat', dose: '${level <= 1 ? 6 : 10} slow reps', how: 'To a comfortable depth, heels down, chest up.'),
    if (kind == 'endurance')
      ...const <WarmUpStep>[] // a run needs warm hips and legs, not a push-up
    else if (upper)
      (move: 'Shoulder blade squeezes', dose: '10 reps', how: 'Arms by your sides, squeeze your shoulder blades together and relax. No weight on your hands.')
    else
      (move: 'Wall push-up', dose: '8 slow reps', how: 'Hands on a wall at shoulder height, lower your chest towards it and push back.'),
  ];
  final specific = switch (kind) {
    // Someone who runs one minute at a time does not warm up with a jog of five.
    'endurance' when level <= 1 => (move: 'Brisk walk', dose: '5 minutes', how: 'Faster and faster, until you breathe a little harder. The run timer starts with it.'),
    'endurance' => (move: 'Very easy jog', dose: '3–5 minutes', how: 'Slower than your main run; you should be able to talk in full sentences.'),
    'mobility' => (move: 'Slow breathing', dose: '5 breaths', how: 'Breathe in through the nose and out slowly before the first pose.'),
    _ => (
        move: 'Ramp-up sets',
        dose: light ? '1 light set of 5 reps' : '1–2 light sets of 5 reps',
        how: 'Before your first main move, do it with about half the weight (or an easier version) to rehearse the movement. '
            'These are not counted in your sets.',
      ),
  };
  // From 65 on: WHO 2020 and ACSM 2011 advise balance work, which is what prevents falls (Sherrington 2019).
  final balance = [
    if (older) ...[
      if (!knee) (move: 'Stand on one leg', dose: '2 times 10–20 seconds each leg', how: 'Stand beside a wall or a heavy chair and hold it. Use fewer fingers as it gets easier.'),
      (move: 'Heel-to-toe walk', dose: '2 times 10 steps', how: 'Along a wall, one hand on it: put each heel right in front of the other toes. Turn slowly.'),
    ],
  ];
  return [pulse, ...joints, ...balance, specific];
}

/// The cooldown after the main moves: easy movement, then short, gentle stretches (holds of 30 s or less, as the
/// Handbook's warming-up chapter advises against long holds before strength work; Behm 2016). Not counted in sets.
List<WarmUpStep> cooldownFor({required String kind}) => [
      (
        move: kind == 'endurance' ? 'Easy walk' : 'Easy walk or slow marching',
        dose: '2–3 minutes',
        how: 'Let your breathing settle before you stop.',
      ),
      (move: 'Gentle stretches', dose: '20–30 seconds each', how: 'Thighs, hips and chest or shoulders: ease into a comfortable stretch, no bouncing, no pain.'),
    ];

/// The line above every session while the plan is on a medical hold (plan-engine 3.2, ACSM pre-participation screen).
/// Signs mean a doctor before any training, light too.
const medicalHoldNotice = 'If you have had chest pain, fainting or unusual breathlessness, or a doctor asked for supervised exercise, see a doctor before you train at all. '
    'Otherwise, light training only until a doctor clears you, one set fewer on each move, 3 or more reps in reserve, '
    'and no added weight. Stop and get help for chest pain, dizziness or feeling unwell.';

/// The easy run's dose by level, from the same curriculum rows the Workout goal card shows (Curriculum ch. 14: Level 0
/// "1 min run / 2 min walk x 6-8, comfortable", Level 1 "build toward 15-30 min continuous"). Before 1.2.1 every level
/// read "Main block at an easy pace", which on a 45 or 60 minute setting told a new runner to run most of the session.
String runDose(int level) => level <= 0
    ? 'Run 1 minute, walk 2 minutes, repeat 6 to 8 times, at an easy pace you can talk at'
    : level == 1
        ? 'Easy running you can talk through, walking whenever you need to, building toward 15 to 30 minutes without stopping'
        : 'Main block at an easy pace you can talk at';

/// How many good reps to leave at the end of a set. The exact number is a suggestion: the reviews do not agree (Refalo 2023, Robinson
/// 2024, ACSM 2026). The foundation levels stop a little earlier, because beginners judge it less well (Zourdos 2016). From Level 2 a
/// move with no weight to add ends closer to the limit: light work built muscle like heavier work when sets ended there (Kikuchi 2017).
String repsLeft(String id, int level) => level <= 1 ? '2–3' : moveGuide[id] != null && const {'Bodyweight', 'Bars'}.contains(equipmentKind(moveGuide[id]!)) ? '1–2' : '1–3';

/// How much of a move, in words. Lifting doses: Handbook "Sets, reps and progress" (ACSM 2026).
/// Stretch holds stay under the 60 s that can blunt strength for a while (Behm 2016).
/// [run]: today's run from the running plan (run_plan.dart); without one the level's own words.
String doseFor(String id, int level, {bool lighter = false, RunStep? run, Map<String, Reps> reps = const {}}) {
  final sets = setsFor(id, level, lighter: lighter);
  if (id == _run) return run == null ? runDose(level) : runWords(run);
  if (id == '2Dk4xQV') return 'Rock slowly back and forth for 5 slow breaths, within a comfortable stretch';
  if (_poseNames.containsKey(id)) return 'Hold for 5 slow breaths, each side if one-sided';
  if (_stretches.contains(id)) return 'Hold 30 s or less, each side';
  if (_drills.contains(id)) return 'Warm-up, until you feel loose';
  if (_carries.contains(id)) return '$sets walks, stop before grip or posture fades';
  if (id == 'UpWmA5E') return '$sets holds, 10 to 20 seconds each, one foot down if you need it';
  final setWord = sets == 1 ? 'set' : 'sets';
  if (_core.contains(id)) return '$sets $setWord, slow and controlled';
  final r = reps[id] ?? usualReps;
  return '$sets $setWord × ${r.lo}–${r.hi} reps, ${lighter ? '3 or more' : repsLeft(id, level)} left in the tank';
}

final _cache = <String, Map<String, dynamic>>{};

/// A session's moves as loaded: [found] in session order, and [missing] ids that have no catalogue row.
typedef Moves = ({List<Map<String, dynamic>> found, List<String> missing});

/// Splits [ids] by whether [rows] has them. Missing ids are reported, never dropped silently.
Moves resolveMoves(List<String> ids, Map<String, Map<String, dynamic>> rows) =>
    (found: [for (final i in ids) ?rows[i]], missing: [for (final i in ids) if (!rows.containsKey(i)) i]);

/// Loads name and GIF for [ids], keeping their order; cached for the app session. In licensed mode (release builds)
/// the rows come from Levlofit's own guide, with no catalogue read and no animation.
Future<Moves> loadMoves(List<String> ids) async {
  if (!exerciseDbContent) {
    return resolveMoves(ids, {for (final i in ids) if (moveGuide[i] case final g?) i: {'id': i, 'name': g.name}});
  }
  final unknown = ids.where((i) => !_cache.containsKey(i)).toList();
  if (unknown.isNotEmpty) {
    try {
      final rows = await supabase.from('exercises').select('id, name, gif_url, target_muscles').inFilter('id', unknown).timeout(const Duration(seconds: 3)); // then the guide: a workout must open on a dead network
      for (final r in rows) {
        _cache[r['id'] as String] = r;
      }
    } catch (e) {
      debugPrint('session: catalogue read failed, using the moves guide: $e');
    }
  }
  // A move the catalogue did not return still has Levlofit's guide entry: keep it in the session under its guide
  // name (ExerciseGif finds its animation by id), instead of leaving it out. Not cached, so a later read can fill it.
  final moves = resolveMoves(ids, {
    ..._cache,
    for (final i in ids)
      if (!_cache.containsKey(i) && moveGuide[i] != null) i: {'id': i, 'name': moveGuide[i]!.name},
  });
  if (moves.missing.isNotEmpty) debugPrint('session: exercise ids not in the catalogue: ${moves.missing.join(', ')}');
  return moves;
}

/// What the user sees when moves could not be loaded.
String missingMovesText(int n) => n == 1
    ? '1 move could not be loaded, so it is left out of this session.'
    : '$n moves could not be loaded, so they are left out of this session.';

String moveName(Map<String, dynamic> m) => _poseNames[m['id']] ?? moveGuide[m['id']]?.name ?? (m['name'] as String).split(' ').map((w) => w.isEmpty ? w : w[0].toUpperCase() + w.substring(1)).join(' ');

/// A horizontal strip of animated moves with names and doses. Tapping a move opens its detail.
/// A session written out as a plan sheet (owner request 2026-11-12, after the owner's own workout page): the warm-up
/// as a list, then each move numbered with its sets, reps and rest. The same moves, doses and injury check as the
/// session screen; nothing here is ticked.
class SessionPlanList extends StatelessWidget {
  const SessionPlanList({super.key, this.run, required this.ids, required this.level, required this.kind, this.tier = Tier.gym, this.kit, this.injury, this.lighter = false, this.older = false, this.reps = const {}, this.serves = const {}});
  final bool older; // balanceDrills
  final Map<String, Reps> reps; // planReps
  final Map<String, List<String>> serves; // sharedSession: the goals each move trains
  final RunStep? run; // the running plan's run, on a run day
  final List<String> ids;
  final int level;
  final String kind;
  final Tier tier;
  final Set<Kit>? kit;
  final bool lighter;
  final String? injury;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    final check = checkInjury(ids, injury);
    return FutureBuilder(
      future: loadMoves(check.ids),
      builder: (context, snap) {
        final found = {for (final m in snap.data?.found ?? const <Map<String, dynamic>>[]) m['id'] as String: m};
        final names = {for (final e in found.entries) e.key: moveName(e.value)};
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Warm-up, about 5 min', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          for (final w in warmUpFor(kind: kind, level: level, gym: tier == Tier.gym, injury: injury, light: lighter, older: older))
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(child: Text.rich(TextSpan(children: [TextSpan(text: w.move, style: t.bodyMedium), TextSpan(text: ', ${w.dose}', style: muted)]))),
              ]),
            ),
          const SizedBox(height: 14),
          Text('Main session, ${check.ids.length} moves', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          for (final (i, id) in check.ids.indexed)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(border: i == 0 ? null : Border(top: BorderSide(color: c.outline))),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                // The move's animation, as in the session: tap for its page (steps, muscles, versions).
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: Semantics(
                    button: true,
                    label: '${names[id] ?? moveGuide[id]?.name ?? 'Move'}, open how to do it',
                    excludeSemantics: true,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ExerciseScreen(id: id))),
                      child: SizedBox.square(dimension: 64, child: ExerciseGif(found[id]?['gif_url'] as String?, id: id)),
                    ),
                  ),
                ),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(names[id] ?? moveGuide[id]?.name ?? 'Move', style: t.titleMedium),
                    // The dose first and in ink: it is what the person does; the muscles and swaps are context.
                    Text(
                      [doseFor(id, level, lighter: lighter, run: run, reps: reps), if (setsFor(id, level, lighter: lighter) > 0) 'rest ${restFor(id) % 60 == 0 ? '${restFor(id) ~/ 60} min' : '${restFor(id)} s'}'].join(', '),
                      style: t.bodyMedium,
                    ),
                    // The injury note, said where they plan the session and not only once it has started.
                    if (check.care[id] case final areas?) Text(careNote(areas), style: t.bodyMedium),
                    if (serves[id] case final goals?) Text(servesLine(goals), style: muted),
                    if (moveGuide[id]?.main case final m? when m.isNotEmpty)
                      Text('Targets ${m.map(plainMuscle).join(', ')}', style: muted),
                    // Same muscles, another way: any one of these does the job (Levlofit AI can make a swap stick).
                    if ([for (final v in moveGuide[id]?.versions ?? const <String>[]) if (canDoMove(v, tier, kit) && checkInjury([v], injury).ids.isNotEmpty && moveGuide[v]?.name != moveGuide[id]?.name) ?moveGuide[v]?.name].take(3).toList() case final alt when alt.isNotEmpty)
                      Text('Or: ${alt.join(', ')}', style: muted),
                  ]),
                ),
              ]),
            ),
          if (check.setAside.isNotEmpty)
            Text('${check.setAside.length} ${check.setAside.length == 1 ? 'move is' : 'moves are'} set aside for your injury note.', style: muted),
        ]);
      },
    );
  }
}

class MoveStrip extends StatelessWidget {
  const MoveStrip({super.key, required this.ids, required this.level, this.tile = 128, this.injury, this.lighter = false, this.dose = true, this.reps = const {}});
  final Map<String, Reps> reps; // planReps
  final bool dose; // false: names only (Today), the session screen shows each move's dose
  final bool lighter; // a lighter day or a medical hold: the preview shows the dose the session will ask for
  final List<String> ids;
  final int level;
  final double tile;
  final String? injury; // the user's injury note; moves it sets aside are left out and counted

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final check = checkInjury(ids, injury);
    final shown = check.ids;
    return SizedBox(
      height: tile + 8 + MediaQuery.textScalerOf(context).scale(dose ? 46 : 22), // 54 and 30 at normal text; grows with large text
      child: FutureBuilder(
        future: loadMoves(shown),
        builder: (context, snap) {
          final moves = snap.data?.found;
          final missingCount = snap.data?.missing.length ?? 0;
          final notes = [
            if (missingCount > 0) missingMovesText(missingCount),
            if (check.setAside.isNotEmpty) '${check.setAside.length} set aside for your injury.',
          ];
          final missing = notes.length;
          return ListView.separated(
            scrollDirection: Axis.horizontal,
            clipBehavior: Clip.none,
            itemCount: moves == null ? shown.length : moves.length + (missing > 0 ? 1 : 0),
            separatorBuilder: (_, _) => const SizedBox(width: 10),
            itemBuilder: (context, i) {
              if (moves != null && i == moves.length) {
                // Moves left out (no catalogue row, or set aside for an injury): say so instead of showing a shorter
                // session without explanation.
                return SizedBox(
                  width: tile,
                  child: Container(
                    height: tile,
                    padding: const EdgeInsets.all(12),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: c.outline)),
                    child: Text(notes.join(' '), textAlign: TextAlign.center, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                  ),
                );
              }
              final m = moves?[i];
              return SizedBox(
                width: tile,
                child: Pressable(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: m == null ? null : () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ExerciseScreen(id: m['id'] as String))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Container(
                        width: tile,
                        height: tile,
                        clipBehavior: Clip.antiAlias,
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: c.outline)),
                        child: ExerciseGif(m?['gif_url'] as String?, id: m?['id'] as String? ?? (moves == null ? shown[i] : null)),
                      ),
                      const SizedBox(height: 8),
                      Text(m == null ? ' ' : moveName(m), maxLines: 1, overflow: TextOverflow.ellipsis, style: t.labelLarge),
                      // Flexible: with large system text the second dose line gives way instead of overflowing the strip.
                      if (dose) Flexible(
                        child: Text(
                          m == null ? ' ' : doseFor(m['id'] as String, level, lighter: lighter, reps: reps),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: t.bodySmall?.copyWith(fontSize: 11, height: 1.3, color: c.onSurfaceVariant),
                        ),
                      ),
                    ]),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

/// One session, move by move: animation, dose, and a box per set to tick. Finishing logs the day.
class SessionScreen extends StatefulWidget {
  const SessionScreen(
      {super.key, this.reps = const {}, this.serves = const {}, this.run, this.nextRun, required this.title, required this.ids, required this.level, this.onFinish, this.done = false, this.preview = false, this.injury, this.sessionMinutes, this.blocks = const [], this.moves, this.lighter = false, this.medicalHold = false, this.locked = false, this.push = true, this.next, this.kind = 'strength', this.gym = false, this.older = false});
  final bool older; // balanceDrills
  final Map<String, Reps> reps; // the moves that aim for other reps than 8 to 12 (planReps)
  final Map<String, List<String>> serves; // a shared session: the goals each move trains (sharedSession)
  final RunStep? run; // a run day: the running plan's run for today (run_plan.dart); null on a doctor's hold
  final String? Function(int? rpe, String? notes)? nextRun; // the run after this one, in words, once this one is logged
  final String kind; // the goal's session kind, for the warm-up
  final bool gym; // gym equipment, for the warm-up's cardio options
  final String title;
  final List<String> ids;
  final int level;
  final List<AddOnBlock> blocks; // add-on blocks after the main session, each at its own goal's level
  final Future<Moves> Function(List<String> ids)? moves; // tests only; the app loads from the catalogue
  final Future<bool> Function(int minutes)? onFinish; // logs today's session with the minutes spent; says whether it saved; null when not today's
  final bool done;
  final bool preview; // another day's session: the moves and doses to read, nothing to tick and none of today's sets
  final String? injury; // the user's injury note (profiles.injuries); null keeps the session as planned
  final int? sessionMinutes; // the person's session length, for the over-time notice
  final bool lighter; // a lighter day the person confirmed with Levlofit AI: one set fewer, more reps in reserve
  final bool push; // false in a pregnancy or after recent pain: nothing here asks for more weight
  final String? next; // "Next: Strength on Friday.", for the coach's words at the end
  final bool locked; // a warning sign: opened only to read (always with [preview])
  final bool medicalHold; // plan.medicalHold: a health-screen flag, so every session uses the lighter dose, no added load

  @override
  State<SessionScreen> createState() => _SessionScreenState();
}

class _SessionScreenState extends State<SessionScreen> {
  late DateTime _opened; // when the session was opened, for the minutes it took
  bool get _light => widget.lighter || widget.medicalHold;
  bool get _push => widget.push && !widget.medicalHold;
  // The injury check runs over the whole day; each part (main session, each block) keeps its own moves that passed.
  // A run day's strength add-on goes first (see [liftFirstBlocks]): the moves are requested, and so listed, in that order.
  late final _lead = liftFirstBlocks(widget.kind, widget.blocks);
  late final _check = checkInjury([for (final b in _lead) ...b.ids, ...widget.ids, for (final b in widget.blocks) if (!_lead.contains(b)) ...b.ids], widget.injury);
  late final List<AddOnBlock> _blocks = [
    for (final b in widget.blocks)
      if ([for (final id in b.ids) if (_check.ids.contains(id)) id] case final ids)
        (name: b.name, goal: b.goal, kind: b.kind, level: b.level, ids: ids, minutes: ids.isEmpty ? 0 : blockMinutes(ids, b.level)),
  ];
  late final _fit = fitDay([for (final id in widget.ids) if (_check.ids.contains(id)) id], widget.level, _blocks, widget.sessionMinutes, lighter: _light,
      keep: keyMoves([for (final id in widget.ids) if (_check.ids.contains(id)) id], widget.serves));
  late final _levels = {for (final b in _blocks) for (final id in b.ids) id: b.level};
  int _levelOf(String id) => _levels[id] ?? widget.level;
  Reps _repsOf(String id) => widget.reps[id] ?? usualReps;
  /// A move's sets; the planned run is one thing to do, so it comes to the front and counts like a set.
  int _sets(String id) => id == _run && widget.run != null ? 1 : setsFor(id, _levelOf(id), lighter: _light);
  bool _runCut = false; // the guided run was ended early
  bool _full = false; // the person chose the full session over the shortened one
  List<String> get _ids => _full ? _check.ids : [..._fit.main.ids, for (final b in _fit.blocks) ...b.ids]; // the moves shown and counted
  List<String> get _leftOut => [..._fit.main.leftOut, ..._fit.blockLeftOut];
  late final _moves = (widget.moves ?? loadMoves)(_check.ids);

  /// The estimate for [shown] moves: the main session's (with its warm-up) plus each block's.
  int? _estimateOf(List<String> shown) {
    final main = estimateMinutes([for (final id in shown) if (!_levels.containsKey(id)) id], widget.level, lighter: _light);
    return main == null ? null : main + _blocks.fold(0, (s, b) => s + blockMinutes([for (final id in b.ids) if (shown.contains(id)) id], b.level));
  }
  List<String> _missing = const []; // ids with no catalogue row; their sets do not count
  final _ticked = <String, int>{};
  final _today = <String, List<SetLog>>{}; // sets logged in this session, by move
  Map<String, List<SetLog>> _last = {}; // the previous session's sets, by move
  Map<String, String> _on = {}; // the day of those sets, by move
  bool _noHistory = true; // not read yet, or it could not be: nothing may say "First time"
  Map<String, List<SetLog>> _earlier = {}; // every set before today, by move (the last 300 rows)
  final Map<String, Set<int>> _bests = {}; // today's sets that were personal bests, by move
  final Map<String, SetLog> _draft = {}; // numbers chosen for the next set, not saved yet
  String? _picked; // the move brought to the front by hand; else the first with sets left
  final _scroll = ScrollController();
  List<Advice> _advice = const []; // notes from earlier sessions: pain, a long break, effort, a lighter week
  bool _saving = false;
  bool _savingSet = false; // one set save at a time, so a double tap cannot store the same set twice
  late bool _done = widget.done;
  // Rest timer: counts down from [_restTotal] after a set is ticked.
  Timer? _rest;
  DateTime? _restEnds;
  int _restTotal = 0;
  int _lastTick = 0; // the last countdown second that ticked

  @override
  void initState() {
    super.initState();
    _opened = DateTime.now();
    if (_wp.awake) WakelockPlus.enable().catchError((Object _) {}); // the phone stays awake between sets
    if (widget.onFinish != null && !widget.done) {
      try {
        _opened = sessionStart(prefs.getString(_startKey), _opened);
        unawaited(prefs.setString(_startKey, _opened.toIso8601String()));
        // Ticks on non-lift moves come back too (the person pressed Back, or the phone closed the app, mid-session).
        for (final e in restoreTicks(prefs.getString(_ticksKey), DateTime.now(), widget.title).entries) {
          if (_check.ids.contains(e.key)) _ticked[e.key] = e.value.clamp(0, _sets(e.key));
        }
        _runCut = (_ticked[_run] ?? 0) > 0 && prefs.getString(_runCutKey) == runDay(DateTime.now());
      } catch (_) {} // no local storage (tests): the clock starts now
    }
    _loadLast();
    _loadAdvice();
    _moves.then((m) {
      if (mounted && m.missing.isNotEmpty) setState(() => _missing = m.missing);
    }, onError: (_) {});
  }

  /// Earlier sessions (effort and pain answers) for today's coaching notes. Notes are only advice, so a failed read
  /// simply shows none.
  Future<void> _loadAdvice() async {
    try {
      final rows = await supabase
          .from('workout_logs')
          .select('performed_on, rpe, notes')
          .eq('user_id', supabase.auth.currentUser!.id)
          .order('performed_on', ascending: false)
          .limit(10); // the newest, however long ago: after half a year away the coach must still know there was a break
      final history = [
        for (final r in rows)
          (day: DateTime.parse(r['performed_on'] as String), rpe: r['rpe'] as int?, pain: painFromNotes(r['notes'] as String?)),
      ];
      if (mounted) setState(() => _advice = sessionAdvice(history, DateTime.now(), run: widget.run != null, fast: (widget.run?.easy ?? 0) > 0));
    } catch (_) {
      // No notes without history.
    }
  }

  /// The most recent earlier session for each lift, so every move can show the next step.
  Future<void> _loadLast() async {
    final lifts = _check.ids.where(isLift).toList();
    if (lifts.isEmpty) return;
    final today = DateTime.now().toIso8601String().substring(0, 10);
    // Today's sets from the phone first: on a slow network the next set must not take the number of one already done.
    if (!widget.preview) {
      try {
        final kept = await loadKeptSets(supabase.auth.currentUser!.id);
        if (mounted) setState(() => _tickToday(splitSetLogs([for (final r in kept) if (lifts.contains(r['exercise_id'])) r], today).today, const {}));
      } catch (_) {} // no storage (tests)
    }
    final before = {..._ticked};
    try {
      await sendKeptSets(supabase.auth.currentUser!.id); // first, so the read below has them
      final rows = await supabase
          .from('set_logs')
          .select('exercise_id, performed_on, set_no, reps, kg, reps_left')
          .eq('user_id', supabase.auth.currentUser!.id)
          .inFilter('exercise_id', lifts)
          .lte('performed_on', today)
          .order('performed_on', ascending: false)
          .order('set_no', ascending: true)
          .limit(300)
          .timeout(const Duration(seconds: 8)); // ponytail: bests compare against the last 300 sets; read a per-lift maximum if logs grow long
      final split = splitSetLogs(rows, widget.preview ? '' : today); // seen from another day, today's sets are "last time"
      if (mounted) {
        setState(() {
          _last = split.last;
          _on = split.on;
          _left = split.left;
          _earlier = split.earlier;
          _tickToday(split.today, before);
          _noHistory = false;
        });
      }
    } catch (_) {
      // Without history the session still works, without a hint.
    }
  }

  /// Sets already logged today stay ticked when the session is reopened. A move that is no longer as it was [before] the
  /// read, or of which the phone has more sets, stays as the person left it.
  void _tickToday(Map<String, List<SetLog>> today, Map<String, int> before) {
    for (final e in today.entries) {
      final now = _ticked[e.key] ?? 0;
      if (now != (before[e.key] ?? 0) || now > e.value.length) continue;
      _today[e.key] = e.value;
      _ticked[e.key] = e.value.length;
    }
  }

  /// A lift's set: ask for reps and load (prefilled from last time), save it, then tick it.
  Future<void> _logSet(String id, int setNo) async {
    if (_busy()) return;
    final prev = _next(id);
    var reps = prev?.reps ?? 10;
    final kg = TextEditingController(text: prev?.kg == null ? '' : '${prev!.kg! % 1 == 0 ? prev.kg!.toInt() : prev.kg}');
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (sheet) => StatefulBuilder(
        builder: (sheet, setSheet) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(sheet).bottom),
          child: SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Set $setNo', style: monoLabel(sheet)),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: Text('Reps', maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(sheet).textTheme.titleMedium)),
                  IconButton.outlined(tooltip: 'One rep less', onPressed: reps > 1 ? () => setSheet(() => reps--) : null, icon: const Icon(LvIcons.minus, size: 18)),
                  SizedBox(width: 56, child: FittedBox(fit: BoxFit.scaleDown, child: Text('$reps', style: monoNumber(sheet, size: 28)))),
                  IconButton.outlined(tooltip: 'One rep more', onPressed: reps < 100 ? () => setSheet(() => reps++) : null, icon: const Icon(LvIcons.plus, size: 18)),
                ]),
                const SizedBox(height: 12),
                TextField(
                  controller: kg,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'^\d{0,3}(\.\d?)?$'))],
                  decoration: const InputDecoration(labelText: 'Weight in kg (empty for bodyweight)', suffixText: 'kg'),
                ),
                const SizedBox(height: 16),
                SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(sheet, true), child: const Text('Log set'))),
              ]),
            ),
          ),
        ),
      ),
    );
    final load = double.tryParse(kg.text);
    // Not disposed: the sheet is still animating away with this field on screen, and disposing now throws.
    if (saved == true) await _saveSet(id, setNo, reps, load);
  }

  /// What the next set of [id] starts from: the numbers chosen on screen, else today's last set, else the coach's number for
  /// today ([startSet]). Null the first time a lift is done, when nobody knows the weight yet.
  SetLog? _next(String id) => _draft[id] ?? _today[id]?.lastOrNull ?? startSet(_last[id] ?? const [], _ticked[id] ?? 0, _advice, lighter: _light, push: _push, r: _repsOf(id), away: _away(id), left: _left[id]);

  /// Days since this move was last done, so a lift that sat out a break starts lighter whichever session it comes back in.
  int? _away(String id) => switch (_on[id]) { null => null, final on => DateTime.now().difference(DateTime.parse(on)).inDays };

  /// "Set done" on the move in front: saves the numbers on screen. A first-time lift asks for them.
  Future<void> _setDone(String id) async {
    HapticFeedback.mediumImpact();
    final done = _ticked[id] ?? 0;
    final next = isLift(id) ? _next(id) : null;
    return next == null ? _onSet(id, done + 1) : _saveSet(id, done + 1, next.reps, next.kg);
  }

  bool _undoing = false;

  /// A set is being saved or removed. A removal can take seconds on a slow network, so it says so.
  bool _busy() {
    if (_undoing) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Still removing the set. One moment.')));
    return _savingSet || _undoing;
  }

  Map<String, int> _left = {}; // per lift: reps left in the last set, last time
  String? _asking; // the lift whose last set was just done: how many more could they have done?

  /// Their answer goes on the last set of [id], and next time's weight follows it ([tooEasy]).
  Future<void> _answerLeft(String id, int left) async {
    setState(() => _asking = null);
    try {
      final uid = supabase.auth.currentUser!.id, day = DateTime.now().toIso8601String().substring(0, 10);
      final set = (await loadKeptSets(uid)).where((r) => r['exercise_id'] == id && r['performed_on'] == day && r['set_no'] == _ticked[id]).firstOrNull;
      if (set == null) return;
      await addKeptSet(uid, {...set, 'reps_left': left, 'sent': false});
      if (mounted) unawaited(_send(uid));
    } catch (_) {} // the set itself is saved; only the answer is lost
  }

  bool _toldKept = false; // the no-connection line has been said

  /// Sends the kept sets; says once when there is no connection, and always when the server turned a set down.
  Future<void> _send(String uid) async {
    final sent = await sendKeptSets(uid), refused = takeRefusedSet();
    if (!mounted) return;
    if (refused != null) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(setSaveError(refused))));
    if (sent || _toldKept) return;
    _toldKept = true;
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No connection. Your sets are kept on this phone and saved when you are back online.'), duration: Duration(seconds: 6)));
  }

  Future<void> _saveSet(String id, int setNo, int reps, double? load) async {
    if (_busy()) return;
    if (reps > 100 || (load ?? 0) > 500) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('The log holds up to 500 kg and 100 reps a set. Check the numbers.')));
      return;
    }
    _savingSet = true;
    try {
      // The phone's own date, the same one the history read and undo use (the column default is the server's UTC
      // date, which is yesterday in India before 05:30).
      final row = {'performed_on': DateTime.now().toIso8601String().substring(0, 10), 'exercise_id': id, 'set_no': setNo, 'reps': reps, 'kg': load};
      final uid = supabase.auth.currentUser!.id;
      await addKeptSet(uid, {...row, 'sent': false});
      if (!mounted) return;
      unawaited(_send(uid));
      final reply = setReply((reps: reps, kg: load), more: setNo < setsFor(id, _levelOf(id), lighter: _light), push: _push && !_light && _advice.isEmpty, r: _repsOf(id));
      // A set the coach calls too heavy is not cheered as a record in the same breath, nor one with nothing to compare to.
      final best = _noHistory || (reps <= heavyAt(_repsOf(id)) && (load ?? 0) > 1) ? null : personalBest([...?_earlier[id], ...?_today[id]], (reps: reps, kg: load));
      setState(() {
        (_today[id] ??= []).add((reps: reps, kg: load));
        _ticked[id] = setNo;
        _draft.remove(id);
        if (best != null) (_bests[id] ??= {}).add(setNo);
        _asking = _push && !_light && setNo >= _sets(id) ? id : null;
        if (reply?.next case final n?) _draft[id] = n;
      });
      if (best == null && reply != null) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text(reply.text), duration: const Duration(seconds: 6)));
      }
      if (best != null) {
        HapticFeedback.heavyImpact();
        final what = load == null || load == 0 ? '$reps reps, bodyweight' : '${load % 1 == 0 ? load.toInt() : load} kg × $reps';
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Row(children: [
            const Icon(LvIcons.trophy, size: 20, color: accent),
            const SizedBox(width: 10),
            Expanded(child: Text('New best on ${moveGuide[id]?.name ?? 'this lift'}: $what${best == 'reps' ? ' (most reps at this weight)' : ''}${reply == null ? '' : '. ${reply.text}'}')),
          ]),
        ));
      }
      _doneSets < _totalSets ? _startRest(_wp.rest ?? restFor(id)) : _stopRest();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(setSaveError(e))));
    } finally {
      _savingSet = false;
    }
  }

  /// A tap on set [s] of move [id]: a ticked set is undone (with the ones after it); otherwise the next set is logged.
  /// Shared by the set table and the list of moves.
  Future<void> _onSet(String id, int s) async {
    final done = _ticked[id] ?? 0;
    if (s <= done) return _undoSet(id, s);
    // Sets fill in order; lifts ask for reps and load first.
    if (isLift(id)) return _logSet(id, done + 1);
    setState(() => _ticked[id] = done + 1);
    _saveTicks();
    // Rest after each set except the very last one of the session, which also ends a rest still running.
    _doneSets < _totalSets && id != _run ? _startRest(_wp.rest ?? restFor(id)) : _stopRest();
  }

  /// The guided run: done in full or ended early, it is ticked; only a run in full moves the plan on (see [_notes]).
  Future<void> _startRun() async {
    _stopRest();
    final whole = await Navigator.push<bool>(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => RunScreen(run: widget.run!)));
    if (whole == null || !mounted) return;
    _runCut = !whole;
    if ((_ticked[_run] ?? 0) == 0) await _onSet(_run, 1);
  }

  /// What the running plan must know about this session, on the same line as the pain answer.
  String? _notes(Pain? pain) {
    final short = widget.run != null && (widget.lighter || _runCut || (_doneSets > 0 && (_ticked[_run] ?? 0) == 0));
    return sessionNotes(pain, short: short, fast: (widget.run?.easy ?? 0) > 0);
  }

  Future<bool> _saveNotes(String notes) => _saveSaid({'notes': notes});

  /// What is said about today's workout, added to its log.
  Future<bool> _saveSaid(Map<String, Object?> said) async =>
      saveLog(supabase.auth.currentUser!.id, {'kind': 'workout', 'day': DateTime.now().toIso8601String().substring(0, 10), ...said});

  /// Keeps the non-lift ticks of today's session on the phone until it is finished (see [packTicks]).
  void _saveTicks() {
    if (widget.onFinish == null || widget.done) return; // only today's own session
    if ((_ticked[_run] ?? 0) == 0) _runCut = false; // unticked: the next answer about the run stands on its own
    try {
      unawaited(_runCut ? prefs.setString(_runCutKey, runDay(DateTime.now())) : prefs.remove(_runCutKey));
      final packed = packTicks(DateTime.now(), widget.title, _ticked);
      unawaited(packed == null ? prefs.remove(_ticksKey) : prefs.setString(_ticksKey, packed));
    } catch (_) {} // no local storage (tests)
  }

  /// Unticks back to [setNo] and removes those sets from today's log.
  Future<void> _undoSet(String id, int setNo) async {
    if (isLift(id) && _busy()) return;
    final ticked = _ticked[id], sets = _today[id];
    _stopRest(); // the rest belonged to the set that is being removed
    setState(() {
      _asking = null;
      _ticked[id] = setNo - 1;
      _today[id] = [...?_today[id]].take(setNo - 1).toList();
    });
    if (!isLift(id)) return _saveTicks();
    _undoing = true; // no new set until this is done, or it would be removed with the old ones
    try {
      final uid = supabase.auth.currentUser!.id, day = DateTime.now().toIso8601String().substring(0, 10);
      await sendKeptSets(uid); // one on its way arrives first; then it can be removed
      // Sets that never left the phone are only there.
      final here = [for (final r in await loadKeptSets(uid)) if (r['performed_on'] == day && r['exercise_id'] == id && (r['set_no'] as int) >= setNo) r];
      if (here.length < (ticked ?? 0) - setNo + 1 || here.any((r) => r['sent'] == true)) {
        await supabase.from('set_logs').delete().eq('user_id', uid).eq('exercise_id', id).eq('performed_on', day).gte('set_no', setNo).timeout(const Duration(seconds: 8));
      }
      await dropKeptSets(uid, day, id, setNo);
    } catch (_) {
      // Still in the log, so it stays ticked here too.
      if (!mounted) return;
      setState(() {
        _ticked[id] = ticked ?? setNo;
        _today[id] = [...?sets];
      });
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not remove the set. Check your connection and try again.')));
    } finally {
      _undoing = false;
    }
  }

  final WorkoutPrefs _wp = loadWorkoutPrefs(); // Settings > During a workout
  bool _flash = false; // the one orange flash when rest ends

  int get _restLeft => _restEnds == null ? 0 : _restEnds!.difference(DateTime.now()).inMilliseconds.clamp(0, 1 << 30) ~/ 1000;

  void _startRest(int seconds) {
    _rest?.cancel();
    _lastTick = 0;
    setState(() {
      _restTotal = seconds;
      _restEnds = DateTime.now().add(Duration(seconds: seconds));
    });
    _rest = Timer.periodic(const Duration(milliseconds: 250), (_) {
      if (!mounted) return;
      // A light tick on each of the last three seconds, so the next set can start without looking.
      if (_restLeft > 0 && _restLeft <= 3 && _restLeft != _lastTick) {
        _lastTick = _restLeft;
        HapticFeedback.selectionClick();
      }
      if (_restLeft <= 0) {
        _lastTick = 0;
        _stopRest();
        HapticFeedback.heavyImpact();
        if (_wp.sounds) Reminders.chime();
        if (_wp.flash) {
          setState(() => _flash = true);
          Future.delayed(const Duration(milliseconds: 700), () => mounted ? setState(() => _flash = false) : null);
        }
      } else {
        setState(() {});
      }
    });
  }

  void _stopRest() {
    _rest?.cancel();
    if (mounted) setState(() => _restEnds = null);
  }

  void _adjustRest(int by) => setState(() {
        _restEnds = _restEnds!.add(Duration(seconds: by));
        _restTotal = (_restTotal + by).clamp(1, 600);
      });

  /// After a logged session: how hard was it (1 to 10) and was there pain. Optional; saved on today's workout_logs
  /// row (rpe, and notes as "pain: ..."), and used for the next sessions' coaching notes.
  Future<({int? rpe, Pain? pain, int? minutes})?> _askHowItWent() async {
    final answer = await showHowItWentSheet(context);
    if (answer == null || (answer.rpe == null && answer.pain == null)) return null;
    try {
      if (!await _saveSaid({'rpe': answer.rpe, 'notes': _notes(answer.pain)})) throw StateError('answer refused');
      if (answer.pain == Pain.stopped && mounted) {
        await showDialog<void>(
          context: context,
          builder: (d) => AlertDialog(
            title: const Text('Look after that pain'),
            content: const Text('Rest the painful area and skip any move that hurts next time. If the pain is still there in a few days, '
                'or it is sharp, swelling or getting worse, see a physiotherapist or doctor.'),
            actions: [TextButton(onPressed: () => Navigator.pop(d), child: const Text('OK'))],
          ),
        );
      }
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Your session is logged, but how it went could not be saved.')));
    }
    return answer;
  }

  @override
  void dispose() {
    _rest?.cancel();
    _scroll.dispose();
    if (_wp.awake) WakelockPlus.disable().catchError((Object _) {});
    super.dispose();
  }

  /// "Squat, 40 kg × 11": the first move with a new best today, and its best set.
  String? _bestToday() {
    for (final id in _ids) {
      if (_bests[id]?.isEmpty ?? true) continue;
      final top = [...?_today[id]]..sort((a, b) => (a.kg ?? 0) != (b.kg ?? 0) ? (b.kg ?? 0).compareTo(a.kg ?? 0) : b.reps.compareTo(a.reps));
      if (top.isNotEmpty) return '${moveGuide[id]?.name ?? 'your lift'}, ${setLabel(top.first)}';
    }
    return null;
  }

  int get _totalSets => _ids.where((id) => !_missing.contains(id)).fold(0, (s, id) => s + _sets(id));
  int get _doneSets => _ids.fold(0, (s, id) => s + (_ticked[id] ?? 0)); // a left-out move's sets stop counting

  Future<void> _finish() async {
    setState(() => _saving = true);
    try {
      // The logging side reports its own errors; only a confirmed save marks the session done.
      final minutes = sessionMinutesSpent(_opened, DateTime.now());
      try {
        await sendKeptSets(supabase.auth.currentUser!.id).timeout(const Duration(seconds: 1), onTimeout: () => false);
      } catch (_) {} // no account (tests)
      if (!await widget.onFinish!(minutes)) return;
      try {
        unawaited(prefs.remove(_startKey));
        unawaited(prefs.remove(_ticksKey));
        unawaited(prefs.remove(_runCutKey));
      } catch (_) {} // no local storage (tests)
      _stopRest(); // the workout is over, so no more rest countdown
      HapticFeedback.heavyImpact();
      if (mounted) setState(() => _done = true);
      if (_notes(null) case final n?) await _saveNotes(n).catchError((Object _) => false); // before the question, which may be skipped
      final said = mounted ? await _askHowItWent() : null;
      final nextRun = said?.pain == Pain.stopped ? null : widget.nextRun?.call(said?.rpe, _notes(said?.pain));
      if (mounted) {
        await Navigator.push(
          context,
          MaterialPageRoute<void>(
            fullscreenDialog: true,
            builder: (_) => SessionRecap(
              title: widget.title,
              totals: sessionTotals(minutes: minutes, today: _today, bests: _bests, held: {for (final e in _ticked.entries) if (e.value > 0 && _core.contains(e.key) && (_today[e.key]?.isEmpty ?? true)) e.key: e.value}, groupOf: (id) => moveGuide[id]?.group),
              words: sessionWords(rpe: said?.rpe, pain: said?.pain, best: _bestToday(), light: !_push, lighter: widget.lighter, run: widget.run != null, fast: (widget.run?.easy ?? 0) > 0, cut: _runCut, next: [?widget.next, ?nextRun].join(' '), day: DateTime.now().difference(DateTime(2026)).inDays),
            ),
          ),
        );
      }
    } catch (_) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not save. Check your connection and try again.')));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Stack(children: [
      _scaffold(context),
      // Rest is over: one orange flash over everything, if chosen in Settings. Never blocks a tap.
      IgnorePointer(
        child: AnimatedOpacity(
          opacity: _flash ? 0.55 : 0,
          duration: motion(context, Motion.short),
          child: const ColoredBox(color: accent, child: SizedBox.expand()),
        ),
      ),
    ]);
  }

  /// Finishing from the top bar with sets left asks once, so a stray tap does not log half a session.
  Future<void> _finishEarly() async {
    final left = _totalSets - _doneSets;
    if (left > 0) {
      final sure = await showDialog<bool>(
        context: context,
        builder: (d) => AlertDialog(
          title: Text('Finish with $left ${left == 1 ? 'set' : 'sets'} left?'),
          content: const Text('What you did counts in full.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Keep going')),
            TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('Finish')),
          ],
        ),
      );
      if (sure != true) return;
    }
    return _finish();
  }

  void _bringUp(String id) {
    setState(() => _picked = id);
    if (_scroll.hasClients) _scroll.animateTo(0, duration: motion(context, 300) + const Duration(milliseconds: 1), curve: Curves.easeOutCubic);
  }

  Widget _scaffold(BuildContext context) => Scaffold(
        body: FutureBuilder(future: _moves, builder: _page),
        bottomNavigationBar: _restEnds == null ? null : _RestBar(left: _restLeft, total: _restTotal, onAdjust: _adjustRest, onSkip: _stopRest),
      );

  Widget _page(BuildContext context, AsyncSnapshot<Moves> snap) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    const tone = LevelTone.train;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    final back = Padding(
      padding: const EdgeInsets.only(right: 4),
      child: IconButton(tooltip: 'Back', color: tone.ink, icon: const Icon(LvIcons.arrowLeft, size: 22), onPressed: () => Navigator.maybePop(context)),
    );
    final loaded = snap.data?.found;
    if (loaded == null) {
      return LevelPage(tone: tone, off: 1, leading: back, kicker: '', title: widget.title, children: [
        if (snap.hasError) const ErrorLine('Could not load this session. Check your connection.') else const Center(child: Padding(padding: EdgeInsets.all(40), child: CircularProgressIndicator())),
      ]);
    }
    final missing = snap.data!.missing;
    final moves = [for (final m in loaded) if (_ids.contains(m['id'])) m];
    final leftOutNames = [for (final m in loaded) if (_leftOut.contains(m['id'])) moveName(m)];
    // The first shown move of each block gets the block's header; a block with none shown gets it at the end.
    final headers = <String, AddOnBlock>{};
    final firstMainId = moves.where((m) => widget.ids.contains(m['id'])).firstOrNull?['id'];
    final emptyBlocks = <(AddOnBlock, bool)>[]; // with whether it was planned empty (covered by the session)
    for (final (i, b) in _blocks.indexed) {
      final first = moves.where((m) => b.ids.contains(m['id'])).firstOrNull;
      if (first == null) {
        emptyBlocks.add((b, widget.blocks[i].ids.isEmpty));
      } else {
        headers[first['id'] as String] = b;
      }
    }

    // The move in front: the one picked, else the first with sets left.
    int setsOf(Map<String, dynamic> m) => _sets(m['id'] as String);
    final open = [for (final m in moves) if ((_ticked[m['id']] ?? 0) < setsOf(m)) m];
    final now = _done ? null : open.where((m) => m['id'] == _picked).firstOrNull ?? open.firstOrNull;
    final id = now?['id'] as String?;
    final lift = id != null && isLift(id);
    final next = id == null ? null : _next(id);
    // No "add weight" hints while a doctor has not cleared harder training.
    String? hintFor(String id) => _push && isLift(id) && !(_noHistory && _last[id] == null) ? liftHint(_last[id] ?? const [], _advice, lighter: _light, r: _repsOf(id), away: _away(id), left: _left[id], harder: moveGuide[harderMove[id]]?.name) : null;
    final finish = widget.onFinish == null || _done ? null : (_saving ? () {} : _finish);

    return LevelPage(
      tone: tone,
      off: _done ? 0 : _totalSets == 0 ? 1 : 1 - _doneSets / _totalSets,
      controller: _scroll,
      leading: back,
      kicker: now == null ? '' : 'Move ${moves.indexOf(now) + 1} of ${moves.length}',
      trailing: Row(mainAxisSize: MainAxisSize.min, children: [
        IconButton(tooltip: 'Timer', color: tone.ink, icon: const Icon(LvIcons.timer, size: 22), onPressed: () => showTimerSheet(context)),
        if (now != null && finish != null && _doneSets > 0) LevelLink('Finish', tone: tone, onPressed: _saving ? null : _finishEarly),
      ]),
      title: _done ? 'Session logged' : now != null ? moveName(now) : (_totalSets == 0 ? widget.title : 'Every set is done'),
      subtitle: id == null ? null : (id == _run && widget.run != null ? '${runWords(widget.run!)}.' : moveCues[id]?.firstOrNull ?? doseFor(id, _levelOf(id), lighter: _light, reps: widget.reps)),
      aside: now == null || _wp.animations == Animations.hidden
          ? null
          : Semantics(
              button: true,
              label: 'How to do it',
              excludeSemantics: true,
              child: GestureDetector(
                onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ExerciseScreen(id: id!))),
                child: Container(
                  width: _wp.animations == Animations.small ? 64 : 104,
                  height: _wp.animations == Animations.small ? 64 : 104,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: ExerciseGif(now['gif_url'] as String?, id: id),
                ),
              ),
            ),
      header: id == null
          ? const []
          : [
              const SizedBox(height: 18),
              if (lift && next != null && !widget.preview) ...[
                _Stepper(
                  value: next.kg == null || next.kg == 0 ? 'Bodyweight' : '${kgText(next.kg!)} kg',
                  size: next.kg == null || next.kg == 0 ? 30 : 52,
                  less: 'Less weight',
                  more: 'More weight',
                  onLess: (next.kg ?? 0) <= 0 ? null : () => setState(() => _draft[id] = (reps: next.reps, kg: next.kg! <= 2.5 ? null : next.kg! - 2.5)),
                  // A doctor has not cleared added load yet.
                  onMore: widget.medicalHold || (next.kg ?? 0) >= 500 ? null : () => setState(() => _draft[id] = (reps: next.reps, kg: (next.kg ?? 0) + 2.5)),
                  onTap: () => _logSet(id, (_ticked[id] ?? 0) + 1),
                ),
                const SizedBox(height: 8),
                _Stepper(
                  value: '${next.reps} ${next.reps == 1 ? 'rep' : 'reps'}',
                  size: 24,
                  less: 'One rep less',
                  more: 'One rep more',
                  onLess: next.reps <= 1 ? null : () => setState(() => _draft[id] = (reps: next.reps - 1, kg: next.kg)),
                  onMore: next.reps >= 100 ? null : () => setState(() => _draft[id] = (reps: next.reps + 1, kg: next.kg)),
                ),
                const SizedBox(height: 10),
              ],
              if (id == _run && widget.run != null)
                Text('${runSeconds(widget.run!) ~/ 60} minutes, ${roughKm(widget.run!)} (a rough guess).', style: t.bodyMedium?.copyWith(color: tone.ink))
              else if (widget.preview) Text(doseFor(id, _levelOf(id), lighter: _light, reps: widget.reps), style: t.bodyMedium?.copyWith(color: tone.ink)) else Text('Set ${(_ticked[id] ?? 0) + 1} of ${setsOf(now!)}, ${doseFor(id, _levelOf(id), lighter: _light, reps: widget.reps).replaceFirst(RegExp(r'^\d+ (sets? ×|sets?,|walks,|holds,) '), '')}', style: t.bodyMedium?.copyWith(color: tone.ink)),
              // Beside the move they are about to do, not only in the list below (new-user walk 2026-12-30).
              if (_check.care[id] case final areas?) Padding(padding: const EdgeInsets.only(top: 6), child: Text(careNote(areas), style: t.bodyMedium?.copyWith(color: tone.ink, fontWeight: FontWeight.w600))),
            ],
      actions: [
        if (id != null) ...[
          if (!widget.preview) SizedBox(width: double.infinity, height: MediaQuery.textScalerOf(context).scale(56).clamp(56, 90), child: id == _run && widget.run != null ? LevelButton('Start the run', tone: tone, onPressed: _startRun) : LevelButton('Set done', tone: tone, onPressed: () => _setDone(id))),
          if (!widget.preview && id == _run && widget.run != null) LevelLink('I ran it without the timer', tone: tone, onPressed: () => _onSet(_run, 1)),
          if (open.length > 1) LevelLink('Next move', tone: tone, onPressed: () => _bringUp(open[(open.indexOf(now!) + 1) % open.length]['id'] as String)),
          if (lift && widget.gym && (next?.kg ?? 0) >= 20) LevelLink('Plates', tone: tone, onPressed: () => showPlateSheet(context, next!.kg)),
        ] else if (finish != null)
          LevelButton(_doneSets == 0 ? 'Mark session done' : 'Finish and log session', tone: tone, onPressed: finish),
      ],
      children: [
        if (_asking case final asked? when !_done) ...[
          Text('${moveGuide[asked]?.name ?? 'Your last set'}: how many more could you have done?', style: t.titleSmall),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (words, left) in const [('None', 0), ('1 to 3', 2), ('4 or more', 4)]) ActionChip(label: Text(words), onPressed: () => _answerLeft(asked, left)),
          ]),
          const SizedBox(height: 4),
          Text('Your next weight follows your answer.', style: muted),
          const SizedBox(height: 16),
        ],
        // Safety first, then what changed about today's session.
        if (widget.medicalHold) ...[
          _InjuryNotice(label: 'See a doctor first', lines: [widget.locked ? lockedNotice : medicalHoldNotice]),
          const SizedBox(height: 12),
        ] else if (widget.lighter) ...[
          Text(widget.run == null ? lighterNotice : 'Lighter day: a shorter run, and one set fewer on the other moves.', style: muted),
          const SizedBox(height: 12),
        ],
        if (_check.note != null) ...[
          _InjuryNotice(lines: injuryNotice(_check, widget.injury)),
          const SizedBox(height: 12),
        ],
        if (leftOutNames.isNotEmpty) ...[
          Text(
            _full
                ? 'Full session: about ${_estimateOf([for (final id in _check.ids) if (!missing.contains(id)) id])} min with the rests shown.'
                : shortenedNotice(leftOutNames, _fit.estimate, widget.sessionMinutes!, shared: widget.serves.isNotEmpty),
            style: muted,
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              style: flushTextButton,
              onPressed: () => setState(() => _full = !_full),
              child: Text(_full ? 'Shorten to fit ${widget.sessionMinutes} min' : 'Show full session'),
            ),
          ),
        ],
        if (overTimeNotice(_estimateOf([for (final id in _ids) if (!missing.contains(id)) id]), widget.sessionMinutes)
            case final note? when !_full || leftOutNames.isEmpty) ...[
          Text(note, style: muted),
          const SizedBox(height: 12),
        ],
        if (_lead.isNotEmpty) ...[
          Text(liftFirstNotice, style: muted),
          const SizedBox(height: 12),
        ],
        if (_doneSets == 0) _WarmUp(steps: warmUpFor(kind: _lead.isEmpty ? widget.kind : 'strength', level: widget.level, gym: widget.gym, injury: widget.injury, light: _light, older: widget.older)),
        if (lift) ...[
          const SizedBox(height: 14),
          if (!widget.preview) _SetTable(
            sets: setsOf(now!),
            today: _today[id] ?? const [],
            last: _last[id] ?? const [],
            bests: _bests[id] ?? const {},
            onSet: (s) => _onSet(id, s),
          ),
          if (hintFor(id) case final hint?) ...[
            const SizedBox(height: 12),
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Padding(padding: const EdgeInsets.only(top: 2), child: Icon(LvIcons.chatCircle, size: 18, color: c.onSurfaceVariant)),
              const SizedBox(width: 10),
              Expanded(child: Text(hint, style: t.bodyMedium)),
            ]),
          ],
        ],
        if (_advice.isNotEmpty) ...[const SizedBox(height: 14), _CoachNotes(advice: _advice)],
        const SizedBox(height: 22),
        LevelHeading(_lead.isEmpty ? 'Main session' : 'Your session', fact: widget.run != null ? (widget.preview ? null : '$_doneSets of $_totalSets done') : (widget.preview ? '$_totalSets sets' : '$_doneSets of $_totalSets sets')),
        for (final m in moves) ...[
          if (_lead.isNotEmpty && m['id'] == firstMainId) ...[
            const SizedBox(height: 18),
            Text('Then, main session', style: monoLabel(context)),
          ],
          if (headers[m['id']] case final b?) ...[
            const SizedBox(height: 18),
            Text(blockSummary(b), style: monoLabel(context)),
          ],
          _MoveRow(
            reps: widget.reps,
            run: widget.run,
            move: m,
            current: m['id'] == id,
            level: _levelOf(m['id'] as String),
            lighter: _light,
            ticked: _ticked[m['id']] ?? 0,
            logged: _today[m['id']] ?? const [],
            bests: _bests[m['id']] ?? const {},
            serves: widget.serves[m['id']],
            care: _check.care[m['id']] == null ? null : careNote(_check.care[m['id']]!),
            onPick: open.contains(m) && m['id'] != id ? () => _bringUp(m['id'] as String) : null,
            onSet: widget.preview
                ? null
                : (s) {
                    HapticFeedback.selectionClick();
                    _onSet(m['id'] as String, s);
                  },
          ),
        ],
        const SizedBox(height: 12),
        for (final (b, planned) in emptyBlocks) ...[
          Text(planned ? blockSummary(b) : 'Add-on: ${b.name}. Its moves could not be loaded or are set aside today.', style: muted),
          const SizedBox(height: 12),
        ],
        if (missing.isNotEmpty) ...[
          ErrorLine('${missingMovesText(missing.length)} Your other moves and sets still count.'),
          const SizedBox(height: 12),
        ],
        _WarmUp(steps: cooldownFor(kind: widget.kind), title: 'Cooldown, about 5 min', note: 'After your last set. Not counted in your sets.'),
        if (now != null && finish != null) ...[
          const SizedBox(height: 20),
          OutlinedButton(onPressed: finish, child: Text(_doneSets == 0 ? 'Mark session done' : 'Finish and log session')),
        ],
        const SizedBox(height: 16),
        Text('Warm up first, stop any move that hurts, and rest long enough to repeat good reps. $exerciseMediaCredit.', style: muted),
      ],
    );
  }
}

/// A number to read from the floor, with a big minus and plus. A tap on the number types it instead.
class _Stepper extends StatelessWidget {
  const _Stepper({required this.value, required this.size, required this.less, required this.more, required this.onLess, required this.onMore, this.onTap});
  final String value, less, more;
  final double size;
  final VoidCallback? onLess, onMore, onTap;

  @override
  Widget build(BuildContext context) {
    Widget round(String tip, IconData icon, VoidCallback? onPressed) => IconButton(
          tooltip: tip,
          onPressed: onPressed == null
              ? null
              : () {
                  HapticFeedback.selectionClick();
                  onPressed();
                },
          style: IconButton.styleFrom(
            minimumSize: const Size.square(52),
            foregroundColor: cloud,
            disabledForegroundColor: cloud.withValues(alpha: 0.3),
            side: BorderSide(color: cloud.withValues(alpha: onPressed == null ? 0.2 : 0.5), width: 1.5),
          ),
          icon: Icon(icon, size: 22),
        );
    return Row(children: [
      round(less, LvIcons.minus, onLess),
      Expanded(
        child: Semantics(
          button: onTap != null,
          hint: onTap == null ? null : 'Type the numbers',
          child: InkWell(
            onTap: onTap,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text(value, maxLines: 1, style: monoNumber(context, size: size).copyWith(color: cloud, fontWeight: FontWeight.w800, height: 1.1)),
              ),
            ),
          ),
        ),
      ),
      round(more, LvIcons.plus, onMore),
    ]);
  }
}

String _setText(SetLog s) => s.kg == null || s.kg == 0 ? '${s.reps} reps' : '${kgText(s.kg!)} kg × ${s.reps}';

/// Last time beside today. A tap on a done set takes it (and the ones after it) back; on an open one it types the numbers.
class _SetTable extends StatelessWidget {
  const _SetTable({required this.sets, required this.today, required this.last, required this.bests, required this.onSet});
  final int sets;
  final List<SetLog> today, last;
  final Set<int> bests;
  final ValueChanged<int> onSet;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodyMedium?.copyWith(color: c.onSurfaceVariant);
    Widget row(Widget a, Widget b, Widget d) => Row(children: [SizedBox(width: MediaQuery.textScalerOf(context).scale(34) + 6, child: a), Expanded(child: b), Expanded(child: d)]);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      row(Text('Set', style: muted, softWrap: false), Text('Last time', style: muted), Text('Today', style: muted)),
      const SizedBox(height: 6),
      for (var s = 1; s <= sets; s++)
        Semantics(
          button: true,
          label: 'Set $s, ${today.elementAtOrNull(s - 1) == null ? 'not done' : 'done, ${_setText(today[s - 1])}'}${last.elementAtOrNull(s - 1) == null ? '' : ', last time ${_setText(last[s - 1])}'}',
          excludeSemantics: true,
          child: InkWell(
            onTap: () => onSet(s),
            child: Container(
              constraints: const BoxConstraints(minHeight: 48),
              decoration: BoxDecoration(border: Border(top: BorderSide(color: c.outline))),
              child: row(
                Text('$s', style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w700)),
                Text(last.elementAtOrNull(s - 1) == null ? '' : _setText(last[s - 1]), style: muted),
                today.elementAtOrNull(s - 1) == null
                    ? const SizedBox.shrink()
                    : Row(children: [
                        Icon(bests.contains(s) ? LvIcons.trophy : LvIcons.check, size: 18, color: bests.contains(s) ? c.tertiary : successColor(context)),
                        const SizedBox(width: 6),
                        Expanded(child: Text('${_setText(today[s - 1])}${bests.contains(s) ? ', best' : ''}', style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w700))),
                      ]),
              ),
            ),
          ),
        ),
    ]);
  }
}

/// Notes from earlier sessions at the top of today's (pain, a long break, a very hard session, a lighter week).
class _CoachNotes extends StatelessWidget {
  const _CoachNotes({required this.advice});
  final List<Advice> advice;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('From your last sessions', style: t.titleSmall),
        const SizedBox(height: 6),
        for (final a in advice) Padding(padding: const EdgeInsets.only(top: 4), child: Text(a.text, style: t.bodySmall)),
      ]),
    );
  }
}

/// Opens [HowItWentSheet]. isScrollControlled lifts Flutter's default cap of 9/16 of the screen, which left Save below the
/// sheet's fold on phones (found on an Android 15 emulator, 2026-12-03; see test/sheet_height_test.dart).
Future<({int? rpe, Pain? pain, int? minutes})?> showHowItWentSheet(BuildContext context) =>
    showModalBottomSheet<({int? rpe, Pain? pain, int? minutes})>(context: context, isScrollControlled: true, builder: (_) => const HowItWentSheet());

/// Effort (1 to 10) and pain after a session. Both optional; "Skip" saves nothing.
class HowItWentSheet extends StatefulWidget {
  const HowItWentSheet({super.key, this.rpe, this.pain, this.minutes, this.askMinutes = false});
  final int? rpe; // earlier answers when editing a logged session
  final Pain? pain;
  final int? minutes;
  final bool askMinutes; // editing a logged day: the session length can be corrected too (workout_logs.duration_min)

  @override
  State<HowItWentSheet> createState() => HowItWentSheetState();
}

class HowItWentSheetState extends State<HowItWentSheet> {
  late int? _rpe = widget.rpe;
  late Pain? _pain = widget.pain;
  late final _minutes = TextEditingController(text: widget.minutes?.toString() ?? '');

  @override
  void dispose() {
    _minutes.dispose();
    super.dispose();
  }

  /// 1 to 600 minutes (the workout_logs check), or null when empty; anything else is not a valid answer.
  int? get _mins => int.tryParse(_minutes.text.trim());
  bool get _minutesValid => _minutes.text.trim().isEmpty || ((_mins ?? 0) >= 1 && (_mins ?? 0) <= 600);

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    // Scrolls when the sheet is short (small phones, landscape): a bottom sheet is capped at part of the screen.
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('How did it go?', style: t.titleLarge),
          const SizedBox(height: 4),
          Text('Optional. It shapes the notes for your next sessions.', style: t.bodySmall),
          const SizedBox(height: 16),
          Text('How hard was it, from 1 (very easy) to 10 (as hard as possible)?', style: t.bodyMedium),
          const SizedBox(height: 8),
          // Two even rows of five, so 1 to 10 reads as a scale rather than a ragged run of chips.
          LayoutBuilder(builder: (context, box) => Wrap(spacing: 8, runSpacing: 8, children: [
            for (var i = 1; i <= 10; i++)
              SizedBox(
                width: (box.maxWidth - 4 * 8) / 5,
                child: ChoiceChip(
                  label: SizedBox(width: double.infinity, child: Text('$i', textAlign: TextAlign.center)),
                  selected: _rpe == i,
                  onSelected: (on) => setState(() => _rpe = on ? i : null),
                ),
              ),
          ])),
          const SizedBox(height: 16),
          Text('Any pain?', style: t.bodyMedium),
          const SizedBox(height: 8),
          Wrap(spacing: 6, runSpacing: 6, children: [
            for (final (p, label) in const [(Pain.none, 'None'), (Pain.mild, 'Some soreness'), (Pain.stopped, 'Pain made me stop')])
              ChoiceChip(label: Text(label), selected: _pain == p, onSelected: (on) => setState(() => _pain = on ? p : null)),
          ]),
          if (widget.askMinutes) ...[
            const SizedBox(height: 16),
            Text('How long was it?', style: t.bodyMedium),
            const SizedBox(height: 8),
            TextField(
              controller: _minutes,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(3)],
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(suffixText: 'min', hintText: 'e.g. 45', errorText: _minutesValid ? null : '1 to 600 minutes'),
            ),
          ],
          const SizedBox(height: 20),
          Row(children: [
            TextButton(onPressed: () => Navigator.pop(context), child: Text(widget.askMinutes ? 'Cancel' : 'Skip')),
            const Spacer(),
            FilledButton(
              onPressed: !_minutesValid || (_rpe == null && _pain == null && _mins == null) ? null : () => Navigator.pop(context, (rpe: _rpe, pain: _pain, minutes: _mins)),
              child: const Text('Save'),
            ),
          ]),
        ]),
      ),
    );
  }
}

/// The injury check's notes at the top of a session.
/// The warm-up section above the main moves: about 5 minutes, nothing to tick.
class _WarmUp extends StatelessWidget {
  const _WarmUp({required this.steps, this.title = 'Warm-up, about 5 min', this.note = 'Not counted in your sets. Stop any move that hurts.'});
  final List<WarmUpStep> steps;
  final String title, note;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return DecoratedBox(
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      child: ExpansionTile(
        shape: const Border(),
        collapsedShape: const Border(),
        maintainState: true,
        tilePadding: EdgeInsets.zero,
        title: Text(title, style: t.titleMedium),
        subtitle: Text(note, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        childrenPadding: const EdgeInsets.only(bottom: 14),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final (i, s) in steps.indexed)
            Padding(
              padding: const EdgeInsets.only(top: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${i + 1}. ${s.move}, ${s.dose}', style: t.titleSmall),
                Text(s.how, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ]),
            ),
        ],
      ),
    );
  }
}

class _InjuryNotice extends StatelessWidget {
  const _InjuryNotice({required this.lines, this.label = 'Injury check'});
  final List<String> lines;
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: c.error.withValues(alpha: 0.5))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: monoLabel(context).copyWith(color: c.error)),
        const SizedBox(height: 6),
        for (final l in lines) Padding(padding: const EdgeInsets.only(top: 4), child: Text(l, style: t.bodySmall)),
      ]),
    );
  }
}

/// One move of the session: a tap on its name brings it to the front, a circle ticks a set.
class _MoveRow extends StatelessWidget {
  final Map<String, Reps> reps;
  const _MoveRow({this.reps = const {}, this.serves, this.run, required this.move, required this.current, required this.level, required this.ticked, required this.onSet, this.onPick, this.care, this.lighter = false, this.logged = const [], this.bests = const {}});
  final RunStep? run;
  final Set<int> bests; // set numbers that were personal bests today
  final bool lighter;
  final List<SetLog> logged; // today's sets, shown so the numbers stay in sight
  final String? care; // injury caution for this move, from the injury check
  final List<String>? serves; // the goals it trains, in a shared session
  final Map<String, dynamic> move;
  final bool current; // the move in front
  final int level, ticked;
  final VoidCallback? onPick;
  final ValueChanged<int>? onSet; // null: nothing to tick (another day's session)

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final id = move['id'] as String;
    final sets = id == _run && run != null ? 1 : setsFor(id, level, lighter: lighter);
    return Container(
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (loadWorkoutPrefs().animations != Animations.hidden) GestureDetector(
          onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ExerciseScreen(id: id))),
          child: Container(
            width: loadWorkoutPrefs().animations == Animations.small ? 48 : 72,
            height: loadWorkoutPrefs().animations == Animations.small ? 48 : 72,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
            child: ExerciseGif(move['gif_url'] as String?, id: id),
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            InkWell(
              onTap: onPick,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text(moveName(move), style: t.titleMedium),
                const SizedBox(height: 2),
                Text('${current ? 'Now. ' : ''}${doseFor(id, level, lighter: lighter, run: run, reps: reps)}', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                if (serves != null) Text(servesLine(serves!), style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ]),
            ),
            if (care != null) ...[
              const SizedBox(height: 6),
              Text(care!, style: t.bodySmall?.copyWith(color: c.error, fontWeight: FontWeight.w600)),
            ],
            const SizedBox(height: 10),
            if (sets > 0 && onSet != null)
              Wrap(spacing: 8, children: [
                for (var s = 1; s <= sets; s++)
                  Semantics(
                    button: true,
                    label: '${id == _run ? 'Run' : 'Set $s'} ${s <= ticked ? 'done' : 'not done'}',
                    child: GestureDetector(
                      onTap: () => onSet!(s),
                      child: AnimatedContainer(
                        duration: motion(context, Motion.medium),
                        curve: spring,
                        width: 44,
                        height: 44,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: s <= ticked ? progressColor(context) : Colors.transparent,
                          shape: BoxShape.circle,
                          border: Border.all(color: s <= ticked ? progressColor(context) : c.onSurfaceVariant, width: 1.5),
                        ),
                        child: s <= ticked ? const Icon(LvIcons.check, size: 18, color: graphite) : Text('$s', style: monoNumber(context, size: 14)),
                      ),
                    ),
                  ),
              ]),
            for (final (i, l) in logged.indexed)
              Padding(
                padding: EdgeInsets.only(top: i == 0 ? 8 : 0),
                child: Text('Set ${i + 1}: ${l.reps} reps${l.kg == null || l.kg == 0 ? ', bodyweight' : ' at ${l.kg! % 1 == 0 ? l.kg!.toInt() : l.kg} kg'}${bests.contains(i + 1) ? ', new best' : ''}', style: t.bodySmall?.copyWith(color: bests.contains(i + 1) ? c.tertiary : c.onSurfaceVariant, fontWeight: bests.contains(i + 1) ? FontWeight.w600 : null)),
              ),
          ]),
        ),
      ]),
    );
  }
}

String _clock(int seconds) => '${seconds ~/ 60}:${(seconds % 60).toString().padLeft(2, '0')}';

/// The rest countdown that slides up after each set: time left, a draining bar, nudges and skip.
class _RestBar extends StatelessWidget {
  const _RestBar({required this.left, required this.total, required this.onAdjust, required this.onSkip});
  final int left, total;
  final ValueChanged<int> onAdjust;
  final VoidCallback onSkip;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    const onInk = cloud;
    return Material(
      color: Theme.of(context).brightness == Brightness.dark ? c.surfaceContainerHighest : graphite,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 12, 8),
          child: Row(children: [
            Semantics(label: 'Rest, ${_clock(left)} left', excludeSemantics: true, child: RestRing(left: left, total: total, label: _clock(left), color: accent, track: onInk.withValues(alpha: 0.18))),
            const SizedBox(width: 10),
            Expanded(child: Text('Rest', maxLines: 1, overflow: TextOverflow.ellipsis, style: monoLabel(context).copyWith(color: onInk))),
            Flexible(
              flex: 5,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerRight,
                child: Row(children: [
                  TextButton(onPressed: () => onAdjust(-15), style: TextButton.styleFrom(foregroundColor: onInk), child: const Text('-15s')),
                  TextButton(onPressed: () => onAdjust(15), style: TextButton.styleFrom(foregroundColor: onInk), child: const Text('+15s')),
                  TextButton(onPressed: onSkip, style: TextButton.styleFrom(foregroundColor: accent), child: const Text('Skip')),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

/// A free timer for anything in a session: countdown presets or a stopwatch.
Future<void> showTimerSheet(BuildContext context) => showModalBottomSheet<void>(context: context, isScrollControlled: true, builder: (_) => const SafeArea(child: SingleChildScrollView(child: _TimerSheet())));

class _TimerSheet extends StatefulWidget {
  const _TimerSheet();

  @override
  State<_TimerSheet> createState() => _TimerSheetState();
}

class _TimerSheetState extends State<_TimerSheet> {
  bool _stopwatch = false;
  int _preset = 90;
  DateTime? _started; // running since
  Duration _banked = Duration.zero; // time already counted before a pause
  Timer? _tick;

  Duration get _elapsed => _banked + (_started == null ? Duration.zero : DateTime.now().difference(_started!));
  int get _shown => _stopwatch ? _elapsed.inSeconds : (_preset - _elapsed.inSeconds).clamp(0, _preset);

  void _toggle() {
    HapticFeedback.selectionClick();
    if (_started != null) {
      _tick?.cancel();
      setState(() {
        _banked = _elapsed;
        _started = null;
      });
      return;
    }
    setState(() => _started = DateTime.now());
    _tick = Timer.periodic(const Duration(milliseconds: 200), (_) {
      if (!mounted) return;
      if (!_stopwatch && _shown == 0) {
        _tick?.cancel();
        setState(() {
          _started = null;
          _banked = Duration.zero;
        });
        HapticFeedback.heavyImpact();
        Reminders.chime();
      } else {
        setState(() {});
      }
    });
  }

  void _reset() {
    _tick?.cancel();
    setState(() {
      _started = null;
      _banked = Duration.zero;
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final running = _started != null;
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        SegmentedButton<bool>(
          segments: const [ButtonSegment(value: false, label: SegmentLabel('Timer')), ButtonSegment(value: true, label: SegmentLabel('Stopwatch'))],
          selected: {_stopwatch},
          showSelectedIcon: false,
          onSelectionChanged: running
              ? null
              : (v) => setState(() {
                    _stopwatch = v.first;
                    _banked = Duration.zero;
                  }),
        ),
        const SizedBox(height: 20),
        Text(_clock(_shown), style: monoNumber(context, size: 64)),
        const SizedBox(height: 12),
        if (!_stopwatch)
          Wrap(spacing: 8, children: [
            for (final p in const [30, 60, 90, 120, 180])
              ChoiceChip(
                label: Text(p < 60 ? '${p}s' : _clock(p)),
                selected: _preset == p,
                onSelected: running
                    ? null
                    : (_) => setState(() {
                          _preset = p;
                          _banked = Duration.zero;
                        }),
              ),
          ]),
        const SizedBox(height: 20),
        Row(children: [
          Expanded(child: OutlinedButton(onPressed: _reset, child: const Text('Reset'))),
          const SizedBox(width: 12),
          Expanded(child: FilledButton(onPressed: _toggle, child: Text(running ? 'Pause' : 'Start'))),
        ]),
      ]),
    );
  }
}
