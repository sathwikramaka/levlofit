// Levlofit's own notes on the moves its sessions prescribe: muscle group, the main and assisting muscles by their
// anatomical names, the other versions of the same movement that the plans use, and short technique cues
// ([moveCues]). Release builds show only this file's content; development builds add catalogue animations and steps.
//
// Rules for this file (workstream 13):
// - Muscle lists are general anatomy (prime movers and main assistants), written for a reviewer to confirm. They
//   are not exhaustive and not a claim about how much each muscle works.
// - Regions within a muscle (for example the upper and lower chest) are named in [muscleRegions] only where anatomy
//   defines them. No move is said to isolate a region: regions of a muscle work together, and changing an angle can
//   shift some emphasis without isolating anything. Move-specific emphasis claims need a source first and are not
//   shown in the app (see [needsSource]).
// - Ids whose move cannot be confirmed from local data are listed in [missingGuide], never guessed.
// - Mobility entries (yoga poses named in session.dart) list in [MoveGuide.main] the muscles the pose stretches,
//   shown as STRETCHES, not WORKS.

typedef MoveGuide = ({String name, String group, List<String> main, List<String> assist, String? equipment, List<String> versions});

/// Muscle groups in display order, with the anatomical regions shown under each.
const muscleRegions = <String, List<String>>{
  'Chest': ['Pectoralis major, clavicular head (upper chest)', 'Pectoralis major, sternocostal head (middle and lower chest)'],
  'Back': ['Latissimus dorsi', 'Trapezius (upper, middle and lower fibres)', 'Rhomboids', 'Erector spinae'],
  'Shoulders': ['Deltoid, anterior (front)', 'Deltoid, lateral (side)', 'Deltoid, posterior (rear)'],
  'Arms': ['Biceps brachii', 'Brachialis', 'Triceps brachii (long, lateral and medial heads)', 'Forearm flexors (grip)'],
  'Core': ['Rectus abdominis', 'Obliques', 'Transversus abdominis', 'Quadratus lumborum'],
  'Hips and glutes': ['Gluteus maximus', 'Gluteus medius', 'Hip flexors (iliopsoas)', 'Adductors'],
  'Thighs': ['Quadriceps', 'Hamstrings'],
  'Calves': ['Gastrocnemius', 'Soleus'],
  'Whole body': [],
  'Mobility': [],
};

const regionNote = 'Regions of one muscle work together. Changing the angle of a move can shift some of the work, '
    'but no exercise isolates one region.';

// Movement families: every move in a family is listed as another version of the others.
const _push = ['I4hDWkc', 'B1EVP9F', 'EIeI8Vf', 'SpYC0Kp', 'ns0SIbU'];
const _pullVertical = ['lBDjFxJ', 'RVwzP10'];
const _rowFamily = ['fUBheHs', 'BJ0Hz5L', 'bZGHsAZ', 'wd4ds3s'];
const _squatFamily = ['QChZi3x', 'yn8yg1r', 'qXTaZnJ'];
const _singleLeg = ['9E25EOx', 'RRWFUcw', 'IZVHb27', 'aXtJhlg'];
const _hinge = ['wQ2c4XD', 'rR0LJzx', 'ila4NZS'];
const _press = ['znQUdHY', 'A6wtbuL'];

List<String> _others(List<String> family, String id) => [for (final x in family) if (x != id) x];

/// "Deltoid, anterior" reads as "anterior deltoid" in a list.
String plainMuscle(String m) => switch (m.split(', ')) {
      [final a, final b] => '$b $a'.toLowerCase(),
      _ => m.toLowerCase(),
    };

const _pushMain = ['Pectoralis major', 'Deltoid, anterior', 'Triceps brachii'];
const _rowMain = ['Latissimus dorsi', 'Rhomboids', 'Trapezius, middle fibres', 'Deltoid, posterior'];
const _squatMain = ['Quadriceps', 'Gluteus maximus'];
const _legAssist = ['Adductors', 'Gluteus medius', 'Calves'];
const _hingeMain = ['Hamstrings', 'Gluteus maximus'];

/// Guide entries by catalogue id. [MoveGuide.equipment] is null where the catalogue row is the only record of it.
final moveGuide = <String, MoveGuide>{
  'I4hDWkc': (name: 'Push-up', group: 'Chest', main: _pushMain, assist: const ['Serratus anterior', 'Core'], equipment: 'No equipment', versions: _others(_push, 'I4hDWkc')),
  'B1EVP9F': (name: 'Incline push-up', group: 'Chest', main: _pushMain, assist: const ['Serratus anterior', 'Core'], equipment: 'A bench, table or wall', versions: _others(_push, 'B1EVP9F')),
  'EIeI8Vf': (name: 'Bench press', group: 'Chest', main: _pushMain, assist: const [], equipment: null, versions: _others(_push, 'EIeI8Vf')),
  'SpYC0Kp': (name: 'Dumbbell bench press', group: 'Chest', main: _pushMain, assist: const [], equipment: 'Dumbbells and a bench', versions: _others(_push, 'SpYC0Kp')),
  'ns0SIbU': (name: 'Dumbbell incline bench press', group: 'Chest', main: _pushMain, assist: const [], equipment: 'Dumbbells and an incline bench', versions: _others(_push, 'ns0SIbU')),
  '9WTm7dq': (name: 'Dip', group: 'Chest', main: _pushMain, assist: const [], equipment: 'Dip bars', versions: const ['B1EVP9F']),
  'lBDjFxJ': (name: 'Pull-up', group: 'Back', main: const ['Latissimus dorsi'], assist: const ['Biceps brachii', 'Brachialis', 'Trapezius, lower fibres', 'Rhomboids'], equipment: 'Pull-up bar', versions: [..._others(_pullVertical, 'lBDjFxJ'), 'bZGHsAZ']),
  'RVwzP10': (name: 'Pulldown', group: 'Back', main: const ['Latissimus dorsi'], assist: const ['Biceps brachii', 'Brachialis', 'Trapezius, lower fibres', 'Rhomboids'], equipment: null, versions: _others(_pullVertical, 'RVwzP10')),
  'fUBheHs': (name: 'Seated row', group: 'Back', main: _rowMain, assist: const ['Biceps brachii'], equipment: null, versions: _others(_rowFamily, 'fUBheHs')),
  'BJ0Hz5L': (name: 'Dumbbell row', group: 'Back', main: _rowMain, assist: const ['Biceps brachii'], equipment: 'Dumbbells', versions: _others(_rowFamily, 'BJ0Hz5L')),
  'bZGHsAZ': (name: 'Inverted row', group: 'Back', main: _rowMain, assist: const ['Biceps brachii', 'Core'], equipment: 'A sturdy table or low bar', versions: [..._others(_rowFamily, 'bZGHsAZ'), 'lBDjFxJ']),
  'znQUdHY': (name: 'Shoulder press', group: 'Shoulders', main: const ['Deltoid, anterior', 'Deltoid, lateral', 'Triceps brachii'], assist: const ['Trapezius, upper fibres', 'Serratus anterior'], equipment: null, versions: _others(_press, 'znQUdHY')),
  'A6wtbuL': (name: 'Overhead press', group: 'Shoulders', main: const ['Deltoid, anterior', 'Deltoid, lateral', 'Triceps brachii'], assist: const ['Trapezius, upper fibres', 'Serratus anterior', 'Core'], equipment: null, versions: _others(_press, 'A6wtbuL')),
  'QChZi3x': (name: 'Squat', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: 'No equipment', versions: _others(_squatFamily, 'QChZi3x')),
  'yn8yg1r': (name: 'Goblet squat', group: 'Thighs', main: _squatMain, assist: const ['Adductors', 'Erector spinae', 'Core'], equipment: null, versions: _others(_squatFamily, 'yn8yg1r')),
  'qXTaZnJ': (name: 'Squat (loaded)', group: 'Thighs', main: _squatMain, assist: const ['Adductors', 'Erector spinae', 'Core'], equipment: null, versions: _others(_squatFamily, 'qXTaZnJ')),
  '9E25EOx': (name: 'Split squat', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: 'No equipment', versions: _others(_singleLeg, '9E25EOx')),
  'RRWFUcw': (name: 'Lunge', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: null, versions: _others(_singleLeg, 'RRWFUcw')),
  'IZVHb27': (name: 'Lunge', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: null, versions: _others(_singleLeg, 'IZVHb27')),
  'aXtJhlg': (name: 'Step-up', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: 'A step or sturdy box', versions: _others(_singleLeg, 'aXtJhlg')),
  'wQ2c4XD': (name: 'Romanian deadlift', group: 'Thighs', main: _hingeMain, assist: const ['Erector spinae', 'Adductors', 'Forearm flexors (grip)'], equipment: null, versions: _others(_hinge, 'wQ2c4XD')),
  'rR0LJzx': (name: 'Dumbbell Romanian deadlift', group: 'Thighs', main: _hingeMain, assist: const ['Erector spinae', 'Adductors', 'Forearm flexors (grip)'], equipment: 'Dumbbells or a kettlebell', versions: _others(_hinge, 'rR0LJzx')),
  'ila4NZS': (name: 'Deadlift', group: 'Thighs', main: const ['Gluteus maximus', 'Hamstrings', 'Quadriceps'], assist: const ['Erector spinae', 'Adductors', 'Trapezius', 'Forearm flexors (grip)'], equipment: null, versions: _others(_hinge, 'ila4NZS')),
  'u0cNiij': (name: 'Glute bridge', group: 'Hips and glutes', main: const ['Gluteus maximus'], assist: const ['Hamstrings'], equipment: 'No equipment', versions: const []),
  'UHJlbu3': (name: 'Kettlebell swing', group: 'Hips and glutes', main: _hingeMain, assist: const ['Erector spinae', 'Core', 'Forearm flexors (grip)'], equipment: 'Kettlebell', versions: const []),
  'iny3m5y': (name: 'Dead bug', group: 'Core', main: const ['Rectus abdominis', 'Transversus abdominis'], assist: const ['Obliques'], equipment: 'No equipment', versions: const []),
  'RKjH6Lt': (name: 'Side bridge', group: 'Core', main: const ['Obliques', 'Quadratus lumborum'], assist: const ['Gluteus medius'], equipment: 'No equipment', versions: const []),
  'I3tsCnC': (name: 'Hanging leg raise', group: 'Core', main: const ['Rectus abdominis', 'Hip flexors (iliopsoas)'], assist: const ['Forearm flexors (grip)'], equipment: 'Pull-up bar', versions: const []), // catalogue: hanging leg raise (2026-10-17)
  'bJYHBIN': (name: 'Calf raise', group: 'Calves', main: const ['Gastrocnemius', 'Soleus'], assist: const [], equipment: null, versions: const []),
  'qPEzJjA': (name: 'Loaded carry', group: 'Whole body', main: const ['Forearm flexors (grip)', 'Trapezius', 'Core'], assist: const ['Quadratus lumborum', 'Obliques'], equipment: null, versions: const []),
  'LIlE5Tn': (name: 'Jump squat', group: 'Thighs', main: _squatMain, assist: const ['Calves'], equipment: 'No equipment', versions: const ['QChZi3x']),
  'dK9394r': (name: 'Burpee', group: 'Whole body', main: const [], assist: const [], equipment: 'No equipment', versions: const []),
  'RJgzwny': (name: 'Mountain climber', group: 'Whole body', main: const [], assist: const [], equipment: 'No equipment', versions: const []),
  'oLrKqDH': (name: 'Run', group: 'Whole body', main: const [], assist: const [], equipment: 'No equipment', versions: const []),
  // Yoga poses (names from session.dart): muscles stretched.
  'DIVyqrU': (name: 'Sphinx pose', group: 'Mobility', main: const ['Rectus abdominis'], assist: const [], equipment: 'A mat', versions: const ['01qpYSe']),
  '01qpYSe': (name: 'Upward-facing dog', group: 'Mobility', main: const ['Rectus abdominis', 'Hip flexors (iliopsoas)', 'Pectoralis major'], assist: const [], equipment: 'A mat', versions: const ['DIVyqrU']),
  'bWlZvXh': (name: 'Butterfly pose', group: 'Mobility', main: const ['Adductors'], assist: const [], equipment: 'A mat', versions: const ['HIgYKAB']),
  'HIgYKAB': (name: 'Seated wide-angle fold', group: 'Mobility', main: const ['Adductors', 'Hamstrings'], assist: const [], equipment: 'A mat', versions: const ['bWlZvXh']),
  'K5xgdvI': (name: 'Reclining big toe pose', group: 'Mobility', main: const ['Hamstrings', 'Gastrocnemius'], assist: const [], equipment: 'A strap or towel', versions: const []),
  '2jl9K55': (name: 'Seated twist', group: 'Mobility', main: const ['Obliques', 'Gluteus maximus'], assist: const [], equipment: 'A mat', versions: const ['6sYyrRX']),
  '6sYyrRX': (name: 'Reclining twist', group: 'Mobility', main: const ['Obliques', 'Gluteus maximus'], assist: const [], equipment: 'A mat', versions: const ['2jl9K55']),
  // Identified from the ExerciseDB V1 catalogue (oss.exercisedb.dev API, one lookup per id, 2026-10-16; its terms allow
  // non-commercial apps with credit). Muscles are the catalogue's target and secondary muscles in the names used here;
  // for stretches, the muscles stretched. Expert review pending, like every list in this file.
  '9RT8oQW': (name: 'Bench dip on the floor', group: 'Arms', main: const ['Triceps brachii'], assist: const ['Pectoralis major', 'Deltoid, anterior'], equipment: 'No equipment', versions: const ['9WTm7dq']),
  'wd4ds3s': (name: 'Bodyweight standing row', group: 'Back', main: const ['Rhomboids', 'Trapezius, middle fibres'], assist: const ['Biceps brachii', 'Deltoid, posterior'], equipment: 'Something fixed and sturdy to hold, such as a railing or a pole', versions: _others(_rowFamily, 'wd4ds3s')),
  'ealLwvX': (name: 'High knees against a wall', group: 'Whole body', main: const [], assist: const ['Quadriceps', 'Hamstrings', 'Gluteus maximus', 'Calves'], equipment: 'A wall', versions: const []),
  'DFGXwZr': (name: "World's greatest stretch", group: 'Mobility', main: const ['Hamstrings', 'Gluteus maximus', 'Quadriceps', 'Calves'], assist: const [], equipment: 'No equipment', versions: const []),
  '0mB6wHO': (name: "Runner's stretch", group: 'Mobility', main: const ['Hamstrings', 'Calves', 'Quadriceps'], assist: const [], equipment: 'No equipment', versions: const ['99rWm7w']),
  '99rWm7w': (name: 'Hamstring stretch', group: 'Mobility', main: const ['Hamstrings', 'Gluteus maximus'], assist: const [], equipment: 'No equipment', versions: const ['0mB6wHO']),
  'DeDThfG': (name: 'Seated glute stretch', group: 'Mobility', main: const ['Gluteus maximus', 'Hamstrings'], assist: const [], equipment: 'No equipment', versions: const []),
  'f38OEuO': (name: 'Kneeling lat stretch', group: 'Mobility', main: const ['Latissimus dorsi', 'Deltoid', 'Triceps brachii'], assist: const [], equipment: 'No equipment', versions: const []),
  'JbC2iaV': (name: 'Spine stretch', group: 'Mobility', main: const ['Erector spinae', 'Hamstrings', 'Gluteus maximus'], assist: const [], equipment: 'No equipment', versions: const []),
  // Named "Frog pose (Mandukasana)" in the app until 2026-10-16; the catalogue row is a rocking frog stretch. The
  // catalogue lists glutes, hamstrings and quadriceps; anatomy texts usually name the hip adductors for a frog stretch:
  // the expert review should settle this list.
  // 2026-12-03: the muscle-building accessories, each looked up in the catalogue (target and secondary muscles, equipment).
  'NbVPDMW': (name: 'Dumbbell biceps curl', group: 'Arms', main: const ['Biceps brachii', 'Brachialis'], assist: const ['Forearm flexors (grip)'], equipment: 'Dumbbells', versions: const []),
  'DsgkuIt': (name: 'Dumbbell lateral raise', group: 'Shoulders', main: const ['Deltoid, lateral'], assist: const ['Trapezius, upper fibres'], equipment: 'Dumbbells', versions: const []),
  'kont8Ut': (name: 'Dumbbell seated triceps extension', group: 'Arms', main: const ['Triceps brachii'], assist: const ['Deltoid, anterior'], equipment: 'Dumbbells and a seat', versions: const []),
  // 2026-12-27: the sports' own moves; name, muscles and kit read from the catalogue, each animation looked at.
  'ZA8b5hc': (name: 'Kettlebell goblet squat', group: 'Thighs', main: _squatMain, assist: const ['Adductors', 'Erector spinae', 'Core'], equipment: 'Kettlebell', versions: const ['yn8yg1r', 'QChZi3x']),
  'rg59QCH': (name: 'Kettlebell floor press', group: 'Chest', main: _pushMain, assist: const [], equipment: 'Kettlebell', versions: const ['I4hDWkc', 'SpYC0Kp']),
  'g9AsZ8P': (name: 'Kettlebell row', group: 'Back', main: _rowMain, assist: const ['Biceps brachii', 'Forearm flexors (grip)'], equipment: 'Kettlebell', versions: const ['BJ0Hz5L', 'bZGHsAZ']),
  'yCvYdi7': (name: 'Kettlebell overhead press', group: 'Shoulders', main: const ['Deltoid, anterior', 'Deltoid, lateral', 'Triceps brachii'], assist: const ['Core'], equipment: 'Kettlebell', versions: const ['A6wtbuL']),
  'LHWF7us': (name: 'Kettlebell clean', group: 'Hips and glutes', main: _hingeMain, assist: const ['Quadriceps', 'Core', 'Forearm flexors (grip)'], equipment: 'Kettlebell', versions: const ['UHJlbu3']),
  'uTBt1HV': (name: 'Scapular pull-up', group: 'Back', main: const ['Trapezius, lower fibres', 'Rhomboids'], assist: const ['Latissimus dorsi', 'Forearm flexors (grip)'], equipment: 'Pull-up bar', versions: const ['wd4ds3s']),
  'rmEukuS': (name: 'One-leg glute bridge', group: 'Hips and glutes', main: const ['Gluteus maximus'], assist: const ['Hamstrings', 'Quadriceps'], equipment: 'No equipment', versions: const ['u0cNiij']),
  'HMzLjXx': (name: 'Weighted pull-up', group: 'Back', main: const ['Latissimus dorsi'], assist: const ['Biceps brachii', 'Brachialis', 'Forearm flexors (grip)'], equipment: 'Pull-up bar and a weight', versions: const ['lBDjFxJ', 'bZGHsAZ']),
  'i5cEhka': (name: 'Decline push-up', group: 'Chest', main: _pushMain, assist: const ['Serratus anterior', 'Core'], equipment: 'A bench, chair or step', versions: const ['I4hDWkc', 'B1EVP9F']),
  'A9qxk2F': (name: 'Archer push-up', group: 'Chest', main: _pushMain, assist: const ['Core'], equipment: 'No equipment', versions: const ['i5cEhka', 'I4hDWkc']),
  'nqs5HGV': (name: 'Pistol squat', group: 'Thighs', main: _squatMain, assist: _legAssist, equipment: 'No equipment', versions: const ['9E25EOx']),
  'UpWmA5E': (name: 'L-sit', group: 'Core', main: const ['Rectus abdominis', 'Hip flexors (iliopsoas)'], assist: const ['Triceps brachii'], equipment: 'No equipment', versions: const ['I3tsCnC', 'iny3m5y']),
  'K1vlode': (name: 'Weighted dip', group: 'Chest', main: _pushMain, assist: const [], equipment: 'Dip bars and a weight', versions: const ['9WTm7dq', 'x6KpKpq']),
  'zG0zs85': (name: 'Front squat', group: 'Thighs', main: _squatMain, assist: const ['Adductors', 'Erector spinae', 'Core'], equipment: null, versions: const ['qXTaZnJ', 'yn8yg1r']),
  'J6Dx1Mu': (name: 'Close-grip bench press', group: 'Arms', main: const ['Triceps brachii'], assist: const ['Pectoralis major', 'Deltoid, anterior'], equipment: null, versions: const ['EIeI8Vf', 'x6KpKpq']),
  'eZyBC3j': (name: 'Barbell row', group: 'Back', main: _rowMain, assist: const ['Biceps brachii', 'Erector spinae', 'Forearm flexors (grip)'], equipment: null, versions: const ['fUBheHs', 'BJ0Hz5L']),
  'x6KpKpq': (name: 'Close-grip push-up', group: 'Arms', main: const ['Triceps brachii'], assist: const ['Pectoralis major', 'Deltoid, anterior'], equipment: 'No equipment', versions: const ['I4hDWkc', 'B1EVP9F']),
  'X6C6i5Y': (name: 'Triceps dip', group: 'Arms', main: const ['Triceps brachii'], assist: const ['Pectoralis major', 'Deltoid, anterior'], equipment: 'A sturdy chair or bench', versions: const ['9RT8oQW']),
  '2Dk4xQV': (name: 'Rocking frog stretch', group: 'Mobility', main: const ['Gluteus maximus', 'Hamstrings', 'Quadriceps'], assist: const [], equipment: 'A mat', versions: const []),
};

/// Prescribed ids with no confirmed identity. Empty since the catalogue lookup of 2026-10-16; a new prescribed id
/// goes here until it is looked up in the catalogue, never guessed.
const missingGuide = <String, String>{};

/// Move-specific emphasis claims kept out of the app until a source is recorded in the evidence register.
/// 2026-10-16: no open-access study found for this one (Europe PMC search); the other two were replaced below.
const needsSource = <String>[
  'Incline pressing shifts emphasis toward the clavicular head of pectoralis major.',
];

/// Evidence notes shown under a muscle group: what one study found, with its citation, in its own scope. Read in full
/// (open access, CC BY) on 2026-10-16; each replaces an earlier draft claim that went further than the study.
const evidenceNotes = <String, List<({String text, String source})>>{
  'Calves': [
    (
      text: 'Standing calf raises (knee straight) grew the gastrocnemius far more than seated calf raises (knee bent) over '
          '12 weeks in untrained adults; the soleus grew about the same either way.',
      source: 'Kinoshita M, Maeo S et al. Front Physiol 2023;14:1272106 (PMC10753835)',
    ),
  ],
  'Back': [
    (
      text: 'In 40 trained men, grip type and width in the lat pulldown did not change how hard the latissimus dorsi worked '
          '(muscle activity measured on the skin). Pick the grip that feels strongest and comfortable.',
      source: 'Buonsenso A et al. J Funct Morphol Kinesiol 2025;10(3):345 (PMC12452428)',
    ),
  ],
};

/// Equipment filter for guide moves, from each move's equipment line. A null line means gym kit (barbell, cable or
/// machine versions), so it files under Gym.
const equipmentKinds = ['Bodyweight', 'Dumbbells', 'Kettlebell', 'Bars', 'Gym'];

String equipmentKind(MoveGuide g) {
  final e = g.equipment;
  if (e == null) return 'Gym';
  if (e.contains('Dumbbell')) return 'Dumbbells';
  if (e.contains('Kettlebell')) return 'Kettlebell';
  if (e.startsWith('Pull-up bar') || e.startsWith('Dip bars')) return 'Bars';
  return 'Bodyweight';
}

/// Levlofit's own difficulty rating per move (owner request 2026-10-27, pending coach review): how much strength,
/// skill or load a first attempt needs. Not a study claim. Unlisted moves are intermediate.
const difficultyLevels = ['Beginner', 'Intermediate', 'Advanced'];
const _beginnerMoves = {'rg59QCH', 'g9AsZ8P', 'ZA8b5hc', 
  'NbVPDMW', 'DsgkuIt', 'kont8Ut',
  'B1EVP9F', 'RVwzP10', 'fUBheHs', 'BJ0Hz5L', 'znQUdHY', 'QChZi3x', 'yn8yg1r', 'RRWFUcw', 'IZVHb27', 'aXtJhlg', 'u0cNiij',
  'iny3m5y', 'bJYHBIN', 'oLrKqDH', '9RT8oQW', 'wd4ds3s', 'ealLwvX', 'DIVyqrU', '01qpYSe', 'bWlZvXh', 'HIgYKAB', 'K5xgdvI',
  '2jl9K55', '6sYyrRX', '99rWm7w', 'DeDThfG', 'f38OEuO', 'JbC2iaV', '2Dk4xQV',
};
const _advancedMoves = {'HMzLjXx', 'A9qxk2F', 'nqs5HGV', 'UpWmA5E', 'K1vlode', 'lBDjFxJ', 'ila4NZS', 'I3tsCnC', '9WTm7dq'};

String difficultyOf(String id) => _beginnerMoves.contains(id) ? 'Beginner' : (_advancedMoves.contains(id) ? 'Advanced' : 'Intermediate');

/// Guide moves matching every filter given (null = any), in guide order, one per name.
List<(String id, MoveGuide g)> filteredMoves({String? group, String? equipment, String? difficulty}) {
  final seen = <String>{};
  return [
    for (final e in moveGuide.entries)
      if ((group == null || e.value.group == group) &&
          (equipment == null || equipmentKind(e.value) == equipment) &&
          (difficulty == null || difficultyOf(e.key) == difficulty) &&
          seen.add(e.value.name))
        (e.key, e.value),
  ];
}

/// What each muscle on the body map matches: words in the guide's muscle lists, and the catalogue's target-muscle
/// names (public.exercises.target_muscles). Labels are the map's (muscle_shapes.dart).
const muscleMatch = <String, ({List<String> guide, List<String> catalogue})>{
  'Chest': (guide: ['Pectoralis'], catalogue: ['pectorals']),
  'Front shoulders': (guide: ['Deltoid, anterior'], catalogue: ['deltoids']),
  'Rear shoulders': (guide: ['Deltoid, posterior'], catalogue: ['deltoids']),
  'Biceps': (guide: ['Biceps', 'Brachialis'], catalogue: ['biceps']),
  'Triceps': (guide: ['Triceps'], catalogue: ['triceps']),
  'Forearms': (guide: ['Forearm'], catalogue: ['forearms']),
  'Abs': (guide: ['Rectus abdominis', 'Core', 'Transversus'], catalogue: ['abdominals']),
  'Obliques': (guide: ['Obliques'], catalogue: ['abdominals']),
  'Trapezius': (guide: ['Trapezius'], catalogue: ['trapezius', 'levator scapulae']),
  'Upper back': (guide: ['Latissimus', 'Rhomboids', 'Trapezius, middle'], catalogue: ['upper back', 'latissimus dorsi']),
  'Lower back': (guide: ['Erector spinae'], catalogue: ['erector spinae']),
  'Glutes': (guide: ['Gluteus maximus'], catalogue: ['glutes']),
  'Hip abductors': (guide: ['Gluteus medius'], catalogue: ['abductors']),
  'Adductors': (guide: ['Adductors'], catalogue: ['adductors']),
  'Quadriceps': (guide: ['Quadriceps'], catalogue: ['quadriceps']),
  'Hamstrings': (guide: ['Hamstrings'], catalogue: ['hamstrings']),
  'Calves': (guide: ['Calves', 'Gastrocnemius', 'Soleus'], catalogue: ['calves']),
  'Soleus': (guide: ['Soleus'], catalogue: ['calves']),
  'Tibialis': (guide: ['Tibialis'], catalogue: []), // the catalogue has no tibialis target
};

/// Guide moves whose main movers include [muscle] (a body-map label), one per name. Moves where it only assists are
/// left out (owner request 2026-10-28: a muscle's page shows that muscle's exercises only).
List<(String id, MoveGuide g)> movesForMuscle(String muscle) {
  final words = muscleMatch[muscle]?.guide ?? const <String>[];
  final seen = <String>{};
  return [
    for (final e in moveGuide.entries)
      if (e.value.main.any((m) => words.any((w) => m.startsWith(w))) && seen.add(e.value.name)) (e.key, e.value),
  ];
}

/// Guide moves in a muscle group, in the order the guide lists them, one per name.
List<(String id, MoveGuide g)> movesIn(String group) {
  final seen = <String>{};
  return [for (final e in moveGuide.entries) if (e.value.group == group && seen.add(e.value.name)) (e.key, e.value)];
}

// ---- how to do each move ---------------------------------------------------------------------------------------
// Levlofit's own short technique cues (written 2026-10-24), shown instead of catalogue steps in release builds.
// General coaching cues for healthy adults, pending expert review like the muscle lists: no rep targets, no claims.

const _squatCues = ['Feet about shoulder-width apart, toes turned out slightly.', 'Sit down between your heels, knees travelling in line with your toes.', 'Go as low as you can keep your back neutral and heels down, then stand up.'];
const _lungeCues = ['Stand tall and take a long step.', 'Lower until both knees are bent, front knee in line with the toes and the front heel down.', 'Push through the front foot to come back up. Repeat on the other side.'];
const _hingeCues = ['Feet hip-width apart, a slight bend in the knees.', 'Push your hips back with your back neutral, keeping the weight close to your legs.', 'Stop when you feel a strong stretch in the back of the thighs, then squeeze your glutes to stand up.'];
const _pushUpCues = ['Hands a little wider than your shoulders, body in one straight line from head to heels.', 'Lower your chest towards your hands, elbows angled back, not flared straight out.', 'Press back up without letting your hips sag.'];
const _benchCues = ['Lie on the bench with your feet flat and shoulder blades pulled back and down.', 'Lower the weight with control to the middle of your chest.', 'Press up until your arms are straight. Use a spotter or safety bars for heavy sets.'];
const _pressCues = ['Stand or sit tall, ribs down and glutes tight.', 'Press the weight from your shoulders straight overhead.', 'Lower it back to your shoulders with control. Do not lean back to finish the rep.'];
const _rowCues = ['Brace your trunk and keep your back neutral.', 'Pull your elbows back towards your hips and squeeze your shoulder blades together.', 'Lower with control until your arms are straight.'];
const _verticalPullCues = ['Grip a little wider than your shoulders.', 'Pull your elbows down towards your ribs until your chin is at bar height or the bar is near your upper chest.', 'Lower with control until your arms are straight.'];
const _stretchNote = 'Move slowly into a gentle stretch and breathe. A stretch should never feel sharp or painful.';

final moveCues = <String, List<String>>{
  'I4hDWkc': _pushUpCues,
  'B1EVP9F': ['Put your hands on a sturdy bench, table or wall, a little wider than your shoulders.', ..._pushUpCues.skip(1)],
  'EIeI8Vf': _benchCues,
  'SpYC0Kp': _benchCues,
  'ns0SIbU': ['Set the bench to a low incline and sit with a dumbbell resting on each thigh.', 'Lie back and press the dumbbells up over your chest, wrists over elbows.', 'Lower with control until your elbows are just below your shoulders, then press back up.'],
  'NbVPDMW': ['Stand tall with a dumbbell in each hand, palms forward and elbows by your sides.', 'Curl the weights up without swinging your body.', 'Lower slowly until your arms are straight.'],
  'DsgkuIt': ['Stand tall with a light dumbbell in each hand and a slight bend in your elbows.', 'Raise your arms out to the sides until they reach about shoulder height.', 'Lower slowly. Go light: control matters more than the weight.'],
  'kont8Ut': ['Sit tall holding one dumbbell in both hands over your head.', 'Bend your elbows to lower it behind your head, upper arms close to your ears.', 'Straighten your arms to lift it back up.'],
  'ZA8b5hc': ['Hold the kettlebell by its horns against your chest.', ..._squatCues],
  'rg59QCH': ['Lie on your back with the kettlebell in one hand, your elbow on the floor and your wrist straight.', 'Press it up until your arm is straight, over your shoulder.', 'Lower slowly until your upper arm touches the floor. Finish one side, then the other.'],
  'g9AsZ8P': ['Take a long step forward, lean from the hips with a flat back and rest your free forearm on the front thigh.', 'Pull the kettlebell towards your hip, elbow close to your body.', 'Lower until your arm is straight. Finish one side, then the other.'],
  'yCvYdi7': ['Hold the kettlebell at your shoulder, wrist straight and the bell resting on your forearm.', 'Tighten your glutes and stomach, then press straight up.', 'Lower it back to your shoulder with control. Finish one side, then the other.'],
  'LHWF7us': ['Stand tall with the kettlebell hanging in one hand and a flat back.', 'Push your hips back, then stand up fast and guide the bell up close to your body.', 'Let it settle softly at your shoulder. If it bangs your forearm, use a lighter bell and keep it closer.'],
  'uTBt1HV': ['Hang from the bar with straight arms.', 'Without bending your elbows, pull your shoulders down away from your ears.', 'Hold for a second, then let them rise slowly. Keep your toes on a chair to make it easier.'],
  'rmEukuS': ['Lie on your back with one foot flat and the other leg straight.', 'Push through the heel and lift your hips, keeping them level.', 'Pause, then lower slowly. Finish one side, then the other.'],
  'HMzLjXx': ['Hang a weight from a belt, or wear a backpack with a few books in it.', ..._verticalPullCues.skip(1)],
  'i5cEhka': ['Put your feet on a sturdy bench or chair and your hands on the floor, a little wider than your shoulders.', ..._pushUpCues.skip(1)],
  'A9qxk2F': ['Start in a push-up position with your hands much wider than your shoulders.', 'Lower towards one hand while the other arm stays straight.', 'Press back to the middle, then go to the other side. Do it on your knees or against a bench to make it easier.'],
  'nqs5HGV': ['Stand on one leg with the other held straight in front of you.', 'Sit down slowly on that leg, heel on the floor and knee in line with your toes.', 'Stand back up. Hold a door frame, or sit down to a chair, until you can do it freely.'],
  'UpWmA5E': ['Sit with straight legs and your hands flat beside your hips.', 'Push the floor away until your hips lift, shoulders down.', 'Lift your legs too, or keep one foot down, and hold while you breathe.'],
  'K1vlode': ['Hang a weight from a belt, or wear a backpack, and support yourself on straight arms.', 'Bend your elbows to lower until your upper arms are about level with the bars.', 'Press back up to straight arms. Go back to your own weight if your shoulders complain.'],
  'zG0zs85': ['Rest the bar on the front of your shoulders with your elbows high, in a rack with safety bars.', ..._squatCues],
  'J6Dx1Mu': ['Lie on the bench and grip the bar at about shoulder width.', 'Lower it with control to your lower chest, elbows close to your body.', 'Press up until your arms are straight. Use a spotter or safety bars for heavy sets.'],
  'eZyBC3j': ['Lean forward from the hips with the bar hanging at arm\'s length.', ..._rowCues],
  'x6KpKpq': ['Start in a push-up position with your hands closer than shoulder-width, under your chest.', 'Lower with your elbows close to your ribs.', 'Press back up, body in one straight line. Go onto your knees, or use a bench, to make it easier.'],
  'X6C6i5Y': ['Sit on the edge of a sturdy chair or bench with your hands beside your hips, then slide your hips forward off it.', 'Bend your elbows to lower a little, keeping your back close to the seat.', 'Press back up. Bend your knees to make it easier, and stop if your shoulders pinch.'],
  '9WTm7dq': ['Support yourself on the bars with straight arms, shoulders down.', 'Bend your elbows to lower until your upper arms are about level with the bars, or less if your shoulders complain.', 'Press back up to straight arms.'],
  'lBDjFxJ': ['Hang from the bar, hands a little wider than your shoulders.', ..._verticalPullCues.skip(1)],
  'RVwzP10': ['Sit with your thighs under the pads.', ..._verticalPullCues.skip(1)],
  'fUBheHs': ['Sit tall with your feet on the platform and knees slightly bent.', ..._rowCues],
  'BJ0Hz5L': ['Put one hand and knee on a bench, or hinge forward with a flat back.', ..._rowCues],
  'bZGHsAZ': ['Lie under a sturdy table or low bar and grip its edge, body straight and heels on the floor.', 'Pull your chest up towards it, squeezing your shoulder blades together.', 'Lower with control. Make sure the table cannot tip.'],
  'wd4ds3s': ['Hold something fixed and sturdy, such as a railing, and lean back with straight arms.', 'Pull your chest towards your hands, squeezing your shoulder blades together.', 'Lower back with control. Step your feet forward to make it harder.'],
  'znQUdHY': _pressCues,
  'A6wtbuL': _pressCues,
  'QChZi3x': _squatCues,
  'yn8yg1r': ['Hold one dumbbell or kettlebell against your chest.', ..._squatCues],
  'qXTaZnJ': ['Rest the bar across your upper back, not your neck, ideally in a rack with safety bars.', ..._squatCues],
  '9E25EOx': ['Stand in a long split stance, back heel off the floor.', 'Lower straight down until both knees are bent, front heel down.', 'Push through the front foot to stand up. Finish one side, then the other.'],
  'RRWFUcw': _lungeCues,
  'IZVHb27': _lungeCues,
  'aXtJhlg': ['Put one whole foot on a sturdy step or box.', 'Push through that foot to stand up on the step, without pushing off the back foot.', 'Step down with control. Repeat on the other side.'],
  'wQ2c4XD': _hingeCues,
  'rR0LJzx': _hingeCues,
  'ila4NZS': ['Stand with the bar over the middle of your feet.', 'Hinge and bend your knees to grip the bar, back neutral and chest up.', 'Push the floor away and stand tall with the bar close to your legs, then lower it the same way.'],
  'u0cNiij': ['Lie on your back, knees bent and feet flat.', 'Squeeze your glutes and lift your hips until your body is straight from shoulders to knees.', 'Pause, then lower slowly.'],
  'UHJlbu3': ['Stand with the kettlebell a little in front of you, feet a bit wider than your hips.', 'Hike it back between your legs with a flat back, then snap your hips forward to swing it to chest height.', 'The power comes from your hips, not your arms. Learn it with a light bell.'],
  'iny3m5y': ['Lie on your back, arms up and knees bent over your hips.', 'Press your lower back gently into the floor.', 'Slowly reach one arm back and the opposite leg out, return, then switch sides.'],
  'RKjH6Lt': ['Lie on your side with your elbow under your shoulder.', 'Lift your hips so your body is straight from head to feet.', 'Hold, breathing normally, then switch sides. Bend your knees to make it easier.'],
  'I3tsCnC': ['Hang from a bar with straight arms and your shoulders engaged.', 'Raise your legs without swinging, bending your knees to make it easier.', 'Lower them slowly.'],
  'bJYHBIN': ['Stand tall, holding something for balance if you need to.', 'Rise onto the balls of your feet as high as you can.', 'Pause, then lower your heels slowly.'],
  'qPEzJjA': ['Pick up a heavy weight in each hand, or one in a single hand.', 'Walk with short, steady steps, standing tall with your shoulders down.', 'Set the weights down with a flat back when your grip or posture starts to go.'],
  'LIlE5Tn': ['Squat down to a comfortable depth.', 'Jump straight up.', 'Land softly on the balls of your feet and sink back into the squat.'],
  'dK9394r': ['Squat down and put your hands on the floor.', 'Step or jump your feet back to a push-up position, then bring them back in.', 'Stand or jump up. Step instead of jumping to make it easier.'],
  'RJgzwny': ['Start in a push-up position, hands under your shoulders.', 'Drive one knee towards your chest, then switch legs.', 'Keep your hips level. Go slower to make it easier.'],
  'oLrKqDH': ['Start at an easy pace you could talk at.', 'Take short, light steps and stay relaxed.', 'Walk breaks are fine. Build time before speed.'],
  'ealLwvX': ['Stand facing a wall with your hands on it.', 'Lean in slightly and drive your knees up one at a time, quickly.', 'Stay on the balls of your feet.'],
  '9RT8oQW': ['Sit on the floor with your hands behind you, fingers pointing towards your feet.', 'Lift your hips and bend your elbows to lower a little.', 'Press back up to straight arms.'],
  'DFGXwZr': ['Step into a long lunge and put both hands on the floor inside your front foot.', 'Rotate your chest and reach the inside arm up towards the ceiling.', 'Return and switch sides. $_stretchNote'],
  '0mB6wHO': ['From a lunge with both hands down, straighten your front leg.', 'Feel the stretch in the back of that leg.', 'Switch sides. $_stretchNote'],
  '99rWm7w': ['Put one heel forward on the floor or a low step, leg straight.', 'Hinge forward from the hips with your back long.', _stretchNote],
  'DeDThfG': ['Sit tall and cross one ankle over the other knee.', 'Lean forward from the hips until you feel the stretch in your outer hip.', 'Switch sides. $_stretchNote'],
  'f38OEuO': ['Kneel and put your hands or forearms on a bench or the floor in front of you.', 'Sink your chest down towards the floor.', _stretchNote],
  'JbC2iaV': ['Sit tall with your legs straight out in front of you.', 'Reach forward slowly, rounding your spine one part at a time.', _stretchNote],
  '2Dk4xQV': ['Kneel on all fours and widen your knees.', 'Rock your hips slowly back and forward.', _stretchNote],
  'DIVyqrU': ['Lie on your front with your elbows under your shoulders.', 'Lift your chest, keeping your hips on the floor and shoulders down.', _stretchNote],
  '01qpYSe': ['Lie on your front with your hands under your shoulders.', 'Press up, straightening your arms and lifting your chest and thighs.', 'Keep your shoulders down. $_stretchNote'],
  'bWlZvXh': ['Sit with the soles of your feet together, knees falling out.', 'Sit tall and hold your feet. Lean forward a little for more stretch.', _stretchNote],
  'HIgYKAB': ['Sit with your legs wide and straight.', 'Hinge forward from the hips with your back long.', _stretchNote],
  'K5xgdvI': ['Lie on your back with a strap or towel around one foot.', 'Raise that leg as far as it goes with the knee straight or slightly bent.', 'Switch sides. $_stretchNote'],
  '2jl9K55': ['Sit tall, cross one foot over the other knee.', 'Turn your chest towards the bent knee, using your arm against it.', 'Switch sides. $_stretchNote'],
  '6sYyrRX': ['Lie on your back and bring both knees to one side.', 'Keep both shoulders on the floor and look the other way.', 'Switch sides. $_stretchNote'],
};
