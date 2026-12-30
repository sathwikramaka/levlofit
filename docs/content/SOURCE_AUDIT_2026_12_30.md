# Source audit, 2026-12-30

Owner decision: everything in the app and its engine rests on a proven source, not on a loose figure. This page records what was checked, what changed and what is still open. "Read" means the abstract, the page or the full text was opened. The reviewer is an AI, not a qualified professional.

## How a line is judged

1. A study, a guideline or the food data states it: it stays and names the source.
2. It is a real claim and no source states it: the source's figure replaces it, or it goes.
3. It is a choice we had to make (a portion step, a time to ask again) or plain how-to: it stays, labelled as ours.

## Changed

| Where | Before | Now | Source |
|---|---|---|---|
| Engine `r_cut_floor` | Our rule | 1,200 kcal women, 1,500 men: same value, guideline named | Tham 2023, 10.1111/obr.13520 |
| Engine `r_cut_rate` | Coaching | 0.5 to 1% a week: same value | Helms 2014 |
| Engine `r_bulk_rate`, `r_gain_rate` | Coaching | Same values | Iraki 2019 |
| Engine `r_maintain` | Coaching | Same values | Spiering 2021; Bickel 2011 |
| Engine `r_deload` | Coaching | Same value; athletes do it every 5.6 weeks on average, the trigger is still partly ours | Rogerson 2024, 10.1186/s40798-024-00691-y |
| Coffee before bed (coach, Handbook 35 and 91) | About 6 hours | About 9 hours for a cup of coffee, about 13 for a pre-workout drink | Gardiner 2023, 10.1016/j.smrv.2023.101764 (24 studies) |
| Walking to 5 km (coach, Handbook 78) | 8 to 10 weeks | 9 weeks or longer | NHS Couch to 5K |
| "Am I strong" (coach, Handbook 87) | 27 target figures of our own | What 1 in 10 contest lifters reach, called a ceiling, not a target | van den Hoek 2024, 10.1016/j.jsams.2024.07.005 |
| Before a test of your best lift (coach, Handbook 79) | Last heavy single 7 to 10 days before; 60 to 70% in the last week | Fewer sets, weights stay heavy, rest before the test | Travis 2020 |
| A week off (coach) | Old weights back in a session or two | Strength held for up to three weeks in trained players | McMaster 2013 |
| Stuck on fat loss (coach) | "That is where the missing calories usually are" | People who could not lose weight ate about twice what they wrote down | Lichtman 1992 |
| Where to measure the waist | At the navel | Halfway between lowest rib and hip bone | British Heart Foundation |

## Removed, no source found

- Gym quiet hours "6 to 8 pm" and "almost nobody is watching you".
- The body-fat figures beside each look (Handbook 50).
- "Many people pass their old best that way", "that is when the training pays off", "it often starts earlier in the day".
- The waist note's "in the last year" for blood tests.

## Checked and kept

- Tofu on 6 or 7 days without meat, fish and milk: it brings the calcium. A vegan week at 1,550 kcal falls from 109% to 58% of the average need without it.
- Meal planner needs: ICMR-NIN 2020. Fibre from 25 g: WHO 2023. Cooking oil: ICMR-NIN 2024.

## Our own settings, labelled as ours

- The level tests and their ladders: no published norm for everyday adults was found.
- Highest fibre in a planned day (45 g), portion steps and largest portions, oil kept to 20 to 30 g a day.
- How much protein the planner's foods can reach (our own measurement); no beef or pork (owner rule).

## Still open

- Handbook: most lines are guidance or examples in our own words. All of those with a figure or an effect word were read; these still need a source or new words: size of the calorie cut and surplus (weight-change, calories), muscle gain a month (start-here), foot contacts a session (power-and-speed), weekly amounts for races (endurance), set ranges by muscle (muscle-toolkit).
- Coach: the figures in `real-life.ts`, `checkins.ts`, `moments.ts`, `health.ts` and `no-ai.ts` were listed and read, but not each matched to the text of its named source. The same goes for the ready answers in `common-answers.ts` that were not changed.
- App screens: figures were listed and read; `training_evidence.dart` and `hybrid_rules.dart` name their studies, not re-read in this check.
- Red-flag texts and `supplements.json`.
