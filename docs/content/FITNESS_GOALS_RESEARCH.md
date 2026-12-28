# Fitness goals: research note

Written 2026-12-28 for the owner's requests of that day: find the fitness goals **this app can really train**, not every goal on the market;
keep body goals apart from training styles; train from beginner to advanced; rest the training on evidence only. Not user-facing.

The training rules, how well each is proven and all sources are in `app/lib/training_evidence.dart`, which the app shows as "The research
behind your training". This note does not repeat them.

## 1. How this was checked

- Studies were looked up in Europe PMC on 2026-12-28 or earlier and then read **in full** wherever a legal copy exists; the rest only as summaries. How each one was read, and
  what it does and does not show, is in [PAPER_READING_NOTES.md](PAPER_READING_NOTES.md).
- **Proven** means a guideline, a position stand or a review of many studies. One or two trials are **limited**. Narrative reviews and expert
  surveys are not proof, so no rule rests on them alone.
- A rule was kept, changed to what the studies support, taken out, or kept as **our own careful choice** and marked so in the app.
- "Everything proven" cannot be reached. No study gives exact level cut-offs, an exercise list, or a way to share sessions between goals.

## 2. Two kinds of goal

1. **A body goal**: what should change. Food decides most of it, every day. It cannot have a training day of its own.
2. **A training style**: how you train. It decides the moves, the reps and the tests.

So "lose fat and gain muscle" with "calisthenics and muscle building" is one plan: the food follows the body goal, each session trains both styles.

Body goals offered: lose fat, gain muscle, gain weight, lose fat and gain muscle, get stronger, get fit and healthy, keep my weight. They cover
what people name most in the surveys seen as search summaries (Life Time 2023, Scottish Health Survey 2018, Rakuten Insight 2020).

## 3. Can this app train it?

A style is offered only when all five are true: (1) the app has the moves with pictures; (2) progress shows in what people log; (3) there is
evidence for how to train it; (4) people can have the kit; (5) it is safe with nobody watching.

| Style | Moves | Log | Evidence | Kit | Safe alone | Offered |
|---|---|---|---|---|---|---|
| Strength | yes | weight, reps | strong | any | yes | Yes, with "Get stronger" |
| Muscle building | yes | weight, reps | strong | any | yes | Yes |
| Aesthetic physique | yes | weight, reps | strong for sets; which muscles come first is our choice | any | yes | Yes |
| Powerlifting | yes | weight, reps | strong for heavy loads | barbell and bench | yes up to Level 3; a meet needs a coach | Yes |
| Calisthenics | yes | reps, harder version | as strength training strong, on its own limited | none to a bar | yes up to Level 3; planche and similar need a coach | Yes |
| Kettlebell | yes | weight, reps | as strength training strong, on its own limited | one bell | yes without snatch and get-up | Yes |
| Running | yes | minutes, effort | strong | shoes | yes | Yes, for body goals not about muscle or strength |
| Hybrid training | yes | both | strong that both work together | both | yes | Yes, as a choice, never picked for anyone |
| Yoga, mobility | poses only | no | - | none | **no: nobody sees the pose** | No |
| HYROX | **no** | - | - | **sleds, SkiErg** | - | No |
| Functional fitness, CrossFit | part | **no** | - | much | **no: fast lifts when tired** | No |
| Olympic lifting, strongman | **no** | - | - | special | **no** | No |
| Cycling, swimming, rowing | **no** | **no** | - | special | - | No |
| Combat and team sports | **no** | **no** | - | partner, ground | **no** | No |

**No new style was found that passes all five.** Hybrid training is the one thing added, from parts the app already had.

## 4. From beginner to advanced

| Level | What changes |
|---|---|
| 0 and 1 | One base for every style: full body, 2 sets. Calisthenics, kettlebell and powerlifting use their own first moves |
| 2 | 3 sets. Each style gets its own sessions and extra moves |
| 3 | Strength and powerlifting lift heavy for few reps with a barbell. Muscle building and Aesthetic physique get a fifth session with five days and no running and, with weights, one more small exercise. Calisthenics gets its hardest moves. Without equipment every other style gets harder versions |
| 4 and 5 | **No new method**: more weight, more reps, harder versions. Research gives no special method here, and some skills need a coach |

Weekly sets for each big muscle in Muscle building (a set that only helps a muscle counts half), Level 2, 4 sessions of 60 minutes: gym 12 to 24, home 12
to 24; no equipment 18 to 24 for chest, thighs and glutes, but only 6 for the back and 3 for the hamstrings, because there is nothing to pull. At 45 minutes the sets for big muscles
stay the same; at 30 minutes every style becomes the general session.

## 5. What the check changed

- Home: session B had no pull. A dumbbell row took the place of the carry; the muscle goals train the hamstrings in both sessions.
- Time: at 45 minutes, the usual setting, the muscle goals lost their own moves first. Now the core and the carry go first.
- Level 3: more weekly sets for the muscle goals; harder versions without equipment.
- Lighter week: no longer after 8 weeks by the calendar (Coleman 2024, Pancar 2026), only with signs of tiredness.
- Words: the plan promised 3 to 5 sets, 12 to 20 sets a week, an 80/20 split of runs, training blocks and specialising. The sessions never had
  them. The words now say what is trained; the level texts need the migration `20261228100000_level_texts_match_training`.
- Labels: the weekly weight-change ranges rest on narrative reviews and the busy-week rule on one trial (Bickel 2011), so they count as our own choice now.

Left as it was on purpose: 3 sets for strength (ACSM 2026: 2 to 3), the same training at Levels 0 and 1, no heavy and light days (reviews disagree).

## 6. Study named in the level texts but not on the app's page

- Amdi 2026, J Strength Cond Res 40(1):76-89, 10.1519/jsc.0000000000005261 (survey of 548 powerlifters: what they do, not proof of what works best)
