// Levlofit plan engine. Pure functions, no I/O, so the same code runs in the
// Edge Function (Deno) and in Node tests. Every number cites its source.
//
// 2.0: the engine no longer just echoes the user's choices. reviewInput() analyses the answers
// first (safety, body composition vs phase, goal load, schedule, recovery, equipment) and may
// change the training phase; every finding carries a plain reason and a source. generatePlan()
// then builds the plan from the reviewed choices. The LLM assistant may explain these findings
// but never produces numbers.
//
// 3.0: level first, one step at a time. Each goal trains from the user's assessed level (goal_levels),
// falling back to self-reported experience. Without the basics in the main goal (Level 0 or 1) the plan is a
// foundation phase: only the main goal, plus the WHO strength minimum. Extra goals unlock one at a time as the
// main goal climbs (Level 2 unlocks one, Level 3 a second); anything beyond waits, with the reason shown.
//
// 3.2: medical hold. Any health-screen flag other than pregnancy means light activity until a doctor clears the person
// (ACSM screen): every goal trains at Level 1 or below, a cut or bulk becomes maintenance, and plan.medicalHold tells the
// app to use the lighter session dose. Before 3.2 the flag only added a finding and the plan trained as normal.
//
// 3.3: Build my plate health conditions come from the account (dietary_profiles.health_conditions). Pregnancy there
// applies the pregnancy rule; kidney disease removes the creatine suggestion and adds a see-your-doctor note.
//
// 3.4: the weekdays and time of day the person can train (profiles.training_days, training_time). Chosen weekdays cap
// the training days; both are copied to plan.schedule, where the app's week view places the sessions.
//
// 3.5: the energy working is stored, not only the result: estimated maintenance (TDEE), the activity factor and what
// set it, the goal factor and any safety floor. The app shows them; Levlofit AI quotes them and never recalculates.
//
// 3.6: strength plus running (owner decision 2026-12-02, research in docs/content/HYBRID_TRAINING_RESEARCH.md). A strength
// main goal at Level 0 or 1 keeps its first endurance extra active at one easy session a week, so a beginner gets the
// aerobic half of the WHO advice instead of a queued goal. Without a medical flag only; every other extra still waits.
//
// 3.7: the plan generator data (Levlofit Encyclopedia 17, owner request 2026-12-22). The rules the engine already used
// now come from one table, RULES, each with its evidence (research, guideline or coaching rule) and source; tests pin
// every value. New in the plan, all read from that data and none written by a language model: a training dose for each
// active goal (sets, reps, reps in reserve, rest, weekly hard sets) by goal and level; the level tests that place and
// advance each goal, adjusted for women and older adults and withheld during a medical hold or pregnancy; what the plan
// can honestly promise and by when (timeline); protein per meal; a deload and a busy-week rule; and three findings
// (older adults, spacing hard cardio from heavy legs, midday heat). Energy, protein targets, BMI bands, sessions per
// week and the goal order are unchanged from 3.6.

// 3.12 (owner request 2026-12-25): "Gain weight" is a goal of its own. For someone thin who wants to weigh more it adds a
// fixed 300, 400 or 500 kcal a day by pace (NHS), where a lean bulk adds only 5 to 15%: about 200 kcal for a small person.
// It is never swapped for recomposition because of a "slim but soft" build; above the healthy BMI range it becomes a lean
// bulk, in obesity recomposition or a cut. Someone underweight who picks another aim is told so. New health flag:
// weight lost without trying, which waits for a doctor like the others.

// 3.14 (2026-12-27, owner request: rules from research, working from start to end): 2.2 g of protein per kg is for an
// experienced lifter only; the fastest pace no longer gives it to a beginner. The target is what the person's own food can
// bring inside their calories (measured with the app's meal planner), so the meals, the coach and the plan say one number.

// 3.15 (2026-12-28, owner request: several goals trained together by level, not one goal a day): strength goals share the same
// sessions. The first one carries them, up to two more are trained inside (blend / within) from the first day: first the basics every
// goal needs, then each goal's own moves at its own level. A run beside strength is never put back on hold when the main goal levels
// up. No study tests this mix: a Levlofit coaching rule. Under a medical hold the main goal still trains alone.

// 3.16 (2026-12-29): a doctor's yes to normal training lifts the light plan (doctorCleared), never a food limit; and a cut takes at
// most 500 kcal a day off below BMI 30.
export const ENGINE_VERSION = '3.19.1'; // 3.19.1: coeliac means gluten, and Indian food names in English letters count (as in the live 3.14.1)
export const MAX_GOALS = 6; // one primary + up to five optional extras

// 3.19 (2026-12-30): "nuts" typed as an own exclusion leaves out peanuts too; nobody else's plan changes.
// 3.18 (2026-12-30): six rules that stood as coaching name the study or guideline that states them; no plan changes.
// 3.17 (2026-12-30, from the research documents): sessions in a pregnancy leave out jumps, single-leg squats and lying flat (the app does
// it, session.dart forPregnancy); high blood pressure told under food settings keeps heavy sets and heaviest-lift tests back until a doctor
// agrees; and someone of 65 or over with fewer than 3 sessions is told to do balance work on one more day. The protein
// target of someone without meat, fish and milk leaves room for a varied week, not soya and tofu together every day.

// Goals live in the goal_catalog table; generate-plan passes each goal's kind and coach rule in.
export const SESSION_KINDS = ['strength', 'endurance', 'hybrid', 'skill', 'mobility'] as const;
export const EXPERIENCE = ['none', 'beginner', 'intermediate', 'advanced'] as const;
export const DIETS = ['vegetarian', 'eggitarian', 'vegan', 'non_vegetarian'] as const;
export const RESTRICTIONS = ['lactose', 'gluten', 'peanut', 'tree_nut', 'soy', 'egg', 'fish', 'shellfish'] as const;
export const WEIGHT_GOALS = ['cut', 'bulk', 'gain', 'recomp', 'maintain', 'general'] as const;
/** Which way a body goal moves the scale: down for a cut, up for a lean bulk or a weight gain, null for the rest. Every
 * rule that depends on a deficit or a surplus asks this, so a goal added later cannot be missed. */
export const weightDirection = (goal: string | null | undefined): 'loss' | 'gain' | null => (goal === 'cut' ? 'loss' : goal === 'bulk' || goal === 'gain' ? 'gain' : null);
export const SEXES = ['male', 'female'] as const;
export const BODY_TYPES = ['lean', 'average', 'extra_fat', 'muscular', 'slim_soft'] as const;
export const ACTIVITY = ['sedentary', 'light', 'active', 'very_active'] as const;
export const PACES = ['easy', 'balanced', 'hard'] as const;
export const BUDGETS = ['low', 'medium', 'high'] as const;
export type Budget = (typeof BUDGETS)[number];
export type Pace = (typeof PACES)[number];
export const EQUIPMENT = ['none', 'home', 'gym', 'custom'] as const;
// The health screen: the seven PAR-Q+ 2024 general questions plus the India items of Encyclopedia doc 01 (migration
// 20261222300000_coach_intake). Every flag but pregnancy puts training on a medical hold until a doctor clears it.
export const HEALTH_FLAGS = [
  'heart_condition', 'chest_pain', 'dizziness', 'pregnancy', 'other_medical', 'chronic_medicine', 'bone_joint', 'supervised_only',
  'diabetes', 'thyroid', 'breathless', 'recent_birth', 'unplanned_loss',
] as const;
/** Signs, or a doctor's own rule: a doctor comes before any training, light too (Riebe 2015). */
export const DOCTOR_FIRST: readonly string[] = ['chest_pain', 'dizziness', 'breathless', 'supervised_only'];
/** What a doctor can clear (profiles.doctor_cleared): normal training with a long-term condition or a BMI of 40 and over, and
 * apart from that 'weight_change', a slow loss or gain. A flag reported later is not in the list, so it puts the hold back.
 * Warning signs and weight lost without trying are never in it: those answers have to go away themselves. */
export const DOCTOR_CLEARS = ['heart_condition', 'other_medical', 'chronic_medicine', 'bone_joint', 'diabetes', 'thyroid', 'recent_birth', 'high_bmi', 'weight_change'] as const;
/** The answers that keep training light: every flag but pregnancy that no doctor has cleared. */
export const heldFlags = (flags: readonly string[], cleared: readonly string[] = []) => flags.filter((f) => f !== 'pregnancy' && !cleared.includes(f));
export const SUPPLEMENTS = ['protein_powder', 'creatine'] as const;
// Build my plate health conditions (dietary_profiles.health_conditions, 3.3). Only kidney and pregnancy change the plan;
// the rest show a see-your-doctor note in the app.
export const CONDITIONS = ['diabetes', 'pcos', 'thyroid', 'hypertension', 'cholesterol', 'kidney', 'ibs', 'pregnancy'] as const;
export type Condition = (typeof CONDITIONS)[number];
export const TRAINING_TIMES = ['early_morning', 'morning', 'midday', 'evening', 'night', 'varies'] as const;
export type TrainingTime = (typeof TRAINING_TIMES)[number];

export type Experience = (typeof EXPERIENCE)[number];
export type Diet = (typeof DIETS)[number];
export type Restriction = (typeof RESTRICTIONS)[number];
export type WeightGoal = (typeof WEIGHT_GOALS)[number];
export type Sex = (typeof SEXES)[number];
export type SessionKind = (typeof SESSION_KINDS)[number];
export type BodyType = (typeof BODY_TYPES)[number];
export type Activity = (typeof ACTIVITY)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type HealthFlag = (typeof HEALTH_FLAGS)[number];
const HEALTH_WORDS: Record<HealthFlag, string> = {
  heart_condition: 'a heart condition or high blood pressure', chest_pain: 'chest pain', dizziness: 'dizziness or fainting',
  pregnancy: 'a pregnancy', other_medical: 'a long-term medical condition', chronic_medicine: 'medicine for a long-term condition',
  bone_joint: 'a bone, joint or muscle problem', supervised_only: 'a doctor asking for supervised exercise only',
  diabetes: 'diabetes or prediabetes', thyroid: 'thyroid disease', breathless: 'breathlessness or unusual tiredness', recent_birth: 'a recent birth', unplanned_loss: 'weight lost without trying',
};
/** The flags a person reported, in words, for the clearance finding ("chest pain and diabetes or prediabetes"). */
export function healthReason(flags: readonly HealthFlag[]): string {
  const words = [...new Set(flags.filter((f) => f !== 'pregnancy'))].map((f) => HEALTH_WORDS[f]);
  return words.length <= 1 ? (words[0] ?? 'a medical condition') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}
export type Supplement = (typeof SUPPLEMENTS)[number];

export interface GoalInput {
  goal: string; // goal_catalog.id
  name: string;
  kind: SessionKind;
  coachLedFromLevel: number | null;
  experience: Experience;
  currentLevel?: number; // assessed level, 0 to 5; wins over experience
}

export interface PlanInput {
  ageYears: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  weightGoal: WeightGoal;
  goals: GoalInput[]; // index 0 is the primary goal
  diet: Diet;
  restrictions: Restriction[];
  otherRestrictions?: string[]; // free text, e.g. "sesame"; matched against food names
  // 2.0 intake. All optional so older saved answers still produce a plan.
  bodyType?: BodyType;
  daysPerWeek?: number; // days the user can train
  sessionMinutes?: number;
  dailyActivity?: Activity; // outside training
  sleepHours?: number;
  healthFlags?: HealthFlag[];
  doctorCleared?: (typeof DOCTOR_CLEARS)[number][]; // 3.16: what they say a doctor has allowed
  injuries?: string;
  equipment?: Equipment;
  equipmentItems?: string[];
  supplements?: Supplement[]; // what the user is willing to use
  budget?: Budget; // 3.14: the food budget; the lowest band buys less protein
  noStove?: boolean; // 3.14: lunch and dinner come from a room with no stove (or under 10 minutes), so fewer protein foods fit
  pace?: Pace; // how far a cut, bulk or gain moves from maintenance (balanced when absent)
  conditions?: Condition[]; // Build my plate health conditions (3.3)
  trainingDays?: number[]; // weekdays the person can train, 1 = Monday (3.4); absent or empty = any day
  trainingTime?: TrainingTime; // when they usually can train (3.4)
  dislikes?: string[]; // 3.10: foods they said they will not eat in a food check-in; kept out by name, never a whole food group
  /** Foods they said they could eat more of, each as name words joined by "|": the app's meals bring them back more often. */
  eatMore?: string[];
  proteinStep?: 'low'; // 3.10: they said the full protein target is too much for now
}

export type FindingLevel = 'stop' | 'change' | 'advice' | 'info';

export interface Finding {
  id: string;
  level: FindingLevel; // stop: see a professional first; change: the engine changed a choice
  title: string;
  why: string;
  source: string;
}

export interface GoalPlan {
  goal: string;
  name: string;
  experience: Experience;
  startLevel: number;
  coachLedFromLevel: number | null;
  sessionsPerWeek: number; // 0 when the goal only fits as an add-on block
  addOnBlocksPerWeek: number; // 20-minute blocks attached to other sessions
  kind: SessionKind;
  status: 'active' | 'queued'; // queued goals wait for the main goal to level up
  unlockWhen: string | null;
  within?: string; // 3.15: trained inside the sessions of this goal, so it has none of its own
  blend?: { goal: string; name: string; startLevel: number }[]; // 3.15: the goals this goal's sessions also train
  dose: Dose | null; // 3.7: how hard and how much per session at this level; null while queued or for skill sports
}

export interface SupplementAdvice {
  name: string;
  how: string;
  why: string;
  source: string;
}

export interface Plan {
  engineVersion: string;
  chosenWeightGoal: WeightGoal; // what the user picked
  weightGoal: WeightGoal; // what the plan uses after review
  phase: { id: 'foundation' | 'build'; title: string; why: string; source: string };
  medicalHold: boolean; // a medical flag: light training only (Level 1 or below, lighter dose) until a doctor clears it
  foodHold: boolean; // 3.16: food stays with the doctor (no food offers, no protein advice), also after training is cleared
  schedule: { preferredDays: number[]; trainingTime: TrainingTime }; // 3.4: where the app's week view puts sessions
  review: Finding[];
  snapshot: {
    bmi: { value: number; category: 'underweight' | 'normal' | 'overweight' | 'obese' };
    strengths: string[]; // goal names where the user already trains with a plan
    gaps: string[]; // goal names starting from zero or basics
    sleep: 'enough' | 'short' | 'unknown';
  };
  bmi: { value: number; category: 'underweight' | 'normal' | 'overweight' | 'obese' }; // kept for older clients
  goals: GoalPlan[];
  extraStrengthSessions: number;
  strengthAddOns: number;
  trainingDaysPerWeek: number;
  activityGuideline: { moderateMinutesPerWeek: [number, number] };
  // 3.7 (plan generator data): the tests that place and advance the active goals, what to expect and by when, and two
  // standing rules for lighter weeks.
  levelTests: LevelTest[];
  timeline: Timeline;
  deload: { how: string; evidence: EvidenceKind[]; source: string } | null;
  busyWeek: { strengthSessionsPerWeek: number; how: string; evidence: EvidenceKind[]; source: string };
  nutrition: {
    bmrKcal: number;
    energyKcal: number; // the goal-adjusted daily target
    // 3.5: how energyKcal was reached. maintenanceKcal = BMR x activity.factor (estimated TDEE); energyKcal =
    // maintenance x goalFactor (a gain adds goalAddKcal instead), raised to a floor when floor is set. All rounded to 10 kcal like energyKcal.
    energy: {
      maintenanceKcal: number;
      activity: { factor: number; from: 'training_days' | 'daily_activity'; trainingDaysPerWeek: number; dailyActivity: Activity | null };
      goalFactor: number; // 0.8-0.9 cut, 1.05-1.15 bulk, 1.0 otherwise; for a gain, what the added kcal come to
      goalAddKcal?: number; // 3.12: a gain adds this many kcal a day instead of multiplying
      floor: 'bmr' | 'cut_minimum' | null; // which safety floor raised the target, if any
    };
    proteinPerKg: number;
    proteinWeightKg: number | null; // 3.8: the BMI 30 weight proteinPerKg is multiplied by; null when it is full body weight
    proteinFullG?: number; // 3.10: the full target, only while a lower first step is in use
    proteinRangeG: [number, number]; // 3.9: the useful range, 1.6 to 2.2 g per kg of the same weight (Morton 2018)
    proteinG: number;
    proteinPerMeal: { grams: number; everyHours: [number, number]; mealsToReachTarget: number; source: string }; // 3.7
    maxSoyaChunksDryG: number;
    excludedFoodTags: string[];
    customExclusions: string[];
    eatMore?: string[];
    supplements: SupplementAdvice[];
  };
  sources: string[];
}

// ---- Plan generator data (Levlofit Encyclopedia 17, 2026-12-22) -------------------------------------------------
// research = studies read for the encyclopedia; guideline = a position stand or public-health guideline; coaching = a
// Levlofit rule where research gives no exact number. A coaching value is a default the coach may change, not a finding.
export type EvidenceKind = 'research' | 'guideline' | 'coaching';

const DATA_SRC = {
  murphy2022: 'Murphy C, Koehler K. Energy deficiency impairs resistance training gains in lean mass but not strength: a meta-analysis and meta-regression. Scand J Med Sci Sports 2022;32(1):125-137, doi:10.1111/sms.14075 (read in full; mostly inactive adults of 50 to 60)',
  nhsGain: 'NHS, Healthy ways to gain weight: around 300 to 500 extra calories a day for adults, https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/',
  helms2014: 'Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr 2014;11:20',
  iraki2019: 'Iraki J et al. Nutrition recommendations for bodybuilders in the off-season: a narrative review. Sports 2019;7(7):154',
  schumann2022: 'Schumann M et al. Compatibility of concurrent aerobic and strength training for skeletal muscle size and function: an updated systematic review and meta-analysis. Sports Med 2022;52(3):601-612',
  concurrentGap: 'Petré H et al. Development of maximal dynamic strength during concurrent resistance and endurance training. Sports Med 2021;51(5):991-1010 (trained people lost leg strength with both in one session, hardly any with over 2 hours between; new lifters lost none) and Schumann M et al. Sports Med 2022;52(3):601-612 (fast strength fell only without a gap)',
  racinais2015: 'Racinais S et al. Consensus recommendations on training and competing in the heat. Br J Sports Med 2015;49:1164-1173',
  kcalFloor: 'Tham KW et al. Obesity in South and Southeast Asia: a new consensus on care and management. Obes Rev 2023, doi:10.1111/obr.13520 (1,200 to 1,500 kcal a day for women, 1,500 to 1,800 for men, as in the 2013 AHA/ACC/TOS guideline)',
  spiering2021: 'Spiering BA et al. Maintaining physical performance: the minimal dose of exercise needed to preserve endurance and strength over time. J Strength Cond Res 2021;35(5):1449-1458',
  bickel2011: 'Bickel CS, Cross JM, Bamman MM. Exercise dosing to retain resistance training adaptations in young and older adults. Med Sci Sports Exerc 2011;43(7):1177-1187',
  deload: 'Coleman M et al. PeerJ 2024;12:e16777 (a planned week off: no more muscle, possibly a little less strength) and Pancar Z et al. Sci Rep 2026, doi:10.1038/s41598-026-40612-5 (planned lighter weeks: no difference); Rogerson D et al. Sports Med Open 2024;10:26 (246 strength and physique athletes took a lighter week every 5.6 weeks on average)',
  mujika2000: 'Mujika I, Padilla S. Detraining: loss of training-induced physiological and performance adaptations. Part I. Sports Med 2000;30(2):79-87',
  milanovic2015: 'Milanović Z, Sporiš G, Weston M. Effectiveness of high-intensity interval training and continuous endurance training for VO2max improvements: a systematic review and meta-analysis. Sports Med 2015;45(10):1469-1481',
  benito2020: 'Benito PJ et al. A systematic review with meta-analysis of the effect of resistance training on whole-body muscle growth in healthy adult males. Int J Environ Res Public Health 2020;17(4):1285',
  singh2024: 'Singh B et al. Time to form a habit: a systematic review and meta-analysis of health behaviour habit formation and its determinants. Healthcare 2024;12(23):2488',
  refalo2023: 'Refalo MC et al. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. Sports Med 2023;53:649-665',
  pelland2025: 'Pelland JC et al. The resistance training dose response: meta-regressions on weekly volume and frequency. Sports Med 2025;56(2):481-505',
  rosenblat2025: 'Rosenblat MA et al. Which training intensity distribution intervention will produce the greatest improvements in maximal oxygen uptake and time-trial performance in endurance athletes? Sports Med 2025;55(3):655-673 (no mix of easy and hard running was best for everyone)',
  encyclopedia: 'Levlofit Encyclopedia 17: structured data for the plan generator (2026-12-22)',
} as const;

export interface Rule {
  id: string;
  appliesWhen: string;
  action: string;
  evidence: EvidenceKind[];
  source: string;
}

/** The plan rules as data (Encyclopedia 17, section 5). Numbers the engine uses are read from here, so a rule and the
 * plan can never disagree; the tests pin each value. */
export const RULES = {
  r_screen_stop: { id: 'r_screen_stop', appliesWhen: 'a health flag other than pregnancy', action: 'medical hold: every goal at Level 1 or below until a doctor clears it', value: 1, evidence: ['guideline'], source: 'ACSM pre-participation health screening (Riebe et al., Med Sci Sports Exerc 2015)' },
  r_strength_min: { id: 'r_strength_min', appliesWhen: 'any adult', action: 'strength sessions a week, at least', value: 2, evidence: ['guideline'], source: 'WHO Guidelines on Physical Activity and Sedentary Behaviour (2020)' },
  r_cardio_min: { id: 'r_cardio_min', appliesWhen: 'any adult', action: 'moderate aerobic minutes a week', value: [150, 300] as [number, number], evidence: ['guideline'], source: 'WHO Guidelines on Physical Activity and Sedentary Behaviour (2020)' },
  r_older_multi: { id: 'r_older_multi', appliesWhen: 'age 65 or over', action: 'balance and strength work on this many days a week, at least', value: 3, evidence: ['guideline'], source: 'WHO Guidelines on Physical Activity and Sedentary Behaviour (2020)' },
  r_protein: { id: 'r_protein', appliesWhen: 'every plan', action: 'protein, g per kg a day: 1.6 for most people (where the gain in muscle from more protein levels off), 2.2 for an experienced lifter cutting or recomposing; never more than their food can bring (r_protein_food_reach)', value: [1.6, 2.2] as [number, number], evidence: ['research'], source: 'Morton RW et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med 2018;52(6):376-384, doi:10.1136/bjsports-2017-097608 (49 trials: no further gain seen above about 1.6 g/kg, range 1.0 to 2.2; extra protein added 0.3 kg to the 1.1 kg that training brought); Leidy HJ et al. The role of protein in weight loss and maintenance. Am J Clin Nutr 2015 (1.2 to 1.6 g/kg while losing weight); ISSN Position Stand: Protein and Exercise (Jäger et al., 2017)' },
  r_protein_ref_bmi: { id: 'r_protein_ref_bmi', appliesWhen: 'BMI 30 or more', action: 'protein is worked out from the weight at this BMI for the person\'s height, not the full body weight (the g per kg stays r_protein)', value: 30, evidence: ['research'], source: 'Protein requirement in obesity (Weijs, Curr Opin Clin Nutr Metab Care 2025;28(1):27-32), doi:10.1097/MCO.0000000000001087' },
  // Measured on whole weeks from the app's meal planner (2026-12-27): 4 diets, 7 sets of exclusions, 2 budgets and 1,200 to
  // 2,600 kcal; the highest share every day of the week reached, less a step for safety. [under 1,350 kcal, under 1,600, above].
  r_protein_food_reach: { id: 'r_protein_food_reach', appliesWhen: 'every plan but kidney disease', action: 'the share of the day\'s energy that protein reaches from food; the target is never above it (a daily scoop of protein powder counts on top), and never under the least per kg. Without a stove, at most noStoveG grams. Without meat, fish and milk it stops at the varied share, where a week does not need soya and tofu together every day, but not under 1.4 g per kg for that (ISSN 2017, the low end for people who train); a trained lifter losing fat keeps the full share', value: {
    low: { all: [0.20, 0.24, 0.24], noSoya: [0.18, 0.20, 0.20], noWheat: [0.16, 0.20, 0.22], neither: [0.14, 0.16, 0.18] },
    usual: { all: [0.22, 0.26, 0.27], noSoya: [0.18, 0.20, 0.22], noWheat: [0.16, 0.22, 0.25], neither: [0.14, 0.18, 0.20] },
    meat: { all: [0.22, 0.28, 0.32], noSoya: [0.22, 0.28, 0.32], noWheat: [0.16, 0.24, 0.30], neither: [0.14, 0.24, 0.28] },
  } as Record<'low' | 'usual' | 'meat', Record<'all' | 'noSoya' | 'noWheat' | 'neither', [number, number, number]>>, noStoveG: { low: 90, usual: 125, noSoyaOrMilk: 70, noSoya: 100, neither: 45 }, least: 0.85, varied: { low: 0.20, usual: 0.22, perKg: 1.4 }, scoop: { kcal: 120, g: 24 }, evidence: ['coaching'], source: 'Levlofit measurement of whole weeks from the app\'s own meal planner; the least is the ICMR-NIN 2020 allowance (0.83 g per kg)' },
  r_protein_meal: { id: 'r_protein_meal', appliesWhen: 'every plan', action: 'protein per meal, about 0.25 g per kg, within 20 to 40 g, every 3 to 4 hours', value: [20, 40] as [number, number], evidence: ['research'], source: 'ISSN Position Stand: Protein and Exercise (Jäger et al., 2017)' },
  r_cut_floor: { id: 'r_cut_floor', appliesWhen: 'a cut', action: 'minimum kcal a day (women, men), and never below estimated BMR', value: [1200, 1500] as [number, number], evidence: ['guideline'], source: DATA_SRC.kcalFloor },
  r_cut_deficit_max: { id: 'r_cut_deficit_max', appliesWhen: 'a cut below a BMI of 30', action: 'at most this many kcal a day under maintenance', value: 500, evidence: ['research'], source: DATA_SRC.murphy2022 },
  r_cut_rate: { id: 'r_cut_rate', appliesWhen: 'a cut', action: 'target weekly loss, % of body weight (slower when already lean)', value: [0.5, 1] as [number, number], evidence: ['research'], source: DATA_SRC.helms2014 },
  r_bulk_rate: { id: 'r_bulk_rate', appliesWhen: 'a bulk', action: 'target weekly gain, % of body weight (the low end at Level 3 and above)', value: [0.25, 0.5] as [number, number], evidence: ['research', 'coaching'], source: DATA_SRC.iraki2019 },
  r_gain_surplus: { id: 'r_gain_surplus', appliesWhen: 'weight gain', action: 'extra kcal a day above maintenance, by pace (easy, balanced, hard)', value: [300, 400, 500] as [number, number, number], evidence: ['guideline'], source: DATA_SRC.nhsGain },
  r_gain_rate: { id: 'r_gain_rate', appliesWhen: 'weight gain', action: 'expected gain, kg a week: what 300 to 500 extra kcal a day come to at about 7,700 kcal a kg', value: [0.25, 0.5] as [number, number], evidence: ['research', 'coaching'], source: `${DATA_SRC.nhsGain}; ${DATA_SRC.iraki2019}` },
  r_concurrent: { id: 'r_concurrent', appliesWhen: 'strength and endurance both active', action: 'hours between hard cardio and heavy leg work, at least, or different days. Worth it for people who already lift heavy; for a beginner one session with both is fine', value: 3, evidence: ['research'], source: DATA_SRC.concurrentGap },
  r_heat: { id: 'r_heat', appliesWhen: 'training at midday', action: 'move hard sessions to the cooler hours; keep sweat loss under this % of body weight', value: 2, evidence: ['guideline', 'research'], source: DATA_SRC.racinais2015 },
  r_deload: { id: 'r_deload', appliesWhen: 'Level 2 and above in a strength, physique or hybrid goal', action: 'no lighter week by the calendar: trials found no gain from a planned one. It is offered after this many weeks in a row, and only with signs of tiredness (hard sessions, poor sleep, soreness)', value: 6, evidence: ['research', 'coaching'], source: DATA_SRC.deload },
  r_maintain: { id: 'r_maintain', appliesWhen: 'a busy period', action: 'strength sessions a week that keep strength (adults under 60, 60 and over); keep the weights, cut sets to about a third', value: [1, 2] as [number, number], evidence: ['research'], source: `${DATA_SRC.spiering2021}; ${DATA_SRC.bickel2011}` },
  r_no_beef_pork: { id: 'r_no_beef_pork', appliesWhen: 'every diet', action: 'never offered', value: ['beef', 'pork'] as string[], evidence: ['coaching'], source: 'Levlofit product rule (owner)' },
} as const;

export interface Dose {
  setsPerExercise: string;
  reps: string;
  repsInReserve: string; // how many more good reps you could have done at the end of a set
  restSeconds: string;
  note: string | null;
  evidence: EvidenceKind[];
  source: string;
}

const DOSE_SRC = `ACSM Position Stand: Resistance Training Prescription (2026); ${DATA_SRC.refalo2023}; ${DATA_SRC.pelland2025}; ${DATA_SRC.encyclopedia} (numbers per row are Levlofit defaults)`;
// Encyclopedia 17, section 6.2. Rows are tried in order; the first whose goals (or kind) and level match is used.
interface DoseRow { goals?: string[]; kind?: SessionKind; minLevel: number; maxLevel: number; dose: Omit<Dose, 'evidence' | 'source'> & { evidence?: EvidenceKind[]; source?: string } }
const PHYSIQUE = ['bodybuilding', 'aesthetic'];
const DOSE_TABLE: DoseRow[] = [
  { goals: ['calisthenics'], minLevel: 0, maxLevel: 1, dose: { setsPerExercise: '2', reps: '8 to 12', repsInReserve: '2 to 3', restSeconds: '90 to 120', note: 'Move to the next variation when you reach the top of the rep range with control.' } },
  { goals: ['calisthenics'], minLevel: 2, maxLevel: 5, dose: { setsPerExercise: '3', reps: '3 to 8 on a hard variation', repsInReserve: '1 to 2', restSeconds: '120 to 180', note: null } },
  { goals: ['kettlebell'], minLevel: 2, maxLevel: 5, dose: { setsPerExercise: '3', reps: '8 to 12; swings 10 to 15', repsInReserve: '1 to 3', restSeconds: '90 to 120', note: 'Move to a heavier bell when every set reaches the top of the rep range.' } },
  { goals: ['powerlifting'], minLevel: 2, maxLevel: 5, dose: { setsPerExercise: '3', reps: '3 to 6 on the squat, bench press and deadlift, 5 to 8 on their variations, 8 to 12 on the rest', repsInReserve: '1 to 3', restSeconds: '120 to 180 on main lifts', note: 'Main lifts at about 80% of your best single or more.' } },
  { goals: PHYSIQUE, minLevel: 2, maxLevel: 2, dose: { setsPerExercise: '3, plus 2 extra exercises (1 without equipment)', reps: '8 to 12', repsInReserve: '1 to 3', restSeconds: '120 on big lifts, 90 on others', note: null } },
  { goals: PHYSIQUE, minLevel: 3, maxLevel: 5, dose: { setsPerExercise: '3, plus up to 3 extra exercises (1 without equipment)', reps: '8 to 12', repsInReserve: '1 to 3', restSeconds: '120 on big lifts, 90 on others', note: 'More weekly sets come from a fifth day and one more small exercise.' } },
  { kind: 'strength', minLevel: 0, maxLevel: 1, dose: { setsPerExercise: '2', reps: '8 to 12', repsInReserve: '2 to 3', restSeconds: '90 to 120', note: 'Add load once every set reaches the top of the rep range (double progression).' } },
  { kind: 'strength', minLevel: 2, maxLevel: 2, dose: { setsPerExercise: '3', reps: '8 to 12', repsInReserve: '1 to 3', restSeconds: '120 on compound lifts, 90 on others', note: null } },
  { kind: 'strength', minLevel: 3, maxLevel: 5, dose: { setsPerExercise: '3', reps: '3 to 6 on main lifts, 8 to 12 on the rest', repsInReserve: '1 to 3', restSeconds: '120 to 180 on main lifts', note: 'Main lifts at about 80% of your best single or more.' } },
  { kind: 'hybrid', minLevel: 0, maxLevel: 1, dose: { setsPerExercise: '2', reps: '8 to 12', repsInReserve: '2 to 3', restSeconds: '90 to 120', note: 'Plus easy aerobic work you can talk through.' } },
  { kind: 'hybrid', minLevel: 2, maxLevel: 5, dose: { setsPerExercise: '3', reps: '8 to 12', repsInReserve: '1 to 3', restSeconds: '120 on compound lifts', note: 'Most of the running easy; one run a week has fast parts.', evidence: ['coaching'], source: `${DATA_SRC.rosenblat2025}; ${DATA_SRC.encyclopedia}` } },
  { kind: 'endurance', minLevel: 0, maxLevel: 1, dose: { setsPerExercise: 'run-walk intervals', reps: '20 to 30 minutes', repsInReserve: 'easy: you can talk in full sentences', restSeconds: 'walk breaks as needed', note: 'Every session easy for now.', evidence: ['coaching'], source: DATA_SRC.encyclopedia } },
  { kind: 'endurance', minLevel: 2, maxLevel: 5, dose: { setsPerExercise: 'one quality session a week, the rest easy', reps: 'easy sessions by time', repsInReserve: 'most runs easy, one a week with fast parts', restSeconds: 'easy running between the fast parts', note: null, evidence: ['coaching'], source: `${DATA_SRC.rosenblat2025}; ${DATA_SRC.encyclopedia}` } },
  { kind: 'mobility', minLevel: 0, maxLevel: 5, dose: { setsPerExercise: '2 to 3 holds', reps: '30 to 60 seconds', repsInReserve: 'comfortable, never into pain', restSeconds: 'none needed', note: 'As its own session or as add-on blocks.', evidence: ['coaching'], source: DATA_SRC.encyclopedia } },
];

/** The training dose for a goal at a level, or null where the data has none (skill sports). */
export function doseFor(goal: string, kind: SessionKind, level: number): Dose | null {
  const row = DOSE_TABLE.find((r) => (r.goals ? r.goals.includes(goal) : r.kind === kind) && level >= r.minLevel && level <= r.maxLevel);
  if (!row) return null;
  return { evidence: ['research', 'guideline', 'coaching'], source: DOSE_SRC, ...row.dose } as Dose;
}

export interface LevelTest {
  id: string;
  name: string;
  how: string;
  levels: { level: number; target: string }[]; // the result that places you at each level, 1 to 4
  evidence: EvidenceKind[];
  source: string;
}

// Encyclopedia 17, section 3. Thresholds are Levlofit coaching estimates, to be adjusted with real user data.
interface TestRow { id: string; name: string; how: string; forGoals?: string[]; forKinds?: SessionKind[]; heavy?: boolean; men: string[]; women?: string[] }
const TEST_TABLE: TestRow[] = [
  { id: 'pushup_max', name: 'Push-ups', how: 'Strict push-ups in one set, chest to a fist-high mark, body straight.', forGoals: ['strength', 'general', 'calisthenics', 'bodybuilding', 'aesthetic', 'kettlebell'], men: ['5 incline or knee push-ups', '10', '25', '40'], women: ['3 knee push-ups', '5', '15', '25'] },
  { id: 'pullup_max', name: 'Pull-ups', how: 'Strict pull-ups from a dead hang, chin over the bar.', forGoals: ['calisthenics', 'strength'], men: ['5 inverted rows', '1 to 3', '8', '15'] },
  { id: 'squat_bw_ctrl', name: 'Controlled squats', how: 'Squats taking 3 seconds down, to your full depth.', forKinds: ['strength'], men: ['10 bodyweight squats', '20 bodyweight squats', 'goblet squat with a quarter of your body weight, 10 times', 'back squat with your body weight, 5 times'] },
  { id: 'squat_5rm_ratio', name: 'Squat, best 5 reps', how: 'Heaviest back squat you can do 5 times, divided by your body weight.', forGoals: ['strength', 'powerlifting'], heavy: true, men: ['-', '0.75', '1.0', '1.5'] },
  { id: 'bench_5rm_ratio', name: 'Bench press, best 5 reps', how: 'Heaviest bench press you can do 5 times, divided by your body weight.', forGoals: ['strength', 'powerlifting'], heavy: true, men: ['-', '0.5', '0.75', '1.0'] },
  { id: 'deadlift_5rm_ratio', name: 'Deadlift, best 5 reps', how: 'Heaviest deadlift you can do 5 times, divided by your body weight.', forGoals: ['strength', 'powerlifting'], heavy: true, men: ['-', '1.0', '1.25', '1.75'] },
  { id: 'run_5k', name: '5 km', how: 'Time for 5 km, run or run-walk.', forGoals: ['running', 'hyrox', 'general'], men: ['finished, walk breaks allowed', 'under 40 min', 'under 30 min', 'under 25 min'] },
  { id: 'sit_to_stand_30s', name: 'Chair stands', how: 'Full stands from a chair, arms crossed, in 30 seconds.', men: ['8', '12', '15', '18'] },
  { id: 'plank_hold', name: 'Front plank', how: 'Hold with a straight line from head to heels; stop when the hips sag.', men: ['20 s', '45 s', '90 s', '-'] },
];
// Women: upper-body ratio targets at about 0.75 of the men's column, lower body at about 0.85 (coaching rule; relative
// gains are similar between sexes, absolute starting strength is not).
const WOMEN_RATIO: Record<string, number> = { squat_5rm_ratio: 0.85, bench_5rm_ratio: 0.75, deadlift_5rm_ratio: 0.85 };
const OLDER_ADULT_AGE = 65; // WHO's older-adult band; no heavy maximal tests unsupervised (coaching rule)
const CHAIR_STAND_AGE = 60;
const MAX_TESTS = 5;

function testTargets(t: TestRow, sex: Sex): string[] {
  if (sex === 'female' && t.women) return t.women;
  const f = sex === 'female' ? WOMEN_RATIO[t.id] : undefined;
  if (!f) return t.men;
  return t.men.map((v) => (v === '-' ? v : (Math.round((Number(v) * f) / 0.05 + 1e-9) * 0.05).toFixed(2).replace(/0$/, '')));
}

const OLDER_BEGINNER_SKIP = new Set(['run_5k', 'squat_bw_ctrl', 'pullup_max']);
// Tests that load an injured area are left out (live test 2026-12-22: "left knee ACL tear, squats and stairs hurt"
// still got the full-depth squat test). Keyword match on the person's own words; anything unclear keeps the test out.
const INJURY_TESTS: { match: RegExp; tests: string[] }[] = [
  { match: /\b(knee|knees|acl|mcl|pcl|menisc\w*|patell\w*|hip|hips|ankle|ankles|foot|feet|achilles|shin|shins|calf|calves|hamstring\w*|quad\w*|groin|stairs?)\b/i,
    tests: ['squat_bw_ctrl', 'sit_to_stand_30s', 'run_5k', 'squat_5rm_ratio', 'deadlift_5rm_ratio'] },
  { match: /\b(back|spine|spinal|disc|discs|sciatica|lumbar|slipped)\b/i, tests: ['squat_bw_ctrl', 'run_5k', 'squat_5rm_ratio', 'deadlift_5rm_ratio', 'pullup_max'] },
  { match: /\b(shoulder|shoulders|rotator|elbow|elbows|wrist|wrists|hand|hands|chest|pec|pecs|neck)\b/i,
    tests: ['pushup_max', 'pullup_max', 'plank_hold', 'bench_5rm_ratio'] },
];

/** The test ids an injury note rules out. */
export function injuredTests(injuries: string | undefined | null): Set<string> {
  const out = new Set<string>();
  if (!injuries) return out;
  for (const r of INJURY_TESTS) if (r.match.test(injuries)) r.tests.forEach((t) => out.add(t));
  return out;
}

/** High blood pressure told under food settings only: the health check at sign-up would hold the plan, this keeps the heavy lifts back. */
const pressureOpen = (input: PlanInput) => (input.conditions?.includes('hypertension') ?? false) && !input.doctorCleared?.includes('heart_condition');

/** The level tests for the goals that train now, or none while a doctor's clearance or pregnancy rules out maximal efforts. */
export function levelTestsFor(input: PlanInput, activeGoals: { goal: string; kind: SessionKind }[], hold: boolean): LevelTest[] {
  const pregnant = (input.healthFlags ?? []).includes('pregnancy') || (input.conditions?.includes('pregnancy') ?? false);
  if (hold || pregnant) return [];
  const older = input.ageYears >= OLDER_ADULT_AGE;
  // An older beginner gets the gentle tests only (chair stands, push-ups to a bench, plank), never a timed 5 km, deep
  // squats or pull-ups on day one (live test 2026-12-22: a 78-year-old beginner was given a timed 5 km).
  const olderBeginner = older && input.goals.length > 0 && levelOf(input.goals[0]) <= FOUNDATION_MAX_LEVEL;
  const hurt = injuredTests(input.injuries);
  // 3.8.1 (14-day audit): a test needs the kit it uses and a coach-safe starting point. A home or no-equipment
  // beginner was given "heaviest bench press for 5 reps" and pull-ups from a bar they did not have. Barbell 5-rep tests
  // now need a gym (or a barbell they listed) and a goal already at Level 2, where those tests start to place anyone;
  // pull-ups need a bar. Unknown equipment keeps the old behaviour.
  const items = (input.equipmentItems ?? []).join(' ').toLowerCase();
  const kit = input.equipment;
  const hasBarbell = kit === undefined || kit === 'gym' || /barbell/.test(items);
  const hasBar = kit === undefined || kit === 'gym' || kit === 'home' || /pull-?up bar/.test(items);
  const picked = TEST_TABLE.filter((t) => {
    if (hurt.has(t.id)) return false;
    if (olderBeginner && OLDER_BEGINNER_SKIP.has(t.id)) return false;
    if (t.heavy && (older || pressureOpen(input))) return false;
    if (t.heavy && (!hasBarbell || !input.goals.some((g) => t.forGoals?.includes(g.goal) && levelOf(g) >= 2))) return false;
    if (t.id === 'pullup_max' && !hasBar) return false;
    // Nobody who has never run is timed over 5 km on day one: the running plan starts them at one minute at a time.
    if (t.id === 'run_5k' && !input.goals.some((g) => t.forGoals?.includes(g.goal) && levelOf(g) >= 1 && activeGoals.some((a) => a.goal === g.goal))) return false;
    if (t.id === 'sit_to_stand_30s') return input.ageYears >= CHAIR_STAND_AGE;
    if (t.id === 'plank_hold') return true;
    return activeGoals.some((g) => t.forGoals?.includes(g.goal) || t.forKinds?.includes(g.kind));
  });
  // A plank or chair stands place nobody as a runner (levelsFromTests): without the 5 km there is no test to promise them.
  if (!picked.some((t) => t.id === 'run_5k') && activeGoals.every((g) => g.goal === 'running' || g.goal === 'hyrox')) return [];
  return picked.slice(0, MAX_TESTS).map((t) => ({
    id: t.id,
    name: t.name,
    how: t.how,
    levels: testTargets(t, input.sex).map((target, i) => ({ level: i + 1, target })).filter((l) => l.target !== '-'),
    evidence: ['coaching'],
    source: `${DATA_SRC.encyclopedia}, level tests (coaching estimates)`,
  }));
}

export interface Timeline {
  weightChange: { direction: 'loss' | 'gain'; percentPerWeek: [number, number]; kgPerWeek: [number, number]; why: string; evidence: EvidenceKind[]; source: string } | null;
  expectations: { id: string; text: string; evidence: EvidenceKind[]; source: string }[];
}

/** What the plan can honestly promise, with the evidence behind each range (Encyclopedia 17, section 7). */
export function timelineFor(input: PlanInput, weightGoal: WeightGoal, primaryLevel: number, kinds: Set<SessionKind>, goals: Set<string>): Timeline {
  const kg = (pct: number) => Math.round((input.weightKg * pct) / 100 * 100) / 100;
  let weightChange: Timeline['weightChange'] = null;
  if (weightGoal === 'cut') {
    const [lo, hi] = RULES.r_cut_rate.value;
    weightChange = {
      direction: 'loss', percentPerWeek: [lo, hi], kgPerWeek: [kg(lo), kg(hi)],
      why: `Losing ${lo}% to ${hi}% of your body weight a week gives you the best chance to keep your muscle${input.bodyType === 'lean' ? '; you are already lean, so aim for the lower end' : ''}. Judge it on your seven-day weight average, not one weigh-in.`,
      evidence: RULES.r_cut_rate.evidence.slice(), source: RULES.r_cut_rate.source,
    };
  } else if (weightGoal === 'bulk') {
    const [lo, hi] = RULES.r_bulk_rate.value;
    const top = primaryLevel >= 3 ? lo : hi;
    weightChange = {
      direction: 'gain', percentPerWeek: [lo, top], kgPerWeek: [kg(lo), kg(top)],
      why: `Gaining ${lo === top ? `about ${lo}%` : `${lo}% to ${top}%`} of your body weight a week adds muscle without much extra fat${primaryLevel >= 3 ? '; at your level, eating far more mostly adds fat' : ''}.`,
      evidence: RULES.r_bulk_rate.evidence.slice(), source: RULES.r_bulk_rate.source,
    };
  }
  if (weightGoal === 'gain') {
    const [lo, hi] = RULES.r_gain_rate.value;
    const pct = (k: number) => Math.round((k / input.weightKg) * 1000) / 10;
    weightChange = {
      direction: 'gain', percentPerWeek: [pct(lo), pct(hi)], kgPerWeek: [lo, hi],
      why: `That is about what ${RULES.r_gain_surplus.value[0]} to ${RULES.r_gain_surplus.value[2]} extra kcal a day bring. Lifting turns part of it into muscle. The first week can jump more from food and water, so judge it on your weekly average.`,
      evidence: RULES.r_gain_rate.evidence.slice(), source: RULES.r_gain_rate.source,
    };
  }
  const expectations: Timeline['expectations'] = [];
  if (kinds.has('endurance') || kinds.has('hybrid')) {
    expectations.push({ id: 'vo2max', text: 'Aerobic fitness rises quickly in the first 6 to 12 weeks for people who were not training, with or without hard intervals.', evidence: ['research'], source: DATA_SRC.milanovic2015 });
  }
  if (input.sex === 'male' && input.ageYears <= 40 && ['strength', 'bodybuilding', 'aesthetic', 'calisthenics', 'powerlifting', 'general'].some((g) => goals.has(g))) {
    expectations.push({ id: 'lean_mass', text: 'In studies of men aged 18 to 40, training programmes of weeks to months added about 1 to 2 kg of lean mass on average; individual results vary widely.', evidence: ['research'], source: DATA_SRC.benito2020 });
  }
  expectations.push({ id: 'strength_kept', text: 'Trained strength holds for about 4 weeks without training, so a missed week or two costs little.', evidence: ['research'], source: DATA_SRC.mujika2000 });
  expectations.push({ id: 'habit', text: 'Training often takes two to five months to feel automatic, and people differ a lot.', evidence: ['research'], source: DATA_SRC.singh2024 });
  return { weightChange, expectations };
}

// Curriculum ch.2 + ch.31: self-reported experience only sets the entry level.
// Levels 4 and 5 must be earned by passing tests, never self-assigned.
const ENTRY_LEVEL: Record<Experience, number> = { none: 0, beginner: 1, intermediate: 2, advanced: 3 };

// Curriculum ch.28: keep at least one real rest day; ch.29 caps total load.
const MAX_TRAINING_DAYS = 6;
// Curriculum ch.8: 2 full sessions a week is the minimum that still progresses a skill.
const PRIMARY_MIN_SESSIONS = 2;
// WHO 2020 guidelines: muscle-strengthening activity on 2 or more days a week.
const MIN_STRENGTH_DAYS = RULES.r_strength_min.value;
// WHO 2020 guidelines: 150-300 min of moderate aerobic activity a week.
const WHO_MODERATE_MINUTES: [number, number] = RULES.r_cardio_min.value;
// Curriculum p.2 and ch.29: 1 primary + 1-2 secondary goals.
const RECOMMENDED_MAX_GOALS = 3;

// ISSN protein position stand (Jäger 2017): 1.4-2.0 g/kg/day; the top of the range is most useful
// in an energy deficit and when trying to gain muscle while losing fat (recomposition).
// 3.9 (2026-12-22): 1.6 g/kg for everyone by default (Morton 2018: the gain in muscle from protein levels off at about
// 1.6, with the upper confidence limit at 2.2). The top of the range is kept for those it helps most: an experienced
// lifter (a strength goal at Level 2 or above) cutting or recomposing (3.14: no longer anyone on a hard cut; the studies
// behind it are of trained people). Before 3.9 every cut and
// recomposition got 2.0, so a BMI 35 beginner on 1,810 kcal was asked for 154 g a day, a third of her energy.
const PROTEIN_RANGE: [number, number] = RULES.r_protein.value;
const EXPERIENCED_LIFTER_LEVEL = 2;
const KIDNEY_PROTEIN_PER_KG = 0.8;

export function proteinPerKgFor(weightGoal: WeightGoal, goals: GoalInput[]): number {
  const lifter = goals.some((g) => g.kind === 'strength' && levelOf(g) >= EXPERIENCED_LIFTER_LEVEL);
  return lifter && (weightGoal === 'cut' || weightGoal === 'recomp') ? PROTEIN_RANGE[1] : PROTEIN_RANGE[0];
}

/** The most protein, in g a day, that food (and a daily scoop, when they chose protein powder) brings inside [kcal], for a week that still varies. */
function proteinReachG(input: PlanInput, kcal: number, excluded: Set<string>, kg: number, wantedPerKg: number): number {
  const { value, scoop, varied } = RULES.r_protein_food_reach;
  const by = input.budget === 'low' ? value.low : input.diet === 'non_vegetarian' ? value.meat : value.usual;
  const soya = excluded.has('soy') || !!input.dislikes?.some((x) => /soy/i.test(x)), wheat = excluded.has('wheat');
  const [small, middle, usual] = by[soya && wheat ? 'neither' : soya ? 'noSoya' : wheat ? 'noWheat' : 'all'];
  const powder = input.supplements?.includes('protein_powder') && !input.healthFlags?.includes('pregnancy') && !input.conditions?.includes('pregnancy') ? scoop : { kcal: 0, g: 0 };
  const food = kcal - powder.kcal;
  const top = (food * (food < 1350 ? small : food < 1600 ? middle : usual)) / 4;
  // 3.17: at 24 to 27% of the energy a day without meat and milk needs both soya and tofu, seven days a week (measured 2026-12-30). A trained lifter losing fat keeps the most food can bring.
  const share = by === value.meat || !excluded.has('dairy') || wantedPerKg > PROTEIN_RANGE[0] ? top : Math.min(top, Math.max((food * (by === value.low ? varied.low : varied.usual)) / 4, varied.perKg * kg - powder.g));
  if (!input.noStove) return share + powder.g;
  // Without a stove the portions run out before the calories do, so the limit is in grams.
  const milk = excluded.has('dairy'), g = RULES.r_protein_food_reach.noStoveG;
  const most = soya && milk ? g.neither : input.budget === 'low' ? (soya || milk ? g.noSoyaOrMilk : g.low) : soya ? g.noSoya : g.usual;
  return Math.min(share, most) + powder.g;
}

// 3.8 (owner request 2026-12-22: a BMI 44 person was given about 240 g). Weijs 2025 works out protein needs in obesity
// on body weight that does not exceed BMI 30, since full weight counts fat mass that needs little protein. The engine
// keeps ISSN's g per kg and only changes the weight it multiplies; below BMI 30 nothing changes.
const PROTEIN_REF_BMI = RULES.r_protein_ref_bmi.value;
/** The weight protein is counted on: full weight below BMI 30, the weight at BMI 30 for this height from 30 up. */
export function proteinWeightKg(weightKg: number, heightCm: number): number {
  const ref = Math.round(PROTEIN_REF_BMI * (heightCm / 100) ** 2 * 10) / 10;
  return Math.min(weightKg, ref);
}

// Levlofit settings: about 15% below estimated needs for fat loss and 10% above for lean gain. Aragon 2017 (ISSN
// diets and body composition) supports a sustained deficit for fat loss, larger when body fat is higher, and a
// surplus for lean gain, but gives no percentages; Helms 2014 suggests losing about 0.5-1% of body weight a week.
// A gain (3.12) adds kcal instead of a percentage: see GAIN_KCAL.
// Pace (3.1.0, owner request 2026-10-27) moves only a cut or a bulk; balanced is the 3.0 factor. A 10-20% deficit
// and a 5-15% surplus stay inside the rates the diet sources support (SRC.issnDiet).
const PACE_FACTOR: Record<'cut' | 'bulk', Record<Pace, number>> = {
  cut: { easy: 0.9, balanced: 0.85, hard: 0.8 },
  bulk: { easy: 1.05, balanced: 1.1, hard: 1.15 },
};
// NHS, Healthy ways to gain weight: about 300 to 500 extra kcal a day for adults. A percentage gives the smallest people,
// who need it most, the least.
const GAIN_KCAL: Record<Pace, number> = { easy: RULES.r_gain_surplus.value[0], balanced: RULES.r_gain_surplus.value[1], hard: RULES.r_gain_surplus.value[2] };
// The low end of the daily intakes in obesity guidelines (r_cut_floor): a cut never goes below 1,200 kcal (women) or 1,500 kcal (men) a day, nor above maintenance.
export const CUT_FLOOR_KCAL = { female: RULES.r_cut_floor.value[0], male: RULES.r_cut_floor.value[1] } as const;

// Standard activity multipliers used with Mifflin-St Jeor. The higher of the training-based and
// the lifestyle-based factor is used, so an active job is not ignored and nothing is counted twice.
const ACTIVITY_FACTOR: Record<Activity, number> = { sedentary: 1.2, light: 1.375, active: 1.55, very_active: 1.725 };

// Soya chunks: 50 g dry a day is a Levlofit variety cap, not a safety limit. Reed et al. 2021 (Reprod Toxicol
// 100:60-67) found no effect of soy or isoflavones on male reproductive hormones; it covers men only and sets no
// intake limit, so it is not the source of this cap.
const MAX_SOYA_CHUNKS_DRY_G = 50;

// Words people type in "anything else to avoid" that name a whole food group (owner report 2026-10-29: "milk" typed
// there still let paneer and whey through). Each becomes the group's tag, so everything made from it is left out, not
// only foods whose name contains the word. Allergy or dislike is treated the same: the food is never offered.
const OTHER_WORD_TAGS: Record<string, string[]> = {
  milk: ['dairy'], dairy: ['dairy'], lactose: ['dairy'], whey: ['dairy'], paneer: ['dairy'], curd: ['dairy'], dahi: ['dairy'],
  cheese: ['dairy'], ghee: ['dairy'], casein: ['dairy'],
  egg: ['egg'], eggs: ['egg'],
  peanut: ['peanut'], peanuts: ['peanut'], groundnut: ['peanut'], groundnuts: ['peanut'],
  // "Allergic to nuts" is said of peanuts too, so both stay out (a menu gave them 40 g of peanuts, new test set 2026-12-30).
  nut: ['tree_nut', 'peanut'], nuts: ['tree_nut', 'peanut'], 'tree nut': ['tree_nut'], 'tree nuts': ['tree_nut'],
  soy: ['soy'], soya: ['soy'], tofu: ['soy'],
  gluten: ['wheat', 'barley', 'rye', 'oats'], coeliac: ['wheat', 'barley', 'rye', 'oats'], celiac: ['wheat', 'barley', 'rye', 'oats'], wheat: ['wheat'], oats: ['oats'], oat: ['oats'],
  fish: ['fish'], prawn: ['shellfish'], prawns: ['shellfish'], shrimp: ['shellfish'], shellfish: ['shellfish'], crab: ['shellfish'],
  chicken: ['poultry'], mutton: ['meat'], meat: ['meat'],
  // Indian names in English letters; "atta" is not here, because jowar atta holds no wheat.
  ...Object.fromEntries(['mungfali', 'mungphali', 'moongfali', 'moongphali', 'singdana', 'shengdana'].map((w) => [w, ['peanut']])),
  badam: ['tree_nut'], kaju: ['tree_nut'], akhrot: ['tree_nut'], pista: ['tree_nut'], doodh: ['dairy'], anda: ['egg'], ande: ['egg'],
  gehun: ['wheat'], gehu: ['wheat'], maida: ['wheat'], machli: ['fish'], machhli: ['fish'], jhinga: ['shellfish'],
};

/** Letters of another script, which no check can read. Greek stays for units and vitamin names. */
export const otherScript = (text: string) => /[^\p{Script=Latin}\p{Script=Greek}\p{Script=Common}\p{Script=Inherited}\P{L}]/u.test(text);

/** Food-group tags named by the person's own exclusion words ("milk", "no dairy please" -> dairy). */
export function tagsFromWords(words: string[]): string[] {
  const out = new Set<string>();
  for (const w of words) {
    // Plant milks are not dairy: "coconut milk" must not exclude every dairy food.
    const text = ` ${w.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\b(coconut|soy|soya|almond|oat|rice|cashew|peanut) milk\b/g, ' ')} `;
    for (const [word, tags] of Object.entries(OTHER_WORD_TAGS)) if ((/^nuts?$/.test(word) ? text.replace(/ tree nuts? /g, ' ') : text).includes(` ${word} `)) tags.forEach((t) => out.add(t));
  }
  return [...out];
}

// Product rule for an India-first app: never offered, for any diet.
const ALWAYS_EXCLUDED: readonly string[] = RULES.r_no_beef_pork.value;

const DIET_EXCLUDES: Record<Diet, string[]> = {
  vegetarian: ['meat', 'poultry', 'fish', 'shellfish', 'egg'],
  eggitarian: ['meat', 'poultry', 'fish', 'shellfish'],
  vegan: ['meat', 'poultry', 'fish', 'shellfish', 'egg', 'dairy', 'honey'],
  non_vegetarian: [],
};

const RESTRICTION_EXCLUDES: Record<Restriction, string[]> = {
  lactose: ['dairy'],
  // Oats too (2026-11-03): most oats sold in India are not certified free of wheat; flagged for professional review.
  gluten: ['wheat', 'barley', 'rye', 'oats'],
  peanut: ['peanut'],
  tree_nut: ['tree_nut'],
  soy: ['soy'],
  egg: ['egg'],
  fish: ['fish'],
  shellfish: ['shellfish'],
};

const SRC = {
  curriculum: 'Self-Coaching Athlete Master Curriculum (2026)',
  acsmScreen: 'ACSM pre-participation health screening (Riebe et al., Med Sci Sports Exerc 2015)',
  who: 'WHO Guidelines on Physical Activity and Sedentary Behaviour (2020)',
  kdigoProtein: 'KDIGO 2024 Clinical Practice Guideline for Chronic Kidney Disease (0.8 g/kg a day for adults with CKD G3 to G5; avoid more than 1.3 g/kg a day)',
  issnProtein: 'ISSN Position Stand: Protein and Exercise (Jäger et al., 2017)',
  issnDiet: 'ISSN Position Stand: Diets and Body Composition (Aragon et al., 2017)',
  issnCreatine: 'ISSN Position Stand: Creatine supplementation (Kreider et al., 2017)',
  recomp: 'Body recomposition review (Barakat et al., Strength Cond J 2020)',
  bmiWho: 'WHO adult BMI classification (WHO Technical Report Series 894, 2000)',
  sleep: 'Recommended sleep for adults, 7 h or more (Watson et al., AASM/SRS consensus 2015)',
  mifflin: 'Mifflin-St Jeor equation (Mifflin et al., 1990)',
  acsmGarber: 'ACSM Position Stand: Quantity and quality of exercise (Garber et al., Med Sci Sports Exerc 2011), PMID 21694556',
  pregnancy: '2019 Canadian guideline for physical activity throughout pregnancy (Mottola et al., Br J Sports Med 2018;52(21):1339-1346)',
  ahaLifting: 'Resistance Exercise Training in Individuals With and Without Cardiovascular Disease: 2023 Update (Paluch et al., Circulation 2024;149(3):e217-e231), doi:10.1161/CIR.0000000000001189',
  nhsGain: DATA_SRC.nhsGain,
  must: 'BAPEN Malnutrition Universal Screening Tool (MUST): unplanned weight loss in the past 3 to 6 months',
  acsmRt: 'ACSM Position Stand: Resistance Training Prescription (2026), PMID 41843416',
  proteinObesity: RULES.r_protein_ref_bmi.source,
};

/** Age from the year of birth alone (no full date of birth is stored, by design): the youngest age the person can be
 * today, so the 18+ gate never admits someone whose birthday has not come yet. Over-80 sides by one year at most. */
export function ageFromBirthYear(birthYear: number, today: Date = new Date()): number {
  return today.getUTCFullYear() - birthYear - 1;
}

export function validateInput(raw: unknown): PlanInput {
  const x = raw as Record<string, unknown>;
  if (!x || typeof x !== 'object') throw new Error('Body must be a JSON object');
  const num = (k: string, min: number, max: number) => {
    const v = x[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Error(`${k} must be a number between ${min} and ${max}`);
    return v;
  };
  const optNum = (k: string, min: number, max: number) => (x[k] == null ? undefined : num(k, min, max));
  const oneOf = <T extends string>(k: string, allowed: readonly T[]) => {
    const v = x[k];
    if (typeof v !== 'string' || !allowed.includes(v as T)) throw new Error(`${k} must be one of ${allowed.join(', ')}`);
    return v as T;
  };
  const optOneOf = <T extends string>(k: string, allowed: readonly T[]) => (x[k] == null ? undefined : oneOf(k, allowed));
  const listOf = <T extends string>(k: string, allowed: readonly T[]) => {
    const v = x[k] ?? [];
    if (!Array.isArray(v) || v.some((i) => !allowed.includes(i as T))) throw new Error(`${k} must only contain ${allowed.join(', ')}`);
    return [...new Set(v as T[])];
  };
  const textList = (k: string, maxItems: number, maxLen: number) => {
    const v = x[k] ?? [];
    if (!Array.isArray(v) || v.length > maxItems || v.some((o) => typeof o !== 'string' || o.trim().length < 2 || o.trim().length > maxLen)) {
      throw new Error(`${k} must be up to ${maxItems} items of 2 to ${maxLen} characters`);
    }
    return [...new Set((v as string[]).map((o) => o.trim().toLowerCase()))];
  };

  const weekdays = (v: unknown) => {
    if (!Array.isArray(v) || v.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) throw new Error('trainingDays must be weekdays 1 to 7');
    return [...new Set(v as number[])].sort((a, b) => a - b);
  };

  const goals = x.goals;
  if (!Array.isArray(goals) || goals.length < 1 || goals.length > MAX_GOALS) throw new Error(`goals must list 1 to ${MAX_GOALS} goals`);
  const seen = new Set<string>();
  const parsedGoals = goals.map((g): GoalInput => {
    const { goal, name, kind, coachLedFromLevel, experience, currentLevel } = (g ?? {}) as Record<string, unknown>;
    if (typeof goal !== 'string' || !/^[a-z_]{2,40}$/.test(goal)) throw new Error(`Unknown goal: ${String(goal)}`);
    if (typeof name !== 'string' || !name || name.length > 60) throw new Error(`Goal ${goal} needs a name`);
    if (!SESSION_KINDS.includes(kind as SessionKind)) throw new Error(`Goal ${goal} has an unknown kind`);
    const coach = coachLedFromLevel ?? null;
    if (coach !== null && !(typeof coach === 'number' && coach >= 1 && coach <= 5)) throw new Error(`Goal ${goal} has a bad coach level`);
    if (!EXPERIENCE.includes(experience as Experience)) throw new Error(`Unknown experience: ${String(experience)}`);
    if (currentLevel != null && !(Number.isInteger(currentLevel) && (currentLevel as number) >= 0 && (currentLevel as number) <= 5)) {
      throw new Error(`Goal ${goal} has a bad level`);
    }
    if (seen.has(goal)) throw new Error(`Duplicate goal: ${goal}`);
    seen.add(goal);
    return {
      goal,
      name,
      kind: kind as SessionKind,
      coachLedFromLevel: coach,
      experience: experience as Experience,
      ...(currentLevel == null ? {} : { currentLevel: currentLevel as number }),
    };
  });

  const injuries = x.injuries;
  if (injuries != null && (typeof injuries !== 'string' || injuries.length > 300)) throw new Error('injuries must be up to 300 characters');

  const input: PlanInput = {
    ageYears: num('ageYears', 18, 80), // adults only: the curriculum and ISSN guidance cover adults
    sex: oneOf('sex', SEXES),
    heightCm: num('heightCm', 120, 230),
    weightKg: num('weightKg', 30, 250),
    weightGoal: oneOf('weightGoal', WEIGHT_GOALS),
    goals: parsedGoals,
    diet: oneOf('diet', DIETS),
    restrictions: listOf('restrictions', RESTRICTIONS),
    otherRestrictions: textList('otherRestrictions', 10, 40),
  };
  // Optional 2.0 fields: only set when present, so older inputs round-trip unchanged.
  const optional: Partial<PlanInput> = {
    bodyType: optOneOf('bodyType', BODY_TYPES),
    daysPerWeek: optNum('daysPerWeek', 1, 7),
    sessionMinutes: optNum('sessionMinutes', 20, 90),
    dailyActivity: optOneOf('dailyActivity', ACTIVITY),
    sleepHours: optNum('sleepHours', 3, 12),
    healthFlags: x.healthFlags == null ? undefined : listOf('healthFlags', HEALTH_FLAGS),
    doctorCleared: x.doctorCleared == null || !(x.doctorCleared as unknown[]).length ? undefined : listOf('doctorCleared', DOCTOR_CLEARS),
    injuries: typeof injuries === 'string' && injuries.trim() ? injuries.trim() : undefined,
    equipment: optOneOf('equipment', EQUIPMENT),
    equipmentItems: x.equipmentItems == null ? undefined : textList('equipmentItems', 20, 40),
    supplements: x.supplements == null ? undefined : listOf('supplements', SUPPLEMENTS),
    budget: optOneOf('budget', BUDGETS),
    noStove: x.noStove === true ? true : undefined,
    pace: optOneOf('pace', PACES),
    conditions: x.conditions == null ? undefined : listOf('conditions', CONDITIONS),
    trainingDays: x.trainingDays == null ? undefined : weekdays(x.trainingDays),
    trainingTime: optOneOf('trainingTime', TRAINING_TIMES),
    dislikes: x.dislikes == null ? undefined : textList('dislikes', 20, 40),
    eatMore: x.eatMore == null ? undefined : textList('eatMore', 20, 80),
    proteinStep: optOneOf('proteinStep', ['low'] as const),
  };
  for (const [k, v] of Object.entries(optional)) if (v !== undefined) (input as unknown as Record<string, unknown>)[k] = v;
  return input;
}

export function bmiCategory(bmi: number): Plan['bmi']['category'] {
  // WHO adult bands (3.1.0, owner choice 2026-10-27; were the Asian Indian cut-offs), the same as the BMI calculator.
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25.0) return 'normal';
  if (bmi < 30.0) return 'overweight';
  return 'obese';
}

const bmiOf = (input: PlanInput) => Math.round((input.weightKg / (input.heightCm / 100) ** 2) * 10) / 10;

/** Analyse the answers before planning. Returns findings and the training phase the plan should use. */
export function reviewInput(input: PlanInput): { weightGoal: WeightGoal; findings: Finding[] } {
  const findings: Finding[] = [];
  const bmi = bmiOf(input);
  const category = bmiCategory(bmi);
  const primaryLevel = levelOf(input.goals[0]);
  let weightGoal = input.weightGoal;

  // Safety first: any symptom or condition on the screen means clearance before hard training.
  // Pregnancy picked in Build my plate counts the same as on the health screen (3.3).
  const flags = [...(input.healthFlags ?? []), ...(input.conditions?.includes('pregnancy') ? ['pregnancy' as const] : [])];
  const ill = flags.filter((f) => f !== 'pregnancy'), held = heldFlags(flags, input.doctorCleared);
  if (held.length) {
    const before = flags.some((f) => DOCTOR_FIRST.includes(f));
    // Known heart, metabolic or kidney disease (ticked as other_medical): the doctor comes first for someone who is not active yet.
    const disease = flags.some((f) => ['heart_condition', 'diabetes', 'other_medical'].includes(f));
    findings.push({
      id: 'medical_clearance',
      level: 'stop',
      title: before ? 'See a doctor before you train' : 'Check with a doctor before hard training',
      why: `You reported ${healthReason(flags)} on the health screen. ${before ? 'See a doctor before you start any training, light sessions too. Begin with the light sessions in your plan once they agree.'
        : disease ? 'If you have not been active on 3 days a week for the last 3 months, see a doctor before you start. If you have, keep to light activity until a doctor clears you for harder training.'
        : 'Start with light activity only until a doctor clears you for harder training.'}`,
      source: SRC.acsmScreen,
    });
    if (flags.includes('unplanned_loss')) {
      findings.push({
        id: 'unplanned_loss',
        level: 'stop',
        title: 'Losing weight without trying: see a doctor first',
        why: 'Weight that drops on its own can come from an illness, and a doctor should find the cause before a plan tries to change it. Until then eat your full meals and do not cut food. Your plan holds your weight and keeps training light; the way up starts once the doctor agrees.',
        source: `${SRC.must}; ${SRC.nhsGain}`,
      });
    }
    if (weightDirection(weightGoal)) weightGoal = 'maintain';
    findings.push({
      id: 'medical_hold',
      level: 'change',
      title: 'Your plan stays light until a doctor clears you',
      why: `Until then every goal trains at Level ${MEDICAL_MAX_LEVEL} or below with the lighter session dose${weightDirection(input.weightGoal) === 'loss' ? ', and energy stays at maintenance instead of a cut' : weightDirection(input.weightGoal) === 'gain' ? ', and energy stays at maintenance: the extra food to gain waits for the same check' : ''}.`,
      source: SRC.acsmScreen,
    });
  } else if (ill.length) {
    // 3.16: the doctor's yes to training is not a yes to eating less or more. Without that second yes the food stays at maintenance.
    const way = weightDirection(weightGoal), food = !!input.doctorCleared?.includes('weight_change') && !input.conditions?.includes('kidney');
    if (way && !food) weightGoal = 'maintain';
    findings.push({
      id: 'doctor_cleared',
      level: 'info',
      title: 'Normal training, as your doctor allowed',
      why: `You told us about ${healthReason(flags)}, and that your doctor allows normal training. ${!way ? '' : food ? `Your doctor also agreed to a slow ${way}, so the food changes at the gentle pace. ` : `Your food stays at what you use: ${way === 'loss' ? 'eating less' : 'eating more'} needs its own yes from your doctor. `}Ask whether your medicine needs a change now that you train more. With chest pain, dizziness or unusual breathlessness, stop and see the doctor again.`,
      source: SRC.acsmScreen,
    });
  }
  if (bmi < THIN_HOLD_BMI) {
    findings.push({
      id: 'very_underweight',
      level: 'stop',
      title: 'See a doctor before you train hard',
      why: `Your BMI is ${bmi}, well below the healthy range (18.5 and above). A weight this low can come from an illness or from not eating enough, and it raises the risk of injury and of low energy. Please see a doctor first. Until then the plan keeps training light${bmi < SEVERE_THIN_BMI ? ', and weight gain should be guided by a doctor or dietitian' : ' and focuses on eating enough'}.`,
      source: SRC.bmiWho,
    });
    // A cut is moved to maintenance below (cut_underweight); below 16 a surplus waits for a doctor too.
    if (bmi < SEVERE_THIN_BMI && weightDirection(weightGoal) === 'gain') weightGoal = 'maintain';
  }
  if (bmi >= OBESITY_HOLD_BMI && !input.doctorCleared?.includes('high_bmi')) {
    findings.push({
      id: 'very_high_bmi',
      level: 'stop',
      title: 'Check with a doctor before hard training',
      why: `Your BMI is ${bmi}. At this size a doctor's check before harder training keeps your heart and joints safe. Until then the plan keeps training light and joint-friendly; steady fat loss is still the aim. Your protein target is worked out from the weight at BMI 30 for your height, not your full weight: ask the doctor or a dietitian to confirm it.`,
      source: `${SRC.bmiWho}; ${SRC.acsmScreen}; ${SRC.proteinObesity}`,
    });
  }
  if (bodyHold(input) && !findings.some((f) => f.id === 'medical_hold')) {
    findings.push({
      id: 'medical_hold',
      level: 'change',
      title: 'Your plan stays light until a doctor clears you',
      why: `Until then every goal trains at Level ${MEDICAL_MAX_LEVEL} or below with the lighter session dose.`,
      source: SRC.bmiWho,
    });
  }
  if (flags.includes('pregnancy')) {
    findings.push({
      id: 'pregnancy',
      level: 'stop',
      title: 'Train with your doctor’s guidance during pregnancy',
      why: 'Regular moderate activity is recommended in pregnancy, but intensity, heavy lifting and any cutting phase should be agreed with your doctor. The plan keeps energy at maintenance, and your sessions leave out jumps, single-leg squats and moves lying flat on your back or belly.',
      source: `${SRC.who}; ${SRC.pregnancy}`,
    });
    if (weightDirection(weightGoal)) weightGoal = 'maintain';
  }
  if (pressureOpen(input) && !held.length) {
    findings.push({
      id: 'blood_pressure',
      level: 'stop',
      title: 'High blood pressure: ask your doctor before heavy lifting',
      why: 'Strength training helps blood pressure, but very heavy sets are for people whose doctor has no objection. Until yours agrees, your sets stay at 8 or more reps and there is no test of your heaviest lift. Breathe out as you lift and do not hold your breath. When you have asked your doctor, open Edit goals, add high blood pressure to your health answers, and tell me on the Train tab what they allow.',
      source: `${SRC.ahaLifting}; ${SRC.acsmScreen}`,
    });
  }

  // Phase versus body composition.
  if (weightGoal === 'cut' && category === 'underweight') {
    weightGoal = 'maintain';
    findings.push({
      id: 'cut_underweight',
      level: 'change',
      title: 'Cutting changed to maintenance',
      why: `Your BMI is ${bmi}, below the healthy range (18.5). Eating less would take you further below it, so the plan keeps you at maintenance and builds strength instead.`,
      source: SRC.bmiWho,
    });
  }
  // Below the healthy range with another aim: say it, and leave the choice to them (one tap on the review screen).
  if (category === 'underweight' && bmi >= THIN_HOLD_BMI && !flags.length && input.weightGoal !== 'gain') {
    findings.push({
      id: 'underweight_gain',
      level: 'advice',
      title: 'I would pick Gain weight for you',
      why: `Your BMI is ${bmi}, below the healthy range (18.5 and above). ${weightGoal === 'bulk' ? 'Gain muscle adds a small amount of food' : 'This plan keeps you at this weight'}; Gain weight adds ${RULES.r_gain_surplus.value[0]} to ${RULES.r_gain_surplus.value[2]} kcal a day with the same lifting, so you reach a healthy weight sooner. If your weight has dropped without trying, see a doctor first.`,
      source: `${SRC.bmiWho}; ${SRC.nhsGain}`,
    });
  }
  const asked = weightGoal === 'gain' ? 'Weight gain' : 'Bulking';
  if (weightGoal === 'gain' && category === 'overweight') {
    weightGoal = 'bulk';
    findings.push({
      id: 'gain_above_range',
      level: 'change',
      title: 'Weight gain changed to muscle gain',
      why: `Your BMI is ${bmi}, above the healthy range (18.5 to 24.9). A smaller surplus with lifting adds muscle without much extra fat. If you carry a lot of muscle, BMI reads high; watch your waist as well as the scale.`,
      source: `${SRC.bmiWho}; ${SRC.issnDiet}`,
    });
  } else if (weightGoal === 'gain') {
    // Sign-up asks this on the health screen; Edit goals, Protocol and the coach's plan change do not, so the plan says it.
    findings.push({
      id: 'gain_check',
      level: 'advice',
      title: 'Did your weight drop without trying?',
      why: 'If you lost weight in the last 6 months without meaning to, see a doctor before you follow this plan. If you have always been thin, go ahead.',
      source: `${SRC.must}; ${SRC.nhsGain}`,
    });
  } else if (weightGoal === 'bulk' && category === 'overweight') {
    findings.push({
      id: 'bulk_overweight',
      level: 'advice',
      title: 'Watch your waist while you gain',
      why: `Your BMI is ${bmi}, above the healthy range (18.5 to 24.9). The surplus is small on purpose. If your waist grows faster than your lifts, change your body goal to Recomposition.`,
      source: `${SRC.bmiWho}; ${SRC.issnDiet}`,
    });
  }
  if (weightDirection(weightGoal) === 'gain' && category === 'obese') {
    weightGoal = primaryLevel <= 1 ? 'recomp' : 'cut';
    findings.push({
      id: 'bulk_high_fat',
      level: 'change',
      title: primaryLevel <= 1 ? `${asked} changed to recomposition` : `${asked} changed to cutting`,
      why:
        primaryLevel <= 1
          ? 'Your BMI is already high. New lifters carrying extra fat can build muscle while losing fat at maintenance calories with high protein, so a surplus is not needed.'
          : 'Your BMI is already high. Losing some fat first makes a later muscle-gain phase healthier and more effective.',
      source: primaryLevel <= 1 ? SRC.recomp : SRC.issnDiet,
    });
  } else if (weightGoal === 'bulk' && input.bodyType === 'slim_soft' && primaryLevel <= 1 && category !== 'underweight') {
    weightGoal = 'recomp';
    findings.push({
      id: 'bulk_slim_soft',
      level: 'change',
      title: 'Bulking changed to recomposition',
      why: 'You picked a slim-but-soft build (your own description, not a measurement) and you are new to training. At this stage lifting with high protein at maintenance usually adds muscle and reduces fat together, without the extra fat a surplus brings. So your calories hold your weight for now. If you want the scale itself to go up, pick Gain weight.',
      source: SRC.recomp,
    });
  }
  if (weightGoal === 'cut' && input.bodyType === 'lean' && category === 'normal') {
    findings.push({
      id: 'cut_lean',
      level: 'advice',
      title: 'You are already lean',
      why: 'A cut from an already lean start mostly costs strength and energy. Consider maintenance or recomposition unless you have a specific event.',
      source: SRC.issnDiet,
    });
  }

  // Goal load and schedule.
  if (input.goals.length > RECOMMENDED_MAX_GOALS) {
    findings.push({
      id: 'too_many_goals',
      level: 'advice',
      title: `${input.goals.length} goals at once`,
      why: `The curriculum recommends one main goal plus one or two others. Your plan puts ${input.goals[0].name} first and gives the rest the minimum that keeps them moving; progress on each extra will be slower.`,
      source: `${SRC.curriculum}, p.2 and ch. 29`,
    });
  }
  const days = input.daysPerWeek;
  if (days !== undefined && days <= 2) {
    findings.push({
      id: 'few_days',
      level: 'info',
      title: `${days} training ${days === 1 ? 'day' : 'days'} a week`,
      why: 'The plan fits into your days by folding extra goals into short blocks. Two strength sessions a week is the minimum recommended for adults, so strength work is kept in every session.',
      source: SRC.who,
    });
  }
  if (input.sessionMinutes !== undefined && input.sessionMinutes <= 30 && input.goals.length > 2) {
    findings.push({
      id: 'short_sessions',
      level: 'advice',
      title: 'Short sessions for several goals',
      why: 'With 30 minutes or less per session, add-on blocks for extra goals do not fit well. Consider fewer goals or a longer session on one or two days.',
      source: `${SRC.curriculum}, ch. 29`,
    });
  }

  // Recovery.
  if (input.sleepHours !== undefined && input.sleepHours < 7) {
    findings.push({
      id: 'short_sleep',
      level: 'advice',
      title: 'Sleep is below 7 hours',
      why: `${input.ageYears > 60 ? 'This is less than most adults are advised to sleep.' : 'Adults up to 60 need 7 hours or more.'} After a short night, most people can do a little less in training the next day.`,
      source: SRC.sleep,
    });
  }
  if (input.dailyActivity === 'sedentary') {
    findings.push({
      id: 'sedentary',
      level: 'info',
      title: 'Mostly sitting outside training',
      why: 'Break up long sitting with light movement through the day. It adds to health benefits on top of your sessions.',
      source: SRC.who,
    });
  }
  if (input.injuries) {
    findings.push({
      id: 'injuries',
      level: 'advice',
      title: 'Train around your injury',
      why: `You mentioned: "${input.injuries}". I check every session against it. For a knee, ankle, wrist, shoulder or lower back, the hardest moves are left out and others carry a note. If a move still hurts, make it smaller or lighter, or skip it. See a doctor or physiotherapist if it gets worse, or is no better after two weeks of doing less.`,
      source: `${SRC.curriculum}, ch. 1 and 7`,
    });
  }

  // Equipment versus goals.
  const has = (word: string) => (input.equipmentItems ?? []).some((i) => i.toLowerCase().includes(word));
  const noBarbell = input.equipment === 'custom' ? !(has('barbell') && has('bench')) : input.equipment === 'none' || input.equipment === 'home';
  if (noBarbell && input.goals.some((g) => g.goal === 'powerlifting')) {
    findings.push({
      id: 'powerlifting_no_equipment',
      level: 'advice',
      title: 'Powerlifting needs a barbell',
      why: 'Squat, bench press and deadlift need a barbell, plates and a bench. Until you have them, the plan builds the same patterns with what you own.',
      source: `${SRC.curriculum}, ch. 8`,
    });
  }
  if ((input.equipment === 'none' || input.equipment === 'custom' && !has('kettlebell')) && input.goals.some((g) => g.goal === 'kettlebell')) {
    findings.push({
      id: 'kettlebell_no_equipment',
      level: 'advice',
      title: 'Kettlebell training needs a kettlebell',
      why: 'Until you have one, the plan builds the same patterns with what you own. One bell you can press 8 times is enough to start.',
      source: 'Levlofit coaching rule',
    });
  }

  return { weightGoal, findings };
}

/// The level a goal trains at: the assessed level when there is one, else the self-reported entry level.
export function levelOf(g: GoalInput): number {
  return g.currentLevel ?? ENTRY_LEVEL[g.experience];
}

// Level first: Level 0-1 in the main goal means the basics are not there yet, so only the main goal trains.
// Curriculum p.2 and ch.29: one main goal plus one or two others, added as the main goal matures.
const FOUNDATION_MAX_LEVEL = 1;
// Medical hold (3.2): the highest level any goal trains at until a doctor clears the person; the same cap as the
// level check with a health flag (assess.ts).
export const MEDICAL_MAX_LEVEL = RULES.r_screen_stop.value;
// Body size outside the range a self-guided plan should start from: a doctor first, light training until then (live
// test 2026-12-22: BMI 14.7 got a normal training plan). WHO: below 17 is moderate, below 16 severe thinness; 40 and
// above is class III obesity.
const THIN_HOLD_BMI = 17;
const SEVERE_THIN_BMI = 16;
const OBESITY_HOLD_BMI = 40;
const bodyHold = (input: PlanInput) => {
  const b = bmiOf(input);
  return b < THIN_HOLD_BMI || (b >= OBESITY_HOLD_BMI && !input.doctorCleared?.includes('high_bmi'));
};
const hasMedicalFlag = (input: PlanInput) => heldFlags(input.healthFlags ?? [], input.doctorCleared).length > 0 || bodyHold(input);
const extrasAllowed = (primaryLevel: number) => (primaryLevel <= FOUNDATION_MAX_LEVEL ? 0 : primaryLevel === 2 ? 1 : RECOMMENDED_MAX_GOALS - 1);

/** Index of the goal that makes a week hybrid: the first run beside a strength main goal, or the first strength goal beside a
 * running one (3.13; until then only a run beside strength). -1 without one, or with a medical flag. A beginner trains it from the
 * first day, where the foundation rule would queue any other extra. */
function hybridIndex(input: PlanInput): number {
  const kind = input.goals[0].kind, other = kind === 'strength' ? 'endurance' : kind === 'endurance' ? 'strength' : null;
  return !other || hasMedicalFlag(input) ? -1 : input.goals.findIndex((g, i) => i > 0 && g.kind === other);
}
const beginnerHybrid = (input: PlanInput) => levelOf(input.goals[0]) <= FOUNDATION_MAX_LEVEL && hybridIndex(input) > 0;

/** Lifting and running days of a week with both (3.13), main goal first: two and two for a new starter, then three and two, then three
 * and three once both are at Level 3. Four and two when the main goal is muscle size. Levlofit coaching rules: no study tests weekly
 * layouts by level (docs/content/HYBRID_TRAINING_RESEARCH.md, section 3a). Under 3 days the usual rule stands. */
function hybridSplit(main: GoalPlan, other: GoalPlan, maxDays: number): [number, number] | null {
  const level = Math.min(main.startLevel, other.startLevel), days = Math.min(maxDays, level <= 0 ? 4 : level <= 2 ? 5 : 6);
  if (days < 3) return null;
  return days === 6 && PHYSIQUE.includes(main.goal) ? [4, 2] : [Math.ceil(days / 2), Math.floor(days / 2)];
}

/** The goals whose sessions hold other moves from Level 2 whatever the kit (session.dart): only these are promised new moves. */
const NEW_MOVES = ['calisthenics', 'bodybuilding', 'aesthetic'];
const pastBase = (goals: { goal: string; name: string }[]) => {
  const own = goals.filter((g) => NEW_MOVES.includes(g.goal));
  return own.length
    ? `From Level 2, ${own.map((g) => g.name).join(' and ')} ${own.length === 1 ? 'gets new moves of its own' : 'get new moves of their own'} in the same sessions.`
    : 'From Level 2 the same moves get more sets and more weight.';
};

const MAX_BLENDED = RECOMMENDED_MAX_GOALS - 1; // goals trained inside another goal's sessions

/** Who trains now (3.15). Strength goals share the first one's sessions, a run stands beside strength at every level, and any other
 * goal waits for its slot as before; `slot` leaves the shared goals out, as they need no days of their own. */
function activeGoals(input: PlanInput): { active: Set<number>; carrier: number; blended: number[]; slot: (i: number) => number } {
  const goals = input.goals, hold = hasMedicalFlag(input), allowed = extrasAllowed(levelOf(goals[0]));
  const carrier = hold ? -1 : goals.findIndex((g) => g.kind === 'strength');
  const shares = (i: number) => carrier >= 0 && i > carrier && goals[i].kind === 'strength';
  const slot = (i: number) => i - goals.slice(0, i).filter((_, j) => shares(j)).length;
  const active = new Set([0]), run = hybridIndex(input);
  if (run > 0) active.add(run);
  const carries = active.has(carrier) || (carrier > 0 && slot(carrier) <= allowed);
  if (carries) active.add(carrier);
  const blended = carries ? goals.flatMap((_, i) => (shares(i) ? [i] : [])).slice(0, MAX_BLENDED) : [];
  for (const i of blended) active.add(i);
  goals.forEach((_, i) => {
    if (!shares(i) && slot(i) <= allowed && active.size < RECOMMENDED_MAX_GOALS) active.add(i);
  });
  return { active, carrier, blended, slot };
}

const DOCTOR_YES = 'your doctor allows normal training';

function planGoals(input: PlanInput, maxDays: number): GoalPlan[] {
  const primary = input.goals[0], foundation = levelOf(primary) <= FOUNDATION_MAX_LEVEL;
  const hybrid = hybridIndex(input);
  const { active: on, carrier, blended, slot } = activeGoals(input);
  // Every goal of the shared sessions at Level 3: one more session a week, for the added work.
  const more = blended.length && [carrier, ...blended].every((i) => levelOf(input.goals[i]) >= 3) ? 1 : 0;
  const plans = input.goals.map((g, i): GoalPlan => {
    const level = levelOf(g);
    const active = on.has(i), inside = blended.includes(i), shares = carrier >= 0 && i > carrier && g.kind === 'strength';
    // Curriculum ch.8: beginners train 2-3 full-body sessions a week.
    // Ch.29: the primary goal gets the main volume, others the minimum effective dose. Muscle size from Level 3: a fifth session when
    // the person has five days and no running (hybridSplit), because more weekly sets give more growth (Pelland 2026).
    const sessions = !active || inside ? 0 : i === 0 ? (level <= 1 ? 3 : PHYSIQUE.includes(g.goal) && level >= 3 ? 5 : 4 + more) : level <= 1 || (i === hybrid && foundation) ? 1 : 2;
    return {
      goal: g.goal,
      name: g.name,
      experience: g.experience,
      startLevel: level,
      coachLedFromLevel: g.coachLedFromLevel,
      sessionsPerWeek: Math.min(sessions, maxDays),
      addOnBlocksPerWeek: 0,
      kind: g.kind,
      status: active ? 'active' : 'queued',
      ...(inside ? { within: input.goals[carrier].goal } : {}),
      ...(i === carrier && blended.length ? { blend: blended.map((b) => ({ goal: input.goals[b].goal, name: input.goals[b].name, startLevel: levelOf(input.goals[b]) })) } : {}),
      dose: active ? doseFor(g.goal, g.kind, level) : null,
      // Extra number n unlocks when the main goal reaches Level n + 1; past the cap, a slot must free up. A strength goal that would
      // share the sessions of one still waiting starts with it.
      unlockWhen: active
        ? null
        : hasMedicalFlag(input) && primary.kind === 'strength' && g.kind === 'strength' && input.goals.slice(1, i + 1).filter((x) => x.kind === 'strength').length <= MAX_BLENDED
        ? DOCTOR_YES // on a light plan nothing is shared; the doctor's yes brings it back, not a level
        : shares && !on.has(carrier)
          ? `${input.goals[carrier].name} starts`
          : !shares && slot(i) > extrasAllowed(levelOf(primary)) && slot(i) < RECOMMENDED_MAX_GOALS
            ? `${primary.name} reaches Level ${slot(i) + 1}`
            : 'you finish or drop one of your active goals',
    };
  });

  const own = plans.filter((p) => p.status === 'active' && !p.within);
  if (own.length === 2 && own[1] === plans[hybrid]) {
    const split = hybridSplit(own[0], own[1], maxDays);
    if (split) {
      [own[0].sessionsPerWeek, own[1].sessionsPerWeek] = split;
      return plans;
    }
  }

  // Ch.29 priority model over the active goals, applied until the week fits in maxDays:
  // 1. extras drop to 1 session (lowest priority first), 2. primary drops to its minimum,
  // 3. lowest-priority extras become one add-on block instead of a session.
  let total = plans.reduce((s, p) => s + p.sessionsPerWeek, 0);
  for (let i = plans.length - 1; i > 0 && total > maxDays; i--) {
    while (plans[i].sessionsPerWeek > 1 && total > maxDays) {
      plans[i].sessionsPerWeek--;
      total--;
    }
  }
  const primaryCut = Math.min(total - maxDays, plans[0].sessionsPerWeek - Math.min(PRIMARY_MIN_SESSIONS, maxDays));
  if (primaryCut > 0) {
    plans[0].sessionsPerWeek -= primaryCut;
    total -= primaryCut;
  }
  for (let i = plans.length - 1; i > 0 && total > maxDays; i--) {
    if (plans[i].status !== 'active' || plans[i].sessionsPerWeek === 0) continue; // waiting, or trained inside another goal's sessions
    total -= plans[i].sessionsPerWeek;
    plans[i].sessionsPerWeek = 0;
    plans[i].addOnBlocksPerWeek = 1;
  }
  return plans;
}

function supplementAdvice(input: PlanInput, proteinG: number, excluded: Set<string>): SupplementAdvice[] {
  const willing = input.supplements ?? [];
  // Kidney disease (Build my plate, 3.3) rules out creatine: ISSN's safety evidence is for healthy adults.
  const kidney = input.conditions?.includes('kidney') ?? false;
  const medical = (input.healthFlags ?? []).length > 0 || kidney || (input.conditions?.includes('pregnancy') ?? false);
  const out: SupplementAdvice[] = [];
  if (willing.includes('creatine') && !medical && input.goals.some((g) => g.kind === 'strength' || g.kind === 'hybrid')) {
    out.push({
      name: 'Creatine monohydrate',
      how: '3–5 g a day, any time, with water or food. No loading phase needed.',
      why: 'The most researched supplement for strength and muscle gain, and safe for healthy adults. Skip it if you have kidney disease.',
      source: SRC.issnCreatine,
    });
  }
  if (willing.includes('protein_powder')) {
    const type = excluded.has('dairy') ? (excluded.has('soy') ? 'a pea protein' : 'a pea or soy protein') : 'a whey protein';
    out.push({
      name: 'Protein powder',
      how: `One scoop a day is planned into your meals, towards your ${proteinG} g protein, unless you change it in Build my plate; ${type} fits your diet.`,
      why: 'Food first. A scoop is a convenient top-up, not a requirement.',
      source: SRC.issnProtein,
    });
  }
  if (medical && willing.length > 0) {
    out.push({
      name: 'Ask your doctor first',
      how: 'Check any supplement with your doctor before starting.',
      why: kidney
        ? 'You told Build my plate about kidney disease: creatine is not suggested, and your doctor should also check how much protein suits you.'
        : 'You reported a medical condition on the health screen or in Build my plate.',
      source: SRC.acsmScreen,
    });
  }
  return out;
}

export function generatePlan(raw: PlanInput): Plan {
  const medicalHold = hasMedicalFlag(raw), medicalFood = (raw.healthFlags ?? []).some((f) => f !== 'pregnancy');
  // Medical hold: every goal trains as if at Level 1 or below, whatever was assessed or self-rated.
  const input = medicalHold ? { ...raw, goals: raw.goals.map((g) => ({ ...g, currentLevel: Math.min(levelOf(g), MEDICAL_MAX_LEVEL) })) } : raw;
  const { weightGoal, findings } = reviewInput(input);
  // 3.4: chosen weekdays cap the week; a rest day is still kept (MAX_TRAINING_DAYS).
  const preferredDays = [...new Set(input.trainingDays ?? [])].sort((a, b) => a - b);
  const maxDays = Math.min(MAX_TRAINING_DAYS, input.daysPerWeek ?? MAX_TRAINING_DAYS, preferredDays.length || MAX_TRAINING_DAYS);
  if (preferredDays.length && input.daysPerWeek !== undefined && preferredDays.length < input.daysPerWeek) {
    findings.push({
      id: 'days_by_weekday',
      level: 'info',
      title: `Up to ${preferredDays.length} days, on the weekdays you can train`,
      why: `You offered ${input.daysPerWeek} days a week but can train on ${preferredDays.length} weekdays, so the plan fits into those.`,
      source: `${SRC.curriculum}, ch. 8 and 29`,
    });
  }
  const goals = planGoals(input, maxDays);
  const goalDays = goals.reduce((s, g) => s + g.sessionsPerWeek, 0);

  const primary = goals[0];
  const queued = goals.filter((g) => g.status === 'queued');
  const foundation = primary.startLevel <= FOUNDATION_MAX_LEVEL;
  const carrier = goals.find((x) => x.blend), shared = carrier ? [carrier.name, ...carrier.blend!.map((b) => b.name)] : [];
  const allOf = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
  const phase = foundation && carrier
    ? {
        id: 'foundation' as const,
        title: 'Base phase',
        why: `You are at Level ${primary.startLevel} in ${primary.name}. First we build one base for ${allOf(shared)}: pushing, pulling, legs and core in every session, with the basic moves of each goal${beginnerHybrid(input) ? ', and easy running beside it' : ''}. ${pastBase([carrier, ...carrier.blend!])}`,
        source: `Levlofit coaching rule; ${SRC.curriculum}, p.2, ch. 2 and 8; ${SRC.who}`,
      }
    : foundation
    ? {
        id: 'foundation' as const,
        title: 'Foundation phase',
        why: `You are at Level ${primary.startLevel} in ${primary.name}. The plan builds your basics there first, with full-body strength at least twice a week, before adding anything else${beginnerHybrid(input) ? ' (strength and easy running side by side is the only addition)' : ''}.`,
        source: `${SRC.curriculum}, p.2, ch. 2 and 8; ${SRC.who}`,
      }
    : {
        id: 'build' as const,
        title: 'Build phase',
        why: `Your basics are in place (Level ${primary.startLevel} in ${primary.name}). ${carrier ? `Your strength sessions now train ${allOf(shared)} together, each at its own level${carrier === primary ? `, and ${primary.name} leads` : ''}.` : `${primary.name} keeps the main volume and extra goals train at the minimum that still moves them forward.`}`,
        source: `${SRC.curriculum}, p.2 and ch. 29`,
      };
  if (beginnerHybrid(input)) {
    const both = [primary, goals[hybridIndex(input)]], lift = both.find((x) => x.kind === 'strength')!, run = both.find((x) => x.kind === 'endurance')!;
    const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`;
    findings.push({
      id: 'hybrid_run',
      level: 'info',
      title: 'Strength and running side by side',
      why: `WHO advises aerobic activity and muscle strengthening together. Your week has ${n(lift.sessionsPerWeek, 'strength session')} and ${run.sessionsPerWeek ? n(run.sessionsPerWeek, 'easy run') : 'a short easy run after lifting'}, at a pace you can talk at. No study has tested the best split for a beginner starting both at once, so this one is our coaching rule and starts small.`,
      source: `${SRC.who}; ${SRC.acsmGarber}`,
    });
  }
  if (carrier) {
    const base = [carrier, ...carrier.blend!].filter((x) => x.startLevel <= FOUNDATION_MAX_LEVEL).map((x) => x.name);
    const built = [carrier, ...carrier.blend!].filter((x) => x.startLevel > FOUNDATION_MAX_LEVEL).map((x) => x.name);
    findings.push({
      id: 'goals_together',
      level: 'info',
      title: `${allOf(shared)} in the same sessions`,
      why: `No separate day for each goal: they build on the same strength, so every strength session trains them together.${base.length ? ` ${allOf(base)}: the base first, up to Level 2.` : ''}${built.length ? ` ${allOf(built)}: past the base, trained at ${built.length === 1 ? 'its' : 'their'} own level.` : ''} ${carrier.name} has the most moves in them. Your tests move each goal up by itself. No study has tested this exact mix, so it is our coaching rule.`,
      source: `Levlofit coaching rule; ${SRC.curriculum}, p.2 and ch. 29`,
    });
  }
  if (queued.length) {
    findings.push({
      id: 'goals_queued',
      level: 'change',
      title: queued[0].unlockWhen === DOCTOR_YES ? `${queued[0].name} waits for your doctor's yes` : foundation && !carrier ? 'Foundation first, other goals later' : `${queued.length} ${queued.length === 1 ? 'goal waits' : 'goals wait'} for now`,
      why: queued[0].unlockWhen === DOCTOR_YES ? `Your plan is light for now, so one goal is enough. When your doctor allows normal training, tell me on the Train tab, and ${queued.filter((g) => g.unlockWhen === DOCTOR_YES).map((g) => g.name).join(' and ')} joins the same sessions.` : `${queued.map((g) => g.name).join(', ')} ${queued.length === 1 ? 'is' : 'are'} on hold so your training is not split thin. The next one switches on when ${queued[0].unlockWhen}${queued.length > 1 ? ', and the rest follow one at a time' : ''}.`,
      source: `${SRC.curriculum}, p.2 and ch. 29`,
    });
  }

  // WHO minimum of 2 strength days: add standalone sessions while there is room,
  // otherwise attach 20-minute strength blocks to existing sessions.
  const strengthDays = goals.filter((g) => g.kind === 'strength').reduce((s, g) => s + g.sessionsPerWeek, 0);
  const missing = Math.max(0, MIN_STRENGTH_DAYS - strengthDays);
  const extraStrengthSessions = Math.min(missing, maxDays - goalDays);
  const strengthAddOns = missing - extraStrengthSessions;
  const trainingDaysPerWeek = goalDays + extraStrengthSessions;

  // 3.7 findings from the plan generator data.
  if (input.ageYears >= OLDER_ADULT_AGE) {
    findings.push({
      id: 'older_adults',
      level: 'advice',
      title: `Balance and strength on ${RULES.r_older_multi.value} or more days`,
      why: `WHO advises adults aged 65 and over to do varied activity with balance and strength work on ${RULES.r_older_multi.value} or more days a week. ${input.healthFlags?.includes('dizziness') ? 'Leave out balance drills until a doctor has looked at your dizziness.' : `Do a few balance drills, such as standing on one leg beside a wall, in your warm-ups${trainingDaysPerWeek < RULES.r_older_multi.value ? ', and once more on a day without a session' : ''}.`}`,
      source: RULES.r_older_multi.source,
    });
  }
  const active = goals.filter((x) => x.status === 'active' && (x.sessionsPerWeek > 0 || x.addOnBlocksPerWeek > 0 || x.within));
  // A beginner's easy runs (3.6) already has its own finding; this one is for hard cardio beside strength.
  if (!beginnerHybrid(input) && active.some((x) => x.kind === 'endurance') && active.some((x) => x.kind === 'strength' || x.kind === 'hybrid')) {
    findings.push({
      id: 'concurrent_spacing',
      level: 'info',
      title: 'Keep hard cardio away from heavy legs',
      why: `Adding cardio to lifting takes little or nothing from muscle growth or maximal strength on average. Trained lifters lost some leg strength, and fast strength grew less, mainly with both in the same session. Put hard runs and heavy leg sessions on different days, or at least ${RULES.r_concurrent.value} hours apart, when you can. If you only have one session, do both in it and lift first.`,
      source: RULES.r_concurrent.source,
    });
  }
  if (input.trainingTime === 'midday') {
    findings.push({
      id: 'midday_heat',
      level: 'advice',
      title: 'Midday training in hot months',
      why: `In the hot season, move hard sessions to the early morning or evening, ease the pace in heat, and drink enough that you lose less than ${RULES.r_heat.value}% of your body weight in sweat.`,
      source: RULES.r_heat.source,
    });
  }

  // Say why the week uses fewer days than offered, so "of 3 days" after choosing 4 is not a surprise.
  if (input.daysPerWeek !== undefined && trainingDaysPerWeek < input.daysPerWeek) {
    const parts = [
      `${primary.name} at Level ${primary.startLevel} gets ${primary.sessionsPerWeek} a week`,
      ...goals.slice(1).filter((g) => g.status === 'active' && !g.within).map((g) => `${g.name} ${g.sessionsPerWeek}`),
      ...(extraStrengthSessions ? [`plus ${extraStrengthSessions} strength ${extraStrengthSessions === 1 ? 'session' : 'sessions'}`] : []),
    ];
    findings.push({
      id: 'days_fewer',
      level: 'info',
      title: `${trainingDaysPerWeek} of your ${input.daysPerWeek} days`,
      why: `The plan trains on ${trainingDaysPerWeek} of the ${input.daysPerWeek} days you offered. Sessions are set by level: ${parts.join(', ')}. The other days are rest days.`,
      source: `${SRC.curriculum}, ch. 8 and 29`,
    });
  }

  const bmiValue = bmiOf(input);

  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears + (input.sex === 'male' ? 5 : -161);
  // Standard physical-activity multipliers for 1-3, 3-5 and 6-7 training days a week.
  const trainingFactor = trainingDaysPerWeek <= 3 ? 1.375 : trainingDaysPerWeek <= 5 ? 1.55 : 1.725;
  const activity = Math.max(trainingFactor, input.dailyActivity ? ACTIVITY_FACTOR[input.dailyActivity] : 0);
  const maintenance = bmr * activity;
  // A weight change the doctor agreed to beside a condition goes at the gentle pace.
  const pace = medicalFood ? 'easy' : input.pace ?? 'balanced';
  const addKcal = weightGoal === 'gain' ? GAIN_KCAL[pace] : 0;
  const factor = weightGoal === 'cut' || weightGoal === 'bulk' ? PACE_FACTOR[weightGoal][pace] : 1;
  const wanted = maintenance * factor + addKcal;
  // Safety floors: never below estimated BMR; a cut never below the sex floor (capped at maintenance).
  let energy = Math.max(bmr, wanted);
  if (weightGoal === 'cut') energy = Math.max(energy, Math.min(CUT_FLOOR_KCAL[input.sex], maintenance));
  // 3.16: a bigger gap costs muscle in people who lift (Murphy 2022). From BMI 30 the percentage stands: there is more fat to draw on.
  if (weightGoal === 'cut' && bmiValue < PROTEIN_REF_BMI) energy = Math.max(energy, maintenance - RULES.r_cut_deficit_max.value);
  const floor = energy === wanted || energy === maintenance - RULES.r_cut_deficit_max.value ? null : energy === bmr ? 'bmr' as const : 'cut_minimum' as const;

  // 3.11 (2026-12-25): kidney disease gets the guideline amount until their doctor sets another; before, it got the usual high protein.
  const kidney = input.conditions?.includes('kidney') ?? false;
  const excluded = new Set<string>([
    ...ALWAYS_EXCLUDED,
    ...DIET_EXCLUDES[input.diet],
    ...input.restrictions.flatMap((r) => RESTRICTION_EXCLUDES[r]),
    ...tagsFromWords(input.otherRestrictions ?? []),
  ]);
  const proteinKg = proteinWeightKg(input.weightKg, input.heightCm);
  const wantedPerKg = kidney ? KIDNEY_PROTEIN_PER_KG : proteinPerKgFor(weightGoal, input.goals);
  // 3.14: never more than their food can bring, in steps of 0.05 g per kg, and never under the basic allowance.
  const foodPerKg = Math.max(RULES.r_protein_food_reach.least, Math.floor((proteinReachG(input, energy, excluded, proteinKg, wantedPerKg) / proteinKg) * 20) / 20);
  const fullPerKg = Math.min(wantedPerKg, foodPerKg);
  const proteinPerKg = input.proteinStep === 'low' && !kidney ? Math.min(PROTEIN_RANGE[0], fullPerKg) : fullPerKg;
  const proteinG = Math.round(proteinKg * proteinPerKg);
  if (kidney) {
    findings.push({
      id: 'kidney_protein', level: 'stop', title: 'Ask your kidney doctor how much protein you may have',
      why: `With kidney disease more protein is not better. Until your doctor or a renal dietitian gives you your own number, the plan asks for ${proteinG} g a day, about 0.8 g per kg.`,
      source: SRC.kdigoProtein,
    });
  }
  if (proteinKg < input.weightKg && (bmiValue < OBESITY_HOLD_BMI || input.doctorCleared?.includes('high_bmi'))) {
    findings.push({
      id: 'protein_reference_weight',
      level: 'info',
      title: 'Protein is set from a lighter reference weight',
      why: `At a BMI of ${bmiValue}, a target from your full ${input.weightKg} kg would count weight that needs little protein. Your ${proteinG} g a day uses ${proteinKg} kg, the weight at BMI 30 for your height. A doctor or dietitian can confirm it.`,
      source: `${SRC.proteinObesity}; ${SRC.issnProtein}`,
    });
  }
  if (proteinPerKg < fullPerKg) {
    findings.push({
      id: 'protein_step', level: 'change', title: `Protein starts at ${proteinG} g a day`,
      why: `You said ${Math.round(proteinKg * fullPerKg)} g was too much for now. ${proteinG} g is the low end of the range that supports muscle, so it is a sound first step. The next food check-in asks whether you are ready to move up.`,
      source: RULES.r_protein.source,
    });
  }
  // ISSN: about 0.25 g/kg per meal, 20 to 40 g, every 3 to 4 hours.
  const [mealMin, mealMax] = RULES.r_protein_meal.value;
  const mealG = Math.min(mealMax, Math.max(mealMin, Math.round(proteinKg * 0.25)));

  // 3.10, changed in 3.14: the plan says why its protein is what food can bring, not the full amount for training. Not for a
  // condition where the amount of protein is the doctor's call.
  if (fullPerKg < wantedPerKg && !medicalHold && !medicalFood && !input.healthFlags?.includes('pregnancy') && !input.conditions?.includes('pregnancy')) {
    const eats = { vegetarian: 'vegetarian', eggitarian: 'eggitarian', vegan: 'vegan', non_vegetarian: 'non-vegetarian' }[input.diet];
    const food = Math.round(proteinKg * fullPerKg);
    findings.push({
      id: 'protein_from_food', level: 'advice', title: `${food} g of protein a day: what your food can bring`,
      why: `Muscle gain levels off at about ${Math.round(proteinKg * wantedPerKg)} g a day for you. Inside your ${(Math.round(energy / 10) * 10).toLocaleString('en-US')} kcal, varied days of ${eats} food bring about ${food} g${input.supplements?.includes('protein_powder') ? ' with your scoop' : ''}, so your meals are planned to that.` +
        (weightGoal === 'cut' && fullPerKg >= 1.2 ? ` That is still ${fullPerKg > 1.6 ? 'above' : 'inside'} the 1.2 to 1.6 g per kg studied for losing fat.` : '') +
        (weightGoal === 'cut' && (input.pace ?? 'balanced') !== 'easy' ? ' An easier pace leaves more room for food.' : '') + ' Ask Levlofit AI which foods bring the most protein.',
      source: `${RULES.r_protein.source}; ${RULES.r_protein_food_reach.source}`,
    });
  }

  const levels = input.goals.map((g) => ({ name: g.name, level: levelOf(g) }));
  const bmi = { value: bmiValue, category: bmiCategory(bmiValue) };

  return {
    engineVersion: ENGINE_VERSION,
    chosenWeightGoal: input.weightGoal,
    weightGoal,
    phase,
    medicalHold,
    foodHold: medicalHold || medicalFood || bodyHold({ ...raw, doctorCleared: undefined }),
    schedule: { preferredDays, trainingTime: input.trainingTime ?? 'varies' },
    review: findings,
    snapshot: {
      bmi,
      strengths: levels.filter((l) => l.level >= 2).map((l) => l.name),
      gaps: levels.filter((l) => l.level <= 1).map((l) => l.name),
      sleep: input.sleepHours === undefined ? 'unknown' : input.sleepHours >= 7 ? 'enough' : 'short',
    },
    bmi,
    goals,
    extraStrengthSessions,
    strengthAddOns,
    trainingDaysPerWeek,
    activityGuideline: { moderateMinutesPerWeek: WHO_MODERATE_MINUTES },
    levelTests: levelTestsFor(input, active.map((x) => ({ goal: x.goal, kind: x.kind })), medicalHold),
    timeline: timelineFor(input, weightGoal, primary.startLevel, new Set(active.map((x) => x.kind)), new Set(active.map((x) => x.goal))),
    deload:
      primary.startLevel >= 2 && (primary.kind === 'strength' || primary.kind === 'hybrid')
        ? {
            how: 'No lighter week by the calendar. Take one when several sessions stall or feel very hard and your sleep is poor: one set fewer on each move, stopping 3 or more reps short of failure.',
            evidence: RULES.r_deload.evidence.slice(),
            source: RULES.r_deload.source,
          }
        : null,
    busyWeek: {
      strengthSessionsPerWeek: input.ageYears >= 60 ? RULES.r_maintain.value[1] : RULES.r_maintain.value[0],
      how: 'In a busy stretch, keep the same weights and cut your sets to about a third. That keeps your strength until normal weeks return.',
      evidence: RULES.r_maintain.evidence.slice(),
      source: RULES.r_maintain.source,
    },
    nutrition: {
      bmrKcal: Math.round(bmr),
      energyKcal: Math.round(energy / 10) * 10,
      energy: {
        maintenanceKcal: Math.round(maintenance / 10) * 10,
        activity: {
          factor: activity,
          from: activity === trainingFactor ? 'training_days' : 'daily_activity',
          trainingDaysPerWeek,
          dailyActivity: input.dailyActivity ?? null,
        },
        goalFactor: addKcal ? Math.round((wanted / maintenance) * 100) / 100 : factor,
        ...(addKcal ? { goalAddKcal: addKcal } : {}),
        floor,
      },
      proteinPerKg,
      proteinWeightKg: proteinKg < input.weightKg ? proteinKg : null,
      proteinRangeG: [Math.round(proteinKg * Math.min(PROTEIN_RANGE[0], fullPerKg)), Math.round(proteinKg * PROTEIN_RANGE[1])],
      ...(proteinPerKg < fullPerKg ? { proteinFullG: Math.round(proteinKg * fullPerKg) } : {}),
      proteinG,
      proteinPerMeal: { grams: mealG, everyHours: [3, 4], mealsToReachTarget: Math.ceil(proteinG / mealG), source: RULES.r_protein_meal.source },
      maxSoyaChunksDryG: excluded.has('soy') ? 0 : MAX_SOYA_CHUNKS_DRY_G,
      excludedFoodTags: [...excluded].sort(),
      customExclusions: [...new Set([...(input.otherRestrictions ?? []), ...(input.dislikes ?? [])])],
      ...(input.eatMore?.length ? { eatMore: input.eatMore } : {}),
      supplements: supplementAdvice(input, proteinG, excluded),
    },
    sources: [
      `${SRC.curriculum}, ch. 2, 8, 23-25, 28, 29, 31`,
      SRC.acsmRt,
      SRC.who,
      SRC.issnProtein,
      SRC.issnDiet,
      SRC.mifflin,
      SRC.bmiWho,
      ...findings.map((f) => f.source),
    ].filter((s, i, all) => all.indexOf(s) === i),
  };
}

export interface LevelRow {
  goal: string;
  level: number;
  title: string;
  practice: string[];
  advance_when: string;
}

export interface Roadmap {
  intro: string;
  steps: { title: string; focus: string; moveOnWhen: string }[];
}

/**
 * The coach's path: written from rules and the curriculum's level checks, never by a language model.
 * Assess first, then the main goal level by level, then each waiting goal as it unlocks.
 */
export function buildRoadmap(plan: Plan, rows: LevelRow[], assessed: Set<string>): Roadmap {
  const row = (goal: string, level: number) => rows.find((r) => r.goal === goal && r.level === level);
  const steps: Roadmap['steps'] = [];
  const [primary, ...rest] = plan.goals;
  if (!assessed.has(primary.goal) && row(primary.goal, 0)) {
    steps.push({
      title: 'Check your real level',
      // Sign-up has no level check since 2026-12-22: the first workout opens with the quick test, so that is what is named.
      focus: plan.levelTests?.length
        ? `Your first workout opens with a quick test: ${plan.levelTests.map((t) => t.name.toLowerCase()).join(', ')}. It shows me where you really start.`
        : `Answer the level check for ${primary.name} so training starts exactly where you are, not where a guess put you.`,
      moveOnWhen: 'You have done it once. Repeat it whenever you feel stronger.',
    });
  }
  const carrier = plan.goals.find((g) => g.blend);
  if (carrier && primary.startLevel <= FOUNDATION_MAX_LEVEL) {
    steps.push({
      title: 'One base for all your goals',
      focus: `The basics of ${[carrier.name, ...carrier.blend!.map((b) => b.name)].join(', ')} in the same sessions: push, pull, legs and core`,
      moveOnWhen: 'A goal passes its check for Level 2.',
    });
  }
  for (const level of [primary.startLevel, primary.startLevel + 1]) {
    const r = row(primary.goal, level);
    if (!r) continue;
    steps.push({ title: `${primary.name}, Level ${level}: ${r.title}`, focus: r.practice.join('. '), moveOnWhen: r.advance_when });
  }
  if (!steps.some((s) => s.title.startsWith(primary.name))) {
    steps.push({
      title: `${primary.name}, Level ${primary.startLevel}`,
      focus: `${primary.sessionsPerWeek} sessions a week at your level, adding a little each week.`,
      moveOnWhen: 'Your sessions feel controlled at the top of every rep range.',
    });
  }
  for (const g of rest.filter((x) => x.status === 'active')) {
    const r = row(g.goal, g.startLevel);
    steps.push({
      title: `${g.within ? 'In the same sessions' : 'Alongside'}: ${g.name}, Level ${g.startLevel}`,
      focus: r ? r.practice.join('. ') : `The minimum that keeps ${g.name} moving while the main goal leads.`,
      moveOnWhen: r ? r.advance_when : 'Keep it steady while the main goal leads.',
    });
    const next = g.within ? row(g.goal, g.startLevel + 1) : undefined;
    if (next) steps.push({ title: `Then: ${g.name}, Level ${next.level}: ${next.title}`, focus: next.practice.join('. '), moveOnWhen: next.advance_when });
  }
  for (const g of rest.filter((x) => x.status === 'queued')) {
    steps.push({
      title: `Add ${g.name}`,
      focus: `Starts at Level ${g.startLevel} with the basics of ${g.name}, building on the base you have made.`,
      moveOnWhen: `Unlocks when ${g.unlockWhen}.`,
    });
  }
  return {
    intro: `${plan.phase.why} Each step comes from the Levlofit curriculum. You move on by passing its check, not by the calendar.`,
    steps,
  };
}

/** Lunch and dinner made with no stove, or in under 10 minutes: the app's menu then has fewer protein foods (diet_plan.dart
 * equipmentOf and canMake). A hostel mess that gives both cooks for them. */
function noStove(d: Record<string, unknown>): boolean {
  const list = (d.kitchen_equipment as string[] | null) ?? [], mess = (d.mess_meals as string[] | null) ?? [];
  if (mess.includes('lunch') && mess.includes('dinner')) return false;
  if (d.cook_time === 'minimal') return true;
  if (/stove|\bgas\b|induction|hot ?plate|cook ?top|burner/i.test(String(d.kitchen_other ?? ''))) return false;
  if (list.length) return !list.includes('stove') && !list.includes('induction');
  return d.kitchen === 'no_stove' || (!d.kitchen && mess.length > 0);
}
/** The food settings that set how much protein food can bring (3.14), from a dietary_profiles row. An own amount under Rs 150
 * a day is the lowest band, as in the app's menu (diet_plan.dart budgetTier). A column that was not read stays out. */
export function foodInputs(d: Record<string, unknown> | null | undefined): { budget?: PlanInput['budget']; noStove?: boolean } {
  if (!d) return {};
  const tier = d.budget_tier === 'custom' ? (d.budget_max_inr != null && Number(d.budget_max_inr) < 150 ? 'low' : 'medium') : d.budget_tier;
  return { ...(tier ? { budget: tier as PlanInput['budget'] } : {}), ...('kitchen' in d ? { noStove: noStove(d) } : {}) };
}
