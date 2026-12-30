# Levlofit: Product Requirements Document

Last updated: 2026-12-30, for release 1.3.2. 2026-12-30 (in code, not released, "recheck safety first"): every fixed health reply checked against its official page and asked in everyday words; new fixed replies for too many tablets, too much insulin, ketones, a knock on the head, an arm clot, pre-eclampsia signs, and stomach, testicle and face warnings; more ways to say self-harm and purging, and the next message after it stays with safety; a message that may be a danger but fits no fixed reply is flagged by the sorting AI and answered in our own words; "see a doctor" also says when not to wait; turmeric answered with its source; a recipe also with diabetes or high blood pressure. 2026-12-30 (in code, not released, "fix everything before releasing"): an allergy saved now counts in a meal plan built earlier, without building it again; "I am allergic to X, can I eat Y with X in it" is a clear no; a menu holds one day, keeps to the calories asked for (never below the floor), shows every food it counts and says what is missing; someone who writes that they are under 18 gets no diet; the bad-air advice follows the age; emergency replies start with the first step for that sign. 2026-12-30 (allergy fix, server only, live): an allergy told in the chat counts like a saved one; "nuts" covers peanuts; gluten covers corn flakes (malt), and coeliac means gluten; a nut allergy covers muesli and granola; Indian food names in English letters are read. 2026-12-30 (in code, not released): "allergic to nuts" leaves out peanuts too, a hostel kitchen counts as a stove, the coach never offers corn flakes to people without gluten (malt), a room without a stove gets cooked lunch and dinner from the mess or a tiffin when its own food is not enough, and a swap with several wishes is answered by the engine, with the wish it misses named. 2026-12-30 (owner decision, in code, not released): every number and rule must name a study, a guideline or the food data, or be labelled as our own setting; the check and what is still open are in `docs/content/SOURCE_AUDIT_2026_12_30.md`. 2026-12-30 (owner decision, in code, not released): a waist limit is back as a health note, 90 cm for men and 80 cm for women (Misra and Shrivastava 2013). Entering the waist stays optional; the note shows under Measurements in Progress and once in the coach's check-in, says it is a sign and not a diagnosis, and never comes in a pregnancy or after a birth. No waist-to-height ratio. No AI gets the waist. 2026-12-30 (engine 3.17.0, in code, not released): sessions in a pregnancy leave out jumps, single-leg squats and lying flat; high blood pressure told under food settings keeps heavy sets and heaviest-lift tests back until a doctor agrees; from 65 on balance work reaches three days; without meat, fish and milk the protein target leaves room for a varied week. Every rule of the research documents, with where it lives or why it is not used: `docs/content/RESEARCH_RULES_IN_THE_ENGINE.md`. 2026-12-30 (in code, not released), from a walk through the app as a new user: a move that is the very thing that hurts ("knee hurts on stairs", a step-up) leaves the session; foods picked under "eat more of" are favoured in the planned meals where calories, protein and cooking time leave room (little changes on a tight day without milk), eggs up to about one a day; tofu is planned once a day, at most twice; a rough check-in before training makes that session lighter, and "Full session" undoes it; "Why is my plan built this way?" is answered from the person's own plan with its sources. 2026-12-30 (in code, not released): the Handbook opens with a path by level (what to read, do and pass), and three untested programme tables for experts were taken out. 2026-12-30 (in code, not released): "no soy", "no dairy", "without gluten", "no nuts" in a food question leaves out the whole group for that answer, and a swap the person names is judged before others are offered. 2026-12-30 (in code, not released): the app itself writes a full day of eating from any message that asks for one, swaps a dish for a plate close to it, names a stand-in for a missing ingredient, and answers six more everyday topics (short nights, a walk at work, starting cardio, cardio after a break, a warm-up before sport, yoga for older people). 2026-12-30 (in code, not released): the app is English only (owner, 2026-12-30): every screen and every coach reply is in English. People may still type in any language: the message is put into English first, and the allergy, pain and condition checks read that before any reply. Two AI models read it; when they do not agree on a symptom, body part, illness or allergy, or none answers, the coach gives no advice, asks for English and says when to call for help. An allergy told in another language is said back for a yes before any food is named. The reply shows what was read. 2026-12-30 (in code, not released): exercise pictures come from ExerciseDB only; when one cannot load (no internet), a plain icon shows, never another figure (owner, 2026-12-30). 2026-12-29 (in code, not released): the coach always answers in simple English letters, whatever script the question is in, because every food and safety check reads English letters. 2026-12-29 (in code, not released): the Handbook is written for complete beginners: each chapter opens with the words it uses, and four chapters are new (the gym floor, food labels and measuring, weight-loss medicines, beginner questions). 2026-12-29 (in code, not released): after the last set of a lift the app asks how many more reps were possible, and the next weight follows the answer, in the session and in the chat; a part of a dish can be swapped; a stiff joint without pain gets a warm-up. 2026-12-29 (in code, not released): a diet, an allergy or a condition named in a swap question counts for that answer; whey, soya, butter and cauliflower rice have their own swap; "nothing hurts yet" is a worry, not pain; coming back to running or cardio gets its own two-week answer; moves follow the equipment named in the message (body weight, a kettlebell, a trip); a swap that names both foods compares them; a dish without figures gets a list and says so; cheap protein is answered by the app, never by the AI. 2026-12-29 (in code, not released): food swaps are chosen by code for fewer carbs, fewer calories or more protein, within diet, allergies and budget; a worry about a joint that does not hurt gets a safe start, not the pain steps; after 14 days away the next two weeks are lighter (one set fewer) and runs are half as long in the first week and 30% shorter in the second; pain and restart answers say which part has a source and which is ours. 2026-12-29 (in code, not released): after a session that pain stopped, Today asks about the pain at once; back after a baby has its own answer; a heart that beats too fast is a warning sign; a topic that does not suit the person says why and what to do instead; under-18s get their own answer; the doctor answer says what to do until then. 2026-12-29 (in code, not released): the AI works out which topic a message is about, in English, Hindi or Hinglish, and the app writes the answer; with no AI it offers the nearest questions to choose from. 2026-12-29 (in code, not released): the coach decides everyday questions from about 105 coaching cards tied to the Handbook and says first what the person's own log shows, finds its saved answers by meaning as well, and reads the kit named in the message; a sore joint or a named sprain gets coaching, not only the doctor line, also in the pain check-in. 2026-12-29 (in code, not released): after a break the weight on the session screen drops in steps (about 10% up to 4 weeks, 30% up to 6 months, then half), for every lift that sat out the break. 2026-12-29 (in code, not released): messy everyday questions in the chat get the app's own checked answer, fitted to injuries, equipment, sleep and conditions; no factual Handbook line is left without a fitting source (section 4). 2026-12-29 (in code, not released): the Handbook grows to 95 chapters. 2026-12-29 (in code, not released): a way up from light training once a doctor allows it, at most 500 kcal a day less, the food evidence in the app, and coach answers that use what someone logged (section 4). 2026-12-28 (in code, not released): the studies behind the app were read in full where we could open a legal copy, and training, food, coach and Handbook texts follow them (section 4). every training rule was checked against research and shows in the app with how sure it is; Hybrid training and Running are two choices (section 4). body goal and training style are two questions, and several strength goals train in the same sessions, base first, then each at its own level (section 4). 2026-12-27 (live with release 1.3.2): the protein target is what the person's own food can bring, and the monthly food talk names what the week is short of (section 4). 2026-12-27 (live with release 1.3.2): the food rules follow published research, written down in `docs/content/NUTRITION_AND_COACHING_EVIDENCE.md`: eggs, nuts, salt, sugar and omega-3 (section 5). 2026-12-27 (live with release 1.3.1): hybrid training from beginner to strong at both, sessions of their own for calisthenics, kettlebell and powerlifting, one faster run a week, and yoga, mobility, HYROX and functional fitness no longer offered (section 4). 2026-12-27 (live with release 1.3.1): meals are planned for fibre, vitamins and minerals as well as protein, any meal can be changed to what was cooked, and sign-up asks budget, cooking time and protein powder (section 4). 2026-12-27 (live with release 1.3.0): the website is the full one again without the Handbook, with four new parts (section 4). 2026-12-27 (live with release 1.3.0): a finished workout, how it went, check-ins, planned meals, water and ticks also work without a signal. 2026-12-27 (live with release 1.2.9): a set logged without a signal is kept and saved later; the website is a short information page that leads to the download (section 4); meals on high-energy plans keep to normal helpings. 2026-12-26 (live with release 1.2.8): the coach's daily suggestions cover food, sleep and walking, and broad questions get the person's own day. 2026-12-26 (live, coach-chat only, no new app version): the coach answers feelings and hard moments first as a person would, then with one small step (section 5). 2026-12-26 (live, website only, no new app version): the home page's words follow the research; `docs/design/COACH_JOURNEY_2027.md` section 7. 2026-12-26 (live with release 1.2.7): a running plan that builds week by week, a guided run, and a monthly food talk that follows up; `docs/content/ONBOARDING_COACH_AUDIT.md` section 10. 2026-12-26 (live with release 1.2.6): the coach from the first day to the third month, walked day by day, see `docs/content/ONBOARDING_COACH_AUDIT.md` section 9. 2026-12-26 (live since release 1.2.5): the coach asks what is behind the goal, talks one question at a time, asks whether last week's agreement worked, and brings answers back, see `docs/content/ONBOARDING_COACH_AUDIT.md` section 8. 2026-12-26 (live since release 1.2.4): the app rebuilt around the coach, see `docs/design/COACH_JOURNEY_2027.md`. 2026-12-26 (server part and website live that day, the app parts since release 1.2.4): weekly and monthly coach reviews, and the ease-of-use round. See `docs/content/ONBOARDING_COACH_AUDIT.md` and `docs/design/USABILITY_AUDIT_2026_12.md`. 2026-12-25 (live since release 1.2.4): eight main goals at sign-up with Gain weight, see `docs/content/ONBOARDING_COACH_AUDIT.md`. 2026-12-25 (live since release 1.2.3): new notification sounds, and a silent update alert in quiet hours. 2026-12-22: plan engine 3.7.0 and the Handbook review fixes are live since 2026-12-22. 2026-12-22 (live that day; the app parts live since release 1.2.3): coach-like intake, log-driven check-ins, coach brief and live web search. 2026-12-23: coach answer fixes live as coach-chat v75; soya limit, food figures and sore-muscle advice live as v76; food numbers written by the app, live as v77. 2026-12-23 (full audit; server part live as coach-chat v78, app part live since release 1.2.3): emergency replies with numbers by country, other health problems only sent to a doctor, allergy check, food numbers. 2026-12-23 (live as coach-chat v79): food text beside tables, no tips on a saved condition. 2026-12-23 (live as coach-chat v80): no sentence under a food table adds foods up, hidden characters removed. 2026-12-23 (live as coach-chat v81): portions raised to the protein target, no meal or day totals in the text. 2026-12-23 (live as coach-chat v82): every protein and calorie figure in a coach answer written by code, dish names kept whole, one protein food added to a day that stays short. 2026-12-23 (live as coach-chat v83): a total never passes as a target, headings with nothing left under them removed. 2026-12-23 (live in coach-chat v84 and generate-plan v61): a day short of protein is coached with food changes, powder only for someone who has not said no. The same pull request: the coach has a dietitian's food talk at the start and about every 4 weeks, remembers a yes or no to protein powder, and plan engine 3.10 says when food will hardly reach the protein target; the check-in cards live since release 1.2.3. 2026-12-24 (branch `levlo/coach-moments`, live since release 1.2.3): the coach writes first, see `COACH_MOMENTS.md`. 2026-12-25 (live as version 106): HYROX, running next to lifting, a gap in creatine. Keep current: see "Keeping these documents current" in `CLAUDE.md`. 2026-12-23 (live in coach-chat v85): made-up totals and internal names no longer reach an answer. 2026-12-23 (live in coach-chat v86): sessions and day totals written by code. 2026-12-23 (live in coach-chat v88): faults from a test bank of coach conversations. 2026-12-24 (live in coach-chat v89; app parts live since release 1.2.3): hostel kitchens, food questions after a sore joint, the faults of the v88 live test. 2026-12-24 (coach part live in coach-chat v91, app part live since release 1.2.3): the four faults of the v90 live test. 2026-12-24 (live as coach-chat v92): the faults of the v91 live test. 2026-12-24 (live as coach-chat v93): four small faults of the v92 live test. 2026-12-24 (live in coach-chat v94): the other four faults of the v92 live test. 2026-12-24 (live in coach-chat v95): common questions answered without the AI, two optional backup AI providers (none switched on). 2026-12-24 (live as coach-chat list version 98): fixed first aid, checked everyday answers, no claim or figure without a source. 2026-12-25 (live as coach-chat list version 99): the app's own warm-up and the other faults of the v98 live test. 2026-12-25 (live as version 100): warm-up on a rest day and before a run, more checked answers. 2026-12-25 (live as version 101): cramps at night, a walk after a meal, a stuck lift, travel food, training unfed with diabetes. 2026-12-25 (live as version 102): a safety round of the coach, and the Handbook correction. 2026-12-25 (live as version 103): kind fixed words for a hard time with food or the body, medicine times, heat, low sugar. 2026-12-25 (live as version 104): what the coach says after such a message, and high sugar readings. Six everyday foods for the food search are live since 2026-12-25 (`20261225200000_foods_fdc_everyday`). 2026-12-25 (live as coach-chat v107): "What should I eat today?" gives the Food tab's own meals; with kidney disease no meals, a renal dietitian instead; body type, waist and photos never reach the AI. 2026-12-24 (branch `levlo/coach-moments`, live since release 1.2.3): the coach writes first, see `COACH_MOMENTS.md`. Keep current: see "Keeping these documents current" in `CLAUDE.md`. 2026-12-24 (pull request, live since release 1.2.3): new website home page. 2026-12-24 (live since release 1.2.3): faults of the small-screen walk of the release build. 2026-12-24 (branch `levlo/app-redesign`, live since release 1.2.3): the app redesign, see `docs/design/APP_REDESIGN_2027.md`. 2026-12-25 (branch `levlo/app-redesign`, live since release 1.2.3): on the Food tab the meals around training say what the Handbook and the coach say: no fixed window after training. 2026-12-25 (branch `levlo/first-day-coach`, live since release 1.2.3): the first day as a coach would give it. 2026-12-25 (release 1.2.3): no planned meals with kidney disease; the coach always gets today's meals from the app.

## 1. Summary

Levlofit is an India-first fitness app. It tells a person what to train and eat today, in household terms, and shows
whether it is working. Plans come from fixed, sourced rules; AI explains them and never sets the numbers.

Brand idea: **find your level**. Levels 0 to 5 in each goal are earned with level checks, never given.

## 2. Goals

| Goal | Measure (`tools/retention_metrics.sql`) |
|---|---|
| Help people start and keep a realistic routine | Activation; D1, D7, D30 return |
| Be useful every day without feeling like a chore | Weekly active users (a real action, not an app open) |
| Be trustworthy | Named sources; missing data shown as missing; no fake numbers |
| Cost nothing to run at launch | Free tiers and open-source tools only |

Target hypotheses, not benchmarks: onboarding 70%+, D7 25%+, D30 15%+. Accounts are still too few to read as rates.

## 3. Users

Adults 18 to 80 in India, beginners to experienced. Vegetarian, eggitarian, vegan or non-vegetarian. Android first; iPhone
through the web app. People with medical conditions are told to involve a doctor; the app does not treat anyone.

## 4. Requirements: live in 1.1.1

### Plan and training
- Since release 1.2.4 the plan is agreed, not handed over: the plan page shows the week first and asks "Can you do this week?". "Mostly" and "Not sure" offer one day
  fewer or shorter sessions, and the plan is rebuilt; never on a medical hold. It says when the coach talks with them. A daily check-in gets an answer at once, by the same
  rules as the next day's advice; the private note is never read.
- Since release 1.2.5: the day after the plan the coach asks what is behind the goal, what worked before, what gets in the way and what is
  the least they can do on a bad day (not under a medical hold or in pregnancy). It says the answers back and uses them: the bad-day plan on Today after a missed
  session, the reason in the monthly review and after a quiet spell, both in "You and your coach". These answers never go to the AI provider or into a notification.
  The weekly review first asks how last week's agreement went, and lets the person choose what to work on. The monthly one asks whether the
  coaching helps: "too many questions" makes the weekly one two questions, "it does not fit me" brings the first talk back. Days are counted on India's calendar.
- Onboarding builds a plan from goals, body, schedule, health check, equipment, food settings, the kitchen or mess someone has, and a level check. The plan page
  says which days they train, what to expect and when, and the first step to reach (2026-12-25, release 1.2.3).
- While a doctor has to clear someone, their sessions use only moves without weights, whatever they own; "Or:" lists only moves they have the kit for
  and that their injury note does not set aside; with kidney disease the app plans no meals (they ran up to 60% above the protein limit) and sends the
  person to a renal dietitian, while the food diary stays open; diabetes, thyroid trouble or a pregnancy named at sign-up is said above the meals, and with diabetes
  corn flakes are not planned (2026-12-25, release 1.2.3).
  2026-12-22 (pull request, owner decision "behave like a real coach"): day one asks 10 questions since 2026-12-25 (9 before; the kitchen or mess is new) (name, main goal,
  experience, body numbers, phase, days and minutes, the PAR-Q+ and India health screen, equipment, diet type and
  allergies); the rest keeps defaults until a coach check-in asks. Since release 1.2.4 the coach also looks back with the person
  every week (Sunday to Wednesday, four one-tap questions at most) and every fourth week in more depth, says one win, one fix and the week
  ahead, and may offer one change: slower weight change, a lighter week, a little more food, back to the goal, a break from a long cut, holding
  the weight reached, or a new plan weight. Nothing changes without a yes; no food or weight question with a medical hold, a food-related
  condition or pregnancy; three "Not now" in a row leave only the monthly one. Other check-ins are raised only by logged data, at most one a
  day, at most 3 questions; someone who stops logging gets two gentle nudges, then none. The first workout is a quick
  test (push-ups, plank, chair stands, pull-ups, 5 km) that sets the starting level (0 to 3); re-tests every 12 logged
  sessions only move a level up. See APP_FLOW section 2. 2026-12-22 (pull request, from the owner's own coach prompt):
  day one also offers an optional build in the person's words ("slim but soft (skinny fat)" included); after the first
  logged session an "about you" card asks only what is still unknown of build, daily activity and sleep; each meal shows
  carbs and fat beside kcal and protein.
- One body goal and up to three strength styles, with running beside them (2026-12-28, in code, not released; before: one main goal plus up to five extras). Levels L0 to L5 with curriculum checks.
- **Several goals together** (engine 3.15.0, 2026-12-28, in code, not released; owner request): up to three strength goals train in the
  same sessions, never a day for each. The first one leads and gives the most moves; the others bring moves from their own list at their
  own level. Up to Level 1 these are the base; from Level 2 each goal goes on at its own level: calisthenics, muscle building and aesthetic physique get new moves, the others more sets and weight. Every session keeps its push, pull, knee and hip moves. Each
  move says which goal it trains ("Trains: Calisthenics, Muscle building base"), and a shortened session keeps a move for every goal.
  Running stands beside them at every level. A fourth strength goal waits for a place; a medical flag keeps the main goal alone.
  A plan from an older engine with two or more strength goals shows Update my plan in
  Workout. This is a Levlofit coaching rule: no study has tested the mix, and the plan says so.
- Weekly schedule with weekdays and time; session moves with exercise animations, set and rep logging, rest timers.
  Weekdays the person did not choose are placed so a week with a light session (an easy run, mobility) has the fewest
  back-to-back hard days (owner decision 2026-12-02; a beginner's 3 lifting days and 1 run are Monday, Tuesday,
  Wednesday and Friday, not Thursday and Friday together); the usual pattern stays when nothing is better, a week of
  only hard or only light sessions keeps it, and weekdays the person chose never move. This can move sessions, and so
  their reminders, for existing mixed plans without chosen weekdays.
- Double progression hints, lighter-week and pain-aware notes, start-lighter note after 14 days away. A bodyweight move that
  hits 12 reps on every set is moved to the next harder version (the Handbook's calisthenics ladders), never told to "add
  weight"; a very hard last session holds it too. The easy run's dose follows the curriculum level shown on the goal card
  (Level 0: run 1 minute, walk 2, repeat 6 to 8 times; Level 1: build toward 15 to 30 minutes, walking when needed; Level 2
  and up: a main block at a pace you can talk at), not the whole session length.
- A smaller plan is offered by the coach's own question only (the second card on Today is gone, 2026-12-26 (live with release 1.2.6)): after two short weeks in the weekly
  review, or after three. The review offers the day back after three full weeks. Nothing changes without a yes, and every change is named.
- 2026-12-26 (live with release 1.2.6): the weight on the screen is the coach's number for today (up when every set reached 12, about 10% down after a break of more than
  14 days, 30% after 4 weeks and half after 6 months, or about 10% when every set ended at 5 reps or fewer). A set far off the 8 to 12 reps gets an answer at once. After a session the coach says one thing (pain,
  a doctor's hold, effort or a new best) and what comes next. The day after a very bad night or very sore muscles the session is set lighter, with
  "Full session" as the choice. Nothing goes up with pain in the last 7 days, a pregnancy or a doctor's hold.
- 2026-12-26 (live with release 1.2.6): a weigh-in is answered with the trend, never with the morning's number; Today asks for it on 2 or 3 mornings a week when the goal
  needs it, and leaves people alone who never log one. A logged meal names the protein so far (not with kidney disease, a pregnancy or a doctor's hold).
- Medical hold: a health flag limits training until a doctor clears it.

- **Two questions about goals** (2026-12-28, in code, not released; owner request; `docs/content/FITNESS_GOALS_RESEARCH.md`): first what someone wants
  for their body (it decides the food), then how they want to train (it decides the moves; optional). Muscle building comes with Gain muscle,
  Gain weight and Lose fat, gain muscle; Strength comes with Get stronger. General fitness is only the training of a body goal without a style,
  so it never takes a style's place. Get stronger with Hybrid training is the old Strength + running pair.
  Workout says that the body goal has no day of its own. Muscle building and Aesthetic physique are placed by push-ups and slow squats.
- **A way up from light training** (engine 3.16.0, 2026-12-29, in code, not released): someone with a condition can say that their doctor allows normal
  training. The plan then uses their own level. Losing or gaining weight is asked apart and goes at the gentle pace; it stays off with kidney disease.
  Warning signs, unplanned weight loss and a very low weight cannot be lifted this way. A new health answer needs a new yes.
- **Food on evidence** (2026-12-29, in code, not released; owner request): the food rules were read against 40 or so studies and India's 2024 booklet
- **The engine decides, the AI words it** (2026-12-29, in code, not released): a coaching question (when to add weight, a missed week, a race, a wedding, a diet break) gets a decision the app wrote from the Handbook, with its source or "Levlofit's own coaching guidance". A clear match is the answer itself, also when the AI is out; a near one is given to the AI, which only words it. Where the log says something, it comes first: next weight or stay, how much lighter after a break, a lighter week now or not yet, sessions done against the plan, pace of a cut.
- **Sore joint coaching** (owner decision 2026-12-29, replaces "no advice on the pain" of 2026-12-23): for a joint that hurts in training and nothing worse, the coach says what to stop, what to try instead, how much, what is still fine and when to see a doctor (two easier weeks, the same day, hospital now), labelled as our own careful rule that no study tested. Swelling, numbness, a fall, sharp or long pain, illness, medicines, a saved condition, a pregnancy or a doctor's hold still get the doctor line.
- **Coach answers from a new-user walk** (2026-12-29, in code, not released): the app itself now writes the answers on how the last session went, the way to a calisthenics skill, a saying from home together with today's planned meal, beef and pork, squat heels, make-up sessions, muscle on hostel food and how sure a rule is. A planned meal in an answer always carries the plan's own foods and figures. Pain that stopped a session is asked about the same day, before a food talk. When it hurts during most sessions or in daily life, every move that loads the area stays out until the person taps "My injury is better" on Train. Chest pain, fainting or breathlessness told in chat locks the sessions like the same answer on the health screen, and the answer says so. When the AI does not answer in time, a Handbook passage is shown only if it is about the question. Budget choices name only foods the person eats.
  (`docs/content/NUTRITION_AND_COACHING_EVIDENCE.md`). A cut takes at most 500 kcal a day off below a body mass index of 30. Corn flakes and muesli stay
  among the breakfasts for everyone (owner choice 2026-12-29), and the app says that the guideline advises little of them. The research page in the app shows the food rules too, each with how sure it is.
- **Training on evidence only** (engine 3.15.0, 2026-12-28, in code, not released; owner request): every training rule was compared with
  guidelines and reviews of many studies. A rule was kept, changed to what the studies support, taken out, or kept as our own careful choice
  and marked so. The app shows all of it: "The research behind your training", each line Cited, Experts differ, Limited evidence or Levlofit
  tip, with sources (`app/lib/training_evidence.dart`, which is also the record). Changed: at home the back trains in every session (a dumbbell
  row for the carry) and the hamstrings in both for the muscle goals; Muscle building and Aesthetic physique get from Level 3 a fifth session
  with five training days and no running and, with weights, one more small exercise; without equipment the moves become harder versions from Level 3; a short
  session drops the core before what makes it muscle building; a lighter week is offered only to someone who is worn out, no longer after 8 weeks.
  Levels 4 and 5 add no new method, because research gives none, and the page says so. Food and Handbook: next point.
- **Studies read whole, not only their summaries** (2026-12-28, in code, not released; owner request): 145 studies were read in full, one by
  one, with notes in our own words in `docs/content/PAPER_READING_NOTES.md`; about 85 whose text we could not open only as their published
  summary, and marked so. No study is said to show more than it does. Changed in the app and the coach:
  - **Training:** how many good reps to leave goes by level, and lower for moves without weight, because light work needs to end close to the
    limit; the exact number shows as Experts differ. The 3 hours between hard running and heavy legs are for people who already lift heavy; one
    shared session, lifting first, is fine for the rest. "Nothing lost" became "little or nothing lost".
  - **Running:** no single run more than 10% longer than the longest of the last 30 days, once someone runs 30 minutes; no warning about weekly totals.
  - **Food:** training builds the muscle and protein adds a little; no window to miss; weighing helps only next to a plan. The research page has a group "Your food".
  - **Coach:** new checked answers on running more, slow metabolism, keto and training with type 2 diabetes (type 1, not sure, heart trouble and pregnancy go to
    the doctor first); heat, short nights, late periods, best time to train, stretching, eggs, supersets, running shoes, pea protein, a walk after a meal and
    training for older people (balance work prevents falls, lifting alone is not shown to) reworded.
  - **Habits:** two to five months, not "about two months".
  - **From 65 on:** the warm-up has two balance drills beside a wall or chair (standing on one leg, heel-to-toe walk); a knee, ankle or hip problem leaves
    out the one-leg stand, and dizziness or fainting on the health screen leaves out both. The research page gained the 48 hours between hard sessions for the same muscles and the balance work.
  - **Sleep:** "7 hours or more" is said for adults up to 60 where the plan or coach gives it as a need, the ages the sleep societies looked at.
  - **Diabetes with warning signs, heart or kidney disease, a pregnancy or a recent birth:** the coach sends the person to the doctor first and names no weekly minutes, for the usual ways
    of asking.
  - **Warning signs on the health screen** (chest pain, dizziness or fainting, breathlessness, "supervised only"): plan, Today and session say to see a doctor before any training, light too;
    with heart disease, diabetes or another long illness the same for someone who is not active yet.
    A warning sign **locks every session** (owner choice 2026-12-29): Today and Train offer no start, only "A doctor has cleared me"; the session can be read and shown
    to the doctor. That button asks what the doctor allowed: normal training removes the warning signs from the health answers, light training only leaves "another long-term
    condition" in their place; then the plan is built again. The coach gives no session, move or comeback plan meanwhile, no message or check-in asks for a session, and the
    home-screen widget says only "Rest day", because others can read it. The other health answers keep their light sessions. It rests on what the person says: nobody checks the doctor's yes.
  - **"How do my goals fit together?"** is answered from the person's own plan. With several goals, the level question names the goal that still needs a level.
  - **Signing out** clears an open workout, the goal weight, hidden supplements, the 66-day challenge and the phone's copy of the meal plan (steps were cleared before), so the next person sees none of them.
  - **Handbook** (owner request 2026-12-29): every chapter read against the studies, 77 of the 89 changed or re-sourced and 6 new ones added (health conditions, fasting and festivals, breaks and illness, smoking alcohol and night shifts, body worries, aches and sprains), plus limits for everyday foods, hunger, breathing and belts; then a beginner round with 4 more chapters; 99 chapters and 290 sources (migration `20261228110000_handbook_paper_reading`,
    file only). All 3,769 statements in the evidence register have a verdict: 764 rest on a quoted passage, 350 repeat one of those, the others are our own
    coaching practice or plain names. The 63 factual lines that had no source, or one that did not show them, were given a study or reworded to what the study shows (23 new sources). Read by the AI, not by a qualified person.
  - **Coach:** it names the tabs as the app shows them (Train and Food; it still said Workout and Diet), and shows itself the part of a long Handbook
    table that fits the question instead of its first lines. Arms 4 to 10 hard sets, B12, calcium and the pulse table follow the Handbook.
- **Menus, swaps and everyday questions** (2026-12-30, in code, not released; owner request): a request for a full day of food gets a table the app puts together from checked food
    figures. It keeps to the calories and protein asked for, but never under what the plan would allow, and says so; with a saved health condition the plan's numbers stay. Allergies, foods left out, the kitchen
    and a small budget are respected, and a day that stays short of protein says by how much. A dish is swapped for a plate close to it, with the figures of both; which plate is close is kitchen practice, and the
    answer says that. The six new everyday topics are written from Handbook passages and name their studies.
- **Real-life questions in the chat** (2026-12-29, in code, not released; owner request): 48 everyday topics (thin arms in a hostel room, a birthday cake
    with diabetes, a cold before a run, "does whey cause pimples") are answered by the app itself, with the reason, a number, the source and one question
    back. Moves come only from the app's own list and only those that fit the person's joints and equipment. When the AI answers, a check removes moves
    that do not fit, adds the line for a saved condition, and never asks for an injury already noted. Where we have no study we say so.
- **Hybrid training and Running** (2026-12-28, in code, not released; owner request): Hybrid training is lifting and running in one plan, with any
  strength style; Running is the runs on most days with short strength work. Neither is picked for anyone. Running alone is not offered with a
  goal about muscle or strength, and a strength style beside it makes it hybrid. The tile says who it suits; the research page says that men may
  gain a little less leg strength. With two training days the running is a short add-on.
- **Main goals** (engine 3.12.0, live since 2026-12-25; owner request): Lose fat, Gain muscle, Gain weight, Lose fat
  and gain muscle, Get stronger, Strength + running, Get fit and healthy, Keep my weight, all on one screen; sports below.
  Gain weight is for thin people: 300, 400 or 500 kcal over maintenance by pace, aim 0.25 to 0.5 kg a week, strength
  training. Overweight, it becomes the small muscle-gain surplus; in obesity, recomposition. Weight lost without trying
  (asked when BMI is under 18.5 or the goal is Gain weight) is a medical hold, and any plan with Gain weight carries the question. An underweight person with another goal is
  told the coach would pick Gain weight, with a one-tap change.
- **Sports offered** (owner request 2026-12-27, live with release 1.3.1): strength, muscle building, aesthetic, powerlifting, calisthenics, kettlebell,
  general fitness and running, each with sessions of its own kind. Not offered any more, because the app cannot train them properly: yoga and
  mobility (nobody sees the pose), HYROX (needs sleds and a SkiErg), functional fitness (a class). Someone who already has one keeps it.
  Heavy main lifts go to 3 to 6 reps from Level 3 (powerlifting from Level 2); a calisthenics move that is full gets a harder version by name;
  kettlebell swings and cleans wait for Level 2. Studies: `docs/content/HYBRID_TRAINING_RESEARCH.md`, section 3b.
- **Plan generator data** (came with engine 3.7.0; the live engine is 3.12.0; owner request "make it happen" on
  2026-12-22): the plan carries, for each active goal, a session dose by goal and level (sets, reps, reps in reserve,
  rest; weekly sets per muscle until engine 3.14), the level tests that place and advance the goal (women's targets and no heavy
  5-rep tests from 65; none during a medical hold or pregnancy), a timeline (cut 0.5 to 1% and bulk 0.25 to 0.5% of
  body weight a week, in kg; what to expect for fitness, lean mass, detraining and habits), protein per meal (about
  0.25 g/kg, 20 to 40 g), a deload rule from Level 2 (from engine 3.15 only on signs of tiredness) and a busy-week rule, and three findings (older adults, hard
  cardio beside heavy legs, midday heat). Rules carry their evidence (research, guideline or Levlofit coaching rule)
  in one `RULES` table (Levlofit Encyclopedia 17). Energy, protein targets, BMI bands and sessions per week are
  unchanged. Powerlifting gets a Level 0 to 4 ladder. The app does not show the new fields yet; Levlofit AI quotes the
  dose and the weekly weight aim.
- **Running plan** (owner request 2026-12-26; live with release 1.2.7): every plan with a run of its own in the week carries a place on an 11-step ladder,
  from 1 minute running and 2 walking, 7 times, to 30 minutes without stopping; after that one run a week grows up to what the session length allows.
  A step moves on after 2 or 3 finished runs; very hard, painful, short or missed runs never move it on. Nothing builds under a doctor's hold or in a
  pregnancy. The session of a run day opens a guided run (warm-up walk, runs and walks by the clock, pause, skip, end early). Train shows where the plan
  is and what comes next; the weekly review names the next run. Someone new to running gets the 5 km test only once they run without stopping. From 30 minutes without
  stopping, with 2 or more runs a week, one of them has fast parts; never under a doctor's hold, in a pregnancy, after recent pain or from 65.
  The longest run grows by at most 10%, up to 90 minutes. Not in it: distance or GPS tracking (km are a rough guess), and plans with 2 training days where running is the second goal (a 20-minute add-on).
- **Strength + running, called Hybrid training from the next release** (released in 1.1.9, 2026-12-02; owner approval of the defaults in chat; automated tests, not run on a phone): onboarding
  offers it as a preset (Strength main, Running second, ordinary catalogue goals). A strength main goal at Level 0 or 1
  keeps its first endurance extra at one easy session a week (engine 3.6.0; before, Running waited until Level 2); a
  medical flag or a non-strength main goal keeps the old rule. A run block placed after a strength session gets a "lift
  first, then run" note citing Eddens 2018 and Murlasits 2018. Workout shows a card: strength sessions and runs done
  against plan, running minutes, ACSM's 2 to 3 strength days, and two labelled Levlofit tips. From engine 3.13.0 (live with release 1.3.1) the two share the
  week by the lower of the two levels: 2 + 2 on up to four days at Level 0, five days at Levels 1 and 2, up to six (3 + 3, or 4 + 2 when the
  main goal is muscle size) from Level 3; a day between runs, the first run not right after a hard leg day, and as few training days in a row as the week allows. In release 1.3.0 and before: easy runs only (the extra training day moves the energy target up one activity band, 1.375 to 1.55 for a beginner on 3 strength days, about 13%; owner accepted this on 2026-12-02); no
  interval run, no distance logging (minutes and RPE as before). Research with 44 sources, including the heat, air, fuelling and cut-off searches (an Indian athlete fuelling figure was not found), and the open gaps (heat, air,
  fuelling, no trial in Indian adults): `docs/content/HYBRID_TRAINING_RESEARCH.md`. **Not trainer-reviewed**: the review
  package `docs/content/HYBRID_TRAINING_REVIEW_PACKAGE.md` has an empty sign-off table, and no screen may say
  "approved" or "coach-reviewed" until it is filled.
- **Hybrid training section** (released in 1.1.9, owner request 2026-12-02; checked on a web preview with a synthetic plan, not on a phone): a page of its own, opened from
  More (Training) and from Workout. Top: the person's hybrid week as a Monday-to-Sunday strip (Lift, Run, Rest, a check
  once logged) with the plan's notices and the balance card, or, when the plan lacks one half, one action that opens
  Edit goals with running or strength added (or both when it has neither), or a note that the
  waiting goal starts at a named level. Below: the three stages
  from beginner to strong at both, with the person's own marked and what moves them on (Levlofit coaching rules; no study tests weekly layouts by
  level, and the page says so; live with release 1.3.1); what the research says, Levlofit tips and safety, each line tagged CITED,
  EXPERTS DIFFER, LIMITED EVIDENCE or LEVLOFIT TIP with its sources; links to six Handbook chapters; the line "Coaches, a
  doctor and a dietitian have not reviewed it yet, and it is not medical advice"; and the full citations with DOIs. All
  text lives in `app/lib/hybrid_rules.dart`; tests fail if a non-tip line has no source, a DOI is missing from the
  research notes or a linked chapter does not exist. No new table, no migration. From 1.2.0 it also covers heat (adapt over
  1 to 2 weeks, keep sweat loss under about 2% of body weight, heat stroke is an emergency, cooler hours), air (Tainio 2016
  numbers and an honest "no study sets a one-day level"), fuelling for sessions over an hour (Burke 2011) and the fact that
  the calorie target counts training days, not running minutes.

### Food
- Seven-day plate in household servings, within calorie and protein targets, for budget, region, kitchen, cooking time,
  mess meals, allergies and exclusions. Beef and pork are never suggested.
- 2026-12-27 (live with release 1.3.1, owner request "as if by a professional dietitian"):
  - Each day is the best of several plates the planner builds: protein and calories first (unchanged limits), then fibre (25 g or
    more, and not upward without end), calcium, iron, zinc, magnesium, vitamin C, folate, vitamin A and B12 against the average
    need of an Indian adult (ICMR-NIN 2020). Soya is spread over the week when other foods can carry the protein, leafy greens
    come once a day at most, and the week has more foods (idli, dosa, poha, paneer, tofu, hung curd, fish, seeds, more fruit).
  - A training day has a pre-workout meal: easy carbs, a little protein, little fat and fibre, timed to the hour they train.
    Gram amounts are Levlofit's rule; research supports eating before longer sessions, not one exact dose.
  - Any meal can be changed ("Change"): more or less of a food, a like-for-like swap, or something else they cooked, from the
    planner's foods or the whole food table. The meals still open are fitted around it, for energy and protein first and then for the fibre, vitamins and minerals the change took away: portions first, then foods. When a day
    cannot be brought back the app says so plainly and never cuts meals; the next day is a normal day. A food that breaks their
    diet or an allergy is asked about first. Changes last for that one day.
  - "Vitamins and minerals" under the day shows what the planned meals bring, "Enough" or "Short", and foods that bring more. Values
    are before cooking; salt and the shake are not counted. Not shown with a pregnancy, kidney disease or a doctor's hold.
  - Sign-up asks the food budget, the time to cook, and which protein powder, if any (whey, plant, pea, soy, yeast or egg, only those
    their diet and allergies allow; "None, food only" is an answer). The coach does not ask these again. For yeast protein the
    app says the evidence for muscle is still thin.
  - Next release: whole eggs in one meal a day, at most 2, usually about one a day over the week (up to two without dairy or soya);
    days with nuts or seeds are preferred a little. Under the vitamins and minerals, "What I cannot count for you" gives the WHO limits for salt and
    sugar, and omega-3 for people who eat no fish.
  - The coach answers "how much a day" for soya, nuts, milk, paneer, oil and eggs, and about vitamin D, omega-3 and tea with meals, and says when a limit is Levlofit's own. It knows a
    planned meal can be changed, and says which vitamins the planned day is short of.
  - The rules rest on published guidelines and studies (owner decision 2026-12-27, no dietitian review):
    `docs/content/NUTRITION_AND_COACHING_EVIDENCE.md`. No professional has checked them, and the app and the site do not claim it.
    Kidney disease, diabetes, a pregnancy, an eating disorder and warning signs still go to a doctor.
- Rice in grams, cooked and raw. Solids by weight; ml only for liquids and by-the-bowl dal or curry.
- Food diary search also finds 29 cooked foods and Indian dishes (cooked rice, dal, rajma, roti, paratha, idli, dosa,
  upma, biryani, curries, samosa) from USDA FoodData Central, each marked as USDA's recipe (applied 2026-12-02).
- Every food shown at a real serving or not at all.
- Pre- and post-workout meals named on training days; a training-day or rest-day card above the plate.
- Supplements card: protein powder (planned into meals), creatine (dose only for strength and hybrid goals, without a
  health flag), the person's own additions (listed, not checked, not counted).
- Food diary with search, packaged foods by barcode, recipes, whole-meal logging, raw-weight warnings.

### Daily use and progress
- Today (redesign 2026-12-24): the day's plan in one line, one button, and three steps a person ticks: Move (or Rest),
  Eat, Recover. Each names the next thing to do: the next planned meal, and what helps sleep or sore muscles. A rest day is a finished step. The day after a missed session offers a 25-minute start and "I am unwell"
  (asks the coach); after 14 days away it says welcome back and starts lighter. Below: the coach's question when there is
  one, the week by day, the weeks kept, Today's read. Never on Today: weight, calories, a zero or a day streak.
- Progress opens on one lift: what it was at the start and what it is now, then up to three more, then the weeks kept (a week
  is kept with one planned session missed). Last week's report, the calendar, weight and photos follow; this week's days and
  minutes, steps (Health Connect, Android: against 8,000, or 6,000 from 60), level and EXP come last. Water is on Food. After a session a recap shows minutes, sets, weight lifted, bests, the muscles
  worked and the EXP earned, with a share picture.
- The workout screen (2026-12-24, replaces focus mode) shows one move at a time: weight and reps with minus and plus, one
  "Set done", last time's sets beside today's, then the rest countdown; the plate calculator (20, 15 and 10 kg bars, 25 to
  1.25 kg plates) and the list of all moves stay one tap away. Finishing early is allowed and counts in full. "Play your
  week" on Progress (the weekly report as full-screen story cards, each shareable; the Sunday recap opens it) and a
  month's season as a story (first week of the next month, and from any trophy); onboarding says back what it heard after each answer (since release 1.2.4; before it, "your plan so far")
  as answers come in and counts up the plan's own numbers when it arrives; loading shows the shape of what is coming;
  empty lists get a small line drawing; the Today widget shows the session, the week and the level, and a small widget the weeks kept;
  Android 12+ launch shows the mark with its bubble settling.
- The coach is a tab of its own, in the middle of the bar. It opens with the questions people ask most and says what it knows.
- Workout: a Monday-to-Sunday picker; each day written out as a plan sheet: warm-up list, then each move with sets,
  reps, reps in reserve and rest. Diet: each meal as a table of items with kcal, protein, carbs and fat and a subtotal,
  and a total for the day against the targets (after the owner's own plan sheet, 2026-11-12).
- Aesthetic physique (2026-12-28, in code, not released): from Level 2 a side raise every session, then pulldown or row and incline press, instead
  of the arm moves; without kit a decline push-up and an inverted row. Before, it had the same sessions as Muscle building, below.
- Muscle building (and Aesthetic physique in release 1.3.2 and before): from Level 2 each of the two sessions carries two accessory moves (incline dumbbell
  press and biceps curl; lateral raise and seated triceps extension; close-grip push-up or triceps dip with no kit), about
  12 more minutes, left out first when the session-length setting is short. Levels 0 and 1 and every other goal are unchanged.
- A run day's strength add-on is done before the run (lift first, then run). In the week an account is created, the weekly
  targets count only the planned days from sign-up on.
- Handbook chapters end with Previous and Next chapter buttons.
- Supplements: a reference of 20 common supplements (what, when, reference intake and upper limit, cautions, sources:
  NIH, ICMR-NIN, ISSN, EFSA) in `assets/supplements.json`, shared with Levlofit AI. Diet shows when to take each one the
  person lists (tied to a meal), names supplements on their meal, and offers optional suggestions (vitamin D after a
  test, B12 for vegetarians, omega-3, creatine for strength goals) with Add and Not for me. A Supplement guide opens
  from the Handbook and Diet. Vitamin D goes with breakfast; omega-3 and other with-fat items go with lunch or dinner,
  never a snack. Training days get Before training and After training sections.
- Levlofit AI answers in full depth for how and why questions, uses the supplement reference with the person's own
  list, and its live research adds MedlinePlus (US National Library of Medicine) to Europe PMC and Wikipedia.
- Plan sheets name each move's target muscles and up to three other moves for the same muscles (any one does the job).
- Levlofit AI receives the week as the Train tab shows it and, for food chats, the day of meals last opened in Food,
  and answers plan questions with tables (exercise, targets, sets and reps, rest; meal, foods, kcal and macros).
- Settings: during a workout (keep screen on, rest length by move or 60 s to 3 min, sound and orange flash when rest
  ends, animations full, small or hidden). All kept on the phone.
- Progress: sessions this month, hours trained, weight change over 30 days, a 12-month activity map by minutes, and a
  weight chart over 1 month, 3 months, a year or all, with an optional goal-weight line kept on the phone.
- Active minutes are the minutes a session took (opened to finished), not the planned length.
- Weeks kept: a week with at most one planned session missed counts as kept; one short week in any 4 is let off when a kept
  week follows. Never a weight or calorie streak.
- First win: a new plan with no session yet offers a short starter (a 25-minute setting, one set lighter).
- Moments: a new best (heaviest, or most reps at a weight) shows while logging; passing a level check opens a level-up
  screen; Profile lists the level earned per goal. Week and level can be shared as a picture (sessions, streak, lifts,
  check-ins, level); food and weight never appear on it. Every share picture comes as Square (feed), Story (9:16, for
  Instagram, WhatsApp status and Reels) or Your photo (the same facts over a photo from the gallery, darkened at the
  bottom; the photo never leaves the phone), and every share carries the link to levlofit.pages.dev.
- Progress photos: at 4, 8 and 12 weeks between first and latest, a one-time reveal of the pair.
- Android home screen widget: today's session and sessions this week.
- Weekly report: sessions against plan, logged food against targets from 3 logged days, lift trend, weight change only
  with enough weigh-ins, one observation, one next step. A week before the account existed is not reported, and
  adherence counts only full weeks since joining (a dash until one has passed).
- Weight trend, measurements, optional private progress photos, optional body check.
- Reminders, one master switch. The coach writes first (`COACH_MOMENTS.md`, next app release): messages from the person's
  own plan and logs (morning plan, workout, after a missed session, lunch, dinner, water, weekly check-in, progress),
  two a day by default and one to four by choice, each kind with its own switch and time, quiet hours, and a tap that
  opens its screen. What is done cancels its message; three missed sessions in silence end them. Nothing about body
  weight, health, injury or pregnancy is ever shown, and there is no training message under a medical hold, in pregnancy
  or after pain. On top, only if chosen: water at fixed hours, and the person's own reminders. The weigh-in day is asked
  in that morning's message. They replace the fixed workout, water, recap, meal and streak nudges.
- Welcome-back card after 14 days away. No guilt wording anywhere.

### Game layer (live in 1.1.5)
- EXP, worked out on the server from what is logged (`game_sync`), never sent by the phone. Per day, once each: session
  or a planned rest day (check-in "Rest", up to 7 minus the plan's training days a week) 50; food within 10% of the
  calorie target 40 (under it earns nothing); water target 15; step goal 15 (ticked from Health Connect); check-in 10;
  each other habit 5; a finished Handbook chapter 10 (2 a day, once each); a personal best 10 (3 a day). Once ever: a
  level check passed 100 per goal and level, each of 18 badges 50, the weekly challenge 100. Only today and yesterday
  can change; a deleted log takes its EXP back.
- Levels: level n needs 200 + 50 x (n - 1) EXP. Ranks by level: Iron 1, Bronze 5, Silver 10, Gold 20, Platinum 35,
  Diamond 50, Elite 75, Legend 100.
- Days in a row with any EXP still count on the server (every 7th day earns a freeze, 2 at most, that covers one missed day;
  each full week adds 10% to the day's EXP, up to 50%), but the app shows no day streak and nothing to lose (2026-12-24).
  What it shows is weeks kept.
- Daily quests (the EXP list), one weekly challenge in a fixed six-week rotation, a monthly season with its own ranks
  (Bronze 500 to Diamond 6,000 EXP) and past months kept as trophies; the level never resets.
- Friends board, opt-in: a chosen name (not the profile name) and an 8-character code; friends see name, level, rank,
  month EXP and streak only. 20 add tries a day, 50 friends. Leaving clears every friendship.
- Level and rank on Progress; a zero is never shown; game screen with quests, challenge, season, badges and the board;
  the level-up screen and a share picture on a new level or rank; a banner for a new badge.

### Levlofit AI
- Coach answers end whole, use plain words and give food table totals that add up (live since 2026-12-23).
- Coach food answers keep dry soya chunks within the plan's daily limit (the only daily food limit a plan holds) and take
  protein figures for common foods from the app's food data; a food, amount or raw/cooked state that is unclear stays as
  written (live since 2026-12-23, coach-chat v76).
- Coach food numbers are written by the app, not the AI (owner decision 2026-12-23; live as coach-chat v77):
  the AI picks the foods and writes the words; code sets portions, kcal, protein, carbs, fat, totals, the soya limit and
  the gap to the plan's targets from the app's food data, and names the true source (USDA or IFCT). A food without a
  checked figure gets none, and the answer says so. Portions are fitted to the plan only for a day the coach plans. Protein foods already in that
  day go up until it reaches the protein target; when the day's energy is used up, grains, nuts and oats come down (never
  below half a serving) to make room. Limits: one meal's most per food (oats 80 g, curd 150 g, 4 rotis), twice that
  over a day, the soya limit and the plan's kcal plus 3%. Still short: the answer says by how many grams. Text under a table
  never says what a meal, menu or day gives, even when the number is their target (owner request 2026-12-23, live in
  coach-chat v81); one
  meal, choices and what the person says they eat are worked out as written. Planned meals are printed with the app's own figures. A memory
  suggestion is dropped when it holds a field name, plan advice or a nutrition figure the person never wrote.
- Live in coach-chat v82 (owner request 2026-12-23): the AI's words hold no protein or calorie figure at all, above,
  below or without a table. Kept: the plan's own targets, limits, grams per kg, and a figure that is in the text of the source the sentence cites. The
  app adds one summary line from the table, answers without a table get the foods' figures from the app's food data, and what
  is logged is quoted from the diary. Energy burnt and other guesses go too. A dish keeps its name ("100 g paneer bhurji"), so only
  egg bhurji is read as egg. When larger portions cannot reach the target, code adds one protein food the day does not
  have yet, allowed by diet, allergies, exclusions, dislikes and kitchen, never beef or pork; one from the diary or planned meals goes first when
  it brings at least half as much as the best one. The answer says what was added and how much is still missing, and no sentence then claims the
  target is reached. With a saved kidney condition protein is neither raised nor added: that is the doctor's call.
- Live in coach-chat v84 and generate-plan v61 (owner request 2026-12-23): a planned day that stays 5 g or more short of protein is coached, never only told
  "X g short". Code lists up to three changes with amounts from the app's food data (a protein snack such as sprouts, roasted chana, curd or milk; some
  grain or nuts swapped for dal, rajma, chana or paneer), each on top of the one before, inside the plan's calories, normal servings, the soya limit, diet,
  allergies, dislikes and kitchen. It says what the day then reaches, what is still missing, where the plan's useful protein range starts, one food
  more for someone fine with going over their calories, and which meal is light. Protein powder is one optional line, only when
  they have not said no in chat, in confirmed facts, in exclusions or in the "Food only" check-in answer, and never with a saved condition, pregnancy or a medical hold; after a no,
  or with a condition and no question about powder, the AI's own powder tips are removed too. With a saved kidney condition there is no gap advice. "I can't reach my protein" without a table gets a list of protein foods per serving.
  Roasted chana is counted as dry chana and sprouts by the dry moong they come from, because the data has no rows for them.
- Live in coach-chat v84 and generate-plan v61 (owner request 2026-12-23, "behave like a real dietitian"; questions "in the beginning as well as in the middle"):
  - Food talk, four skippable questions: open to a protein powder, which protein foods they could eat more of, which they will
    not eat, and how the protein target feels. Asked first on day one (it does not use up the day's one check-in) and again about
    every 4 weeks for someone who logs, showing what they said last time. Only foods their diet and allergies allow are listed.
    With a saved condition, a medical hold or pregnancy, powder and the target are not asked; with a kidney condition only the
    foods they will not eat are.
  - Every 4 weeks it is a follow-up, not the same form (2026-12-26, live with release 1.2.7): how the food went, what makes it hard most often, how the target
    feels, and one topic that changes. The reply names the obstacle they gave and offers one thing to do about it.
  - Foods they will not eat leave the app's planned meals by name (no milk is not no dairy) and are never added by the coach; foods they
    can eat more of come first in its advice.
  - "Too much for now" starts the target at the low end of the useful range (1.6 g per kg), never below it; the next food talk asks
    whether they are ready for the full amount.
  - A plan built by the older rule, whose target the meals cannot reach, shows one line and Update my plan on Food instead of "This day misses your targets"; the same answers build the new plan (live with release 1.3.2).
  - The target never asks for more than their own food brings inside their calories (live with release 1.3.2, engine 3.14): it goes by diet, foods left
    out, budget and kitchen, and is never under 0.85 g per kg. The plan says why, that more is fine, and that an easier pace leaves more room.
    2.2 g per kg is only for experienced lifters losing fat, no longer for beginners at the fastest pace.
  - The monthly food talk opens with at most two vitamins or minerals the planned week is short of, each with foods they eat (next
    release). Left out with kidney disease, in a pregnancy and on a doctor's hold.
  - Everyday food questions (best protein foods, a meal, calories, fibre, hunger at night, losing faster, what instead of paneer, a shake)
    get an answer without the AI for every diet the app offers (live with release 1.3.2).
  - In chat the coach asks once whether they are open to a protein powder, before it offers any, and keeps the answer. "I don't want
    whey" is kept too; a question or a passing "not today" is not. "Hard to reach my protein" never adds a powder without a yes.
  - When a plan is built and food alone will hardly reach its protein target, its review says so with a first step (seen at the end of plan setup; from Today
    only when the review row shows for another reason). The coach repeats it when they are short of protein and replaces an AI claim that food covers the
    whole target with it. Plans built before this have no such note until they are rebuilt. On a cut,
    food over the calories is for hard training days only, with an easier pace as the other way.
- Live in coach-chat v83 (owner request 2026-12-23): a sentence that gives a total for a meal or day is never taken for a target,
  even when its figure equals a share of the target ("Total protein 34 g" with a 172 g target). A heading whose text was all removed goes too.
- A sore muscle gets another muscle group, or at most two light moves, never work to failure; chest pain still gets the
  fixed 112 reply (live since 2026-12-23, coach-chat v76).
- Full audit fixes (2026-12-23, live in coach-chat v78; app parts live since release 1.2.3): the 112 reply catches plain English, Hinglish and Hindi wording and comes before
  every limit, missing plan or AI fault, in the level check too. Thoughts of self-harm and making oneself vomit get their own
  reply with 112 and Tele-MANAS 14416 (number checked on telemanas.mohfw.gov.in). The wording is not clinician-reviewed.
- Emergency and mental health numbers follow the country (owner decision 2026-12-23, live in coach-chat v78): India 112 and 14416, the US 911
  and 988, also Canada, the UK, Ireland, Australia, New Zealand and Singapore, and the UAE's ambulance number, each read on an
  official site; any other country gets "your local emergency number". The app reads the country from the mobile network, without a
  location permission. Until it reports one (older app, web, no SIM) people see India's numbers "or your local emergency number".
- Health problems that are not emergencies, and follow-up questions about them, get only "please see a doctor", with no advice (owner decision 2026-12-23, live in coach-chat v78).
  Ordinary soreness is still answered, and training and food are still planned around a condition saved in the app, with a
  check-with-your-doctor line, and training around a saved injury while it does not hurt. A saved injury that hurts or is sore now is coached like any sore joint (see 2026-12-29 above);
  the released app still gives only the doctor line there (owner decision 2026-12-23, live in coach-chat v88). The pain check-in gives the same steps (in code, not released): what to leave out, what to try, half the sets, when to have it seen; pain in most sessions or in daily life is still seen by a doctor or physiotherapist before that area is trained again. A plain cold with a training question gets the "only the nose" answer; with a cough, fever, weakness or a chest sign it stays with the doctor line. Back pain with bladder trouble, numbness between the legs or weak legs goes to a hospital at once, and one swollen, sore leg to a doctor the same day. Raised blood pressure with a question about walking gets the usual steps beside the doctor line.
  "With my knee injury, what should I do today?" is answered by code: today's own session without the moves the app sets aside for
  that joint, and the app's care note on the moves that load it.
- The text around a food table holds no total of its own and never suggests soya over the daily limit; two foods named together
  with their amounts, where there is no table, get the sum of both. Someone with a saved condition gets food and training for it but no tips on the condition itself, only the
  check-with-your-doctor line (2026-12-23, live in coach-chat v79).
- Under a table with figures, a sentence that adds foods up is dropped, right or wrong: the table has the numbers. Hidden characters
  in a reply are removed, so they never hide a food or an allergen (2026-12-23, live in coach-chat v80).
- The food check reads a refusal only when it is about the food itself, knows more Indian names for allergens, and treats steak,
  hot dogs and buffalo meat like beef. A held plan (health flag, or BMI under 17 or 40 and over) is never offered more training;
  collagen or whey is not offered to a person whose diet rules it out (2026-12-23, live in coach-chat v78).
- 2026-12-24 (live since 2026-12-24 as function list version 98): asked what to eat, the coach shows the planned meal as a list, each amount once, before its other ideas.
- 2026-12-24 (next app release): Swap on a meal fits the portions of the new meal to the day (451 of 504 tested swaps end on target, 313 before) and offers those first, then the others, then the
  day's own meal. A session opened today and not finished shows as "Continue" on Today, also after the phone closed the app.
- Coach chat with history, memory the person confirms, swaps and plan changes they must accept. Plan changes cover any
  Protocol setting, the protein powder kind and adding or removing a supplement; each is checked and shown on a card first. Answers explain the stored
  plan and Handbook; it does not set calories or macros, or diagnose.
- 2026-12-23 (live in coach-chat v84): guidance the day after a daily check-in, written by code, so the answers never go to the AI provider.
  - Very sore, sleep and energy both 2 of 5 or lower, or either at 1, or low three check-ins in a row (chat only): a lighter session is offered (one set fewer on each move, 3 or
    more reps left); it changes only after they confirm. Not with recent pain, pain or illness said in the chat,
    a medical hold or pregnancy, which have their own rules, and not next to a card for a move, a swap or a plan change.
  - A missed session is not doubled up; after a food day that slipped they go back to the planned meals, never eat less.
  - One bad day never changes calorie or protein targets; those move on trends (stall, food under target, food talk).
  - In chat once per check-in; on Today under "Your day" from the next app release.
- 2026-12-23 (live in coach-chat v84): a plan whose protein target comes from older rules is flagged once per chat about food, with how to rebuild it;
  that target alone no longer raises "Your food is under target". The coach cannot say the app measures heart rate or calories burnt.
- 2026-12-24 (live in coach-chat v90): when the free AI limit is used up, the coach still gives a day of food, today's workout, a swap, a move or a food figure from the app's own data.
- 2026-12-24 (live in coach-chat v90): days people write to a coach about.
  - A religious fast: with a saved health condition the doctor comes before any menu; a vrat gets a day without grains or pulses.
  - A wedding or party gets how to choose there, not a home-cooked menu. Festivals, travel, exams, boredom, a missed week and a
    finished session each have a short rule (`COACH_MOMENTS.md`).
  - A full day of food always has three main meals that add up; one far below the target is replaced from the food data.
- 2026-12-24 (live in coach-chat v95): common questions are answered without the AI, because its free limit is shared by
  everyone. Only when the whole message is one known question: protein or calories in named foods, a sum over what they
  ate, their own session or week, why their targets are what they are, creatine, water, food before and after training,
  hello and thanks. One word more and the AI answers as before. It also answers when the question comes a second time,
  when they ask for another answer, when their settings exclude the food, and when a saved injury, condition, medical hold
  or pregnancy should shape the answer. With a health matter they get the plain figure of a food without the AI, and
  the answers the coach's own rules already wrote whole for everyone (moving a session, coming back after a break). Saved answers are written by hand from checked
  sources; nobody gets another person's AI answer. Of the 135 bank questions 56 need no AI, before it was 28.
- 2026-12-25 (live as coach-chat list version 101): leg cramps at night, a walk after a meal and a lift that is stuck are checked answers with a source; training before breakfast with diabetes gets the doctor and the blood sugar check first; the travel answer names only food the person eats; no cut-off example and no loose heading at the end of an answer.
- 2026-12-25 (live as version 106): checked answers for HYROX, for running next to lifting (with a saved injury the doctor or physio comes first), and for a gap in creatine; when they stopped it for a health reason or on a doctor's word, the coach sends them to the doctor.
- 2026-12-25 (live as version 105): checked answers for training on a bad air day (limits on the US and the Indian scale, the stricter one when the scale is not named), food before and during long runs, a stiff back in the morning (not with a saved back injury or health condition), smoking and how to stop; kind fixed words for the fear of gaining weight, and a doctor when it makes them skip meals; "I missed 2 weeks, how do I restart" gets the lighter comeback sessions.
- 2026-12-25 (live as version 104): after a message about binges, days without food or hating one's own body, the coach plans no weight loss and no extra training for the rest of that talk, gives a normal meal without numbers, never asks them to log, weigh or rate themselves, and helps someone who is afraid of the doctor or has no food or money for it (a doctor's clearance ends this); fewer than about 900 kcal a day and no appetite for days or weeks go to a doctor; checked answers for eating a lot at night, feeling fat today and low sugar at night; a sugar reading above 270 mg/dL stops training, with ketones, the doctor and the emergency signs named, and with such a sign in the message the emergency number comes first; a sentence cut off after "leads" is removed, and a list starts at 1.
- 2026-12-25 (live): the food search also finds firm tofu, hung curd, peanut butter, white and whole wheat bread, and egg white, with the same figures the coach uses.
- 2026-12-25 (live as version 103): binges that keep coming back, guilt after eating, hating one's own body and days without food get kind fixed words, a doctor and a helpline, and never tracking, a target or a rep; the time of a medicine around training goes to the doctor or pharmacist; checked answers for avoiding low sugar in training (diabetes), training in the heat, a low mood, sugar in tea, something sweet after dinner and locked knees on the leg press; a list of mistakes keeps its heading.
- 2026-12-25 (live as version 102): a blood sugar reading under 70 mg/dL (or 4 mmol/L) gets first aid at once, not only "see a doctor"; breathlessness on stairs or while walking is answered also when it is told, not asked; the person's own quick weight loss gets its own answer, and loss without trying goes to a doctor; "how much weight should I add every week" gets the rep rule; before a very early session the coach suggests a snack, not a meal hours before; a period that stopped since a diet gets the checked answer. Safety round the same day: a blood pressure reading of 180/120 or more gets fixed steps; insulin without the meal, and confusion with diabetes, get the low sugar steps; steroids and similar drugs get a clear no and a way to a doctor; chest pain, a racing heart, dark urine, numbness and blood are also caught in Hindi typed in English letters; "I want to disappear" gets the crisis reply; numb toes or fingers, a pop in a joint, a hit on the head and a wound that does not heal go to a doctor; no cutting water to weigh less and no water fast.
- 2026-12-25 (live as version 102): training after a short night is a checked answer; a high-protein snack starts with the foods richest in protein; a planned meal that already has 100 g of paneer gets another protein food, not more paneer.
- 2026-12-25 (live as version 100): on a rest day the coach says there is nothing to warm up for; a warm-up before a run is the session's own; one meal is measured against the protein the plan says to aim for first; no question about an exercise not done yet; deadlift form and the warm-up of one lift are checked answers with a source.
- 2026-12-24 (live since 2026-12-25 as function list version 99): today's warm-up comes from the app's own session; an answer that loses its table is written again; the same meal twice is added up; several days of weddings include the training; checked answers for running shoes, late training, getting up from the floor, lifting belts, instant noodles and a belly that stays.
- 2026-12-24 (live since 2026-12-24 as function list version 98): answers people can check.
  - **First aid in fixed words, before the AI:** signs of a severe allergic reaction get the emergency number and lying down;
    someone who ate a food they are allergic to is told what to watch for; shaking in training with diabetes gets the steps for
    low blood sugar; nobody is told to skip a medicine. Source: NHS.
  - **A food their settings leave out is never offered.** Asked about it, the coach says so; an AI draft that keeps naming it is
    not shown at all, where a warning used to stand under it. A dish that often hides such a food (pad thai or trail mix with a
    peanut allergy) is named as such, with whom to ask.
  - **With diabetes, high blood pressure or a heart condition,** what people ask about it gets a checked answer and the doctor's part: fruit and
    other carbs, checking sugar around training, coffee, safe exercise, a fasting blood test. Sources: American Diabetes Association,
    MedlinePlus, American Heart Association, NHS.
  - **Everyday questions get a checked answer without the AI,** each with its source: training, food, supplements, sleep, sugar
    and salt limits, common myths, also in Hinglish. Where it is the coach's own practice, it says so.
  - **What the AI says about the body must be backed** by the Handbook or a checked answer, and its times, amounts and distances
    by what it was given. The rest is cut. When the answer itself goes, the AI gets one more try with that said; after it the coach quotes the Handbook or says it has no checked source.
  - **A move they turn down** gets others for the same muscles, and "give me a push day" gets a session, both by code: only moves
    their equipment and injuries allow. After a fever: the Handbook's rule, unless they are still unwell or have a saved condition.
  - **Safety lines added by code:** hold on to something in balance work, a doctor before hard intervals with a health
    condition, traces of peanut beside tree nuts. For someone with diabetes a fruit's figures use the variety with the most carbs.
  - **Meals, a day of food, recipes, a lighter session, the month's review, "what did I lift last week?" and "what did I eat
    yesterday?"** come from the app's own data, not from the AI. Two foods asked about side by side are compared from the food data.
  - **Gym words** ("What is a drop set?") are explained from the Handbook's glossary.
  - **A saved injury is named** when a question is about a lift or sport that loads it ("How do I fix my squat form?" with a knee
    injury): only a range without pain, and a doctor if it hurts.
  - **Losing balance in daily life goes to a doctor.** Nuts with a peanut allergy are weighed with care. The coach is not told the
    age, so it never states one. No drink with raw egg. No app function or template that does not exist.
  - **With diabetes** juice, sweet drinks and skipped meals get a checked answer that leaves the decision to the doctor, and so
    does a comparison of two foods with any saved health condition. **Dizzy during training** means stop first. **Weak bones**
    go to a doctor.
  - **A closed gym** gets the app's session without equipment. **"How much chicken should I eat?"** gets one portion, not a day's
    protein from one food. "How do I sleep better?" has a checked answer.
  - The filters on the AI's text keep safety lines ("If you still notice pain after two weeks, see a doctor") and a direct
    answer written in bold.
  - The line from the last check-in stands only under a question about training or eating now.
- 2026-12-24 (live in coach-chat v95): faults of the v94 live test. "Is this lunch enough protein?", in any common wording, gets the
  sum, the gap to a quarter of the day's target and four foods that close it; a side without a checked figure (sabzi) is
  named as not counted. No "ideal window" for a snack before the gym. Every option written in words gets its figures; a food
  their settings exclude gets none beside the others; no hour after training to hit.
- 2026-12-24 (live in coach-chat v95): asked to move today's session without a day, the coach offers the next free day
  with its card at once.
- 2026-12-24 (live in coach-chat v94): the other faults of the v92 live test.
  - One meal is never said to cover the day's protein or energy; what a day has is worked out from the food data. The coach names no way to save a meal in Diet, because there is none.
  - Nobody is asked how today's session went before a session is logged or they say they trained.
  - A list of choices counts every food in each choice. A choice without any food is left out.
  - "My weight went up 1 kg this week, why?" gets the Handbook's causes and what to do, from code, without amounts of water or salt that no source here has; a saved health condition adds when to tell the doctor.
- 2026-12-24 (live in coach-chat v93): four small faults of the v92 live test: a false "I have removed it from the calculation", cooking words and "Option 2" read as foods, digestion claims without a source.
- 2026-12-24 (live in coach-chat v92): the faults of the v91 live test.
  - Sent to a doctor for an illness, someone may ask what to eat once they are well: the coach answers and says to follow the doctor until then. What to eat now, to get better or until then, training, medicines and named conditions still get only the doctor line, also right after such an answer.
  - After the doctor line, "how much protein is in that?" about a meal or food already named gets its figure from the food table, with the line about the doctor. How much of it to eat, whether it is good for them and named conditions stay with the doctor.
  - A food they ask about and their settings exclude is left out with a sentence that says so; the bread under the peanut butter stays, or the coach says how to get its figure. Nobody is told "you cannot eat paneer" about a food they never named.
  - No study without a source, no claim about named hormones unless they asked, no protein sum of the AI's own in other words ("10 g of high-quality protein"), no internal marks.
  - A smoothie's milk and fruit count in the day; a food counted in the table is not called unknown under another word (toast); a list has no food twice.
  - Soya chunks and poha are never soaked overnight. A next session is named only on a day that has one.
- 2026-12-24 (live in coach-chat v91): the faults of the v90 live test.
  - The coach says a session is logged only when it is; when it is not, it says so and names **Log as done**.
  - Training on a fast day has one fixed answer: lighter, 3 or more reps left; with a condition or pregnancy, the doctor first.
  - Kettle meals: soya soaks 10 minutes, every counted food is in the steps, canned pulses are drained and warmed in just-boiled water, never heated closed.
  - A reply that states the wrong weekday for today, tomorrow or yesterday is corrected in the usual wordings; a weekday that means another day stays.
  - A recipe's kcal and protein count all its weighed foods, dal by its dry weight; a food given only by the cup, or without a checked row, is named as not counted.
  - Tofu, hung curd, peanut butter and bread have figures (USDA); hung curd is counted as plain Greek yogurt and says so. Silken or fried tofu, thick curd and multigrain bread still get none.
  - No health benefit of a food (digestion, inflammation, sleep, immunity, metabolism) without a source, unless they asked about it.
- 2026-12-24 (live in coach-chat v89; app parts live since release 1.2.3): hostel kitchens and the faults of the v88 live test.
  - Food for a hostel or PG room keeps to what the person can cook with: the "What you can cook with" setting, or what they say in the chat
    ("only a kettle", "I have an induction"). Tables, swaps, added foods and tips need no stove or oven unless they have one; meals from the
    mess stay as they are. A short "How to make it" line gives the kettle or no-cook steps. With mess meals and an untouched stove
    setting the coach assumes no stove and says so.
  - After a doctor reply for a sore joint or muscle, food and other training questions are answered with the doctor line; after chest
    pain, fever or another illness the coach keeps refusing (after chest pain or fainting until they say a doctor has cleared them). The crisis reply is unchanged.
  - Calories burnt by exercise come only from a checked Handbook passage; without one the coach gives no number.
  - Also: a progress answer names the right day and what was logged, tips keep to the soya and paneer limits and to the table above
    them, cooking words are no foods, one food stands once in a meal, no water rate, no starting weight from a one-rep maximum, and an
    answer whose food and figure stood in different clauses no longer ends in an error.
- 2026-12-23 (live in coach-chat v88): what a bank of 61 test conversations (101 questions) showed, fixed together.
  - Written by code, no longer by the AI: a missed session, coming back after weeks away, training with a sore muscle, a workout
    without equipment, an exchange for one of today's moves, sets a week for a muscle, a change to days a week or session length, a
    calorie number they ask for (the plan works it out; the nearest pace is offered), and where food, weight and workouts are logged.
  - A menu: foods they avoid or just turned down leave it, whole foods go while it is more than 10% over their calories, meals suggested
    for the rest of the day are added to what they ate, "a breakfast with 30 g protein" gets near 30 g, a new meal gives the new day
    total, and choices are never added up as if all were eaten.
  - Under a new day total the AI no longer says it cannot give one, and tips under a session keep their heading, first point and
    numbers. Protein goals per meal ("Breakfast: ~43 g, e.g. a dosa") keep their ideas and become no food table.
  - Also by code: a sum of foods they name, "how much of that equals 100 g paneer", what is left today, a meal without one food, why
    their protein target is what it is, a lift that is stuck, and a whole day of food when the AI gives none. A menu the AI draws
    beside one of these questions is left out.
  - A day of food keeps breakfast, lunch and dinner: a meal whose only food they avoid gets another one. A food stays named where the
    AI's number beside it goes. Session counts, percentages, weekdays and the weekly weight pace are the log's and the plan's.
  - A sore chest that is tight, heavy or comes with a numb arm gets the emergency reply, never "yes, train".
  - Paneer: at most 100 g in a meal, in tables and in the text, the same as the plan's own limit (owner decision). What someone says
    they ate keeps its amount.
  - "Is rice ok for me?" with a saved condition gets the doctor line. The
    coach claims nothing the app does not do, and does not promise to write first.
- 2026-12-23 (live in coach-chat v87): a day of food is counted whole. The AI's explanation under it ("Lunch: rotis (8 g) + paneer (19 g)") is
  no second table, a list of meals is read whole or not at all, and foods named without amounts get the usual servings when a day was asked
  for. The added-food answer names the target and asks nothing back. Invented workouts are known by their exercises, whatever the table is
  headed, and the tips on them go too. No drinking rate by the minute.
- 2026-12-23 (live in coach-chat v86): asked for their own session or week, the coach shows the one the app sent, written by code; the AI's
  own exercise tables, percentages of a one-rep max and invented split days are removed; someone unwell or in pain gets no session at all. Without the app's week it says to open Workout.
  Asked outright for a lighter session today, the card is offered whenever the app sent today's session and it is not already lighter or
  moved. A session they already made lighter, moved or swapped with the coach is shown that way. "If I add 20 g almonds, what is my
  total?" gets the day from the last food table plus that food. A workout made to order ("a 10-minute hotel workout") stays the AI's.
  Grams in brackets that are the food's protein ("20 almonds (3.7 g)") are no longer read as its portion.
- 2026-12-23 (live in coach-chat v85): in an answer from the AI, a gram or calorie number that is not a food's amount, a stated target or
  guidance (per kg, fibre, creatine) counts as worked out by the AI and is removed. This is a filter on words: it removes most such
  sentences, not provably every one. Names the app uses
  inside its prompt (such as "Coach Brief"), exercise ids and lines meant for the server are put in plain words or removed.
- 2026-12-22 (pull request): a coach brief from the person's own logs in every reply (sessions against plan, last
  session, food days logged, last test, recent check-in answers; weight trend only for progress questions; never health,
  pain or pregnancy answers), with the rule that only logged things happened. Live web search for current questions
  (news, products, events, new studies) through Tavily's free plan, 5 a day per person and 30 across the app, cited as
  [W1]; the Handbook stays the source for training and food advice, and without the key the coach says it cannot check
  the latest news.
- Works without AI: every core feature runs when the provider is down.

### Learning and account
- Handbook: an 89-chapter book, live in the app since 2026-12-23 (77 chapters since 2026-11-12). Not clinician-reviewed;
  1,453 of 2,843 claims still unreviewed (the coach cites only reviewed passages). Chapter 67 is **Hybrid training:
  strength and cardio together** (live since 2026-12-02: migration applied, coach-chat v57 deployed; owner request 2026-12-02): what lifting
  plus running costs (Schumann 2022 against Wilson 2012 and Lundberg 2022, marked mixed), who pays most (Petré 2021),
  lift-first order and spacing (Eddens 2018, Murlasits 2018, Robineau 2016; weak for hours), an example week, how hard
  to run (contested), strength for runners (Berryman 2018, Blagrove 2018), Indian heat and air tips, and what nobody
  has tested. Levlofit's own tips say so in the text. All 48 claims are reviewed (by AI, not a
  qualified reviewer): 14 against quoted passages from the cited abstracts, and 34 marked as Levlofit's own guidance or
  framing, which claim no evidence. The air-quality tip stays flagged for clinical review. Chapters teach with figures (stat
  tiles, numbered steps, do and avoid, bar charts, a plate, yes and no flows, ranges, scales). The facts of
  thefitness.wiki's pages are covered in Levlofit's own words with primary sources (its text is not licensed for reuse):
  start here, muscle map, heart rate and calories, first weeks in a gym, choosing a programme, the healthy plate
  (Harvard's Healthy Eating Plate idea with ICMR-NIN 2024 amounts), weight-change answers and training answers; Choosing a programme gives
  the common beginner and intermediate programme layouts in numbers (sets, reps, percentages, progression and reset
  rules, in kg); the supplements chapter adds timing, safe upper limits and what to keep apart.
- Diet's day totals include a healthy plate check: the day's food by weight against about half vegetables and fruit,
  a quarter grains and a quarter protein foods (milk, oil and shakes sit beside the plate). Exercise library; glossary; BMI and
  body-fat tools.
- Google or email sign-in, Terms and Privacy at sign-up, delete account, send feedback (saved and emailed), in-app update, and an Android
  notification when a new version is out (checked about every 12 hours, once per version), with Levlofit's own update
  sound. In the person's quiet hours it comes without a sound. Two sounds, one tune (owner request 2026-12-25): three
  soft notes that swell in like a breath for coach messages, reminders and the rest timer, and the same notes with one step higher
  for a new version. Coach messages carry Start and Only 25 min on training days, name the coach's question when one is waiting, and come
  at the training time asked at sign-up.

### Website
- One job: the visitor wants the app, installs it and uses it (owner decision 2026-12-27; the short page of 2026-12-26 was too
  empty). The page is rich and lets people try things. Only the Handbook stays off it: it is in the app, and old Handbook addresses lead home.
- In order: the film; a day in three steps; the live check with the app's own rules and the visitor's first week; a week with the
  coach; four answers; what the coach agrees, and a bad-day plan to make; the gym, running and Indian food; weeks kept; today's move;
  five things it will not do; questions; the download. Messages, answers, the first week, the moves and the bad-day plan
  are written by tests from the app's own code, so the page cannot say something the app does not.
- The download is never behind a form or a quiz. A Download button stays in the bar on top; from a computer a code opens the page on the phone.
- Privacy, terms, delete-account, APK download and the web app at `/app/` stay.
- No invented reviews, counts or urgency. Reasons: `docs/design/COACH_JOURNEY_2027.md` section 8.
- App pictures and the opening film are our own recordings of the current release. When a screen in them changes, record
  it again with that release, and publish the website with the release it shows.
- No price and no promised result.

## 5. Rules that do not bend

- Deterministic numbers: no LLM sets a calorie, macro, dose or nutrition value.
- Never invent evidence, reviews, counts or professional approval. The app says "not medical advice, not clinician-reviewed".
- Banned: purple gradients, fake metrics, stock or AI photos, emoji icons, em dashes, shame wording, beef or pork suggestions.
- Do not say "free" and name no price on the website or in the app (owner decision 2026-12-26: subscriptions come after the Play Store release).
- When someone tells the coach how they feel, it answers that first, then gives one small step and asks one question. It never answers a feeling with "log it", and never names an exercise to someone whose injury it does not know. Pain, illness and crisis keep their own fixed answers, which come first.
- Privacy: data minimised, own-row access, deletion on request. Check-ins and own supplements never go to the AI provider.
- Game rewards never pay for training beyond the plan or for eating less, and the friends board is off unless joined.

## 6. Out of scope for now

Social feeds, public leaderboards, wearables beyond Health Connect steps, generated workout videos, marketplace,
subscriptions. iOS native (no Mac); Ironman or triathlon content (no sourced swim or bike material).

## 7. Known limits

- **Not on a real phone yet:** the 1.0.11 habit features (widget, sharing, notification taps), the 1.0.10 look and most 1.0.9 features. See `IMPLEMENTATION_PLAN.md`.
- Diary has raw and dry values only; cooked rice and dal need a verified import.
- Protein uses actual body weight; adjusted weight for higher BMI needs a dietitian (`docs/legal/OUTSTANDING_REVIEWS.md`).
- High-energy plans keep to normal helpings and add peanuts, a cereal bowl or a katori of rice; a larger plate comes only when nothing else reaches the day's energy.
- Offline, the last plan and the Food tab's meals open, with that day's swaps. Workout sets tick at once, wait on the phone
  and are saved under their own day when there is a connection; finishing the session, food and check-ins need one.
- A session started and never finished counts on the next day from its logged sets.
  On a slow network the saved copy opens after about 2 seconds a step, and fresh data takes its place when it comes
  (2026-12-24, live since release 1.2.3).
- A meal already in the diary has no Swap: the diary would keep the old food.
- Age is from birth year only: someone turning 18 this year starts on 1 January.

## 8. Before any revenue

IFCT 2017 written permission or replacement, and a paid ExerciseDB plan or replacement media
(`docs/legal/LICENSING_REQUIREMENTS.md`).
