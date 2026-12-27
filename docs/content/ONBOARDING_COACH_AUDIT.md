# Sign-up and first week against a real coach: research, audit, changes

Date: 2026-12-25. Owner request: "make each step from starting to the end, make and behave like a real coach", after the goal
screen showed only Lose fat and Strength + running. State: in code and tested on a throwaway backend. The database update is live; functions and app are not.

## 1. How a first consultation runs

"Read" means the page itself was read; "extract" means only the search result text was seen.

| What good practice does | Source |
|---|---|
| Talk first, then health screening, then lifestyle (the longest part), then measurements, then goals again and the next four weeks | NFPT [intake](https://nfpt.com/fitness-assessments-how-to-do-client-intake-sessions/) and [onboarding](https://nfpt.com/structuring-a-successful-fitness-client-onboarding-process/), read |
| Is the weight goal medical or personal, what was tried before, what limits them | NFPT, read |
| Screening before testing; tests chosen for the goal | [NSCA](https://www.nsca.com/education/articles/ptq/back-to-basics-3-steps-of-the-initial-consultation/) and [ACE](https://www.acefitness.org/resources/pros/expert-articles/7436/how-to-simplify-assessments-for-new-personal-training-clients/), extract |
| Weight gain for thin adults: about 300 to 500 extra kcal a day, gradually; smaller meals more often, snacks, milk drinks, nuts, protein; strength training; a doctor when weight was lost without trying | [NHS](https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/), read |
| Muscle gain in lifters: start at about 360 to 480 kcal extra; protein 1.6 to 2.2 g/kg | [Slater 2019](https://www.frontiersin.org/articles/10.3389/fnut.2019.00131/full), partly read |
| A bigger surplus mainly added fat in trained lifters (17 people, 8 weeks) | [Helms 2023](https://link.springer.com/article/10.1186/s40798-023-00651-y), extract |
| Dietitians screen BMI under 18.5 and weight lost without trying in the last 3 to 6 months | MUST (BAPEN), read; [BAPEN/NICE page](https://www.bapen.org.uk/nutrition-support/assessment-and-planning/nutritional-assessment), extract |

Body goals a coach tells apart: lose fat, gain muscle, gain weight, both at once (recomposition), get stronger or perform,
get healthier, stay the same.

Apps: [MacroFactor](https://macrofactor.com/goal-features/) (read) asks lose, maintain or gain, then a target and a rate.
[Fitbod](https://fitbod.me/blog/fitbods-fitness-goals/), [MyFitnessPal](https://www.wareable.com/health-and-wellbeing/beginners-guide-to-myfitnesspal),
[HealthifyMe](https://healthifyme.com/lp/weight-loss/2) and [Noom](https://www.revenuecat.com/blog/growth/web-to-app-onboarding-funnel)
(extracts) also open with the body goal. None was found that asks a sport first.

## 2. Audit

| Step | Gap found | Now |
|---|---|---|
| Order | Name, goal, experience, body, weight, schedule, health, equipment, food, kitchen. The sources screen health before measurements | Right as it is: nothing is built or trained before the health answers are in, and a yes stops the plan. Goal first is also how the apps open |
| Name | First, and used from then on | Was right |
| Goal | Two goals showing, Gain weight missing, Muscle building below the fold, and the question asked about a sport | **Fixed.** "What is your main goal?" with eight goals on one screen; sports below, under "Or a sport" |
| Goal | Editing goals later could not change what the weight should do | **Fixed.** Same eight goals; the answer is saved with them |
| Experience | Asked for each goal in plain words. It named the training "General fitness" or "Muscle building" to someone who had just picked Lose fat | **Fixed.** Says "Strength training" |
| Weight aim | Asked again after the goal had answered it | **Fixed.** Asked only when the goal does not say it |
| Calories | A thin person who wanted to gain got 150 to 210 kcal extra, the same rule as a lifter | **Fixed.** Gain weight adds 300, 400 or 500 by pace, aim 0.25 to 0.5 kg a week. Gain muscle keeps its small surplus |
| Calories | A thin person with a soft build who chose to gain was held at maintenance (recomposition) | **Fixed** |
| Advice | An underweight person who chose another goal was told nothing; an overweight one who chose to bulk neither | **Fixed.** Underweight: the plan says it would pick Gain weight, with a one-tap change. Overweight: Gain weight becomes the small surplus, a bulk gets a note |
| Health | Weight lost without trying was never asked | **Fixed.** At sign-up, asked when someone is thin or picks Gain weight; a yes means a doctor first, food at maintenance, light training. Someone who changes to Gain weight later (Edit goals, Protocol, the coach) reads the same question on the plan |
| Schedule | Days, minutes, time of day and the day outside training on one page | Was right; the first week's check-in asks if it fits |
| Body | Height in cm only | **Fixed.** Feet and inches too |
| Review | Numbers without the coach's sentence, and "Your first step" named a level check that sign-up no longer has | **Fixed.** What they burn, what they eat, the difference, and what to do this week; the first step is the quick test in the first workout |
| Day 1 | Food talk (powder, foods to eat more of, foods they will not eat) and the quick test in the first workout | Was right |
| Day 2 to 3 | About you (build, sleep, what made them stop before); then waist and one start photo | Was right |
| First week | After three workouts: does it fit. Food setup (budget, cooking time) after the first food log or day 5 | Was right |
| Small appetite | Eating more often, and food that is small but rich, came only as an answer when asked | **Fixed in part.** The plan now says to eat every planned meal and split one when full. Meals are not yet chosen for a small appetite |
| First weeks | Coach, check-ins and Progress knew only "cut" and "bulk" | **Fixed.** All know Gain weight; weight going down on a gaining plan leads to "see a doctor" |
| Training | Split by goal | Was right: full-body strength days for beginners, extra muscle work from Level 2, one easy run beside strength |
| Food | Hostel mess, no kitchen, budget, allergies, no beef or pork | Was right. Meal plans reach 2,000 to 3,000 kcal in every kitchen and diet tried; above about 3,300 a vegan with no kitchen or kettle can fall short |
| Equipment | Hostel room with nothing | Was right: a no-equipment tier |
| Safety | Screening before training | Was right: PAR-Q+ questions, pregnancy, injuries, BMI under 16 |

## 3. Left on purpose

- **Target weight, "why now" and what was tried before** are not asked at sign-up: the owner wants day one short, and none
  of them changes the first plan. What made them stop before is asked in the first week.
- **Meals made for a small appetite** (more calories in less food) for hostel users: a bigger change to the meal planner, not
  started.
- **Weight in pounds**: not added; kilograms are normal in India.
- **Live AI wording** for Gain weight was not tested. The test used a stand-in model, which shows what the coach is told, not
  how it phrases it. Check it after the deploy.
- **No dietitian or coach has reviewed this.** The figures come from the sources above; the weekly range in kg is worked out
  from the calories (400 kcal a day is about 0.36 kg a week) and is not from the NHS page.

## 4. Before users get it (each needs the owner's yes)

1. Migration `20261225300000_gain_weight_goal`: applied 2026-12-25.
2. The website: its privacy page names the new questions, so it comes before anyone is asked them. Live 2026-12-26.
3. Migration `20261225400000_checkin_reviews`: applied 2026-12-26.
4. Live 2026-12-26: functions `generate-plan` (engine 3.12.0) and `coach-chat`. Phones still on 1.2.3 get the reviews from here on; that app shows the reply too.
5. App release: open. The older app keeps working with 1 to 4 in place.

People who already have a plan keep it until they change a goal or rebuild it.

## 5. The whole relationship: how a real coach runs it (research 2026-12-25)

Sections 1 to 4 end where the plan exists. This part covers what comes after. "Read" means the page was read; "extract"
means only a search extract or abstract was seen.

| What a coach does | Source |
|---|---|
| Works in a loop: assess, advise, measure, adjust, teach. Contact at regular, expected times; one task at a time for about two weeks, only one the client is 9 to 10 out of 10 sure of; looks first for what goes well; a monthly look back and forward | Precision Nutrition (read): [coaching secrets](https://www.precisionnutrition.com/pn-coaching-secrets-revealed), [measure](https://www.precisionnutrition.com/?p=71804), [adjust](https://www.precisionnutrition.com/?p=72080) |
| Weekly check-in on a fixed day: how the week went, sessions done, average weight, hunger, what got in the way. Reply: acknowledge, read the data, one adjustment, one ask. Lasting hunger on a cut changes the numbers before adherence breaks | [Coachway](https://coachway.io/articles/client-check-in-questions-for-coaches/) (read) |
| Photos and waist every 2 to 4 weeks. Review every 4 weeks with exactly one change. Reply "one win, one fix, next week". A missed check-in gets no guilt, then a shorter form. Soreness with low energy points to a lighter week | HubFit (read; a vendor's rules of thumb): [guide](https://hubfit.com/blog/the-ultimate-guide-to-online-coaching-check-ins), [questions](https://hubfit.com/blog/10-questions-for-weekly-checkins-nutrition-coach) |
| Lighter weeks: about 7 days, fewer sets, planned or when tired. No agreement on how often | [Coach consensus, Bell 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/) (partly read) |
| Weight loss of 0.5 to 1% a week, gain of 0.25 to 0.5% | Helms 2014 (PMC4033492), Iraki 2019 (PMC6680710) (extracts) |
| A break at maintenance in a long cut: less appetite, no clear gain in fat lost | [ICECAP](https://pubmed.ncbi.nlm.nih.gov/33587549/), PMC10170537; MATADOR (PMC5803575) did find a gain (extracts) |
| At least 14 contacts in 6 months, weighing weekly or more, then monthly contact for a year or longer | AHA/ACC/TOS 2013 guideline, PMC5819889 (extract) |
| Checks progress at set times and looks for the reason when a goal is not met | [Nutrition Care Process](https://www.eatrightpro.org/practice/nutrition-care-process/ncp-overview/nutrition-monitoring-and-evaluation) (extract) |

## 6. Levlofit stage by stage, before this change

| Stage | A coach | Levlofit had | Gap |
|---|---|---|---|
| Sign-up | Goal, history, health, week, food, place | All asked, one topic a screen | A grey Continue does not say what is missing; hostel meals sit last (usability audit) |
| The plan | Explains it and checks the client can do it | Plan in words, first step, what was changed | None that matters |
| Day 1 | A small first task | Level test, food talk | None that matters |
| Week 1 | One question a day, start weight, waist, photo | Yes | The daily check-in is hidden three taps deep |
| Weeks 2 to 4 | Weekly check-in with a reply, every week, also when all goes well | Cards only when something goes wrong | **No weekly check-in. Hunger and stress never asked. A person on track hears nothing** (seen with a five-week test person) |
| Any week | Slows down weight that moves too fast | Only the "too slow" side | **Too fast loss or gain never noticed** |
| Weeks 6 to 8 | Gives a lighter week | One line: "Consider a lighter week" | **Never offered as a choice, never applied** |
| Month 1, 2, 3 | Look back: trend, waist, photo, lifts; one decision; is the plan still doable? | Food talk only; waist and photo asked once | **No monthly review** |
| Month 3+ | Break in a long cut, next phase when the goal is reached, is the goal still right? | Nothing | **No phase change, no goal review** |
| Any | Watches form | Cues and pictures for each move | No video review (needs paid AI or a person); a self-check is taught instead |

## 7. What was built for it

Two check-in kinds, `weekly_review` and `monthly_review` (rules in `_shared/reviews.ts`, written by code, no AI):

1. **Weekly**, from Sunday to Wednesday, about the same Monday-to-Sunday week as the report in Progress, only when something was
   logged in it. It says what the logs show, asks at most four one-tap questions, and replies with one win, one fix and one thing for next week.
2. **Monthly**, every fourth week in place of the weekly one: waist and photo again, and whether the plan is doable.
3. **At most one offer**, the first that fits, in this order: weight moving too fast, a lighter week, hunger two weeks running on a
   cut, back to the goal after a break, goal range reached, a break after 12 weeks of cutting, a new plan weight. Nothing changes without a yes.
4. **Never** a food or weight question or offer with a medical hold, a food-related condition or pregnancy.
5. "Not now" once: next week's is shorter. Three in a row: only the monthly one comes.
6. What someone taps as "got in the way" always gets a line, also when another fix comes first; pain stands alone and names a doctor.

Tested on a throwaway backend with nine made-up people, up to 18 weeks each: on target, losing too fast, stalled, gaining too slowly, a hostel
beginner missing sessions, two hungry weeks, a long cut, a medical hold, and one who logs nothing. All accounts were deleted.

### Still missing

- **Form review**: nobody watches a video. Cues and pictures only; it needs a person or paid AI.
- **Live AI wording** was not tested; the reviews are written by code and do not depend on it.
- **No dietitian or coach has read the rules**, and no real person has used them yet.
- **Measurements** are weight and waist; chest, arms and hips are not asked (left out again in section 8: little evidence that they help).
- **No person behind the coach** to call when someone goes quiet; two nudges, then silence.

## 8. Does it know the person? (research and build 2026-12-26, live since release 1.2.5)

The question was whether the app asks what a coach asks. It asked for the body, the week and the food. It did not ask why, what had worked, or what
they could still do on a bad day, and it did not come back to what was agreed. "Read" and "extract" as in section 5.

| What a coach does | Source | Built |
|---|---|---|
| Asks why now, what was tried and what worked, what gets in the way, and refers to an answer when planning | Precision Nutrition: [first questionnaire](https://assets.precisionnutrition.com/2020/05/PN-Initial-Assessment-Triage-Q-2020.pdf), [intake](https://www.precisionnutrition.com/client-intake-form-for-health-coaches) (read) | First talk on day 1, also once for people who joined earlier; the answers come back later |
| Checks the last commitment first, lets the client choose the focus, plans for obstacles, asks for feedback on the coaching | [NBHWC content outline](https://www.nbme.org/sites/default/files/2022-05/NBHWC_Content_Outline.pdf) (read) | Weekly: "Last week we agreed on something. How did it go?" and "What shall we work on?". Monthly: "does my coaching help you?" |
| Agrees a plan for the bad day | [Planning, 2022 meta-analysis](https://www.mdpi.com/1660-4601/19/12/7337) (read): the effect is small when done online only | One line in their words, shown after a missed session. No promise that it works |
| Does not repeat itself, and is open about being an AI | [Exerbot](https://escholarship.org/content/qt1785705w/qt1785705w.pdf), [empathy chatbot](https://arxiv.org/pdf/2606.26641), [AI peers](https://arxiv.org/pdf/2602.01918) (read) | The evening reply uses their own week; the page is still headed "Levlofit AI" |
| Writes to a quiet client warmly, one detail, one easy question, no count of days | [Coachway](https://coachway.io/articles/client-re-engagement-message/) (read) | "Good to see you", with their own reason |
| Small appetite while gaining: small meals often, richer food, drinks after meals | [Hillingdon Hospitals NHS](https://thh.nhs.uk/eating-well-with-a-small-appetite) and two NHS leaflets (read; written for ill patients) | One idea at a time that fits their diet, allergies and dislikes |

Found on the way: the server counted the first days in London time, so someone who signed up between midnight and 5:30 in India got each question a day early. Fixed. The repeated health check cut its longer answers off ("Heart condition or high blood pressure diag…"); they are now rows
that wrap. Several replies only said "Saved."; each now says what was heard or what changed ("Done: from now on 3 sessions a week").

Left out on purpose: a 0 to 10 confidence score ("Can you do this week?" already asks it), chest, arm and hip measurements and a form checklist (little
evidence), an extra meal in the meal plan (a larger job), and a target weight (the plan page already says what to expect per week).

Tested on a throwaway backend, accounts deleted: a first week day by day, someone who joined a month ago, a medical hold, gaining without appetite, a quiet spell; the talk in the new app
and in the released 1.2.4. Not tested: a real person. No dietitian or coach has read it.

## 9. Day by day, from the first morning to the third month (2026-12-26, live with release 1.2.6)

The question was whether it works like a real coach every day. The rules were played for 11 made-up people over 90 days each, and the app's own lines for
4 people over 30 days, and every line was read. What a real coach would not have said or done, and what it does now:

| Found | Now |
|---|---|
| "I have not heard from you" a few days after an answered question | An answer counts as hearing from them |
| "How was your first week?" in week five | Only in the first 14 days, and not after a weekly review |
| Two weeks in a row with one session of three, and the plan stayed as big | The review offers one day fewer; after three full weeks it offers the day back |
| The weekly count or a shorter session changed without being named | Every change is said in the reply |
| The same advice week after week, also when it "did not work" | Advice of the last two reviews is not repeated |
| "No new best" was answered with the same line, without naming the move | First a lighter week is offered, then a different idea each time, with the move's name |
| Weight stuck at the last food step: "two more steady weeks", for ever | Log 5 full days, then a doctor's check |
| "Your next 7 days are lighter" after a break, but nothing was set | They are set |
| A re-test only said "Saved" | It is compared with the last one, same version of the move only |
| Pain last week was not mentioned in the review | It comes first, and no training focus is set |
| The hint said "add weight", the screen showed the old weight | The screen starts from the coach's number |
| 4 reps or 16 reps got no reaction | An answer at once, and the next set starts from another weight |
| After a workout: totals only | One sentence that fits what they said, the week so far and the next session |
| "Go lighter today" after a bad night, but the session stayed full | The session is set lighter; "Full session" is one tap |
| Train ignored a lighter week that Today followed | Both open the same session |
| A weigh-in was answered with nothing, and asked for "once", "2 or 3" and "3" times a week | Answered with the trend; 2 or 3 mornings everywhere |
| A message said "same weight" on the day the weight goes up | It says the numbers are ready |
| The weekly report told someone who joined on Thursday "1 of 3 sessions", and to cut training days | The week they joined counts only the sessions still ahead, as on Today |
| The weekly report gave its own next step beside the one from the weekly review | Once the review is answered, the report and the week's story give no second one: one plan at a time |
| 4 reps at a heavier weight: "New best. That was too heavy." | Only the correction, and the next session opens at the corrected weight |
| "Some soreness" once stopped heavier weights, weigh-ins and the coach's own words for a week | Only pain that stopped a session, or soreness in 2 of the last 3, does that |
| The evening questions asked "Training?" right after a logged session | It is already filled in |
| "Your first weigh-ins mostly show water and food" two weeks in a row | Said once |
| "Full session" disappeared once the session had been opened, and Today still said it was set lighter after choosing it | The choice stays, and Today says what was chosen |
| "Two full weeks in a row for you" after two weeks with one session | "Two busy weeks in a row" |
| "Some soreness" was answered with "A little pain, noted" | The coach repeats what was said |
| "A lighter session, done as planned" with most sets left out | "A lighter session. It counts in full." |

Permanent checks: `checkins.test.ts` plays 90 days for eight people; `coach_words_test.dart` and `today_test.dart` hold the app's side.

Still not a coach: nobody sees the form, no real person has used it for a week, no coach or dietitian has read the rules, and the live AI's wording was not
tested. Running got advice but no week-to-week plan, and the monthly food check asked the same questions each time: both are answered in section 10.

## 10. A running plan that builds, and a food talk that follows up (2026-12-26, live with release 1.2.7)

**The running plan.** Eleven steps, from "run 1 minute, walk 2 minutes, 7 times" to 30 minutes without stopping, then one longer run a week up to what the
person's session length allows. A step moves on after 2 or 3 finished runs. A run that was very hard, stopped by pain, cut short or missed never moves it on; a
long break or repeated hard runs step it back. A rebuilt plan keeps the runner's place. No plan on a doctor's hold or in a pregnancy. The plan is in time, not
distance; the kilometres shown are marked as a rough guess. The steps are coaching judgement, not a proven programme.

**The guided run.** Warm-up walk, runs and walks by the clock with a sound and a buzz, pause, skip, end early without blame.

**The food talk every 4 weeks.** How it went, what makes it hard most often, how the protein target feels, and one topic that changes. The answer names the
obstacle they gave.

Found on the way, and corrected:

| Before | Now |
|---|---|
| Someone who had never run was given a timed 5 km on day one | Asked for once the plan has them running without stopping, and the coach says so. With no test left that can place a runner, none is promised |
| A 20-second plank could move a non-runner up a running level | A plank says nothing about running |
| An extra strength session landed on a weekday the person said they cannot train, and the day was marked "missed" | It stays on their days; an extra session is never "missed" |
| A run day opened with lifting advice, arm circles and wall push-ups | Running advice and a runner's warm-up |
| After a run: "0 sets, 0 reps, 0 moves", "keep the same weights" | Words for a run, no empty numbers |
| "3 sessions in a real week still count" every Sunday | Four ways to say it, in turn |
| A run ended early counted as a full one after leaving the session and coming back | It stays a short run until the session is finished |
| Logging a past day answered behind the open sheet, and so did "Could not save" | The sheet says it itself |
| The rest countdown, the set sheet and the session header ran off a small phone with large text | They fit |

Checked: 12 weeks of a new runner, an experienced runner, a runner with no other goal, a doctor's hold and a runner for whom every run is too hard, on a throwaway backend; the screens on the emulator, not on a real phone.

Still not a coach: nobody sees the form, no real person has used it for a week, no coach or dietitian has read the rules, and the live AI's wording is not tested.
A plan with 2 days a week and running as the second goal has only a 20-minute add-on, no building plan. Since 2026-12-26 the running page says so and offers a third day.

## 11. Every suggestion a day needs (2026-12-26, live with release 1.2.8)

The question was whether the coach gives every suggestion a person needs, not only for training. The words on Today were read for each hour and kind of day,
and 12 broad questions were asked with `gpt-oss-20b` on the owner's computer.

| Found | Now |
|---|---|
| Eat said "Your planned meals, with protein in each" every day | It names the next planned meal: "Lunch next: rotis, dal and salad." |
| Found on the emulator: the meals were worked out only after a first change of page, so until then the coach in chat and the meal messages had none to name (also in release 1.2.7) | They are worked out as soon as the plan has loaded |
| Recover said "Sleep 7 hours or stretch" every day | In the evening: bed in time, and why. Poor sleep and sore muscles are answered in the reply to the check-in, once |
| A poor night, low energy or some soreness on its own was answered with "Thanks, I have that." | One thing to do about it |
| The step card showed numbers and a goal only | The next small step, about 1,000 steps more; never the whole goal at once |
| "Tell me everything I should do today" got a food table and no session | The day in order: train, eat, drink, sleep, tell me how it went, then "What could get in the way?" |
| "Any suggestions for me?" told someone to end each move with a 1 to 2 rep max | The weakest point in their own logs first, then today's step |
| "Weekend is coming and I always overeat" got talk of offsetting food | One meal to look forward to, normal meals around it, no payback, a doctor if eating feels out of control |
| A check-in with today's session still ahead spoke of the next one | It speaks of today: a short one counts, and easier after a really bad night |
| "What am I doing wrong?" and "the one thing to focus on" got general words | The same: from their logs, or in the first week the day itself |

The answers in chat are written by code from the session, meals, targets and logs the app already sends; the AI is not asked. A condition, a pregnancy or a doctor's
hold gets "only what your doctor has agreed to", kidney disease no meals and no protein figure. Sleep advice follows the sourced answer in `common-answers.ts`.

Limits: on the first day a meal is named some seconds after Today opens, once the week's meals are worked out; the chat cannot tell the time, so it lists all meals of the day; "tomorrow" on a Sunday
goes to the AI, because the app sends only this week. Nobody sees the form, no real person has used it for a week, and no coach or dietitian has read it.

## 12. Rules from research, and a coach that knows the meal was changed (2026-12-27, built, not live)

The owner asked for research on every diet and coaching rule, a report, and an app that follows it. The report is `NUTRITION_AND_COACHING_EVIDENCE.md`.

| Found | Now |
|---|---|
| "I cooked rajma instead of dal" and "Can I change my lunch?" went to the AI, which did not know the Change button | The coach says how to change that meal, and that the open meals move with it |
| "What is missing from my diet?" got general words | It names what the planned day is short of, with foods they eat, from the same figures as the Food page |
| "Is 50 g of soya a true maximum?" had no answer | It says no: it is Levlofit's own limit, and what the studies found |
| The planner could give 3 whole eggs a day while the coach called about one a day well studied | At most 2 on a day, usually about one a day over the week |
| The coach said the app has no calcium figures | It points to them |

Still not a coach: nobody sees the form, no real person has used it for a week, and the live wording of the first AI model is not tested.
