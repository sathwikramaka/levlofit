# Hybrid training: research brief

Written 2026-12-02 for the hybrid training feature (44 sources, 61 since 2026-12-27; the India section, the sleep and protein line and the four gap searches were added the same day). Status: **the in-app Hybrid training section (`app/lib/hybrid_rules.dart`) states only what is
in this brief, each line tagged cited, contested, limited evidence or Levlofit tip; a test checks every DOI against this
file. Nothing else here is user-facing, and nothing goes into the Handbook until the next book migration.** Practical
rules with no direct study are labelled **Levlofit tip** (owner decision 10, `docs/product/OWNER_DECISIONS.md`). Not
reviewed by coaches, a physician or a dietitian (section 7).

"Hybrid training" here means concurrent training: strength work and endurance work (in Levlofit, running) in the same
week. It is not the same as the catalogue's `hybrid` session kind, which means HYROX and functional-fitness
circuits (not offered since 2026-12-27).

## 1. How this was checked

- Every source was looked up by DOI or PMID in Europe PMC (the metadata and abstracts below come from there, read on
  2026-12-02). Titles, authors, journals, volumes and pages match the records.
- **Full text read:** Schumann 2022 (open access, read on PubMed Central) and Table 1 of Eddens 2018 (the cardio used in each of its ten studies, read through Europe PMC on 2026-12-02). **Abstract only** (until 2026-12-28, see section 4): every other source. Europe
  PMC's full-text service returned errors at first and PubMed Central blocked scripted access, so the other open
  papers were not read in full. A claim marked "abstract" rests on what the authors put in their abstract, not on the tables behind it.
- Nothing was taken from memory without a lookup. Where I could not read a figure, I say so instead of quoting it.
- Wording is my own. No passage is copied.

Evidence labels used below: **Strong** = several systematic reviews agree; **Moderate** = one or two reviews, or reviews
that mix good and weak trials; **Weak** = single trials, correlations, descriptive data or expert opinion;
**Contested** = good sources disagree.

## 2. Findings that matter for a weekly plan

### 2.1 Do strength and endurance hurt each other? (the interference effect)

| Question | What the sources found | Label |
|---|---|---|
| Origin | Hickson 1980 (the first controlled study): adding endurance to strength training stopped strength gains from about week 7, while VO2max rose as much as with endurance alone. The design was extreme (strength 5 days and endurance 6 days a week, both daily), so it says little about a recreational week. | Weak for today's use |
| Maximal strength and muscle size, overall | Schumann 2022 (43 studies, 1,090 participants, full text): no loss in maximal strength (SMD -0.06, 95% CI -0.20 to 0.09) or in whole-muscle size (-0.01, -0.16 to 0.18). Murach and Bagley 2016 (narrative review): the evidence for interference on muscle growth is weaker than commonly taught. | Moderate |
| Muscle fibre size | Lundberg 2022 (15 studies, full text): a small negative effect on fibre size (SMD -0.23, 95% CI -0.46 to -0.00, p = 0.050), clearer for type I fibres when the aerobic work was running (-0.81, -1.26 to -0.36). Borderline significance, small number of studies. | Contested against Schumann |
| Explosive strength (power) | Schumann 2022: reduced (SMD -0.28, -0.48 to -0.08). | Moderate |
| Who is affected | Petré 2021 (27 studies, full text): lower-body 1RM was reduced in trained people (ES -0.35), not in untrained or moderately trained people. Schumann 2022 found no moderation by training status or age (under 40 vs over 40). The two reviews define "trained" differently. | Contested |
| Running vs cycling | Wilson 2012 (21 studies, abstract): running, not cycling, cut hypertrophy and strength. Lundberg 2022: same direction for type I fibres. Schumann 2022: no difference. Sabag 2018 (HIIT only): lower-body strength trend was worse with cycling than running, the reverse. | Contested |
| Volume of endurance work | Wilson 2012: negative correlations between endurance frequency and duration and the gains in size, strength and power (correlations only, r about -0.26 to -0.75). | Weak (correlational, 2012) |
| Interval work | Sabag 2018 (HIIT plus strength vs strength alone): same muscle size and upper-body strength; lower-body strength slightly lower (ES -0.248, p = 0.049). | Moderate, small effect |

Reading for a plan: for a recreational person the cost of adding endurance work to a strength plan looks small for muscle
size and maximal strength, and larger for power. Trained lifters chasing maximal leg strength are the group with the
clearest case for protecting that work. The running-versus-cycling question is unsettled, so no rule here depends on it.

### 2.2 Order within a session

| Source | Finding |
|---|---|
| Eddens 2018 (10 studies, at least 5 weeks, full text) | Strength before endurance gave larger lower-body dynamic strength gains (mean difference 6.91 percentage points, 95% CI 1.96 to 11.87). No difference for muscle size, static strength, aerobic capacity or body fat. |
| Murlasits 2018 (abstract) | Strength first: lower-body 1RM about 4 kg higher (95% CI 0.81 to 7.10 kg). Aerobic capacity unaffected by order. |
| Petré 2021 (full text) | The strength cost in trained people appeared only when both were done in one session, less than 20 minutes apart (effect size -0.66, against -0.10 with more than 2 hours between, p = 0.55 for the latter). |

Label: **Moderate** for "strength first helps lower-body strength"; **no evidence** that order matters for endurance
gains. Eddens pooled 10 trials; the Murlasits abstract gives no trial count. Both are small bodies of work.

### 2.3 Spacing between sessions

| Source | Finding |
|---|---|
| Schumann 2022 (full text) | Explosive strength fell significantly only in studies where strength and aerobic work were at most 20 minutes apart in one session (SMD -0.31, 95% CI -0.62 to -0.01, p = 0.043). Where sessions were at least 3 hours apart it was not significant. **Caution:** this compares the significance of two subgroups. The authors' stated moderator results list no significant moderators for the other variables. Study quality was medium to low (mean PEDro 4.3 of 10). |
| Robineau 2016 (one randomised trial, 58 amateur rugby players, 7 weeks, abstract) | Strength gains were lower with no recovery between the two kinds of session (0 h) than with 6 h or 24 h. The authors advise at least 6 h. Single trial, magnitude-based statistics, athletes in a team sport. |
| Sabag 2018 (abstract) | Longer rest between the two modes may reduce the small lower-body strength penalty (a sub-analysis, not a firm result). |
| Fyfe 2014 (narrative review) | Cites between-mode recovery as one of several variables; lab studies of cell signalling have not shown that acute interference explains the chronic effect. |

Label: **Weak to moderate**. Direction is consistent (more separation is no worse); the exact number of hours (3, 6, 24) is
not established. Any "hours between sessions" figure that comes from acute-fatigue or signalling studies is mechanism, not
training outcome, and is not used here.

### 2.4 Intensity distribution of the endurance work

| Source | Finding |
|---|---|
| Seiler 2010 (review, abstract) | Elite endurance athletes training 10 to 13 times a week tend to do about 80% of sessions at low intensity and about 20% at high intensity. Descriptive. |
| Stöggl and Sperlich 2014 (one RCT, 48 well-trained athletes, 41 finished, 9 weeks, full text) | Polarised training gave the largest gain in VO2peak; training hours differed between groups. |
| Stöggl and Sperlich 2015 (review of elite training, full text) | Elites do about 70 to 95% easy; no single pattern; no optimal split can be named. |
| Milanović 2015 (28 trials, 723 adults, author copy) | Steady training raised VO2max by 4.9 and intervals by 5.5 mL/kg/min over no training; intervals beat steady by 1.2, longer intervals more; signs of publication bias. |
| Rosenblat 2019 (meta-analysis of 3 RCTs, abstract) | Polarised beat threshold training for time-trial performance. Very small evidence base, PEDro 4 to 5 of 10. |
| Silva Oliveira 2024 (17 studies, full text) | Polarised better for VO2peak only in short interventions and highly trained athletes; no difference for time trial, time to exhaustion or threshold speed. |
| Rosenblat 2025 (13 studies, individual-participant network meta-analysis, abstract) | No difference between polarised and pyramidal overall; recreational athletes may do better with pyramidal. 52 of 348 participants were women. |

Label: **Contested.** The "80/20" picture describes elite, high-volume athletes and is not evidence that recreational
people should copy it. For a hybrid plan the safe, supportable statement is limited to this: most running should be easy,
and hard running should be a small share. The exact split is a **Levlofit tip**, not a cited rule.

### 2.5 Strength work helps running

| Source | Finding |
|---|---|
| Berryman 2018 (28 studies, abstract) | Adding strength training improved middle and long-distance performance (SMD 0.52, 95% CI 0.33 to 0.70) and the energy cost of moving (0.65); heavy-load strength training did best. |
| Blagrove 2018 (24 studies, full text) | Running economy improved 2 to 8% in most trials; the authors suggest two to three strength sessions a week for distance runners. Findings were not consistent across all trials. |
| Rønnestad and Mujika 2014 (review, abstract) | Heavy or explosive strength work added to endurance training improves running economy. |

Label: **Moderate to strong** for "include strength work in a running plan". These studies are in already-trained runners
(at least 6 months of running in Blagrove), so benefit for a first-time runner is inferred, not shown.

### 2.6 Running load and injury

| Source | Finding |
|---|---|
| Buist 2008 (RCT, 532 novice runners, author copy) | A graded programme built on the 10% rule did not lower injury (20.8% vs 20.3%). |
| Nielsen 2014 (cohort, 874 novice runners, abstract) | Raising weekly distance by more than 30% over two weeks vs under 10%: hazard ratio 1.59 (95% CI 0.96 to 2.66, p = 0.07) for distance-related injuries (knee pain, shin and tendon problems), exploratory and not statistically significant. Overall injury rates did not differ between the three groups. |
| Schuster Brandt Frandsen 2025 (cohort, 5,205 runners, median 9.5 years of running, full text) | One run more than 10% longer than the longest of the last 30 days: rate ratio 1.64 (up to 30% longer), 1.52 (30 to 100%), 2.28 (more than double). Week-to-week rises in the total showed no link. |
| Chittenden 2026 (cohort, 89 HYROX athletes, 62% weekly response, full text) | Injury 14.4 per 1,000 hours; 73% overuse; knee and lower leg the most affected. Previous injury had a rate ratio of 2.60 but its interval (1.00 to 6.75) includes no association. |
| El Kayali 2026 (narrative review, evidence level V) | Hybrid racing injuries are mostly overuse and lower limb; sport-specific data are limited. |

Label: **Weak.** The "10% a week" rule is not supported by the one trial that tested it, and the 30% threshold is a
non-significant signal. Any step-up rule is a **Levlofit tip**; the app must not say 10% is safe or proven.

### 2.7 Health minimums and recovery

| Source | Finding | Label |
|---|---|---|
| WHO 2020 (Bull, abstract) | Adults: 150 to 300 min a week moderate, or 75 to 150 min vigorous, or an equivalent mix, plus regular muscle-strengthening activity. | Strong (guideline) |
| ACSM 2011 (Garber, read in full 2026-12-28) | Moderate cardio at least 150 min a week or vigorous at least 75 min; resistance training for each major muscle group on 2 to 3 days a week. The rule in `week_schedule.dart`, about 48 hours before the same muscles train again, is in the full text, with the highest grade of evidence (48 to 72 hours in the discussion). | Strong (guideline) |
| ACSM 2026 resistance-training position stand (Currier, abstract) | Strength improves with two or more sessions a week; muscle size with higher weekly volume (10 or more sets a week); periodisation did not consistently change outcomes. | Strong (overview of 137 reviews) |
| Watson 2015 (AASM and SRS joint consensus statement, J Clin Sleep Med, PMID 25979105; record confirmed, abstract has no figure) | Adults aged 18 to 60 should regularly sleep 7 or more hours a night. The figure and age range are the passage quoted in the Handbook claims register (`aasm2015`, checked 2026-11-07); this session did not re-read the full text, because PubMed Central blocked scripted access and the attempt was stopped. | Strong (consensus) |
| Riebe 2015 (ACSM exercise preparticipation screening, read in full 2026-12-28) | Exercise-related cardiovascular events are often preceded by warning signs or symptoms; the screening model weighs current activity, signs or symptoms, known disease and planned intensity. The full text names the signs, among them chest pain, breathlessness and dizziness or fainting, and asks people with a known heart, metabolic or kidney disease who are inactive to see a doctor before any training. | Strong (consensus roundtable) |
| Fullagar 2015 (review, abstract) | Sleep loss often lowers exercise performance, but findings conflict and some maximal efforts hold up. | Contested |

### 2.8 Nutrition

- Protein: ISSN 2017 (Jäger, abstract read 2026-12-02): 1.4 to 2.0 g of protein per kg of body weight a day is sufficient for
  most exercising people to build and keep muscle; endurance athletes should make sure they eat enough carbohydrate, and
  protein may help offset muscle damage and support recovery. The range is the one in the plan engine.
- Fuelling and energy for combined training: the ACSM, Academy of Nutrition and Dietetics and Dietitians of Canada
  position (Thomas 2016) says intake should be individualised and sends athletes to a registered dietitian. Its numbers
  are in the full text, which I could not read, so **no carbohydrate or energy figure is adopted.** Levlofit's own
  energy estimate counts training days, not running minutes (`plan-engine.ts`), which understates the cost of a heavy
  running week. That is a known limit, to be stated, not fixed here.

## 3. What this supports as plan rules

Each row is a candidate rule, the evidence behind it, and how it must be labelled in the app.

| # | Candidate rule | Basis | In-app label |
|---|---|---|---|
| H1 | A hybrid week contains at least two strength sessions and at least two easy aerobic sessions or the WHO minimum of aerobic minutes. | WHO 2020; Garber 2011; ACSM 2026 | Cited |
| H2 | If strength and a run fall on the same day, strength goes first. | Eddens 2018 (10 trials); Murlasits 2018 (lower-body strength; trial count not in its abstract) | Cited, with "small effect" |
| H3 | Keep hard sessions apart. A hard run (intervals or a long run) counts as a hard day for leg recovery, so it does not sit next to a heavy leg day. | Direction supported by Robineau 2016, Sabag 2018. The 48 hours are ACSM's (Garber 2011) for the same muscle group in strength work; counting a hard run is our own step | Levlofit tip |
| H4 | Prefer separate days for strength and runs; if they share a day, leave as many hours as the day allows (6 h or more where possible). | Robineau 2016 (one trial); Schumann 2022 subgroup; weak | Levlofit tip, source named, hours not stated as proven |
| H5 | Most running is easy; at most one hard run a week for a person whose main goal is strength. | Seiler 2010 and the intensity-distribution reviews are contested and not about recreational people | Levlofit tip only |
| H6 | Run time rises by small steps; no jump of more than about a third in a week. | Buist 2008 and Nielsen 2014 are weak and partly null. Schuster Frandsen 2025 (BJSM 59:1203-1210; 5,205 mostly experienced runners, observational, read in full): a single run more than 10% longer than the longest of the last 30 days went with more overuse injuries (rate ratio 1.64 up to 30% longer, 1.52 from 30 to 100%, 2.28 beyond) | Levlofit tip; never call 10% "safe". The running plan (`_shared/run-plan.ts`) moves one small step after 2 or 3 finished runs |
| H7 | Strength work stays in a runner's week (two to three sessions at most for a running-main plan, heavy loads). | Berryman 2018; Blagrove 2018; Rønnestad 2014 | Cited |
| H8 | Plan a lighter week for the whole hybrid load together, running included. | Existing Handbook text; no new evidence | Practical guidance, already labelled so |
| H9 | Remind people that sleep of 7 or more hours and protein matter more when load is high. | Watson 2015; Jäger 2017; Fullagar 2015 is mixed | Cited for the numbers, no stronger claim |

## 3a. From beginner to strong at both (added 2026-12-27)

Read as abstracts in Europe PMC on 2026-12-27; Huiberts, Gao, Chen, de Carvalho e Silva, Llanos-Lagos and Eihara read in full on
2026-12-28 (`PAPER_READING_NOTES.md`, section 2). **No study found tests weekly layouts by level.** The layouts are Levlofit
coaching rules, shaped by what the studies do say, and the app labels them so.

| Source | What it found | What the app does with it |
|---|---|---|
| Huiberts 2024 (59 studies, 1,346 people) | Lower-body strength gains were blunted in men (-0.43), not in women; no difference for the upper body | One faster run a week at most, the rest easy |
| Gao 2023 | Strength before endurance: slightly better leg strength (0.19); VO2max the same | Same-day order stays "lift first" |
| Chen 2024 | Small differences between types of cardio beside lifting; the ranges include zero | No type of run is ruled out; one faster run a week once 30 minutes go without stopping is a Levlofit rule |
| de Carvalho e Silva 2022 | After lifting: more soreness, less time to exhaustion, little change in submaximal runs | The first run of the week is not put right after a hard day where the week allows; the app says to run a fast run easy, or trade days, if it lands after lifting |
| Llanos-Lagos 2024; Eihara 2022 | High-load strength training improved runners' performance and economy, loads of 90% and over most | Main lifts move to 3 to 6 reps at Level 3 |
| Casado 2022 | Highly trained runners alternate hard and easy days, mostly easy volume | One fast run a week at most, all other running easy |
| Schuster Brandt Frandsen 2025 (5,205 runners) | One run over 10% longer than the longest of the last 30 days went with more overuse injuries | The long run grows by 10% at most, up to 90 minutes |

| Stage | Week | Lifting | Running |
|---|---|---|---|
| Start (both Level 0, or running under 30 minutes) | 2 + 2 on four days; 3 + 2 from Level 1 on five days | 2 sets of 8 to 12 | run and walk, to 30 minutes without stopping |
| Build (Level 2) | 3 + 2 | 3 sets of 8 to 12 | one run with fast parts, one that grows longer |
| Perform (both Level 3) | 3 + 3 on six days (4 + 2 when the main goal is muscle size) | main lifts 3 to 6 reps | one fast, one easy, one long |

Fast runs, in order, always 30 minutes of running in all: 4 then 6 short bursts of 20 seconds, 3 times 4 minutes brisk, 2 times 8
minutes brisk, 5 times 2 minutes hard, 16 minutes brisk, 4 times 3 minutes hard, 18 minutes brisk; then the last two in turn. None on
a doctor's hold, in a pregnancy, after recent pain, with one run a week, or from 65 on.

## 3b. The other sports (added 2026-12-27)

What each sport in the app trains, and the studies behind the kind of training. The exercise lists are Levlofit coaching rules.

- **Strength and powerlifting.** Heavy loads gave the largest gains in maximal strength (Schoenfeld 2017, 21 studies; Currier 2023),
  so main lifts go to 3 to 6 reps from Level 3 (powerlifting from Level 2). Androulakis-Korakakis 2021 looked at the least
  powerlifters need and describes 1 to 3 assistance moves per lift at about 6 to 10 reps; the third session (front squat, close-grip bench) follows that idea.
- **Muscle building and aesthetic.** Muscle grew the same across light and heavy loads (Schoenfeld 2017); more sets helped (Currier
  2023). 8 to 12 reps, two extra moves from Level 2; since 2026-12-28 each has its own (`FITNESS_GOALS_RESEARCH.md`).
- **Calisthenics.** Push-ups matched to a light bench press gave similar strength and muscle in 8 weeks (Kikuchi 2017, 18 men); harder
  and harder push-up versions raised bench strength in 4 weeks (Kotarsky 2018, 23 men). So progress is a harder version, and the app names it.
- **Kettlebell.** Swings twice a week for 6 weeks raised maximal and explosive strength (Lake 2012). Barbell lifting raised strength
  more than kettlebells (Otto 2012). Ten weeks carried over to the clean and jerk and other lifts (Manocchia 2013). Eight weeks at work eased neck, shoulder and back pain
  but did not improve aerobic fitness (Jay 2011). No swings or cleans before Level 2; no Turkish get-up, which needs someone in the room.
- **Not offered any more:** yoga and mobility (nobody sees the pose), HYROX (needs sleds and a SkiErg), functional fitness (a class). People
  who already picked one keep it. To offer one again, take its id out of `retiredGoals` in `app/lib/onboarding.dart`.

## 4. Limits and gaps

- Trial length, age and sex mix were not counted across the sources (only each review's minimum length: Lundberg at least
  4 weeks, Eddens at least 5, Blagrove at least 4 for a strength intervention). The only sex count I could verify is
  Rosenblat 2025: 52 women of 348. Schumann 2022 split its studies by age (under and over 40) and found no difference.
- Quality of the underlying trials is medium to low (Schumann: PEDro 4.3 of 10; Rosenblat 2019: 4 to 5 of 10).
- No study here tests a beginner who starts both strength and running together. The plan for that person is inference
  from trained and mixed populations.
- HYROX and similar events: the evidence is new, descriptive and partly preprint. It is not used for any rule.
- Swimming and cycling are out of scope in the app (PRD section 6), so rules are written for running only. Where a
  source says cycling behaves differently, the rule does not depend on it.
- On 2026-12-28 the papers whose legal open copy we could find and open were read in full (`PAPER_READING_NOTES.md`, sections 2 to 4). A wider search the same day also found Garber 2011, Riebe 2015, Casado 2022, Jay 2011
  and both sleep papers (section 8 there). The nutrition position is still closed. No rule here rests on a closed paper alone.

## 5. Existing Handbook text this research touches

Chapter 67 ("Combining different kinds of training", `data/handbook_book/67-combining-training.md`):

1. The strength and size figures match Schumann 2022. They are now **contested** at fibre level (Lundberg 2022) and for
   running specifically (Wilson 2012). Suggest adding one sentence and the Lundberg source.
2. The sentence about explosive strength and same-session training is supported by Schumann's own text (subgroup
   significance, not a direct comparison), but the claims register marks it `partly_supported` because an earlier check
   quoted a different passage. The supporting passage is in the paper's abstract, so the register can be corrected
   without new reading.
3. `murlasits2018` is in the sources register but marked unchecked. This research read its abstract; it supports
   "strength before endurance helps lower-body strength, no effect on aerobic capacity".

**Done 2026-12-02 (source only):** the owner asked for hybrid training in the Handbook so Levlofit AI can cite it, so chapter
67 is rewritten as "Hybrid training: strength and cardio together" (`data/handbook_book/67-combining-training.md`). It keeps the
Schumann 2022 note, adds the contested results (Wilson 2012, Lundberg 2022), who pays most (Petré 2021), order and spacing,
strength for runners, and the Indian tips, and every claim is reviewed in the register (14 against quoted abstract passages, the rest marked as Levlofit's own guidance). It goes live
only after the migration `20261202100000_handbook_book_hybrid` is applied (owner approval), then coach-chat and the website.

## 6. Fit for Indian participants (added 2026-12-02)

Searches in Europe PMC for concurrent-training, resistance-training and HIIT trials in Indian or South Asian adults
returned **no trial**. Every concurrent-training source in section 2 comes from other populations. Applying it to India
is an inference, stated as such. What was found, and what it means for the plan:

| Topic | Source and finding (abstract unless noted) | Use in the plan | Label |
|---|---|---|---|
| Many users start from low activity | Guthold 2018 (358 surveys): in 2016 about 43% of women in south Asia did not meet the WHO aerobic minimum, with a very wide uncertainty range (29.6 to 74.9%). Regional figure, not India alone. | Supports a gentle start and one easy run for beginners (design choice c). Not evidence that a combined start works. | Moderate for the need, none for the method |
| Vegetarian protein | Shivakumar 2018 (review by Indian authors): indispensable amino acid needs measured in Indian adults are higher than the 1985 figures, so protein quality of the whole diet matters. Cárcamo-Regla 2026 (non-randomised, Chile, 16 weeks): strength rose in vegan and omnivore groups alike; no muscle-mass change in any group. | Keep the engine's 1.4 to 2.0 g/kg range (ISSN) and the planner's pulse, dairy, egg and soy choices. No new vegetarian rule. | Weak to moderate |
| Whey and supplement labels | Philips 2025 (crowd-funded lab study of 34 whey powders sold in India): 83% of the 18 "medical-pharmaceutical" brands were mislabelled by more than 5% on protein; the 16 "nutraceutical" brands matched their labels. Observational, one advocacy group, not peer-replicated. | Existing supplement card stays "food first". Tip: choose products with third-party test marks. Do not name brands. | Weak |
| Outdoor running in polluted air | González-Rojas 2025 (systematic review): endurance exercise in polluted air can affect heart and lung health. Tainio 2016 (modelling): benefits usually outweigh risks. No single-day threshold exists (section 6a). | Tip with the numbers from Tainio and an honest "no study sets a safe level for one day". | Weak to moderate |
| Heat and humidity | Racinais 2015 (consensus), Sawka 2007 (ACSM position stand), Roberts 2021 (ACSM consensus on exertional heat illness), all abstracts (section 6a). | Two cited lines (adapt over 1 to 2 weeks, 2% sweat loss), one tip (cooler hours), one safety line (heat stroke is an emergency). | Moderate (consensus) |
| Diet pattern | ICMR-NIN Dietary Guidelines for Indians 2024 (already the planner's basis; comparison review Manoj Shah 2025). Burke 2011 (carbohydrate for training, abstract). No Indian-specific athlete fuelling figures found (section 6a). | One cited line for long sessions (30 to 60 g carbohydrate an hour over about an hour) and one tip that the calorie target counts training days, not running minutes. | Moderate; Indian-specific figure still a gap |
| Body size cut-offs for South Asians | WHO Expert Consultation 2004 (abstract, section 6a): risk is substantial below BMI 25 in Asian populations, no single cut-off for all Asians, international WHO cut-offs retained, optional action points 23.0 and 27.5. The owner chose the WHO bands on 2026-10-27. | No change to the app. | Sourced; owner decision stands |

Nothing in this section changes a rule in section 3. The four gaps were researched on 2026-12-02 (section 6a). They are sourced at
abstract level; a qualified reviewer still has to judge them before anyone treats them as coach-approved.

## 6a. The four gaps, researched 2026-12-02

The six abstracts below (Racinais, Sawka, Roberts, Tainio, Burke, WHO 2004) were read in Europe PMC on 2026-12-02; no full text was read (PubMed Central blocks scripted access,
and the attempt was stopped, not worked around).

**Heat and humidity.**
- Racinais 2015 (consensus statement, Br J Sports Med): the most important step is to heat-acclimatise, with repeated
  exercise-heat exposures over 1 to 2 weeks; start training and competing hydrated and limit dehydration; organisers should
  schedule to limit health risk, especially on the first hot days of the year and in mass-participation events.
- Sawka 2007 (ACSM position stand, Med Sci Sports Exerc): the aim when drinking during exercise is to avoid more than 2% of body
  weight lost as water deficit; sweat rate and sweat salt vary between people, so plans should be personal; estimate your own
  sweat rate by weighing before and after.
- Roberts 2021 (ACSM expert consensus, Curr Sports Med Rep): exertional heat stroke is a medical emergency; the essentials are to
  recognise it early, stop the activity and cool the whole body fast; most exertional heat illness is preventable by recognising
  risk factors.
- What is **not** supported: any number of degrees, humidity or wet-bulb readings above which a run should stop. None of the three
  abstracts gives one. The app therefore states no temperature threshold.
- In the app (`hybrid_rules.dart`): "Heat: let your body adapt" and "Heat stroke is an emergency" (cited), "Run in the cooler
  hours, or indoors" (Levlofit tip, with Racinais for the first-hot-days point).

**Air quality.**
- Tainio 2016 (Prev Med, a modelling study of cycling and walking, not running): at the global average urban PM2.5 of 22 µg/m3
  the benefits of activity far outweigh the risks even at extreme levels of activity; at 100 µg/m3 harms exceed benefits after
  about 1.5 hours of cycling a day or more than 10 hours of walking a day; results are sensitive to the assumptions used.
- González-Rojas 2025 (already cited): outdoor endurance exercise in polluted air can affect heart and lung health.
- What is **not** supported: a daily air-quality reading above which running is unsafe. The studies are about long-term average
  exposure. The app keeps a Levlofit tip (swap to an indoor session when your air quality app says poor or worse) and says in
  words that no study sets a one-day level.

**Fuelling.**
- Burke 2011 (J Sports Sci): carbohydrate availability depends on total daily intake and timing; during sustained high-intensity
  sport of about an hour, small amounts or even a mouth rinse help; 30 to 60 g an hour is an appropriate target for longer sport;
  events over 2.5 hours may benefit from up to 90 g an hour.
- Thomas 2016 (already read at abstract level) gives no figures in its abstract, so none is adopted from it.
- Jäger 2017 (abstract now read): 1.4 to 2.0 g protein per kg a day is enough for most exercising people; endurance athletes
  should make sure of enough carbohydrate.
- What is **not** found: Indian-specific athlete energy or carbohydrate figures. The planner already rests on the ICMR-NIN 2024
  guidelines. The gap for an Indian figure stays open and is named in the review package.
- Levlofit's own limit, now said in the app: the calorie target counts training days, not running minutes.

**South Asian body-size cut-offs.**
- WHO Expert Consultation 2004 (Lancet): the share of Asian people at high risk of type 2 diabetes and cardiovascular disease is
  substantial below BMI 25; the observed-risk cut-off ranges from 22 to 25 across Asian populations; no single cut-off was
  set, the international WHO cut-offs were kept, and 23.0, 27.5, 32.5 and 37.5 were named as optional public-health action
  points. Misra 2009 (J Assoc Physicians India) proposes Indian-specific cut-offs; its abstract was not read.
- The owner decided on 2026-10-27 to use the WHO bands (25 and 30). This research does not change that; the app's BMI page could
  mention that risk can start lower, which is an owner decision.

## 7. What "approved by athletes and trainers" needs

Approval cannot come from me or from reading papers. It is a human step, and no text in the app or Handbook may say
"approved", "endorsed" or "coach-reviewed" until it has happened and is recorded. The review package is
`docs/content/HYBRID_TRAINING_REVIEW_PACKAGE.md`. Suggested panel: at least three qualified coaches (strength,
running, and one who coaches Indian recreational athletes), a sports medicine physician, a registered dietitian who
plans Indian diets, and a small pilot of hybrid athletes in India. Sign-offs are stored by role and date; names only
with the person's written consent, because this repository is public.

## 8. References


Full citation, DOI and PMID. All records were confirmed in Europe PMC on 2026-12-02.

1. Hickson RC. Interference of strength development by simultaneously training for strength and endurance. Eur J Appl
   Physiol Occup Physiol. 1980;45(2-3):255-263. doi:10.1007/BF00421333. PMID 7193134. *(abstract)*
2. Wilson JM, Marin PJ, Rhea MR, Wilson SM, Loenneke JP, Anderson JC. Concurrent training: a meta-analysis examining
   interference of aerobic and resistance exercises. J Strength Cond Res. 2012;26(8):2293-2307.
   doi:10.1519/JSC.0b013e31823a3e2d. PMID 22002517. *(abstract)*
3. Fyfe JJ, Bishop DJ, Stepto NK. Interference between concurrent resistance and endurance exercise: molecular bases
   and the role of individual training variables. Sports Med. 2014;44(6):743-762. doi:10.1007/s40279-014-0162-1.
   PMID 24728927. *(abstract)*
4. Murach KA, Bagley JR. Skeletal muscle hypertrophy with concurrent exercise training: contrary evidence for an
   interference effect. Sports Med. 2016;46(8):1029-1039. doi:10.1007/s40279-016-0496-y. PMID 26932769. *(abstract)*
5. Robineau J, Babault N, Piscione J, Lacome M, Bigard AX. Specific training effects of concurrent aerobic and
   strength exercises depend on recovery duration. J Strength Cond Res. 2016;30(3):672-683.
   doi:10.1519/JSC.0000000000000798. PMID 25546450. *(abstract)*
6. Murlasits Z, Kneffel Z, Thalib L. The physiological effects of concurrent strength and endurance training sequence:
   a systematic review and meta-analysis. J Sports Sci. 2018;36(11):1212-1219. doi:10.1080/02640414.2017.1364405.
   PMID 28783467. *(abstract)*
7. Eddens L, van Someren K, Howatson G. The role of intra-session exercise sequence in the interference effect: a
   systematic review with meta-analysis. Sports Med. 2018;48(1):177-188. doi:10.1007/s40279-017-0784-1.
   PMID 28917030. *(abstract)*
8. Sabag A, Najafi A, Michael S, Esgin T, Halaki M, Hackett D. The compatibility of concurrent high intensity interval
   training and resistance training for muscular strength and hypertrophy: a systematic review and meta-analysis.
   J Sports Sci. 2018;36(21):2472-2483. doi:10.1080/02640414.2018.1464636. PMID 29658408. *(abstract)*
9. Petré H, Hemmingsson E, Rosdahl H, Psilander N. Development of maximal dynamic strength during concurrent
   resistance and endurance training in untrained, moderately trained, and trained individuals: a systematic review and
   meta-analysis. Sports Med. 2021;51(5):991-1010. doi:10.1007/s40279-021-01426-9. PMID 33751469. *(abstract)*
10. Schumann M, Feuerbacher JF, Sünkeler M, Freitag N, Rønnestad BR, Doma K, Lundberg TR. Compatibility of concurrent
    aerobic and strength training for skeletal muscle size and function: an updated systematic review and
    meta-analysis. Sports Med. 2022;52(3):601-612. doi:10.1007/s40279-021-01587-7. PMID 34757594. *(full text)*
11. Lundberg TR, Feuerbacher JF, Sünkeler M, Schumann M. The effects of concurrent aerobic and strength training on
    muscle fiber hypertrophy: a systematic review and meta-analysis. Sports Med. 2022;52(10):2391-2403.
    doi:10.1007/s40279-022-01688-x. PMID 35476184. *(abstract)*
12. Seiler S. What is best practice for training intensity and duration distribution in endurance athletes? Int J
    Sports Physiol Perform. 2010;5(3):276-291. doi:10.1123/ijspp.5.3.276. PMID 20861519. *(abstract)*
13. Stöggl T, Sperlich B. Polarized training has greater impact on key endurance variables than threshold, high
    intensity, or high volume training. Front Physiol. 2014;5:33. doi:10.3389/fphys.2014.00033. PMID 24550842.
    *(abstract)*
14. Rosenblat MA, Perrotta AS, Vicenzino B. Polarized vs. threshold training intensity distribution on endurance sport
    performance: a systematic review and meta-analysis of randomized controlled trials. J Strength Cond Res.
    2019;33(12):3491-3500. doi:10.1519/JSC.0000000000002618. PMID 29863593. *(abstract)*
15. Silva Oliveira P, Boppre G, Fonseca H. Comparison of polarized versus other types of endurance training intensity
    distribution on athletes' endurance performance: a systematic review with meta-analysis. Sports Med.
    2024;54(8):2071-2095. doi:10.1007/s40279-024-02034-z. PMID 38717713. *(abstract)*
16. Rosenblat MA, Watt JA, Arnold JI, et al. Which training intensity distribution intervention will produce the
    greatest improvements in maximal oxygen uptake and time-trial performance in endurance athletes? A systematic
    review and network meta-analysis of individual participant data. Sports Med. 2025;55(3):655-673.
    doi:10.1007/s40279-024-02149-3. PMID 39888556. *(abstract)*
17. Rønnestad BR, Mujika I. Optimizing strength training for running and cycling endurance performance: a review.
    Scand J Med Sci Sports. 2014;24(4):603-612. doi:10.1111/sms.12104. PMID 23914932. *(abstract)*
18. Blagrove RC, Howatson G, Hayes PR. Effects of strength training on the physiological determinants of middle- and
    long-distance running performance: a systematic review. Sports Med. 2018;48(5):1117-1149.
    doi:10.1007/s40279-017-0835-7. PMID 29249083. *(abstract)*
19. Berryman N, Mujika I, Arvisais D, Roubeix M, Binet C, Bosquet L. Strength training for middle- and long-distance
    performance: a meta-analysis. Int J Sports Physiol Perform. 2018;13(1):57-63. doi:10.1123/ijspp.2017-0032.
    PMID 28459360. *(abstract)*
20. Buist I, Bredeweg SW, van Mechelen W, Lemmink KA, Pepping GJ, Diercks RL. No effect of a graded training program on
    the number of running-related injuries in novice runners: a randomized controlled trial. Am J Sports Med.
    2008;36(1):33-39. doi:10.1177/0363546507307505. PMID 17940147. *(abstract)*
21. Nielsen RØ, Parner ET, Nohr EA, Sørensen H, Lind M, Rasmussen S. Excessive progression in weekly running distance
    and risk of running-related injuries: an association which varies according to type of injury. J Orthop Sports
    Phys Ther. 2014;44(10):739-747. doi:10.2519/jospt.2014.5164. PMID 25155475. *(abstract)*
22. Chittenden E, Bell A, Forbes G, et al. Prevalence, burden and risk markers of health problems in HYROX athletes: a
    12-week prospective cohort study. Front Sports Act Living. 2026;8:1937574. doi:10.3389/fspor.2026.1937574.
    PMID 42780891. *(abstract)*
23. El Kayali MKD, Neumann EM, Oehme S. Musculoskeletal demands, injuries, rehabilitation, and return to sport in HYROX
    athletes: a narrative review. Sports (Basel). 2026;14(11):528. doi:10.3390/sports14110528. PMID 43083396.
    *(abstract)*
24. Bull FC, Al-Ansari SS, Biddle S, et al. World Health Organization 2020 guidelines on physical activity and
    sedentary behaviour. Br J Sports Med. 2020;54(24):1451-1462. doi:10.1136/bjsports-2020-102955. PMID 33239350.
    *(abstract)*
25. Garber CE, Blissmer B, Deschenes MR, et al. American College of Sports Medicine position stand. Quantity and quality
    of exercise for developing and maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in
    apparently healthy adults: guidance for prescribing exercise. Med Sci Sports Exerc. 2011;43(7):1334-1359.
    doi:10.1249/MSS.0b013e318213fefb. PMID 21694556. *(abstract)*
26. Currier BS, D'Souza AC, Singh MAF, et al. American College of Sports Medicine position stand. Resistance training
    prescription for muscle function, hypertrophy, and physical performance in healthy adults: an overview of reviews.
    Med Sci Sports Exerc. 2026;58(4):851-872. doi:10.1249/MSS.0000000000003897. PMID 41843416. *(abstract)*
27. Thomas DT, Erdman KA, Burke LM. Position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the
    American College of Sports Medicine: nutrition and athletic performance. J Acad Nutr Diet. 2016;116(3):501-528.
    doi:10.1016/j.jand.2015.12.006. PMID 26920240. *(abstract)*
28. Jäger R, Kerksick CM, Campbell BI, et al. International Society of Sports Nutrition position stand: protein and
    exercise. J Int Soc Sports Nutr. 2017;14:20. doi:10.1186/s12970-017-0177-8. PMID 28642676. *(abstract)*
29. Watson NF, Badr MS, Belenky G, et al. Joint consensus statement of the American Academy of Sleep Medicine and Sleep
    Research Society on the recommended amount of sleep for a healthy adult: methodology and discussion. Sleep.
    2015;38(8):1161-1183. doi:10.5665/sleep.4886. PMID 26194576. *(abstract)*
30. Fullagar HH, Skorski S, Duffield R, Hammes D, Coutts AJ, Meyer T. Sleep and athletic performance: the effects of
    sleep loss on exercise performance, and physiological and cognitive responses to exercise. Sports Med.
    2015;45(2):161-186. doi:10.1007/s40279-014-0260-0. PMID 25315456. *(abstract)*
31. Guthold R, Stevens GA, Riley LM, Bull FC. Worldwide trends in insufficient physical activity from 2001 to 2016: a
    pooled analysis of 358 population-based surveys with 1.9 million participants. Lancet Glob Health.
    2018;6(10):e1077-e1086. doi:10.1016/S2214-109X(18)30357-7. PMID 30193830. *(abstract)*
32. Shivakumar N, Minocha S, Kurpad AV. Protein quality and amino acid requirements in relation to needs in India.
    Indian J Med Res. 2018;148(5):557-568. doi:10.4103/ijmr.ijmr_1688_18. PMID 30666983. *(abstract)*
33. Cárcamo-Regla R, Alcaide-Leyva JM, Zapata-Lamana R, Martorell-Pons M, Carrasco-Marín F, Molina-Recio G. Efficacy of a
    resistance training program on muscle mass and muscle strength in adults following a vegan versus omnivorous
    diet: a nonrandomized four-arm parallel clinical trial. Nutrition. 2026;148:113047.
    doi:10.1016/j.nut.2025.113047. PMID 42030574. *(abstract)*
34. Philips CA, Theruvath AH, Sreemohan A, et al. The Citizens Protein Project 2: the first publicly crowd-funded
    observational study on exhaustive analysis of popular whey protein supplements in India. Medicine (Baltimore).
    2025;104(46):e45970. doi:10.1097/MD.0000000000045970. PMID 41239695. *(abstract)*
35. González-Rojas S, Yáñez-Sepúlveda R, Tuesta M, et al. Air pollution and endurance exercise: a systematic review of
    the potential effects on cardiopulmonary health. Life (Basel). 2025;15(4):595. doi:10.3390/life15040595.
    PMID 40283151. *(abstract)*
36. Manoj Shah R, Sachdeva G, Chaudhari UK. Dietary guidelines across different countries and comparisons to dietary
    guidelines for Indians, 2024. Indian J Med Res. 2025;162(1):53-65. doi:10.25259/ijmr_1674_2024. PMID 40991224.
    *(abstract; the ICMR-NIN 2024 guideline itself was not retrieved here)*
37. Riebe D, Franklin BA, Thompson PD, et al. Updating ACSM's recommendations for exercise preparticipation health
    screening. Med Sci Sports Exerc. 2015;47(11):2473-2479. doi:10.1249/MSS.0000000000000664. PMID 26473759.
    *(abstract)*
38. Watson NF, Badr MS, Belenky G, et al. Recommended amount of sleep for a healthy adult: a joint consensus statement of
    the American Academy of Sleep Medicine and Sleep Research Society. J Clin Sleep Med. 2015;11(6):591-592.
    doi:10.5664/jcsm.4758. PMID 25979105. *(record confirmed; the 7-hour passage is the one quoted in the Handbook
    claims register, not re-read here)*
39. Racinais S, Alonso JM, Coutts AJ, et al. Consensus recommendations on training and competing in the heat. Br J Sports Med.
    2015;49(18):1164-1173. doi:10.1136/bjsports-2015-094915. PMID 26069301. *(abstract)*
40. American College of Sports Medicine, Sawka MN, Burke LM, Eichner ER, Maughan RJ, Montain SJ, Stachenfeld NS. American College
    of Sports Medicine position stand. Exercise and fluid replacement. Med Sci Sports Exerc. 2007;39(2):377-390.
    doi:10.1249/MSS.0b013e31802ca597. PMID 17277604. *(abstract)*
41. Roberts WO, Armstrong LE, Sawka MN, Yeargin SW, Heled Y, O'Connor FG. ACSM expert consensus statement on exertional heat
    illness: recognition, management, and return to activity. Curr Sports Med Rep. 2021;20(9):470-484.
    doi:10.1249/JSR.0000000000000878. PMID 34524191. *(abstract)*
42. Tainio M, de Nazelle AJ, Götschi T, et al. Can air pollution negate the health benefits of cycling and walking? Prev Med.
    2016;87:233-236. doi:10.1016/j.ypmed.2016.02.002. PMID 27156248. *(abstract)*
43. Burke LM, Hawley JA, Wong SH, Jeukendrup AE. Carbohydrates for training and competition. J Sports Sci. 2011;29(Suppl 1):S17-S27.
    doi:10.1080/02640414.2011.585473. PMID 21660838. *(abstract)*
44. WHO Expert Consultation. Appropriate body-mass index for Asian populations and its implications for policy and intervention
    strategies. Lancet. 2004;363(9403):157-163. doi:10.1016/S0140-6736(03)15268-3. PMID 14726171. *(abstract)*
45. Huiberts RO et al. Concurrent Strength and Endurance Training: A Systematic Review and Meta-Analysis on the Impact of Sex and Training Status. Sports Med. 2024. doi:10.1007/s40279-023-01943-9. PMID 37847373. *(abstract, 2026-12-27)*
46. Gao J et al. Effects of concurrent training sequence on VO2max and lower limb strength performance: A systematic review and meta-analysis. Front Physiol. 2023. doi:10.3389/fphys.2023.1072679. PMID 36776981. *(abstract, 2026-12-27)*
47. Chen Y et al. Comparative efficacy of concurrent training types on lower limb strength and muscular hypertrophy: A systematic review and network meta-analysis. J Exerc Sci Fit. 2024. doi:10.1016/j.jesf.2023.12.005. PMID 38187085. *(abstract, 2026-12-27)*
48. Eihara Y et al. Heavy Resistance Training Versus Plyometric Training for Improving Running Economy and Running Time Trial Performance: A Systematic Review and Meta-analysis. Sports Med Open. 2022. doi:10.1186/s40798-022-00511-1. PMID 36370207. *(abstract, 2026-12-27)*
49. Llanos-Lagos C et al. The Effect of Strength Training Methods on Middle-Distance and Long-Distance Runners' Athletic Performance: A Systematic Review with Meta-analysis. Sports Med. 2024. doi:10.1007/s40279-024-02018-z. PMID 38627351. *(abstract, 2026-12-27)*
50. de Carvalho E Silva GI et al. Acute Neuromuscular, Physiological and Performance Responses After Strength Training in Runners: A Systematic Review and Meta-Analysis. Sports Med Open. 2022. doi:10.1186/s40798-022-00497-w. PMID 35976540. *(abstract, 2026-12-27)*
51. Casado A et al. Training Periodization, Methods, Intensity Distribution, and Volume in Highly Trained and Elite Distance Runners: A Systematic Review. Int J Sports Physiol Perform. 2022. doi:10.1123/ijspp.2021-0435. PMID 35418513. *(full text, 2026-12-28)*
52. Schuster Brandt Frandsen J et al. How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study. Br J Sports Med. 2025. doi:10.1136/bjsports-2024-109380. PMID 40623829. *(full text, 2026-12-28)*
53. Currier BS et al. Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis. Br J Sports Med. 2023. doi:10.1136/bjsports-2023-106807. PMID 37414459. *(abstract, 2026-12-27)*
54. Schoenfeld BJ et al. Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training: A Systematic Review and Meta-analysis. J Strength Cond Res. 2017. doi:10.1519/jsc.0000000000002200. PMID 28834797. *(abstract, 2026-12-27)*
55. Androulakis-Korakakis P et al. The Minimum Effective Training Dose Required for 1RM Strength in Powerlifters. Front Sports Act Living. 2021. doi:10.3389/fspor.2021.713655. PMID 34527944. *(abstract, 2026-12-27)*
56. Kikuchi N et al. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. J Exerc Sci Fit. 2017. doi:10.1016/j.jesf.2017.06.003. PMID 29541130. *(abstract, 2026-12-27)*
57. Kotarsky CJ et al. Effect of Progressive Calisthenic Push-up Training on Muscle Strength and Thickness. J Strength Cond Res. 2018. doi:10.1519/jsc.0000000000002345. PMID 29466268. *(abstract, 2026-12-27)*
58. Otto WH et al. Effects of weightlifting vs. kettlebell training on vertical jump, strength, and body composition. J Strength Cond Res. 2012. doi:10.1519/jsc.0b013e31824f233e. PMID 22344061. *(abstract, 2026-12-27)*
59. Lake JP et al. Kettlebell swing training improves maximal and explosive strength. J Strength Cond Res. 2012. doi:10.1519/jsc.0b013e31825c2c9b. PMID 22580981. *(abstract, 2026-12-27)*
60. Manocchia P et al. Transference of kettlebell training to strength, power, and endurance. J Strength Cond Res. 2013. doi:10.1519/jsc.0b013e31825770fe. PMID 22549084. *(abstract, 2026-12-27)*
61. Jay K et al. Kettlebell training for musculoskeletal and cardiovascular health: a randomized controlled trial. Scand J Work Environ Health. 2011. doi:10.5271/sjweh.3136. PMID 21107513. *(full text, 2026-12-28)*
