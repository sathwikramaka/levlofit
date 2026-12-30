// Run: node --test supabase/functions/_shared/plan-engine.test.ts
// Guards every cited bound. A failure here means a plan would ship outside the science.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageFromBirthYear, bmiCategory, CUT_FLOOR_KCAL, MEDICAL_MAX_LEVEL, buildRoadmap, DIETS, doseFor, EXPERIENCE, type Experience, generatePlan, type GoalInput, proteinWeightKg, RULES, validateInput, weightDirection, WEIGHT_GOALS, type PlanInput } from './plan-engine.ts';
import { planWhy } from './coach-context.ts';

// Fixture mirroring goal_catalog rows: every session kind, plus coach-led combat.
const CATALOG: Omit<GoalInput, 'experience'>[] = [
  { goal: 'strength', name: 'Strength', kind: 'strength', coachLedFromLevel: null },
  { goal: 'bodybuilding', name: 'Muscle building', kind: 'strength', coachLedFromLevel: null },
  { goal: 'running', name: 'Running', kind: 'endurance', coachLedFromLevel: null },
  { goal: 'swimming', name: 'Swimming', kind: 'endurance', coachLedFromLevel: null },
  { goal: 'hyrox', name: 'HYROX', kind: 'hybrid', coachLedFromLevel: null },
  { goal: 'boxing', name: 'Boxing', kind: 'skill', coachLedFromLevel: 4 },
  { goal: 'cricket', name: 'Cricket', kind: 'skill', coachLedFromLevel: null },
  { goal: 'kabaddi', name: 'Kabaddi', kind: 'skill', coachLedFromLevel: null },
  { goal: 'yoga', name: 'Yoga', kind: 'mobility', coachLedFromLevel: null },
  { goal: 'mobility', name: 'Mobility', kind: 'mobility', coachLedFromLevel: null },
];
const g = (id: string, experience: Experience = 'beginner'): GoalInput => ({ ...CATALOG.find((c) => c.goal === id)!, experience });

const base: PlanInput = {
  ageYears: 28,
  sex: 'male',
  heightCm: 175,
  weightKg: 72,
  weightGoal: 'maintain',
  goals: [g('strength')],
  diet: 'vegetarian',
  restrictions: [],
  otherRestrictions: [],
};

test('validateInput rejects out-of-range and malformed input', () => {
  assert.throws(() => validateInput(null));
  assert.throws(() => validateInput({ ...base, ageYears: 17 }));
  assert.throws(() => validateInput({ ...base, heightCm: 300 }));
  assert.throws(() => validateInput({ ...base, weightKg: Number.NaN }));
  assert.throws(() => validateInput({ ...base, goals: [] }));
  assert.throws(() => validateInput({ ...base, goals: CATALOG.slice(0, 7).map((c) => g(c.goal)) }));
  assert.doesNotThrow(() => validateInput({ ...base, goals: CATALOG.slice(0, 6).map((c) => g(c.goal)) }));
  assert.throws(() => validateInput({ ...base, goals: [base.goals[0], base.goals[0]] }));
  assert.throws(() => validateInput({ ...base, goals: [{ ...g('strength'), goal: 'Bad Id!' }] }));
  assert.throws(() => validateInput({ ...base, goals: [{ ...g('strength'), kind: 'magic' }] }));
  assert.throws(() => validateInput({ ...base, goals: [{ ...g('boxing'), coachLedFromLevel: 9 }] }));
  assert.throws(() => validateInput({ ...base, diet: 'beef' }));
  assert.throws(() => validateInput({ ...base, restrictions: ['pollen'] }));
  assert.deepEqual(validateInput(base), base);
});

test('free-text allergies: validated, normalised, deduped, carried into the plan', () => {
  assert.throws(() => validateInput({ ...base, otherRestrictions: ['x'] }));
  assert.throws(() => validateInput({ ...base, otherRestrictions: Array(11).fill('sesame') }));
  assert.throws(() => validateInput({ ...base, otherRestrictions: [42] }));
  const input = validateInput({ ...base, otherRestrictions: [' Sesame ', 'sesame', 'Mustard'] });
  assert.deepEqual(input.otherRestrictions, ['sesame', 'mustard']);
  assert.deepEqual(generatePlan(input).nutrition.customExclusions, ['sesame', 'mustard']);
});

test('self-reported experience never starts above level 3; coach rule and name carried through', () => {
  for (const experience of EXPERIENCE) {
    const plan = generatePlan({ ...base, goals: [g('strength', experience)] });
    assert.ok(plan.goals[0].startLevel <= 3);
  }
  const boxing = generatePlan({ ...base, goals: [g('boxing', 'advanced')] });
  assert.equal(boxing.goals[0].coachLedFromLevel, 4);
  assert.equal(boxing.goals[0].name, 'Boxing');
});

test('protein stays between the basic allowance and 2.2 g/kg (Morton 2018) and energy never drops below BMR', () => {
  for (const weightGoal of WEIGHT_GOALS) {
    for (const sex of ['male', 'female'] as const) {
      const plan = generatePlan({ ...base, weightGoal, sex, weightKg: 45, heightCm: 150, ageYears: 70 });
      assert.ok(plan.nutrition.proteinPerKg >= 0.85 && plan.nutrition.proteinPerKg <= 2.2);
      assert.ok(plan.nutrition.energyKcal >= plan.nutrition.bmrKcal - 5); // rounding to 10 kcal
    }
  }
});

test('soya chunks capped at 50 g dry, zero with a soy restriction', () => {
  assert.equal(generatePlan(base).nutrition.maxSoyaChunksDryG, 50);
  assert.equal(generatePlan({ ...base, restrictions: ['soy'] }).nutrition.maxSoyaChunksDryG, 0);
});

test('beef and pork are excluded for every diet', () => {
  for (const diet of DIETS) {
    const tags = generatePlan({ ...base, diet }).nutrition.excludedFoodTags;
    assert.ok(tags.includes('beef') && tags.includes('pork'), diet);
  }
});

test('vegan excludes all animal products, restrictions add their tags', () => {
  const tags = generatePlan({ ...base, diet: 'vegan', restrictions: ['gluten'] }).nutrition.excludedFoodTags;
  for (const t of ['meat', 'poultry', 'fish', 'shellfish', 'egg', 'dairy', 'honey', 'wheat', 'barley', 'rye', 'oats']) {
    assert.ok(tags.includes(t), t);
  }
  assert.ok(generatePlan({ ...base, diet: 'eggitarian' }).nutrition.excludedFoodTags.includes('egg') === false);
});

test('every combination of 1 to 6 goals x every days-per-week: fits the days, every goal scheduled, WHO strength', () => {
  const combos: string[][] = [];
  const pick = (start: number, acc: string[]) => {
    if (acc.length) combos.push(acc);
    if (acc.length === 6) return;
    for (let i = start; i < CATALOG.length; i++) pick(i + 1, [...acc, CATALOG[i].goal]);
  };
  pick(0, []);

  for (const ids of combos) {
    for (const experience of ['none', 'advanced'] as const) {
      for (const daysPerWeek of [undefined, 1, 2, 3, 4, 5, 6, 7]) {
        const plan = generatePlan({ ...base, goals: ids.map((id) => g(id, experience)), ...(daysPerWeek ? { daysPerWeek } : {}) });
        const label = `${ids.join('+')} days=${daysPerWeek}`;
        const cap = Math.min(6, daysPerWeek ?? 6);
        assert.ok(plan.trainingDaysPerWeek <= cap, label);
        // Active goals are scheduled; queued goals wait with a reason and take no training time.
        assert.ok(plan.goals.filter((p) => p.status === 'active').every((p) => p.sessionsPerWeek >= 1 || p.addOnBlocksPerWeek >= 1 || plan.goals.some((c) => c.goal === p.within && c.blend!.some((b) => b.goal === p.goal))), label);
        assert.ok(plan.goals.filter((p) => p.status === 'queued').every((p) => p.sessionsPerWeek === 0 && p.addOnBlocksPerWeek === 0 && p.unlockWhen), label);
        assert.ok(plan.goals.filter((p) => p.status === 'active').length <= 3, label);
        // Foundation: the main goal, (3.6) a run beside strength, and (3.15) the strength goals that share its sessions.
        const kindOf = (id: string) => CATALOG.find((c) => c.goal === id)!.kind, other = { strength: 'endurance', endurance: 'strength' }[kindOf(ids[0]) as string];
        const hybridRun = !!other && ids.slice(1).some((id) => kindOf(id) === other);
        if (experience === 'none') assert.equal(plan.goals.filter((p) => p.status === 'active' && !p.within).length, hybridRun ? 2 : 1, label);
        assert.ok(plan.goals[0].sessionsPerWeek >= Math.min(2, cap), label);
        const strength = plan.goals.filter((p) => p.kind === 'strength').reduce((s, p) => s + p.sessionsPerWeek, 0);
        assert.ok(strength + plan.extraStrengthSessions + plan.strengthAddOns >= 2, label);
      }
    }
  }
});

test('WHO adult BMI bands, as the app calculator shows them', () => {
  assert.equal(bmiCategory(18.4), 'underweight');
  assert.equal(bmiCategory(18.5), 'normal');
  assert.equal(bmiCategory(24.9), 'normal');
  assert.equal(bmiCategory(25.0), 'overweight');
  assert.equal(bmiCategory(29.9), 'overweight');
  assert.equal(bmiCategory(30.0), 'obese');
  assert.equal(generatePlan(base).bmi.value, 23.5);
});

// ---- 2.0 coach review: the engine analyses the answers before planning ----
const finding = (plan: ReturnType<typeof generatePlan>, id: string) => plan.review.find((f) => f.id === id);

test('review: underweight user asking to cut is moved to maintenance, with a reason and source', () => {
  const plan = generatePlan({ ...base, weightKg: 50, heightCm: 175, weightGoal: 'cut' }); // BMI 16.3
  assert.equal(plan.chosenWeightGoal, 'cut');
  assert.equal(plan.weightGoal, 'maintain');
  const f = finding(plan, 'cut_underweight')!;
  assert.equal(f.level, 'change');
  assert.ok(f.why.length > 20 && f.source.includes('WHO'));
  assert.ok(plan.nutrition.energyKcal >= plan.nutrition.bmrKcal); // no deficit applied
});

test('review: high body fat and bulking becomes recomp for novices, cut for trained lifters', () => {
  const heavy = { ...base, weightKg: 95, heightCm: 170, weightGoal: 'bulk' as const }; // BMI 32.9
  assert.equal(generatePlan({ ...heavy, goals: [g('strength', 'none')] }).weightGoal, 'recomp');
  assert.equal(generatePlan({ ...heavy, goals: [g('strength', 'advanced')] }).weightGoal, 'cut');
});

test('review: slim-but-soft novice bulking becomes recomp; lean user cutting gets advice only', () => {
  assert.equal(generatePlan({ ...base, weightGoal: 'bulk', bodyType: 'slim_soft', goals: [g('strength', 'beginner')] }).weightGoal, 'recomp');
  const lean = generatePlan({ ...base, weightKg: 62, weightGoal: 'cut', bodyType: 'lean' }); // BMI 20.2
  assert.equal(lean.weightGoal, 'cut');
  assert.equal(finding(lean, 'cut_lean')?.level, 'advice');
});

test('review: health screen flags stop hard training advice and block supplement suggestions', () => {
  const plan = generatePlan({ ...base, healthFlags: ['chest_pain'], supplements: ['creatine', 'protein_powder'] });
  assert.equal(finding(plan, 'medical_clearance')?.level, 'stop');
  assert.ok(!plan.nutrition.supplements.some((s) => s.name.startsWith('Creatine')));
  assert.ok(plan.nutrition.supplements.some((s) => s.name === 'Ask your doctor first'));
  const pregnant = generatePlan({ ...base, sex: 'female', weightGoal: 'cut', healthFlags: ['pregnancy'] });
  assert.equal(pregnant.weightGoal, 'maintain');
});

test('3.2 medical hold: a flag with self-rated advanced and no level check trains at Level 1 or below, no deficit', () => {
  const plan = generatePlan({
    ...base, weightGoal: 'cut', daysPerWeek: 5, healthFlags: ['heart_condition'],
    goals: [g('strength', 'advanced'), g('running', 'advanced'), g('yoga', 'intermediate')],
  });
  assert.equal(plan.medicalHold, true);
  assert.ok(plan.goals.every((x) => x.startLevel <= MEDICAL_MAX_LEVEL), JSON.stringify(plan.goals.map((x) => x.startLevel)));
  assert.equal(plan.phase.id, 'foundation');
  assert.ok(plan.goals.slice(1).every((x) => x.status === 'queued'));
  assert.equal(plan.weightGoal, 'maintain');
  assert.equal(plan.chosenWeightGoal, 'cut');
  assert.equal(finding(plan, 'medical_clearance')?.level, 'stop');
  assert.equal(finding(plan, 'medical_hold')?.level, 'change');
  // Energy at maintenance: the same as the identical unflagged plan asked to maintain at Level 1.
  const maint = generatePlan({ ...base, weightGoal: 'maintain', daysPerWeek: 5, goals: [g('strength', 'beginner')] });
  assert.equal(plan.nutrition.energyKcal, maint.nutrition.energyKcal);
  // An assessed level is capped too, and a bulk also becomes maintenance.
  const assessed = generatePlan({ ...base, weightGoal: 'bulk', healthFlags: ['dizziness'], goals: [{ ...g('strength', 'advanced'), currentLevel: 3 }] });
  assert.equal(assessed.goals[0].startLevel, 1);
  assert.equal(assessed.weightGoal, 'maintain');
  // Level 0 stays 0; recomp is already maintenance energy and is kept.
  const zero = generatePlan({ ...base, weightGoal: 'recomp', healthFlags: ['other_medical'], goals: [g('strength', 'none')] });
  assert.equal(zero.goals[0].startLevel, 0);
  assert.equal(zero.weightGoal, 'recomp');
});

test('3.2 medical hold: pregnancy alone and no flags leave the hold off and levels unchanged', () => {
  const pregnant = generatePlan({ ...base, sex: 'female', healthFlags: ['pregnancy'], goals: [g('strength', 'advanced')] });
  assert.equal(pregnant.medicalHold, false);
  assert.equal(pregnant.goals[0].startLevel, 3);
  assert.equal(finding(pregnant, 'medical_hold'), undefined);
  const clear = generatePlan({ ...base, goals: [g('strength', 'advanced')] });
  assert.equal(clear.medicalHold, false);
  assert.equal(clear.goals[0].startLevel, 3);
});

test('review: too many goals, few days, short sleep and injuries are explained', () => {
  const plan = generatePlan({
    ...base,
    goals: ['strength', 'running', 'hyrox', 'yoga'].map((id) => g(id)),
    daysPerWeek: 2,
    sleepHours: 5.5,
    injuries: 'left knee pain on stairs',
  });
  for (const id of ['too_many_goals', 'few_days', 'short_sleep', 'injuries']) assert.ok(finding(plan, id), id);
  assert.ok(plan.trainingDaysPerWeek <= 2);
  assert.equal(plan.snapshot.sleep, 'short');
});

test('review: a week shorter than the days offered says why (beginner strength: 3 of 4)', () => {
  const plan = generatePlan({ ...base, goals: [g('strength'), g('mobility')], daysPerWeek: 4 });
  assert.equal(plan.trainingDaysPerWeek, 3);
  const f = finding(plan, 'days_fewer');
  assert.ok(f, 'days_fewer');
  assert.equal(f.title, '3 of your 4 days');
  assert.match(f.why, /Strength at Level 1 gets 3 a week/);
  assert.equal(f.level, 'info');
  // Using every offered day, or no day count given, says nothing.
  assert.equal(finding(generatePlan({ ...base, daysPerWeek: 3 }), 'days_fewer'), undefined);
  assert.equal(finding(generatePlan({ ...base }), 'days_fewer'), undefined);
});

test('supplements: creatine only when willing and training strength; protein powder type follows the diet', () => {
  assert.ok(generatePlan({ ...base, supplements: ['creatine'] }).nutrition.supplements[0].how.startsWith('3'));
  assert.equal(generatePlan({ ...base, goals: [g('yoga')], supplements: ['creatine'] }).nutrition.supplements.length, 0);
  assert.equal(generatePlan({ ...base }).nutrition.supplements.length, 0);
  const vegan = generatePlan({ ...base, diet: 'vegan', restrictions: ['soy'], supplements: ['protein_powder'] });
  assert.ok(vegan.nutrition.supplements[0].how.includes('pea protein') && !vegan.nutrition.supplements[0].how.includes('soy'));
  assert.ok(generatePlan({ ...base, supplements: ['protein_powder'] }).nutrition.supplements[0].how.includes('whey'));
});

test('snapshot: strengths and gaps are reported, no waist-to-height', () => {
  const plan = generatePlan({ ...base, goals: [g('strength', 'advanced'), g('running', 'none')] });
  assert.deepEqual(plan.snapshot.strengths, ['Strength']);
  assert.deepEqual(plan.snapshot.gaps, ['Running']);
  assert.equal('waistToHeight' in plan.snapshot, false); // feature removed 2026-10-27 (owner)
  assert.equal(plan.review.some((f) => f.id === 'waist_to_height'), false);
});

test('validateInput: 2.0 fields validated and round-tripped', () => {
  const full = { ...base, bodyType: 'average', daysPerWeek: 4, sessionMinutes: 45, dailyActivity: 'light', sleepHours: 7.5, healthFlags: [], equipment: 'custom', equipmentItems: ['pull-up bar'], supplements: ['creatine'] } as const;
  assert.deepEqual(validateInput(full), full);
  assert.throws(() => validateInput({ ...base, weightGoal: 'lose' }));
  assert.throws(() => validateInput({ ...base, daysPerWeek: 9 }));
  assert.throws(() => validateInput({ ...base, healthFlags: ['flu'] }));
  assert.throws(() => validateInput({ ...base, supplements: ['steroids'] }));
});

test('3.0 level first: no basics means a foundation phase with only the main goal', () => {
  const plan = generatePlan({ ...base, goals: ['strength', 'running', 'yoga'].map((id) => g(id, 'none')), daysPerWeek: 5 });
  assert.equal(plan.phase.id, 'foundation');
  // 3.13: strength and running side by side, two and two; yoga still waits.
  assert.deepEqual(plan.goals.map((p) => p.status), ['active', 'active', 'queued']);
  assert.deepEqual(plan.goals.slice(0, 2).map((x) => x.sessionsPerWeek), [2, 2]);
  assert.equal(plan.goals[2].unlockWhen, 'Strength reaches Level 3');
  assert.ok(plan.review.some((f) => f.id === 'goals_queued' && f.level === 'change'));
  assert.equal(plan.trainingDaysPerWeek, plan.goals[0].sessionsPerWeek + plan.goals[1].sessionsPerWeek + plan.extraStrengthSessions);
  // Without an endurance extra the foundation rule is unchanged: only the main goal.
  const flat = generatePlan({ ...base, goals: ['strength', 'yoga', 'mobility'].map((id) => g(id, 'none')), daysPerWeek: 5 });
  assert.deepEqual(flat.goals.map((p) => p.status), ['active', 'queued', 'queued']);
  assert.equal(flat.goals[1].unlockWhen, 'Strength reaches Level 2');
  assert.equal(finding(flat, 'hybrid_run'), undefined);
});

test('3.6 the easy run adds a training day, which raises the energy target through the activity factor (disclosed to the owner)', () => {
  const only = generatePlan({ ...base, daysPerWeek: 5, goals: [g('strength', 'none')] });
  const both = generatePlan({ ...base, daysPerWeek: 5, goals: [g('strength', 'none'), g('running', 'none')] });
  assert.equal(only.trainingDaysPerWeek, 3);
  assert.equal(both.trainingDaysPerWeek, 4);
  // 3 days use the 1.375 factor, 4 days the 1.55 factor: about 13% more maintenance energy for one easy run.
  assert.equal(only.nutrition.energy.activity.factor, 1.375);
  assert.equal(both.nutrition.energy.activity.factor, 1.55);
  assert.equal(only.nutrition.energyKcal, 2310);
  assert.equal(both.nutrition.energyKcal, 2600);
});

test('3.13 strength plus running: a beginner trains both, two and two, and only then the usual rule', () => {
  const run = (days: number, extra: Partial<PlanInput> = {}) => generatePlan({ ...base, daysPerWeek: days, goals: [g('strength', 'none'), g('running', 'advanced')], ...extra });
  const p = run(5);
  assert.equal(p.engineVersion, '3.19.0');
  assert.equal(p.phase.id, 'foundation');
  assert.deepEqual(p.goals.map((x) => [x.status, x.sessionsPerWeek]), [['active', 2], ['active', 2]]); // the lower of the two levels sets the week
  assert.equal(p.trainingDaysPerWeek, 4);
  const f = finding(p, 'hybrid_run');
  assert.equal(f?.level, 'info');
  assert.match(f!.source, /WHO/);
  assert.match(f!.source, /21694556/);
  assert.match(p.phase.why, /strength and easy running side by side/);
  assert.match(f!.why, /2 strength sessions and 2 easy runs/);
  assert.ok(!p.review.some((x) => x.id === 'goals_queued'));
  // WHO two strength days still hold on a 3-day week: strength gives up a day, the run stays.
  const three = run(3);
  assert.deepEqual(three.goals.map((x) => x.sessionsPerWeek), [2, 1]);
  assert.equal(three.trainingDaysPerWeek, 3);
  // The same with running as the main goal. Another kind of main goal, or a medical flag: no bypass.
  const runner = generatePlan({ ...base, daysPerWeek: 3, goals: [g('running', 'none'), g('strength', 'none')] });
  assert.deepEqual([runner.goals.map((x) => x.sessionsPerWeek), runner.strengthAddOns], [[2, 1], 1]);
  assert.ok(finding(runner, 'hybrid_run'));
  // On two days strength keeps both and the run follows one of them.
  assert.deepEqual(run(2).goals.map((x) => [x.sessionsPerWeek, x.addOnBlocksPerWeek]), [[2, 0], [0, 1]]);
  assert.equal(generatePlan({ ...base, goals: [g('yoga', 'none'), g('running', 'none')] }).goals[1].status, 'queued');
  const held = run(5, { healthFlags: ['dizziness'] });
  assert.equal(held.goals[1].status, 'queued');
  assert.equal(finding(held, 'hybrid_run'), undefined);
  // From Level 2 the rule is the usual one, with no extra finding.
  const l2 = generatePlan({ ...base, daysPerWeek: 5, goals: [{ ...g('strength'), currentLevel: 2 }, g('running', 'none')] });
  assert.equal(l2.goals[1].status, 'active');
  assert.equal(finding(l2, 'hybrid_run'), undefined);
});

test('3.13 the hybrid week grows with the lower of the two levels', () => {
  const split = (goal: string, lift: number, run: number, days?: number) => generatePlan({ ...base, daysPerWeek: days, goals: [{ ...g(goal), currentLevel: lift }, { ...g('running'), currentLevel: run }] }).goals.map((x) => x.sessionsPerWeek);
  assert.deepEqual([split('strength', 0, 0), split('strength', 1, 1), split('strength', 2, 2), split('strength', 3, 3), split('strength', 5, 1)], [[2, 2], [3, 2], [3, 2], [3, 3], [3, 2]]);
  assert.deepEqual([3, 4, 5, 6].map((d) => split('strength', 3, 3, d)), [[2, 1], [2, 2], [3, 2], [3, 3]]);
  assert.deepEqual(split('bodybuilding', 3, 3, 6), [4, 2]);
  // A third active goal: the usual priority model.
  assert.equal(generatePlan({ ...base, goals: [{ ...g('strength'), currentLevel: 3 }, { ...g('running'), currentLevel: 3 }, g('mobility')] }).goals.filter((x) => x.status === 'active').length, 3);
});

// The goals the app offers (12 less the retired four): seven kinds of strength training, and running.
const OFFERED = ['strength', 'bodybuilding', 'aesthetic', 'calisthenics', 'powerlifting', 'kettlebell', 'general', 'running'];
const offered = (id: string, level: number): GoalInput => ({ goal: id, name: id, kind: id === 'running' ? 'endurance' : 'strength', coachLedFromLevel: null, experience: 'beginner', currentLevel: level });

test('3.15 any one to three offered goals all train from the first day, in shared sessions, at every level and week', () => {
  for (const a of OFFERED) for (const b of OFFERED) for (const c of [null, ...OFFERED]) {
    const ids = [...new Set([a, b, ...(c ? [c] : [])])];
    for (const days of [1, 2, 3, 4, 5, 6]) for (const main of [0, 1, 2, 3]) for (const rest of [0, 3]) {
      const p = generatePlan({ ...base, daysPerWeek: days, goals: ids.map((id, i) => offered(id, i ? rest : main)) });
      const label = `${ids.join('+')} days=${days} levels=${main},${rest}`;
      assert.ok(p.goals.every((x) => x.status === 'active'), label);
      assert.ok(p.trainingDaysPerWeek <= days, label);
      // One set of strength sessions, never a day for each strength goal.
      assert.ok(p.goals.filter((x) => x.kind === 'strength' && x.sessionsPerWeek + x.addOnBlocksPerWeek > 0).length <= 1, label);
      const lift = ids.filter((x) => x !== 'running'), carrier = p.goals.find((x) => x.blend);
      assert.deepEqual(carrier ? [carrier.goal, ...carrier.blend!.map((x) => x.goal)] : lift.slice(0, 1), lift, label);
    }
  }
});

test('3.15 base first, then each goal at its own level; the plan says so and nothing reads "0 a week"', () => {
  const at = (main: number, other: number, extra: Partial<PlanInput> = {}) => generatePlan({ ...base, daysPerWeek: 5, goals: [offered('calisthenics', main), offered('bodybuilding', other)], ...extra });
  const start = at(0, 0);
  assert.equal(start.phase.title, 'Base phase');
  assert.match(start.phase.why, /one base for calisthenics and bodybuilding/);
  assert.match(start.phase.why, /From Level 2, calisthenics and bodybuilding get new moves of their own/);
  assert.match(generatePlan({ ...base, goals: [offered('strength', 0), offered('general', 0)] }).phase.why, /the same moves get more sets/, 'no new moves promised where there are none');
  assert.deepEqual(start.goals.map((x) => [x.sessionsPerWeek, x.within ?? null]), [[3, null], [0, 'calisthenics']]);
  assert.match(finding(start, 'goals_together')!.why, /the base first, up to Level 2.*coaching rule/);
  assert.doesNotMatch(finding(start, 'days_fewer')!.why, /bodybuilding 0/);
  assert.equal(finding(start, 'goals_queued'), undefined);
  assert.ok(start.goals[1].dose, 'a goal trained inside has its dose');
  assert.ok(start.levelTests.some((t) => t.id === 'pushup_max'));
  const built = at(2, 1);
  assert.equal(built.phase.id, 'build');
  assert.equal(built.goals[0].sessionsPerWeek, 4);
  assert.match(finding(built, 'goals_together')!.why, /bodybuilding: the base first.*calisthenics: past the base, trained at its own level/);
  assert.equal(at(3, 3).goals[0].sessionsPerWeek, 5, 'both at Level 3: one session more');
  assert.equal(at(3, 2).goals[0].sessionsPerWeek, 4);
  // A doctor first: the main goal alone, as before.
  assert.deepEqual(at(0, 0, { healthFlags: ['chest_pain'] }).goals.map((x) => [x.status, x.blend ?? null]), [['active', null], ['queued', null]]);
});

test('3.15 levelling up never puts a goal back on hold; a fourth strength goal waits', () => {
  for (const ids of [['strength', 'yoga', 'running'], ['strength', 'hyrox', 'yoga', 'running'], ['strength', 'bodybuilding', 'yoga', 'running'], ['running', 'yoga', 'strength'], ['yoga', 'strength', 'bodybuilding']]) {
    let before: string[] = [];
    for (const level of [0, 1, 2, 3, 4]) {
      const now = generatePlan({ ...base, goals: ids.map((id, i) => ({ ...g(id, 'none'), ...(i ? {} : { currentLevel: level }) })) }).goals.filter((x) => x.status === 'active').map((x) => x.goal);
      assert.ok(before.every((x) => now.includes(x)), `${ids.join('+')} at Level ${level}: ${before} became ${now}`);
      before = now;
    }
  }
  const four = generatePlan({ ...base, goals: ['calisthenics', 'bodybuilding', 'kettlebell', 'powerlifting', 'running'].map((id) => offered(id, 1)) });
  assert.deepEqual(four.goals.map((x) => x.status), ['active', 'active', 'active', 'queued', 'active']);
  assert.match(four.goals[3].unlockWhen!, /finish or drop/);
});

test('3.15 the roadmap: one base, then the next level of each goal', () => {
  const p = generatePlan({ ...base, goals: [offered('calisthenics', 1), offered('kettlebell', 1)] });
  const row = (goal: string, level: number) => ({ goal, level, title: `T${level}`, practice: ['x'], advance_when: 'y' });
  const titles = buildRoadmap(p, ['calisthenics', 'kettlebell'].flatMap((x) => [row(x, 0), row(x, 1), row(x, 2)]), new Set(['calisthenics'])).steps.map((s) => s.title);
  assert.deepEqual(titles, ['One base for all your goals', 'calisthenics, Level 1: T1', 'calisthenics, Level 2: T2', 'In the same sessions: kettlebell, Level 1', 'Then: kettlebell, Level 2: T2']);
});

test('3.0 extras unlock one at a time as the main goal levels up; the assessed level wins', () => {
  const goals = (lvl: number) => ['running', 'hyrox', 'yoga', 'mobility'].map((id, i) => ({ ...g(id, 'none'), ...(i === 0 ? { currentLevel: lvl } : {}) }));
  const active = (lvl: number) => generatePlan({ ...base, goals: goals(lvl) }).goals.filter((p) => p.status === 'active').length;
  assert.equal(active(1), 1);
  assert.equal(active(2), 2);
  assert.equal(active(3), 3);
  assert.equal(active(5), 3); // never more than one main goal plus two
  const plan = generatePlan({ ...base, goals: goals(4) });
  assert.equal(plan.phase.id, 'build');
  assert.equal(plan.goals[0].startLevel, 4);
  assert.match(plan.goals[3].unlockWhen!, /finish or drop/);
  assert.throws(() => validateInput({ ...base, goals: [{ ...g('strength'), currentLevel: 6 }] }), /bad level/);
  assert.equal(validateInput({ ...base, goals: [{ ...g('strength'), currentLevel: 2 }] }).goals[0].currentLevel, 2);
});

test('coach roadmap: assess first, main goal level by level, then waiting goals; no model involved', () => {
  const plan = generatePlan({ ...base, goals: ['strength', 'running'].map((id) => g(id, 'none')) });
  const rows = [0, 1, 2].map((level) => ({ goal: 'strength', level, title: `S${level}`, practice: [`practise ${level}`], advance_when: `pass ${level}` }));
  const fresh = buildRoadmap(plan, rows, new Set());
  assert.deepEqual(fresh.steps.map((s) => s.title), ['Check your real level', 'Strength, Level 0: S0', 'Strength, Level 1: S1', 'Alongside: Running, Level 0']);
  assert.equal(fresh.steps[1].moveOnWhen, 'pass 0');
  assert.match(fresh.steps[3].moveOnWhen, /main goal leads/);
  const checked = buildRoadmap(plan, rows, new Set(['strength']));
  assert.equal(checked.steps[0].title, 'Strength, Level 0: S0');
});

// ---- property tests (coach plan item 5): the cited bounds hold for any valid answers ----------------------------

test('properties: across 600 random valid inputs, energy never falls below BMR, protein stays 0.85-2.2 g/kg, exclusions hold, flags stop hard training', () => {
  // Small deterministic generator, so a failure always reproduces.
  let seed = 20261024;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const pick = <T>(xs: readonly T[]): T => xs[int(0, xs.length - 1)];
  const subset = <T>(xs: readonly T[]): T[] => xs.filter(() => rnd() < 0.25);
  // Expected exclusions, written out from the plan engine's sources (DIET_EXCLUDES, RESTRICTION_EXCLUDES).
  const dietEx: Record<string, string[]> = {
    vegetarian: ['meat', 'poultry', 'fish', 'shellfish', 'egg'], eggitarian: ['meat', 'poultry', 'fish', 'shellfish'],
    vegan: ['meat', 'poultry', 'fish', 'shellfish', 'egg', 'dairy', 'honey'], non_vegetarian: [],
  };
  const restrictionEx: Record<string, string[]> = {
    lactose: ['dairy'], gluten: ['wheat', 'barley', 'rye', 'oats'], peanut: ['peanut'], tree_nut: ['tree_nut'], soy: ['soy'], egg: ['egg'], fish: ['fish'], shellfish: ['shellfish'],
  };
  const restrictions = ['lactose', 'gluten', 'peanut', 'tree_nut', 'soy', 'egg', 'fish', 'shellfish'] as const;
  const flags = ['heart_condition', 'chest_pain', 'dizziness', 'pregnancy', 'other_medical'] as const;
  for (let i = 0; i < 600; i++) {
    const goals = [...new Set(Array.from({ length: int(1, 3) }, () => pick(CATALOG).goal))].map((id) => g(id, pick(EXPERIENCE)));
    const sex = pick(['male', 'female'] as const);
    const input = validateInput({
      ...base, ageYears: int(18, 80), sex, heightCm: int(145, 205), weightKg: int(42, 140), weightGoal: pick(WEIGHT_GOALS), goals,
      diet: pick(DIETS), restrictions: subset(restrictions), daysPerWeek: int(1, 7), sessionMinutes: pick([20, 30, 45, 60, 90]),
      healthFlags: subset(flags).filter((f) => f !== 'pregnancy' || sex === 'female'),
    });
    const plan = generatePlan(input);
    const n = plan.nutrition;
    const at = `case ${i}: ${JSON.stringify({ age: input.ageYears, sex, h: input.heightCm, w: input.weightKg, goal: input.weightGoal })}`;
    assert.ok(n.energyKcal >= n.bmrKcal - 5, `${at}: energy ${n.energyKcal} below BMR ${n.bmrKcal}`);
    assert.ok(n.proteinPerKg >= 0.85 && n.proteinPerKg <= 2.2, `${at}: protein ${n.proteinPerKg} g/kg`);
    assert.deepEqual(n.proteinRangeG, [Math.min(n.proteinG, Math.round((n.proteinWeightKg ?? input.weightKg) * 1.6)), Math.round((n.proteinWeightKg ?? input.weightKg) * 2.2)], `${at}: protein range`);
    assert.ok(Math.abs(n.proteinG - (n.proteinWeightKg ?? input.weightKg) * n.proteinPerKg) <= 0.5, `${at}: protein grams`);
    assert.ok(n.proteinWeightKg === null ? input.weightKg / (input.heightCm / 100) ** 2 <= 30.05 : n.proteinWeightKg < input.weightKg && Math.abs(n.proteinWeightKg - 30 * (input.heightCm / 100) ** 2) <= 0.06, `${at}: protein weight`);
    for (const tag of ['beef', 'pork', ...dietEx[input.diet], ...input.restrictions.flatMap((r) => restrictionEx[r])]) {
      assert.ok(n.excludedFoodTags.includes(tag), `${at}: ${tag} not excluded`);
    }
    if (n.excludedFoodTags.includes('soy')) assert.equal(n.maxSoyaChunksDryG, 0, `${at}: soya allowed despite soy exclusion`);
    const f = input.healthFlags ?? [];
    if (f.some((x) => x !== 'pregnancy')) {
      assert.ok(plan.review.some((r) => r.id === 'medical_clearance' && r.level === 'stop'), `${at}: no clearance stop`);
      assert.ok(plan.medicalHold && plan.goals.every((x) => x.startLevel <= MEDICAL_MAX_LEVEL), `${at}: medical hold not applied`);
      assert.ok(plan.weightGoal !== 'cut' && plan.weightGoal !== 'bulk', `${at}: deficit or surplus under a medical hold`);
    }
    if (f.includes('pregnancy')) {
      assert.ok(plan.review.some((r) => r.id === 'pregnancy' && r.level === 'stop'), `${at}: no pregnancy stop`);
      assert.notEqual(plan.weightGoal, 'cut', `${at}: cutting in pregnancy`);
    }
    assert.ok(plan.trainingDaysPerWeek >= 1 && plan.trainingDaysPerWeek <= 7, `${at}: ${plan.trainingDaysPerWeek} days`);
  }
});

test('pace moves only cut and bulk energy; balanced matches 3.0', () => {
  const kcal = (weightGoal: 'cut' | 'bulk' | 'maintain', pace?: 'easy' | 'balanced' | 'hard') =>
    generatePlan({ ...base, weightGoal, ...(pace ? { pace } : {}) }).nutrition.energyKcal;
  assert.equal(kcal('cut', 'balanced'), kcal('cut'));
  assert.ok(kcal('cut', 'easy') > kcal('cut', 'balanced') && kcal('cut', 'balanced') > kcal('cut', 'hard'));
  assert.ok(kcal('bulk', 'easy') < kcal('bulk', 'balanced') && kcal('bulk', 'balanced') < kcal('bulk', 'hard'));
  assert.equal(kcal('maintain', 'hard'), kcal('maintain', 'easy'));
  assert.equal(validateInput({ ...base, pace: 'hard' }).pace, 'hard');
  assert.throws(() => validateInput({ ...base, pace: 'extreme' }));
});

test('a cut never drops below the sex floor, and the floor never exceeds maintenance', () => {
  // Small, older, sedentary woman: 0.8 x maintenance would fall under 1,200 kcal.
  const small = { ...base, sex: 'female' as const, weightKg: 45, heightCm: 150, ageYears: 60, weightGoal: 'cut' as const, pace: 'hard' as const, dailyActivity: 'sedentary' as const };
  const cut = generatePlan(small).nutrition.energyKcal;
  const maintain = generatePlan({ ...small, weightGoal: 'maintain' }).nutrition.energyKcal;
  assert.ok(cut >= Math.min(CUT_FLOOR_KCAL.female, maintain) - 1, `cut ${cut}, maintenance ${maintain}`);
  assert.ok(cut <= maintain);
});

test('3.3 Build my plate conditions: kidney disease removes creatine; pregnancy applies the pregnancy rule', () => {
  const kidney = generatePlan({ ...base, supplements: ['creatine', 'protein_powder'], conditions: ['kidney'] });
  assert.equal(kidney.nutrition.proteinG, Math.round(base.weightKg * 0.8), 'KDIGO 2024: 0.8 g/kg until their doctor says otherwise');
  assert.ok(kidney.review.some((r) => r.id === 'kidney_protein' && r.level === 'stop'));
  assert.equal(generatePlan({ ...base, conditions: ['kidney'], proteinStep: 'low' }).nutrition.proteinG, kidney.nutrition.proteinG);
  assert.ok(!kidney.nutrition.supplements.some((s) => s.name.startsWith('Creatine')));
  assert.ok(kidney.nutrition.supplements.find((s) => s.name === 'Ask your doctor first')?.why.includes('kidney'));
  assert.equal(kidney.medicalHold, false, 'kidney disease alone does not put training on hold');
  const pregnant = generatePlan({ ...base, sex: 'female', weightGoal: 'cut', supplements: ['creatine'], conditions: ['pregnancy'] });
  assert.equal(pregnant.weightGoal, 'maintain');
  assert.equal(finding(pregnant, 'pregnancy')?.level, 'stop');
  assert.ok(!pregnant.nutrition.supplements.some((s) => s.name.startsWith('Creatine')));
  // A note-only condition changes nothing in the plan.
  const plain = generatePlan({ ...base, supplements: ['creatine'] });
  const noted = generatePlan({ ...base, supplements: ['creatine'], conditions: ['thyroid'] });
  assert.deepEqual(noted.nutrition, plain.nutrition);
  assert.throws(() => validateInput({ ...base, conditions: ['cancer'] }));
  assert.deepEqual(validateInput({ ...base, conditions: ['kidney', 'kidney'] }).conditions, ['kidney']);
});

test('3.4 schedule: chosen weekdays cap the week and are copied to the plan; none chosen changes nothing', () => {
  const free = generatePlan({ ...base, daysPerWeek: 5, goals: [g('strength', 'intermediate'), g('running', 'beginner')] });
  assert.deepEqual(free.schedule, { preferredDays: [], trainingTime: 'varies' });
  const fixed = generatePlan({ ...base, daysPerWeek: 5, trainingDays: [6, 1, 3], trainingTime: 'evening', goals: [g('strength', 'intermediate'), g('running', 'beginner')] });
  assert.deepEqual(fixed.schedule, { preferredDays: [1, 3, 6], trainingTime: 'evening' });
  assert.ok(fixed.trainingDaysPerWeek <= 3, `${fixed.trainingDaysPerWeek} days on 3 weekdays`);
  assert.equal(finding(fixed, 'days_by_weekday')?.level, 'info');
  assert.ok(free.trainingDaysPerWeek > 3);
  assert.throws(() => validateInput({ ...base, trainingDays: [0] }));
  assert.throws(() => validateInput({ ...base, trainingTime: 'whenever' }));
  assert.deepEqual(validateInput({ ...base, trainingDays: [5, 5, 2] }).trainingDays, [2, 5]);
});

test('3.8 protein for BMI 30 or more uses the weight at BMI 30 for the height (Weijs 2025); below 30 nothing changes', () => {
  const at = (weightKg: number) => generatePlan({ ...base, heightCm: 170, weightKg, weightGoal: 'cut' });
  // BMI 25 (72.3 kg): full weight, 1.6 g/kg since 3.9, no extra finding.
  const normal = at(72.3);
  assert.equal(normal.nutrition.proteinWeightKg, null, 'full body weight');
  assert.equal(normal.nutrition.proteinG, Math.round(72.3 * 1.6));
  assert.equal(finding(normal, 'protein_reference_weight'), undefined);
  // BMI 35 (101 kg): 30 x 1.70^2 = 86.7 kg, 139 g (3.9: 1.6 g/kg) instead of 162 g, explained in an info finding.
  const obese = at(101);
  assert.equal(obese.nutrition.proteinWeightKg, 86.7);
  assert.equal(obese.nutrition.proteinG, 139);
  assert.equal(obese.nutrition.proteinPerKg, 1.6, 'the g per kg is the same as at a lower BMI');
  assert.equal(finding(obese, 'protein_reference_weight')?.level, 'info');
  assert.match(finding(obese, 'protein_reference_weight')!.why, /139 g a day uses 86\.7 kg/);
  assert.match(finding(obese, 'protein_reference_weight')!.why, /doctor or dietitian/);
  // BMI 44 (127 kg): was 254 g on full weight; 173 g in 3.8; 139 g in 3.9. The doctor finding says how it was worked out.
  const severe = at(127.2);
  assert.equal(severe.nutrition.proteinWeightKg, 86.7);
  assert.equal(severe.nutrition.proteinG, 139);
  assert.match(finding(severe, 'very_high_bmi')!.why, /weight at BMI 30 for your height.*doctor or a dietitian/);
  assert.equal(finding(severe, 'protein_reference_weight'), undefined, 'one message at BMI 40+, inside the doctor finding');
  assert.equal(severe.nutrition.proteinPerMeal.grams, 22, 'per meal also uses the reference weight (0.25 x 86.7)');
  assert.ok(severe.sources.some((x) => x.includes('Weijs')));
  assert.equal(proteinWeightKg(80, 170), 80);
  assert.equal(RULES.r_protein_ref_bmi.value, 30);
});

test('3.5 energy working: maintenance, activity factor and goal factor are stored and match the target', () => {
  const cut = generatePlan({ ...base, weightGoal: 'cut', daysPerWeek: 4, dailyActivity: 'light', goals: [g('strength', 'intermediate')] });
  const e = cut.nutrition.energy;
  const bmr = 10 * 72 + 6.25 * 175 - 5 * 28 + 5;
  assert.equal(e.activity.factor, 1.55);
  assert.equal(e.activity.from, 'training_days');
  assert.equal(e.maintenanceKcal, Math.round((bmr * 1.55) / 10) * 10);
  assert.equal(e.goalFactor, 0.85);
  assert.equal(e.floor, null);
  assert.equal(cut.nutrition.energyKcal, Math.round((bmr * 1.55 * 0.85) / 10) * 10, 'the target is maintenance x goal factor');
  assert.ok(cut.nutrition.energyKcal < e.maintenanceKcal);
  // A busy day job beats few training days, and the plan says so.
  const job = generatePlan({ ...base, daysPerWeek: 2, dailyActivity: 'very_active' });
  assert.deepEqual([job.nutrition.energy.activity.factor, job.nutrition.energy.activity.from], [1.725, 'daily_activity']);
  assert.equal(job.nutrition.energyKcal, job.nutrition.energy.maintenanceKcal, 'maintain: target = maintenance');
  // A small, inactive person cutting hard hits the cut minimum; the plan names the floor.
  const small = generatePlan({ ...base, sex: 'female', heightCm: 150, weightKg: 45, ageYears: 60, weightGoal: 'cut', pace: 'hard', daysPerWeek: 1, dailyActivity: 'sedentary' });
  assert.notEqual(small.nutrition.energy.floor, null);
  assert.ok(small.nutrition.energyKcal >= small.nutrition.bmrKcal - 5);
  // Across many inputs, the stored working always reproduces the stored target.
  for (const weightGoal of ['cut', 'bulk', 'recomp', 'maintain', 'general'] as const) {
    for (const daysPerWeek of [1, 3, 5, 7]) {
      const p = generatePlan({ ...base, weightGoal, daysPerWeek, dailyActivity: 'active' });
      const w = p.nutrition.energy;
      if (w.floor === null) {
        const raw = (10 * 72 + 6.25 * 175 - 5 * 28 + 5) * w.activity.factor * w.goalFactor;
        assert.equal(p.nutrition.energyKcal, Math.round(raw / 10) * 10, `${weightGoal} ${daysPerWeek}`);
      }
    }
  }
});

test('own exclusion words name whole food groups: "milk" leaves out all dairy; plant milks and peanut butter do not', () => {
  const plan = (otherRestrictions: string[]) => generatePlan({ ...base, otherRestrictions, supplements: ['protein_powder'] });
  assert.ok(plan(['milk']).nutrition.excludedFoodTags.includes('dairy'));
  assert.ok(plan(['no dairy please']).nutrition.excludedFoodTags.includes('dairy'));
  assert.match(plan(['milk']).nutrition.supplements.find((s) => s.name === 'Protein powder')!.how, /pea or soy protein/, 'never whey');
  assert.ok(!plan(['coconut milk']).nutrition.excludedFoodTags.includes('dairy'));
  assert.ok(!plan(['peanut butter']).nutrition.excludedFoodTags.includes('dairy'));
  assert.ok(plan(['peanut butter']).nutrition.excludedFoodTags.includes('peanut'));
  assert.ok(plan(['prawns']).nutrition.excludedFoodTags.includes('shellfish'));
  assert.deepEqual(plan(['sesame']).nutrition.excludedFoodTags, plan([]).nutrition.excludedFoodTags, 'unknown words only match food names');
});

test('body-type goal change: only the self-described slim_soft build with a beginner bulk moves to recomposition, never from BMI alone, and always with a visible finding', () => {
  // Remediation 2026-11-02 (finding 6). No body-fat estimate exists in the input, so nothing is inferred from BMI or
  // appearance; the change is shown on the review step. Rule and wording are pending professional review.
  const normal = { ...base, heightCm: 175, weightKg: 70 }; // BMI 22.9
  const beginner = [g('strength', 'beginner')];
  for (const bodyType of ['lean', 'average', 'muscular', 'extra_fat', undefined] as const) {
    assert.equal(generatePlan({ ...normal, bodyType, weightGoal: 'bulk', goals: beginner }).weightGoal, 'bulk', `${bodyType}`);
  }
  const soft = generatePlan({ ...normal, bodyType: 'slim_soft', weightGoal: 'bulk', goals: beginner });
  assert.equal(soft.weightGoal, 'recomp');
  const f = soft.review.find((r) => r.id === 'bulk_slim_soft')!;
  assert.equal(f.level, 'change');
  assert.doesNotMatch(f.why, /skinny/i, 'no label used as a diagnosis');
  assert.equal(generatePlan({ ...normal, bodyType: 'slim_soft', weightGoal: 'bulk', goals: [g('strength', 'intermediate')] }).weightGoal, 'bulk', 'trained lifters keep their bulk');
  for (const weightGoal of ['cut', 'recomp', 'maintain', 'general'] as const) {
    assert.equal(generatePlan({ ...normal, bodyType: 'slim_soft', weightGoal, goals: beginner }).weightGoal, weightGoal, weightGoal);
  }
  // Recomposition is maintenance energy: no hidden deficit.
  assert.equal(soft.nutrition.energyKcal, generatePlan({ ...normal, bodyType: 'slim_soft', weightGoal: 'maintain', goals: beginner }).nutrition.energyKcal);
});

test('age from year of birth is the youngest possible age, so a 17-year-old never passes the 18+ gate', () => {
  const nov2026 = new Date(Date.UTC(2026, 10, 3));
  assert.equal(ageFromBirthYear(2008, nov2026), 17); // born Dec 2008: still 17 in Nov 2026
  assert.throws(() => validateInput({ ...base, ageYears: ageFromBirthYear(2008, nov2026) }));
  assert.equal(ageFromBirthYear(2007, nov2026), 18);
  assert.equal(ageFromBirthYear(2007, new Date(Date.UTC(2026, 0, 1))), 18); // turns 19 during 2026: at least 18 on 1 Jan
});

// ---- 3.7: plan generator data (Levlofit Encyclopedia 17) ------------------------------------------------------

test("3.16 a doctor's yes lifts the light plan, never the food limits, and no warning sign can be cleared", () => {
  const ill = { ...base, weightKg: 85, weightGoal: 'cut' as const, pace: 'hard' as const, healthFlags: ['diabetes' as const], goals: [g('strength', 'intermediate')] };
  const light = generatePlan(ill), trained = generatePlan({ ...ill, doctorCleared: ['diabetes'] }), both = generatePlan({ ...ill, doctorCleared: ['diabetes', 'weight_change'] });
  assert.deepEqual([light.medicalHold, light.foodHold, light.weightGoal], [true, true, 'maintain']);
  assert.deepEqual([trained.medicalHold, trained.foodHold, trained.weightGoal], [false, true, 'maintain']);
  assert.ok(trained.goals[0].startLevel > light.goals[0].startLevel, 'their own level again');
  assert.deepEqual([both.medicalHold, both.foodHold, both.weightGoal], [false, true, 'cut']);
  assert.equal(both.nutrition.energyKcal, generatePlan({ ...ill, healthFlags: [], pace: 'easy' }).nutrition.energyKcal, 'at the gentle pace, whatever they chose');
  const note = (p: typeof light) => p.review.find((f) => f.id === 'doctor_cleared')?.why ?? '';
  assert.match(note(trained), /needs its own yes from your doctor/); assert.match(note(both), /slow loss/); assert.equal(note(light), '');
  assert.ok(!trained.review.some((f) => f.level === 'stop'));
  // A second strength goal waits for the doctor, not for a level, and joins the same sessions after the yes.
  const two = { ...ill, goals: [g('strength'), g('bodybuilding')] }, held = generatePlan(two), free = generatePlan({ ...two, doctorCleared: ['diabetes'] });
  assert.deepEqual([held.goals[1].status, held.goals[1].unlockWhen], ['queued', 'your doctor allows normal training']);
  assert.deepEqual([free.goals[1].status, free.goals[1].within], ['active', 'strength']);
  // A flag given later is not covered; a warning sign or lost weight never is; kidney disease keeps the food at maintenance.
  assert.equal(generatePlan({ ...ill, healthFlags: ['diabetes', 'thyroid'], doctorCleared: ['diabetes'] }).medicalHold, true);
  for (const sign of ['chest_pain', 'dizziness', 'breathless', 'supervised_only', 'unplanned_loss'] as const) {
    assert.throws(() => validateInput({ ...ill, doctorCleared: [sign] }), sign);
    const p = generatePlan({ ...ill, healthFlags: ['diabetes', sign], doctorCleared: ['diabetes', 'weight_change'] });
    assert.deepEqual([p.medicalHold, p.weightGoal], [true, 'maintain'], sign);
  }
  assert.equal(generatePlan({ ...ill, conditions: ['kidney'], doctorCleared: ['diabetes', 'weight_change'] }).weightGoal, 'maintain');
  const big = { ...base, weightKg: 130 };
  assert.deepEqual([generatePlan(big).medicalHold, generatePlan({ ...big, doctorCleared: ['high_bmi'] }).medicalHold, generatePlan({ ...big, doctorCleared: ['high_bmi'] }).foodHold], [true, false, true]);
  assert.equal(generatePlan({ ...base, weightKg: 50, doctorCleared: ['high_bmi'] }).medicalHold, true, 'very low weight stays light');
  assert.equal(generatePlan(base).foodHold, false);
});

test('3.16 a cut takes at most 500 kcal a day off below BMI 30, for every body, pace and week', () => {
  let capped = 0;
  for (const sex of ['male', 'female'] as const) for (const weightKg of [55, 70, 85, 91, 100, 118]) for (const pace of ['easy', 'balanced', 'hard'] as const) for (const daysPerWeek of [2, 6]) {
    const who = { ...base, sex, weightKg, pace, daysPerWeek, dailyActivity: 'active' as const };
    const keep = generatePlan({ ...who, weightGoal: 'maintain' }).nutrition.energyKcal, cut = generatePlan({ ...who, weightGoal: 'cut' });
    if (cut.weightGoal !== 'cut') continue;
    const gap = keep - cut.nutrition.energyKcal;
    if (weightKg / 1.75 ** 2 < 30) assert.ok(gap <= RULES.r_cut_deficit_max.value + 10, `${sex} ${weightKg} ${pace}: ${gap}`); // both are rounded
    if (Math.abs(gap - 500) <= 10) capped++;
  }
  assert.ok(capped > 0, 'the limit is reached by someone');
});

test('3.7 rules table: every number the engine used before 3.7 is unchanged and now read from RULES', () => {
  assert.equal(RULES.r_strength_min.value, 2);
  assert.deepEqual(RULES.r_cardio_min.value, [150, 300]);
  assert.deepEqual(RULES.r_protein.value, [1.6, 2.2], '3.9: Morton 2018 (was ISSN 1.4 to 2.0)');
  assert.deepEqual(CUT_FLOOR_KCAL, { female: 1200, male: 1500 });
  assert.equal(MEDICAL_MAX_LEVEL, 1);
  assert.deepEqual(RULES.r_no_beef_pork.value, ['beef', 'pork']);
  for (const r of Object.values(RULES)) {
    assert.ok(r.evidence.length > 0 && r.source.length > 5, `${r.id} needs evidence and a source`);
    // Research names a study somebody can look up; a rule of our own says "coaching", never "research".
    if ((r.evidence as readonly string[]).includes('research')) assert.match(r.source, /doi:10\.|\b(?:19|20)\d{2}\b/, r.id);
    assert.equal(r.id, Object.keys(RULES).find((k) => RULES[k as keyof typeof RULES] === r));
  }
  // The plan the engine builds still matches the 3.6 numbers for the same person.
  const p = generatePlan({ ...base, weightGoal: 'cut', daysPerWeek: 3 });
  assert.equal(p.activityGuideline.moderateMinutesPerWeek[0], 150);
  assert.equal(p.nutrition.proteinPerKg, 1.6, '3.9: a beginner cut gets 1.6 (was 2.0)');
  assert.equal(p.nutrition.proteinG, 115);
  assert.ok(p.nutrition.excludedFoodTags.includes('beef') && p.nutrition.excludedFoodTags.includes('pork'));
});

test('3.7 no beef or pork for any diet, whatever else is chosen', () => {
  for (const diet of DIETS) {
    const tags = generatePlan({ ...base, diet, restrictions: [], otherRestrictions: [] }).nutrition.excludedFoodTags;
    assert.ok(tags.includes('beef') && tags.includes('pork'), diet);
  }
});

test('3.7 dose: every active goal gets the dose for its goal and level; queued goals get none', () => {
  assert.equal(doseFor('strength', 'strength', 0)!.setsPerExercise, '2');
  assert.equal(doseFor('strength', 'strength', 0)!.repsInReserve, '2 to 3');
  assert.equal(doseFor('strength', 'strength', 2)!.setsPerExercise, '3');
  assert.match(doseFor('strength', 'strength', 3)!.reps, /3 to 6 on main lifts/);
  assert.equal(doseFor('bodybuilding', 'strength', 1)!.reps, '8 to 12', 'physique Level 0-1 uses the strength foundation dose');
  assert.match(doseFor('bodybuilding', 'strength', 3)!.setsPerExercise, /^3, plus up to 3 extra/, 'the sets the sessions really give');
  assert.match(doseFor('calisthenics', 'strength', 2)!.reps, /hard variation/);
  assert.equal(doseFor('boxing', 'skill', 2), null, 'no dose data for skill sports');
  const p = generatePlan({ ...base, goals: [g('strength', 'intermediate'), g('running'), g('yoga')] });
  assert.equal(p.goals[0].dose!.setsPerExercise, '3');
  assert.equal(p.goals[1].status, 'active');
  assert.ok(p.goals[1].dose);
  assert.equal(p.goals[2].status, 'queued');
  assert.equal(p.goals[2].dose, null);
});

test('3.7 dose under a medical hold is the Level 0-1 dose, and no maximal level tests are offered', () => {
  const p = generatePlan({ ...base, goals: [g('strength', 'advanced')], healthFlags: ['dizziness'] });
  assert.equal(p.goals[0].dose!.setsPerExercise, '2');
  assert.deepEqual(p.levelTests, []);
  const pregnant = generatePlan({ ...base, sex: 'female', goals: [g('strength', 'intermediate')], healthFlags: ['pregnancy'] });
  assert.deepEqual(pregnant.levelTests, []);
});

test('3.7 level tests: women get their own targets, older adults no heavy 5-rep tests, chair stands from 60', () => {
  const men = generatePlan({ ...base, goals: [g('strength', 'intermediate')] }).levelTests;
  const women = generatePlan({ ...base, sex: 'female', goals: [g('strength', 'intermediate')] }).levelTests;
  const push = (ts: typeof men) => ts.find((t) => t.id === 'pushup_max')!.levels.map((l) => l.target);
  assert.deepEqual(push(men), ['5 incline or knee push-ups', '10', '25', '40']);
  assert.deepEqual(push(women), ['3 knee push-ups', '5', '15', '25']);
  assert.ok(men.length <= 5);
  for (const t of men) for (const l of t.levels) assert.ok(l.level >= 1 && l.level <= 4 && l.target !== '-');
  const pl = generatePlan({ ...base, sex: 'female', goals: [{ goal: 'powerlifting', name: 'Powerlifting', kind: 'strength', coachLedFromLevel: null, experience: 'intermediate' }] }).levelTests;
  const ratio = (id: string) => pl.find((t) => t.id === id)!.levels.map((l) => l.target);
  assert.deepEqual(ratio('bench_5rm_ratio'), ['0.4', '0.55', '0.75'], 'bench at about 0.75 of the men\'s column');
  assert.deepEqual(ratio('squat_5rm_ratio'), ['0.65', '0.85', '1.3'], 'squat at about 0.85 of the men\'s column');
  const older = generatePlan({ ...base, ageYears: 67, goals: [{ goal: 'powerlifting', name: 'Powerlifting', kind: 'strength', coachLedFromLevel: null, experience: 'beginner' }] });
  assert.ok(!older.levelTests.some((t) => t.id.endsWith('_ratio')), 'no heavy 5-rep tests from 65');
  assert.ok(older.levelTests.some((t) => t.id === 'sit_to_stand_30s'));
  assert.ok(!men.some((t) => t.id === 'sit_to_stand_30s'));
});

test('3.7 timeline: a cut promises 0.5-1% a week in kg, a bulk 0.25-0.5% (0.25% from Level 3), others no scale change', () => {
  const cut = generatePlan({ ...base, weightKg: 80, weightGoal: 'cut' }).timeline.weightChange!;
  assert.equal(cut.direction, 'loss');
  assert.deepEqual(cut.percentPerWeek, [0.5, 1]);
  assert.deepEqual(cut.kgPerWeek, [0.4, 0.8]);
  const lean = generatePlan({ ...base, weightKg: 70, weightGoal: 'cut', bodyType: 'lean' }).timeline.weightChange!;
  assert.match(lean.why, /lower end/);
  const bulk = generatePlan({ ...base, weightKg: 60, weightGoal: 'bulk', goals: [g('strength', 'intermediate')] }).timeline.weightChange!;
  assert.deepEqual(bulk.kgPerWeek, [0.15, 0.3]);
  const advBulk = generatePlan({ ...base, weightGoal: 'bulk', goals: [g('strength', 'advanced')] }).timeline.weightChange!;
  assert.deepEqual(advBulk.percentPerWeek, [0.25, 0.25]);
  assert.equal(generatePlan({ ...base, weightGoal: 'maintain' }).timeline.weightChange, null);
  // A medical hold turns a cut into maintenance, so the timeline promises no loss either.
  assert.equal(generatePlan({ ...base, weightGoal: 'cut', healthFlags: ['chest_pain'] }).timeline.weightChange, null);
  const t = generatePlan({ ...base, goals: [g('strength', 'intermediate'), g('running')] }).timeline;
  assert.ok(t.expectations.some((e) => e.id === 'vo2max'));
  assert.ok(t.expectations.some((e) => e.id === 'lean_mass'));
  assert.ok(!generatePlan({ ...base, sex: 'female' }).timeline.expectations.some((e) => e.id === 'lean_mass'), 'the lean-mass range was measured in men');
  for (const e of t.expectations) assert.ok(e.source.length > 10, e.id);
});

test('health screen: signs put a doctor before any training; a known disease does so for the inactive', () => {
  const why = (flag: any) => finding(generatePlan({ ...base, healthFlags: [flag] }), 'medical_clearance')!.why;
  for (const f of ['chest_pain', 'dizziness', 'breathless', 'supervised_only']) assert.match(why(f), /before you start any training, light sessions too/, f);
  for (const f of ['heart_condition', 'diabetes', 'other_medical']) assert.match(why(f), /If you have not been active[^.]*see a doctor before you start/, f);
  assert.match(why('thyroid'), /Start with light activity only/);
  const old = (healthFlags: any[]) => finding(generatePlan({ ...base, ageYears: 70, healthFlags }), 'older_adults')!.why;
  assert.match(old([]), /standing on one leg/);
  assert.doesNotMatch(old(['dizziness']), /one leg/);
});

test('3.7 findings: older adults, hard cardio beside strength, and midday heat', () => {
  const older = generatePlan({ ...base, ageYears: 66 });
  assert.ok(older.review.some((f) => f.id === 'older_adults' && f.source.includes('WHO')));
  assert.ok(!generatePlan(base).review.some((f) => f.id === 'older_adults'));
  const both = generatePlan({ ...base, goals: [g('strength', 'intermediate'), g('running')] });
  assert.ok(both.review.some((f) => f.id === 'concurrent_spacing'));
  // A beginner's one easy run keeps its own 3.6 finding instead.
  const beginner = generatePlan({ ...base, goals: [g('strength'), g('running')] });
  assert.ok(beginner.review.some((f) => f.id === 'hybrid_run'));
  assert.ok(!beginner.review.some((f) => f.id === 'concurrent_spacing'));
  assert.ok(generatePlan({ ...base, trainingTime: 'midday' }).review.some((f) => f.id === 'midday_heat'));
  assert.ok(!generatePlan({ ...base, trainingTime: 'evening' }).review.some((f) => f.id === 'midday_heat'));
});

test('3.7 protein per meal, deload and busy weeks', () => {
  const p = generatePlan({ ...base, weightKg: 72 });
  assert.equal(p.nutrition.proteinPerMeal.grams, 20, '0.25 g/kg is 18 g, raised to the 20 g floor');
  assert.equal(p.nutrition.proteinPerMeal.mealsToReachTarget, Math.ceil(p.nutrition.proteinG / 20));
  assert.equal(generatePlan({ ...base, heightCm: 230, weightKg: 158 }).nutrition.proteinPerMeal.grams, 40, 'capped at 40 g');
  assert.equal(generatePlan({ ...base, weightKg: 91 }).nutrition.proteinPerMeal.grams, 23);
  assert.equal(generatePlan({ ...base, weightKg: 120 }).nutrition.proteinPerMeal.grams, 23, '3.8: BMI 39 counts the BMI 30 weight, 91.9 kg');
  assert.equal(p.deload, null, 'no deload rule before Level 2');
  assert.match(generatePlan({ ...base, goals: [g('strength', 'intermediate')] }).deload!.how, /^No lighter week by the calendar/);
  for (const goal of ['bodybuilding', 'aesthetic']) {
    const week = (experience: 'intermediate' | 'advanced', daysPerWeek: number) => generatePlan({ ...base, daysPerWeek, goals: [{ ...g('bodybuilding', experience), goal }] }).goals[0].sessionsPerWeek;
    assert.equal(week('advanced', 5), 5, 'muscle size from Level 3: a fifth session');
    assert.ok(week('advanced', 4) <= 4 && week('intermediate', 5) <= 4);
  }
  assert.equal(generatePlan({ ...base, goals: [g('running', 'intermediate')] }).deload, null);
  assert.equal(p.busyWeek.strengthSessionsPerWeek, 1);
  assert.equal(generatePlan({ ...base, ageYears: 62 }).busyWeek.strengthSessionsPerWeek, 2);
});

test('live test fixes: very low or very high BMI sends the person to a doctor with a light plan', () => {
  const thin = generatePlan({ ...base, weightKg: 45, heightCm: 175, weightGoal: 'bulk' }); // BMI 14.7
  assert.equal(thin.medicalHold, true);
  assert.equal(finding(thin, 'very_underweight')?.level, 'stop');
  assert.ok(finding(thin, 'medical_hold'));
  assert.equal(thin.weightGoal, 'maintain', 'below BMI 16 a surplus waits for a doctor');
  assert.deepEqual(thin.levelTests, [], 'no maximal tests under a medical hold');
  assert.ok(thin.goals.every((g) => g.startLevel <= MEDICAL_MAX_LEVEL));
  const big = generatePlan({ ...base, weightKg: 125, heightCm: 170, weightGoal: 'cut' }); // BMI 43.3
  assert.equal(big.medicalHold, true);
  assert.equal(finding(big, 'very_high_bmi')?.level, 'stop');
  assert.equal(big.weightGoal, 'cut', 'steady fat loss stays the aim');
  const normal = generatePlan(base);
  assert.equal(normal.medicalHold, false);
});

test('nobody who has never run is timed over 5 km on day one', () => {
  const ids = (goal: string, kind: string, experience: string) => generatePlan({ ...base, goals: [{ ...base.goals[0], goal, name: goal, kind: kind as never, experience: experience as never }] }).levelTests.map((t) => t.id);
  for (const [g, k] of [['running', 'endurance'], ['general', 'general']]) {
    assert.ok(!ids(g, k, 'none').includes('run_5k'), g);
    assert.ok(ids(g, k, 'beginner').includes('run_5k'), g);
  }
  assert.deepEqual(ids('running', 'endurance', 'none'), [], 'no test can place them, so none is promised');
  assert.ok(ids('general', 'general', 'none').includes('pushup_max'));
});

test('live test fixes: an older beginner gets gentle tests; an injury removes the tests that load it', () => {
  const older = generatePlan({ ...base, ageYears: 78, goals: [{ ...base.goals[0], goal: 'general', name: 'General fitness', kind: 'general' as never, experience: 'none' }] });
  const ids = older.levelTests.map((t) => t.id);
  assert.ok(!ids.includes('run_5k') && !ids.includes('squat_bw_ctrl') && !ids.includes('pullup_max'), ids.join());
  assert.ok(ids.includes('sit_to_stand_30s'));
  const knee = generatePlan({ ...base, injuries: 'left knee ACL tear, squats and stairs hurt' });
  const kneeIds = knee.levelTests.map((t) => t.id);
  assert.ok(!kneeIds.includes('squat_bw_ctrl') && !kneeIds.includes('run_5k') && !kneeIds.includes('sit_to_stand_30s'), kneeIds.join());
  const shoulder = generatePlan({ ...base, injuries: 'right shoulder impingement' });
  assert.ok(!shoulder.levelTests.some((t) => t.id === 'pushup_max' || t.id === 'pullup_max'));
});

test('3.8.1: level tests need the kit they use and a coach-safe start (14-day audit)', () => {
  const ids = (x: Partial<Parameters<typeof generatePlan>[0]>) => generatePlan({ ...base, ...x }).levelTests.map((t) => t.id);
  const home0 = ids({ goals: [g('strength', 'none')], equipment: 'none' });
  assert.ok(!home0.some((id) => /_5rm_ratio$/.test(id)), 'no barbell tests with no equipment');
  assert.ok(!home0.includes('pullup_max'), 'no pull-up test without a bar');
  assert.ok(home0.includes('pushup_max') && home0.includes('plank_hold'));
  assert.ok(!ids({ goals: [g('strength', 'none')], equipment: 'gym' }).some((id) => /_5rm_ratio$/.test(id)), 'no 5-rep max on day one for a new lifter, even in a gym');
  assert.ok(ids({ goals: [g('strength', 'intermediate')], equipment: 'gym' }).includes('bench_5rm_ratio'), 'an intermediate in a gym keeps them');
  assert.ok(!ids({ goals: [g('strength', 'intermediate')], equipment: 'home' }).some((id) => /_5rm_ratio$/.test(id)), 'home dumbbells are not a barbell');
  assert.ok(ids({ goals: [g('strength', 'intermediate')], equipment: 'custom', equipmentItems: ['Barbell and plates'] }).includes('squat_5rm_ratio'));
  assert.ok(ids({ goals: [g('strength', 'none')], equipment: 'custom', equipmentItems: ['Pull-up bar'] }).includes('pullup_max'));
  assert.ok(ids({ goals: [g('strength', 'none')], equipment: 'home' }).includes('pullup_max'), 'a home setup can have a bar');
});

test('3.9 protein: 1.6 g/kg by default, 2.2 for an experienced lifter cutting or recomposing, when their food can bring it (Morton 2018)', () => {
  const at = (x: Partial<PlanInput>) => generatePlan({ ...base, dailyActivity: 'very_active', diet: 'non_vegetarian', ...x }).nutrition;
  for (const weightGoal of ['maintain', 'bulk', 'recomp', 'cut'] as const) assert.equal(at({ weightGoal, goals: [g('strength', 'beginner')] }).proteinPerKg, 1.6, weightGoal);
  assert.equal(at({ weightGoal: 'cut', pace: 'hard', goals: [g('strength', 'beginner')] }).proteinPerKg, 1.6, '3.14: a fast pace does not give a beginner a lifter\'s target');
  assert.equal(at({ weightGoal: 'cut', goals: [g('strength', 'intermediate')] }).proteinPerKg, 2.2, 'an experienced lifter cutting');
  assert.equal(at({ weightGoal: 'recomp', goals: [g('bodybuilding', 'advanced')] }).proteinPerKg, 2.2);
  assert.equal(at({ weightGoal: 'bulk', goals: [g('strength', 'intermediate')] }).proteinPerKg, 1.6, 'a surplus needs no more than the plateau');
  assert.equal(at({ weightGoal: 'cut', goals: [g('running', 'advanced')] }).proteinPerKg, 1.6, 'an experienced runner is not a lifter');
  // The BMI 35 beginner of the 14-day audit: 154 g was a third of her 1,810 kcal; now 123 g, with 2.2 g/kg as the top.
  const her = at({ sex: 'female', ageYears: 38, heightCm: 160, weightKg: 90, weightGoal: 'cut', goals: [g('strength', 'none')] });
  assert.equal(her.proteinG, 123);
  assert.deepEqual(her.proteinRangeG, [123, 169]);
});

test('3.14: the protein target is what their food can bring, never above it, and the plan says so', () => {
  const him = validateInput({ ageYears: 28, sex: 'male', heightCm: 178, weightKg: 78, weightGoal: 'cut', pace: 'hard', diet: 'vegetarian', restrictions: [], goals: [{ goal: 'strength', name: 'Strength', kind: 'strength', coachLedFromLevel: null, experience: 'intermediate' }] });
  const at = (over: Record<string, unknown> = {}) => generatePlan(validateInput({ ...him, ...over })), g = (over: Record<string, unknown> = {}) => at(over).nutrition.proteinG;
  const note = (over: Record<string, unknown> = {}) => at(over).review.find((f) => f.id === 'protein_from_food');
  assert.ok(g() > 125 && g() < 172, `a vegetarian lifter's food stops short of 172 g: ${g()}`);
  assert.match(note()!.title, new RegExp(`^${g()} g of protein a day: what your food can bring$`));
  assert.match(note()!.why, /levels off at about 172 g/);
  assert.match(note()!.why, /An easier pace leaves more room for food/);
  assert.doesNotMatch(note()!.why + note()!.title, /powder|whey/i, 'nothing offered to someone who may have said no');
  assert.ok(g({ budget: 'low' }) < g() && g() < g({ diet: 'non_vegetarian' }) && g() < g({ supplements: ['protein_powder'] }), 'budget, diet and a scoop change what food brings');
  assert.ok(g({ noStove: true }) <= 125 && g({ noStove: true, budget: 'low' }) < g({ noStove: true }) && g({ noStove: true, restrictions: ['soy'] }) < g({ noStove: true }), 'a room without a stove brings less');
  assert.ok(g({ restrictions: ['soy'] }) < g() && g({ dislikes: ['soya chunks'] }) === g({ restrictions: ['soy'] }), 'an allergy and a dislike both take soya off the plate');
  // A beginner on the fastest pace: 1.6 g per kg, which this food reaches, so no note.
  const beginner = { goals: him.goals.map((x) => ({ ...x, experience: 'beginner' })) };
  assert.equal(g(beginner), 125);
  assert.equal(note(beginner), undefined);
  // A small day: the target is under 1.6 g per kg, the range starts at it, and it stays above the basic allowance.
  const her = at({ sex: 'female', ageYears: 45, heightCm: 158, weightKg: 68, ...beginner }).nutrition;
  assert.ok(her.proteinPerKg >= 0.85 && her.proteinPerKg < 1.6 && her.proteinRangeG[0] === her.proteinG, JSON.stringify(her));
  assert.ok(her.proteinG * 4 <= her.energyKcal * 0.27);
  // The doctor's call: kidney disease keeps its own amount, and nobody on hold or pregnant is told about the gap.
  assert.equal(at({ conditions: ['kidney'] }).nutrition.proteinPerKg, 0.8);
  for (const over of [{ conditions: ['kidney'] }, { healthFlags: ['heart_condition'] }, { sex: 'female', healthFlags: ['pregnancy'] }]) assert.equal(note(over), undefined, JSON.stringify(over));
  // The first step they asked for: the low end, never below it, and the full amount kept for the way back up.
  const low = at({ proteinStep: 'low' });
  assert.equal(low.nutrition.proteinG, 125);
  assert.equal(low.nutrition.proteinG, low.nutrition.proteinRangeG[0]);
  assert.equal(low.nutrition.proteinFullG, g(), 'the way back up goes to what food can bring');
  assert.ok(low.review.some((f) => f.id === 'protein_step' && f.why.includes(`${g()} g was too much`)));
  assert.equal(at().nutrition.proteinFullG, undefined);
  assert.equal(at({ weightGoal: 'maintain', pace: undefined, proteinStep: 'low' }).nutrition.proteinFullG, undefined, 'already at the low end: nothing to step back up to');
  assert.equal(at({ sex: 'female', ageYears: 45, heightCm: 158, weightKg: 68, proteinStep: 'low', ...beginner }).nutrition.proteinFullG, undefined, 'food sets it lower already');
  assert.throws(() => validateInput({ ...him, proteinStep: 'none' }));
  assert.throws(() => validateInput({ ...him, dislikes: ['x'.repeat(41)] }));
});

// ---- 3.12: Gain weight as a goal of its own (owner request 2026-12-25) ----
const thinMan: PlanInput = { ...base, ageYears: 24, weightKg: 54, weightGoal: 'gain', goals: [g('bodybuilding', 'none')], daysPerWeek: 4, dailyActivity: 'sedentary', equipment: 'none' }; // BMI 17.6
const diff = (p: ReturnType<typeof generatePlan>) => p.nutrition.energyKcal - p.nutrition.energy.maintenanceKcal;
const ids = (p: ReturnType<typeof generatePlan>) => p.review.map((f) => f.id);

test('gain weight: 300, 400 or 500 kcal a day over maintenance by pace, whatever the body size, and the weekly aim agrees with it', () => {
  assert.deepEqual(RULES.r_gain_surplus.value, [300, 400, 500]);
  for (const [pace, kcal] of [['easy', 300], ['balanced', 400], ['hard', 500]] as const) {
    for (const body of [{}, { sex: 'female' as const, heightCm: 158, weightKg: 44 }, { weightKg: 72 }]) {
      const p = generatePlan({ ...thinMan, ...body, pace });
      assert.equal(p.weightGoal, 'gain');
      assert.ok(Math.abs(diff(p) - kcal) <= 10, `${pace}: ${diff(p)}`); // both figures are rounded to 10
      assert.equal(p.nutrition.energy.goalAddKcal, kcal);
      assert.equal(p.nutrition.energy.floor, null);
      const w = p.timeline.weightChange!, perWeek = (kcal * 7) / 7700;
      assert.equal(w.direction, 'gain');
      assert.ok(perWeek >= w.kgPerWeek[0] && perWeek <= w.kgPerWeek[1], `someone who follows the plan exactly is on track: ${perWeek}`);
      const pct = (perWeek / (('weightKg' in body && body.weightKg) || thinMan.weightKg)) * 100;
      assert.ok(pct >= w.percentPerWeek[0] && pct <= w.percentPerWeek[1], `also in %: ${pct}`);
    }
  }
  assert.equal(generatePlan(thinMan).nutrition.proteinPerKg, 1.6);
});

test('gain weight is lifting: full-body strength days, no added cardio', () => {
  for (const [exp, days] of [['none', 3], ['beginner', 3], ['intermediate', 4]] as const) {
    const p = generatePlan({ ...thinMan, goals: [g('bodybuilding', exp)] });
    assert.equal(p.trainingDaysPerWeek, days, exp);
    assert.ok(p.goals.every((x) => x.kind === 'strength'));
  }
});

test('gain weight: never swapped for recomposition when thin, a lean bulk above the healthy range, no surplus in obesity', () => {
  assert.equal(generatePlan({ ...thinMan, bodyType: 'slim_soft' }).weightGoal, 'gain');
  assert.equal(generatePlan({ ...thinMan, weightKg: 70, bodyType: 'slim_soft' }).weightGoal, 'gain', 'asked for in so many words');
  assert.equal(generatePlan({ ...thinMan, weightGoal: 'bulk', bodyType: 'slim_soft' }).weightGoal, 'bulk', 'an underweight bulk is not held at maintenance either');
  const over = generatePlan({ ...thinMan, weightKg: 85 }); // BMI 27.8
  assert.equal(over.weightGoal, 'bulk');
  assert.ok(ids(over).includes('gain_above_range') && diff(over) < 300);
  const obese = generatePlan({ ...thinMan, weightKg: 96 }); // BMI 31.3
  assert.equal(obese.weightGoal, 'recomp');
  assert.equal(obese.review.find((f) => f.id === 'bulk_high_fat')!.title, 'Weight gain changed to recomposition');
  assert.ok(ids(generatePlan({ ...thinMan, weightKg: 85, weightGoal: 'bulk' })).includes('bulk_overweight'));
});

test('gain weight waits for a doctor: health flags, pregnancy, BMI under 16, weight lost without trying', () => {
  for (const o of [{ healthFlags: ['thyroid' as const] }, { healthFlags: ['unplanned_loss' as const] }, { sex: 'female' as const, healthFlags: ['pregnancy' as const] }, { weightKg: 47 }]) {
    const p = generatePlan({ ...thinMan, ...o });
    assert.equal(p.weightGoal, 'maintain', JSON.stringify(o));
    assert.equal(diff(p), 0);
    assert.ok(p.review.some((f) => f.level === 'stop'));
    assert.ok(!ids(p).includes('underweight_gain'), 'never told to gain while a doctor should look first');
  }
  const lost = generatePlan({ ...thinMan, healthFlags: ['unplanned_loss'] });
  assert.equal(lost.medicalHold, true);
  assert.ok(ids(lost).includes('unplanned_loss'));
  // Every way to the goal, not only sign-up, meets the question: it comes with the plan.
  assert.ok(ids(generatePlan(thinMan)).includes('gain_check'));
  assert.ok(!ids(lost).includes('gain_check') && !ids(generatePlan({ ...thinMan, weightGoal: 'bulk' })).includes('gain_check'));
});

test('someone underweight who picks another aim is told about Gain weight; nobody else is', () => {
  for (const weightGoal of WEIGHT_GOALS) {
    assert.equal(ids(generatePlan({ ...thinMan, weightGoal })).includes('underweight_gain'), weightGoal !== 'gain', weightGoal);
    assert.ok(!ids(generatePlan({ ...thinMan, weightKg: 60, weightGoal })).includes('underweight_gain'), `normal weight, ${weightGoal}`);
  }
});

test('every body goal has a direction the rest of the code can ask for', () => {
  assert.deepEqual(WEIGHT_GOALS.map((w) => weightDirection(w)), ['loss', 'gain', 'gain', null, null, null]);
  for (const w of WEIGHT_GOALS) { // and the plan's own numbers agree with it
    const p = generatePlan({ ...thinMan, weightKg: 68, weightGoal: w });
    assert.equal(Math.sign(diff(p)), { loss: -1, gain: 1, none: 0 }[weightDirection(w) ?? 'none'], w);
    assert.equal(p.timeline.weightChange?.direction ?? null, weightDirection(w), w);
  }
});

test('"Why is my plan built this way?" is answered from their own plan (new-user walk 2026-12-30: it got the card about tracking progress)', () => {
  const plan = generatePlan({ ...base, weightGoal: 'cut' }) as unknown as Record<string, unknown>, n = plan.nutrition as { energyKcal: number; proteinG: number };
  for (const q of ['Why is my plan built this way?', 'why is my plan like this', 'Can you explain my plan?', 'why did you make this plan', 'Why was my workout plan designed this way?']) {
    const a = planWhy(q, plan, 'left knee hurts on stairs', false);
    assert.ok(a, q);
    assert.ok(a.includes(`set to ${n.energyKcal}`) && a.includes(`${n.proteinG} g a day`) && a.includes('left knee hurts on stairs') && /\*Sources: .{20,}\*$/.test(a), a);
    assert.ok(!/undefined|NaN|null/.test(a), a);
  }
  for (const weightGoal of WEIGHT_GOALS) for (const c of CATALOG) for (const experience of EXPERIENCE) {
    const p = generatePlan({ ...base, weightGoal, goals: [g(c.goal, experience)] }) as unknown as Record<string, any>, a = planWhy('Why is my plan built this way?', p, null, false), who = `${weightGoal} ${c.goal} ${experience}`;
    if (p.medicalHold) continue;
    const gap = p.nutrition.energyKcal - p.nutrition.energy.maintenanceKcal;
    assert.ok(a && !/undefined|NaN|null|\.\./.test(a), `${who}: ${a}`);
    assert.equal(/ less: enough to lose fat/.test(a), gap < -20, who);
    assert.equal(/ more, so your body has/.test(a), gap > 20, who);
    assert.ok(!/(?:intervals|week|easy|minutes|seconds|s) sets of|(?:minutes|time|easy|seconds) repetitions|still do [a-z]/i.test(a), `${who}: ${a}`);
  }
  for (const q of ['Why is my protein so high?', 'change my plan', 'explain my plan to my doctor in a letter', 'why is my weight not going down this week', 'my plan is boring, make it harder']) assert.equal(planWhy(q, plan, null, false), null, q);
  assert.equal(planWhy('Why is my plan built this way?', plan, null, true), null, 'a doctor’s hold keeps its own words');
});

test('foods they could eat more of travel in the plan for the app’s meals, and only when they named some', () => {
  assert.deepEqual(generatePlan(validateInput({ ...base, eatMore: ['eggs', 'toor dal|moong dal'] })).nutrition.eatMore, ['eggs', 'toor dal|moong dal']);
  assert.ok(!('eatMore' in generatePlan(base).nutrition));
});

test('3.17: high blood pressure told under food settings keeps heavy lifts back; a doctor who agreed brings them back', () => {
  const lifter = { ...base, equipment: 'gym' as const, goals: [g('strength', 'advanced')] };
  const heavy = (p: ReturnType<typeof generatePlan>) => p.levelTests.filter((t) => /5rm/.test(t.id)).length;
  assert.ok(heavy(generatePlan(lifter)) > 0);
  const told = generatePlan({ ...lifter, conditions: ['hypertension'] });
  assert.equal(heavy(told), 0);
  assert.equal(finding(told, 'blood_pressure')?.level, 'stop');
  assert.equal(told.medicalHold, false);
  const cleared = generatePlan({ ...lifter, conditions: ['hypertension'], healthFlags: ['heart_condition'], doctorCleared: ['heart_condition'] });
  assert.ok(heavy(cleared) > 0);
  assert.equal(finding(cleared, 'blood_pressure'), undefined);
  const held = generatePlan({ ...lifter, conditions: ['hypertension'], healthFlags: ['heart_condition'] });
  assert.equal(held.medicalHold, true);
  assert.equal(finding(held, 'blood_pressure'), undefined, 'the clearance note already says it');
});

test('3.17: balance work reaches three days a week from 65 on', () => {
  const why = (daysPerWeek: number) => finding(generatePlan({ ...base, ageYears: 67, daysPerWeek }), 'older_adults')!.why;
  assert.match(why(2), /once more on a day without a session/);
  assert.doesNotMatch(why(4), /once more/);
});

test('3.17: without meat and milk the protein target leaves room for a varied week, never under 1.4 g per kg for it', () => {
  const her = { ...base, sex: 'female' as const, heightCm: 163, weightKg: 68, weightGoal: 'cut' as const, budget: 'medium' as const, goals: [g('strength')] };
  for (const diet of ['eggitarian', 'vegan'] as const) {
    const milk = diet === 'vegan' ? null : generatePlan({ ...her, diet }).nutrition, none = generatePlan({ ...her, diet, restrictions: ['lactose'] }).nutrition;
    if (milk) assert.ok(none.proteinG < milk.proteinG, `${diet}: ${none.proteinG} of ${milk.proteinG}`);
    assert.ok(none.proteinPerKg >= 1.35 && none.proteinPerKg <= 1.6, `${diet}: ${none.proteinPerKg}`);
  }
  // A trained lifter losing fat keeps the most their food can bring; meat changes nothing.
  const lifter = { ...her, goals: [g('strength', 'advanced')], restrictions: ['lactose' as const] };
  assert.ok(generatePlan({ ...lifter, diet: 'eggitarian' }).nutrition.proteinG > generatePlan({ ...her, diet: 'eggitarian', restrictions: ['lactose'] }).nutrition.proteinG);
  assert.equal(generatePlan({ ...her, diet: 'non_vegetarian', restrictions: ['lactose'] }).nutrition.proteinG, generatePlan({ ...her, diet: 'non_vegetarian' }).nutrition.proteinG);
});
