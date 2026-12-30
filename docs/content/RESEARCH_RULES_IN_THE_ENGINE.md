# The research documents and the engine: rule by rule

Last updated: 2026-12-30 (engine 3.19.0, in code, not released).

The owner's research set (parts 1 to 11, the A to Z guide, the claim check and the coach design) was compared with the code. A rule went
in only when a study or a guideline stands behind it and it changes what a person gets. Where a document and an engine rule with a better
source disagree, the engine keeps its own. The last part of the A to Z guide's benchmark section could not be read (the copy is cut there).

## Changed in 3.19

"Nuts" typed as an own exclusion leaves out peanuts as well as tree nuts. Nobody else's plan changes.

## Changed in 3.18

No plan changes. Six rules that stood as coaching now name the study or guideline that states them: lowest calories on a cut, speed of fat loss, speed of muscle gain and of weight gain (expert advice on few studies, so both also stay marked as coaching), sessions that keep strength, and the lighter week (its six-week trigger is still partly ours). The whole check is in `SOURCE_AUDIT_2026_12_30.md`.

## Added in 3.17

| Rule | Behind it | Where |
|---|---|---|
| In a pregnancy sessions leave out jumps, single-leg squats and lying flat; an upright move for the same muscles takes the place | Canadian guideline 2019 (no risk of falling; change position when lying flat feels bad). Leaving them out from the start is our careful reading | `session.dart` `forPregnancy`; `plan-engine.ts` finding `pregnancy` |
| A pregnancy told under food settings counts for training too | same | `dashboard_menu.dart` `_pregnant` |
| High blood pressure told under food settings: sets of 8 or more, no heaviest-lift test, until a doctor agrees | AHA 2023 update (heavy loads are for people without contraindications); ACSM screening 2015 | finding `blood_pressure`, `levelTestsFor`, `_easyOnly` |
| 65 and over with fewer than 3 sessions: balance work on one more day | WHO 2020 (3 or more days) | finding `older_adults` |
| A waist of 90 cm or more (men) or 80 cm or more (women) gets a health note; it changes no plan | Misra and Shrivastava 2013, consensus limits for Asian Indians; owner decision 2026-12-30 | `waistNote` in `reviews.ts` and `dashboard_progress.dart`, coach card `waist-limit` |
| Without meat, fish and milk the protein target leaves room for a varied week, not under 1.4 g per kg for it | ISSN 2017 (1.4 to 2.0 for people who train); own measurement of whole weeks | `r_protein_food_reach.varied` |

## Already there

| Rule | Where |
|---|---|
| Health screen before training, India's own items, warning signs lock sessions | `HEALTH_FLAGS`, `DOCTOR_FIRST`, `lockedNotice` |
| At least 2 strength days, 150 to 300 minutes of moderate activity | `r_strength_min`, `r_cardio_min` |
| 2 to 3 sets, 8 to 12 reps, 2 to 3 reps left for a beginner; 3 sets and closer to the limit later; 3 to 6 reps on main lifts from Level 3 | `DOSE_TABLE`, `planReps` |
| Each muscle at least twice a week; about 10 to 15 weekly sets for muscle goals from Level 2, helpers counted as half | session lists in `session.dart`, `muscle_volume_test.dart` |
| Rest of 2 minutes on big lifts, 90 seconds on the rest | `restFor` |
| More weight when every set reaches the top of its reps; less after a set far too heavy | `nextStep`, `heavier`, `stepDown` |
| A lighter start after 14 days away (70% of the old weight, half after half a year; the documents say 80%) | `comeback` |
| A lighter week only with signs of tiredness; fewer sets in a busy period | `r_deload`, `r_maintain` |
| Hard cardio away from heavy legs; lifting first when both share a session | `r_concurrent`, `liftFirstBlocks`, `week_schedule.dart` |
| Running starts at a minute at a time, stays mostly easy, one faster run a week, the longest run grows about 10% | `run_plan.dart` |
| Loss of 0.5 to 1% a week, at most 500 kcal under need; gain of 0.25 to 0.5% a week; floors of 1,200 and 1,500 kcal | `r_cut_rate`, `r_cut_deficit_max`, `r_bulk_rate`, `r_cut_floor` |
| Protein 1.6 g per kg, 2.2 for a trained lifter losing fat, 20 to 40 g a meal; 0.8 with kidney disease until the doctor says | `r_protein`, `r_protein_meal`, `kidney_protein` |
| Carbohydrate for training: the menus bring 3 to 4 g per kg on 1,700 kcal, inside the 3 to 5 for light training; 30 to 60 g an hour only in long efforts | `diet_plan.dart` (measured), coach card on fuelling |
| Vegetables, fruit, pulses, fibre 25 g and more, fat at most 30% of energy, oil by energy, iron foods with lemon and away from tea | `diet_plan.dart`, `meal_edit.dart` |
| Fasting days, heat, bad air, sleep, caffeine, creatine, race week, muscle cramps, coming back after a birth | coach cards and common answers |
| Pain: painful moves leave the session, a stop after pain, a doctor for the warning signs | `aroundPain`, `checkInjury`, check-in `pain` |
| The coach's own check-ins: first test, week one, food setup, re-test after 12 sessions, stall, too hard, pain twice, low recovery, food off target, fewer sessions, stopped logging, back after a break, new goal, health refresh after 60 sessions; one a day, three questions at most | `checkins.ts` |

## Not used, and why

| Rule in the documents | Why not |
|---|---|
| Heavy, medium and light days, and blocks of 4 to 6 weeks | The guide itself says ACSM 2026 found complex plans unnecessary for general fitness |
| A lighter week by the calendar | Trials found no gain (see `r_deload`) |
| A cap of about 11 sets a muscle in one session | A preprint; our sessions stay below it |
| Skill ladders with targets, benchmark tables for all-round adults, jump counts a session, race and competition peaking | Coaching habit without trials. The level tests are already marked as coaching estimates |
| Nordic hamstring curls in the sessions | The trials are of team sport players and no goal in the app is a field sport. The coach names them for football |
| Training by cycle phase | The review in the documents found no benefit |
| Lower body mass index bands for Asian Indians | Owner's decision of 2026-10-27: WHO bands, with the lower risk point named in the calculator |
| Web search and a second AI service in the coach design | Needs the owner's keys |

## Known limits

- Without meat, fish and milk on a usual budget, tofu still comes on most days (6 or 7 of 7 in our test weeks at 1,550 to 1,900 kcal). Soya chunks no longer do. Measured 2026-12-30: it stays because of calcium. For a vegan at 1,550 kcal, the same week without tofu falls from 109% to 58% of the average need, and allowing up to 30 g of sesame a day did not close the gap (ragi is not in the released food table).
- With no milk, no nuts and no cooking at all, the week turns on oats, sattu and tofu. More variety needs a kettle that cooks, a microwave or a stove.
