# Levlofit: Technical Requirements Document

Last updated: 2026-12-27, for release 1.3.0. 2026-12-27 (next release): the meal planner compares several plates a day, and changed meals stay on the phone (Phone-only data). 2026-12-27 (live with release 1.3.0): the website has its live check and sample week back, with their generated files and tests, and two new ones (section Website). 2026-12-27 (live with release 1.3.0): `app/lib/kept_logs.dart` keeps and sends everything else a day logs, next to `kept_sets.dart`; pages keep their last data while they reload; `tools/build_play.sh` builds the Google Play bundle without the updater. 2026-12-27 (live with release 1.2.9): `app/lib/kept_sets.dart` keeps and sends workout sets; the website lost its Handbook, live check, sample week and their generated files and tests (section Website). 2026-12-26 (live with release 1.2.8): `_shared/day-plan.ts` and `app/lib/coach_day.dart`. 2026-12-26 (live, coach-chat only, no new app version): `moments.ts` answers feelings and hard moments without the AI. 2026-12-26 (live, website only, no new app version): `npm run engine` also copies `run-plan.ts` into the website, and `site-answers.test.ts` checks the questions the home page quotes. 2026-12-26 (live with release 1.2.7): `_shared/run-plan.ts` with its app mirror `app/lib/run_plan.dart`, held together by `run-plan.cases.json`, which both test suites read. No migration, secret, job or package. The coach reads 371 days of workout logs instead of a shorter window. 2026-12-26 (live with release 1.2.6): coach rules only (`_shared/checkins.ts`, `reviews.ts`, `checkin-io.ts`, `app/lib/progression.dart`); no new table, migration, secret, job or package. `checkins.test.ts` plays 90 days for eight made-up people on every CI run. 2026-12-26 (live since release 1.2.5): coach talks (`_shared/talk.ts`) are rules in code; no new table, migration, secret, job or package. `dayOf` in `_shared/checkins.ts` counts days on India time. 2026-12-26 (live since release 1.2.4): the app rebuilt around the coach is app code only; no new table, function, job, secret or package. 2026-12-26 (live that day in coach-chat, function list version 109, and generate-plan, 66): weekly and monthly coach reviews (`_shared/reviews.ts`, code only, no AI, no new job or secret), with migration `20261225400000_checkin_reviews`. 2026-12-25 (live since release 1.2.4): eight main goals at sign-up with Gain weight, see `docs/content/ONBOARDING_COACH_AUDIT.md`. 2026-12-25 (live since release 1.2.3): new notification sounds, and a silent update alert in quiet hours. 2026-12-22: plan engine 3.7.0 and the Handbook review fixes are live since 2026-12-22. 2026-12-22 (live that day; the app parts live since release 1.2.3): coach-like intake, log-driven check-ins, coach brief and live web search. 2026-12-23: coach-chat token budget fix, live as v74; cut-off, plain-name and table-total fixes, live as v75; reply checks for soya, food figures and sore muscles, live as v76; food numbers built in code, live as v77. 2026-12-23 (full audit; server part live as coach-chat v78, app part live since release 1.2.3): emergency reply first, numbers by country, health-problem check, reply checks, keep-alive job. 2026-12-23 (live as coach-chat v79): food text beside tables, no tips on a saved condition. 2026-12-23 (live as coach-chat v80): no sentence under a food table adds foods up, hidden characters removed. 2026-12-23 (live as coach-chat v81): portions raised to the protein target, no meal or day totals in the text. 2026-12-23 (live as coach-chat v82): every protein and calorie figure in a coach answer written by code, dish names kept whole, one protein food added to a day that stays short. 2026-12-23 (live as coach-chat v83): a total never passes as a target, headings with nothing left under them removed. 2026-12-23 (live in coach-chat v84 and generate-plan v61): a day short of protein is coached with food changes, powder only for someone who has not said no. The same pull request: the coach has a dietitian's food talk at the start and about every 4 weeks, remembers a yes or no to protein powder, and plan engine 3.10 says when food will hardly reach the protein target; the check-in cards live since release 1.2.3. 2026-12-23 (live in coach-chat v84 and generate-plan v61): AI model chain, advice the day after a check-in, old protein targets flagged, no false claims about the app. 2026-12-24 (branch `levlo/coach-moments`, live since release 1.2.3): the coach writes first, see `COACH_MOMENTS.md`. 2026-12-25 (live as version 106): HYROX, running next to lifting, a gap in creatine. Keep current: see "Keeping these documents current" in `CLAUDE.md`. 2026-12-23 (live in coach-chat v85): made-up totals and internal names no longer reach an answer. 2026-12-23 (live in coach-chat v86): sessions and day totals written by code. 2026-12-23 (live in coach-chat v88): faults from a test bank of coach conversations. 2026-12-24 (live in coach-chat v89; app parts live since release 1.2.3): hostel kitchens, food questions after a sore joint, the faults of the v88 live test. 2026-12-24 (coach part live in coach-chat v91, app part live since release 1.2.3): notification icon of its own, whole message text, coach reply checks after v90. 2026-12-24 (live as coach-chat v92): the faults of the v91 live test. 2026-12-24 (live as coach-chat v93): four small faults of the v92 live test. 2026-12-24 (live in coach-chat v94): the other four faults of the v92 live test. 2026-12-24 (live in coach-chat v95): common questions answered without the AI, two optional backup AI providers (none switched on). 2026-12-24 (live as coach-chat list version 98): fixed first aid, checked everyday answers, no claim or figure without a source. 2026-12-25 (live as coach-chat list version 99): the app's own warm-up and the other faults of the v98 live test. 2026-12-25 (live as version 100): warm-up on a rest day and before a run, more checked answers. 2026-12-25 (live as version 101): cramps at night, a walk after a meal, a stuck lift, travel food, training unfed with diabetes. 2026-12-25 (live as version 102): a safety round of the coach, and the Handbook correction. 2026-12-25 (live as version 103): kind fixed words for a hard time with food or the body, medicine times, heat, low sugar. 2026-12-25 (live as version 104): what the coach says after such a message, and high sugar readings. 2026-12-25 (live as version 105): bad air, food for long runs, a stiff back, smoking, fear of gaining weight. 2026-12-25: plan engine 3.11.0 (live as generate-plan v64). 2026-12-24 (branch `levlo/coach-moments`, live since release 1.2.3): the coach writes first, see `COACH_MOMENTS.md`. Keep current: see "Keeping these documents current" in `CLAUDE.md`. 2026-12-24 (pull request): website home page and the two tests that keep its coach texts true. 2026-12-24 (branch `levlo/app-redesign`, live since release 1.2.3): the app redesign, see `docs/design/APP_REDESIGN_2027.md`. 2026-12-25 (branch `levlo/app-redesign`, live since release 1.2.3): the website security rule (CSP in `website/public/_headers`) is enforced, no longer report-only.

## 1. Architecture

```
Flutter app (Android APK, web at /app/)  ──> Supabase (Postgres + RLS, Auth, Storage)
        │                                          │
        └── Edge Functions (Deno) ─────────────────┘
              generate-plan   rule engine, saves the plan
              coach-chat      context + Groq (LLM provider)
              body-check      one photo, nothing stored; Groq qwen/qwen3.8-27b (BODY_CHECK_MODEL overrides)
              send-feedback   saves, emails through Brevo
              delete-account  removes files, then the account
Next.js static site on Cloudflare Pages: marketing, Handbook, APK, /version.json
```

## 2. Stack

| Layer | Choice | Where |
|---|---|---|
| App | Flutter, package `levlo`, id `com.levlofit.app` | `app/` |
| Backend | Supabase project `ndeozgxowggkljluaccz` (ap-south-1, free plan) | `supabase/` |
| Plan engine | TypeScript, deterministic, version 3.12.0, live 2026-12-26 (3.12: body goal `gain`, 300 to 500 kcal by pace, and the `unplanned_loss` hold; 3.11, live 2026-12-25: kidney disease gets 0.8 g/kg of protein, KDIGO 2024, and a see-your-doctor finding; 3.10.0 live 2026-12-23 in generate-plan v61: optional inputs `dislikes` and `proteinStep: 'low'` from the food check-ins, `nutrition.proteinFullG` while the lower step is in use, review findings `protein_step` and `protein_from_food`; the food reach per diet is a Levlofit estimate from days built with the app's food data, rule `r_protein_food_reach`; generate-plan reads `coach_checkins`, so deploy it before coach-chat); version 3.9.0 live since 2026-12-22 as generate-plan v60 with coach-chat v72 (both deployed from a0a1dd8; coach-chat v73 from db231f8, then v74 from 34e04ba and v75 from 4021496 and v76 from 2157850, all 2026-12-23) (3.9, 2026-12-22: protein 1.6 g per kg by default, 2.2 for an experienced lifter (strength goal at Level 2 or above) cutting or recomposing or anyone on a hard cut, per Morton 2018 (Br J Sports Med 52:376-384; was ISSN 1.4 to 2.0 with every cut and recomposition at 2.0); new field `nutrition.proteinRangeG`; the BMI 30 reference weight is unchanged. 3.8.1, 2026-12-22: barbell 5-rep level tests only with a gym or a listed barbell and a goal already at Level 2; the pull-up test only with a bar. 3.8, 2026-12-22: protein for BMI 30 or more is counted on the weight at BMI 30 for the height, not full body weight, per Weijs 2025 (Curr Opin Clin Nutr Metab Care 28:27-32), with the ISSN g per kg unchanged; new field `nutrition.proteinWeightKg`, null below BMI 30; info finding `protein_reference_weight` below BMI 40. 3.7: plan generator data from Levlofit Encyclopedia 17 in one `RULES` table plus dose, level-test and timeline tables inside `plan-engine.ts`, so the website's copy of the file still works; new plan fields `goals[].dose`, `levelTests`, `timeline`, `deload`, `busyWeek`, `nutrition.proteinPerMeal`; no change to energy, protein or sessions. 3.6: a strength main goal at Level 0 or 1 keeps its first endurance extra at one easy session; `hybridRunIndex`; the added day raises the activity factor 1.375 to 1.55 for a 3-day strength beginner, about 13% more energy: owner accepted 2026-12-02, pinned by a test) | `supabase/functions/_shared/plan-engine.ts` |
| Diet planner | Dart, deterministic, runs on the phone | `app/lib/diet_plan.dart` |
| LLM | Groq `openai/gpt-oss-120b`, then `openai/gpt-oss-20b`, then `qwen/qwen3.8-27b` with the same key when a model's free limit is spent or it fails (`chainFromEnv`; `LLM_MODEL` takes a comma-separated list), then up to two optional backup providers (`LLM_FALLBACK_*`, then `LLM_FALLBACK2_*`; none is switched on; the Cloudflare key was tested on 2026-12-24 with 20 invented questions). OpenRouter is refused for any model not ending in `:free`, and its requests ask for providers that neither train on nor keep them. A provider without key or approval is skipped. The log line `llm_ok` names the model that answered; food numbers, food and safety checks and Handbook retrieval run in code for all of them. The chat summary uses the first model only, body check Groq only. Each request is fitted to `LLM_TOKEN_BUDGET` (Groq default 7,600 tokens, under the free plan's 8K a minute): coach-chat sends the rules for swaps, lighter days, moves, plan changes and meal logging only with those options, and the full supplement reference only with supplement questions (2026-12-23), and first trims its context (chapter title list, research, extra Handbook passages, week sheet, meal sheet) when instructions and context alone leave under 1,200 reply tokens, then oldest chat turns are dropped, reply cap lowered, less reasoning when tight; eval case `big-context`; a 413 is retried once with every cut and only the newest message (eval `too-large-retry`). Live in v90 (2026-12-24): an answer the code writes in full (festival, fast, journey, exams, crash diet, app help) asks no model, and when every model is out the app still writes what it can from its own data (a day of food, today's session, swap, move, food figures: 78 of the 134 bank answers in all), then quotes the Handbook, then says it is busy (also when a model times out or returns nothing; the answer's `busy` field is true); test `_eval/bank-off.test.ts`. Waits for a deploy (2026-12-24): `_shared/no-ai.ts` (`simpleQuestion`, `savedAnswer`) answers a whole known question with no model; the handler first writes the answer from an empty draft, keeps it only when it is complete, and logs `no_ai` | `_shared/llm.ts` |
| Coach answer checks | `common-answers.ts` (everyday questions with source, matched on the whole message), `handbook.ts` `glossaryAnswer` (gym words), `food-facts.ts` `compareAnswer` (two foods), `coach-context.ts` `foodLogAnswer` (their food diary), `no-ai.ts` (figures, meals, sessions, the coach itself), `moments.ts` (feelings and hard moments: giving up, no motivation, gym fear, guilt after food, a stuck scale, a first success), `day-plan.ts` (the whole day in order, and what to improve first), `red-flags.ts` and `health.ts` (fixed first aid and doctor lines) answer before any AI call. `claims.ts` checks the AI's own text: a claim about the body needs a checked Handbook sentence or checked answer behind it, a time, amount, daily limit or distance must stand in the prompt, a table that is no meal and no session goes when one of its figures is not given. If the answering sentence is lost, the AI is asked once more (a second request against the free limit), then the closest checked answer, else the Handbook, else the coach says it has no checked source. The retry also runs when most points of a list went. The Handbook passage must name what was asked about. Log events: `claims_cut`, `claims_retry`, `claims_fallback`. |
| Coach reply checks | In code after the model, no second call (2026-12-23, live in v85: `wordsOnly` treats every gram or calorie number as the AI's own sum unless it is a food's amount, a stated target or guidance; `stripLabels` puts each prompt heading in plain words, tested against the headings in the source; `bareCommands` reads server lines in bold; a cited amount stays only when the source it names gives the same amount or range; live in coach-chat v86: `_shared/session-table.ts` writes their own session or week from the app's week sheet, of which up to 10,000 characters are read and at most 4,000 go to the model, whole days only; short of room the model gets today's and the next session before it gets none): `_shared/food-facts.ts` (soya chunks within `maxSoyaChunksDryG`, protein figures from 22 `foods` rows read per request, a short FOOD FIGURES block with food questions) and `_shared/red-flags.ts` (`easeSore`, `fixTotals`). If the `foods` read fails, no figure is sent or corrected; the soya limit still holds. Live since 2026-12-23 as coach-chat v76. Live since 2026-12-23 as coach-chat v77: `buildFood` replaces `checkFoods` and builds every food table, meal list and food figure from 59 `foods` rows (macros and `source`), fits portions to `energyKcal` and `proteinG` (only a table with breakfast, lunch and dinner once each that is not the person's own eating), removes figures it cannot confirm (`ownNumbers`: targets and diary by nutrient, other numbers only beside the same food) and adds the source line; `plannedTable` prints the app's meal sheet; `personalNote` filters memory suggestions; `FOOD_NUMBER_RULES` is sent with food questions. If the `foods` read fails, food figures are removed. Audit 2026-12-23, live in coach-chat v78: `urgentReply` runs before every other check in the handler (`urgentTurn`; unsaved, it goes out as the 503 error text the app displays) and in `assess`; `restrictedMentions` checks each named food for a refusal of its own; `_shared/health.ts` holds the numbers per country (`HELP`; body field `country`, from `TelephonyManager` network then SIM country, not stored, not sent to the AI provider) and `healthTopic`, which answers a health problem with a fixed "see a doctor" reply and no model call; `withoutMedicalTips` drops sentences on blood sugar, blood pressure and such for someone with a saved condition, and `buildFood` drops sums beside a table and extra soya servings (2026-12-23, live in coach-chat v79); `fitDay` raises a planned day to the protein target within its limits and `mealGives` drops what the text says a meal or day gives (2026-12-23, live in coach-chat v81); `addsFoods` drops a sum of foods under a table and `visible` (`llm.ts`) removes hidden characters from every AI reply (2026-12-23, live in coach-chat v80); 2026-12-23, live in coach-chat v82: `wordsOnly` replaces `gate`, `mealGives`, `addsFoods` and `theirOwn` with one rule (`figuresOf` finds every figure, `statesTarget` keeps the plan's own targets, a cited figure stays only when the sent source text holds it; live in v83: `eachIsTarget` asks that of the part of the sentence each figure stands in, and `withoutEmptyHeadings` runs after `buildFood`, `easeSore` and `withoutMedicalTips` cut text; since coach-chat v84: `closeGap` finds up to three food changes on a copy of the fitted day and `coachGap` words them, `powderSaid` and `Person.powder` decide on powder, `withoutPowder` removes the model's, `refusals` splits what they turn down from what they ask for), `build` writes one summary line per table, `fitDay` adds one food from `addable` (`Limits.person`: diet, `restrictedTerms`, confirmed facts and messages, diary codes, meal sheet, kitchen, kidney) and `readItem` keeps the dish name; `capSoyaText` holds soya ranges, cups and "Soya chunks: 100 g" to the limit | `coach-chat/index.ts`. Live in v89: more answers come whole from code (`session-table.ts`, `swapAnswer`, `askedPlanChange`, `kcalAnswer`, `appHelp`). Test bank: `node supabase/functions/_eval/bank-run.ts record <file.json> <ollama model>` plays the talks (61, and 11 for hostel rooms added 2026-12-23) through the real handler with a local model and keeps the raw answers, `replay <file.json>` runs them through today's code in seconds; `bank-checks.ts` flags faults, and the replies in `<file>.txt` are read by a person as well. A prompt change makes a recording stale; `BANK_DAY=YYYY-MM-DD` moves every date of the bank. Hostel rooms (live in v89): `_shared/kitchen.ts` works out what someone can cook with (`kitchenOf`: settings, facts, messages), `makeable` and `dishFits` keep tables to it, `withinKitchen` drops sentences that need a stove; a test compares it with the app's `equipmentOf` in `diet_plan.dart`. Live in v90 (2026-12-24): a day of food that cannot be counted, misses a main meal or lands under 70% of the energy or 40% of the protein gives way to one from the food data when that is clearly closer (`buildFood`); `fastAnswer`, `fastTerms`, `eventAnswer`, `busyAnswer` and `momentRule` in `coach-context.ts` handle fasts, weddings and the coach moments. Live in v91 (2026-12-24): `withRightDays` corrects the usual wordings of a wrong weekday, five USDA rows (tofu, Greek yogurt, peanut butter, white and whole-wheat bread; SR Legacy 2018-04, CC0) are carried in `BUNDLED` of `food-facts.ts`, because `public.foods` does not have them; `recipeSum` totals a recipe from its weighed foods, `withoutFoodClaims` drops food benefits without a source. Live in v92 (2026-12-24): `withoutUnsourced` (studies, named hormones; a line with a citation stays), `withoutNeedlessRefusals`, `leftOutLine`, `withSoakTimes`, `nextNotTomorrow` with the week's changes, and `healthFollowUp` returning `later` for food once they are well (`WELL_RULE`, `WELL_LINE`, `withoutIllness`). Live in v94 (2026-12-24): `weightJumpAnswer`, `withoutEarlyReview`, `withoutWaterWeights`, `withoutDayClaim`, and list tables whose second column holds the foods read whole (`rebuildTable`) |
| Website | Next.js 16, React 19, Tailwind 4, static export; `postbuild` (`scripts/rsc-flatten.mjs`) copies Next 16.4's nested segment prefetch files to the dotted names the client requests, or client navigation 404s | `website/` |
| CI and jobs | GitHub Actions | `.github/workflows/` |

Zero-cost rule: free tiers and open-source only. Say the price and offer the free route for anything paid.

## 3. Requirements

**Accuracy.** Numbers come from rules and stored food values, with sources in code. The LLM gets the plan as context.
**Reliability.** LLM calls: 1 retry on 429, 5xx and network; timeouts; malformed replies regenerated once then refused;
`AI_DISABLED` kill switch; optional approved fallback. Plan save is one transaction and retry-safe (`save_generated_plan`).
**Security.** RLS on every table, column-level grants, no anon access to personal data, `verify_jwt` on all functions, fail
closed on rate-limit errors, session in secure storage, secrets only in Supabase and GitHub secrets.
**Motion.** Five duration tokens (`Motion` in `theme.dart`), reduced motion respected everywhere; Android predictive back
(`enableOnBackInvokedCallback`, `PredictiveBackPageTransitionsBuilder`). No animation package: Flutter's own widgets
and painters; the website uses CSS (scroll-driven where supported), IntersectionObservers and one scroll listener for
the pinned week, with no motion package.
**Widgets and launch.** Two widget providers (`TodayWidget`, `StreakWidget` in `TodayWidget.kt`) read the game numbers the
app writes to shared preferences (`widget_level`, `widget_weeks` and so on); Android 12+ splash from `values-v31` with an
animated vector (`drawable-v31/splash_mark.xml`).
**Website.** The hero film (`website/public/film/`, three H.264 files, for wide windows, narrow ones and phones, with a WebP still each) is rendered by `media/hero-film/film.py`; the page picks one by width, also when a tablet is turned; the film itself loads only when it is on screen. The app pictures live in `website/src/screens/` and are
imported, so each build gives them a new name and no browser keeps an old one. `npm run engine` (before every dev, build and lint) copies
`plan-engine.ts` and `run-plan.ts` from `supabase/functions/_shared/` for the live check and the running steps. The words and weeks in
`website/src/lib/` are written by tests that fail when the site shows anything else: `coach_week.json` by `app/test/site_week_test.dart`,
`first_week.json` and `moves.json` by `app/test/site_first_week_test.dart`, `coach_answers.json` and `bad_day.json` by
`supabase/functions/_shared/site-answers.test.ts`. The scan code in `download.tsx` holds `https://levlofit.pages.dev/#download`, never one version's file. `handbook_book.json` stays in `website/src/lib/`
because the app and server tests read it; the site does not show it. `public/_redirects` sends old Handbook addresses home;
`metadataBase` is the live host.
**Game.** EXP lives in `exp_ledger`, written only by the security-definer `game_sync(offset)`, which recomputes today and
yesterday (by the phone's UTC offset) from the logs; no client write path. Friends board through `board_*` functions
only, 20 add tries a day (`rate_events` bucket `board_add`), 50 friends.
**Limits.** Per user: 30 chats an hour, 150 a day, 20 plan rebuilds a day, 3 body checks a day. App-wide (`ai_daily_caps`):
500 chats, 100 rebuilds, 30 body checks a day. Groq's own limits: read them in the Groq console.
**Privacy.** Logs hold no content. Allowlisted context to the AI provider, with `LLM_DATA_APPROVED` required. Daily
check-ins and own supplements are not sent. Deleting an account removes its files and all rows (cascade).
**Accessibility.** 48 dp targets, text scaling tested to 2.0 at 320 dp in both themes on every screen the test hooks can render (`app/test/layout_sweep_test.dart`: Today, Workout, Hybrid training, More, Water, Habits, Foods, Reminders, Settings; scrolled to the end, any overflow fails), meaning never by colour alone, reduced-motion respected. Fonts are bundled, so tests render the real Geist, Unbounded and Noto Serif (`app/test/bundled_fonts_test.dart` fails if a weight used in `lib/` has no file).
**Devices.** Works at 320 dp and up; light and dark. Android `targetSdk 36`, `minSdk 26` from 1.1.0 (Health Connect
steps in every build, owner approval 2026-11-12; `-Plevlofit.healthConnect=false` builds without it).
**Offline.** Encrypted per-account copy of the last plan, the confirmed changes and the Diet tab's foods; read-only. Workout sets are the exception (`kept_sets.dart`): each is written to
the same encrypted store first, then sent; before sending, sets the account already has are left out, so none is saved twice, and a corrected set replaces the earlier one. A workout opens after at most 3 seconds without the catalogue.
`kept_logs.dart` does the same for a finished workout with effort and pain (one a day), the check-in (one a day; empty answers clear only what was shown), habit
ticks, water (its exact time shows whether it already arrived) and "Ate it" (how often the meal's first food was in the diary before the first try shows it). A tap waits at
most about 2 seconds for the server. What the account refuses is dropped and named once. These lists have no age limit and are cleared on sign-out, which asks first.
Still needing a connection: food search and the diary's own add, edit and delete, weight and photos, plan changes, the coach. The saved copy
opens when the server has not answered in 2 seconds (`savedCopyAfter`, `offline_cache.dart`).
**Coach messages.** `app/lib/coach_nudges.dart` is one pure function: facts, settings and the time in, the next 7 days'
messages out. `reminders.dart` schedules them as dated one-off local notifications (ids 510 to 577, always inexact, so no
alarm icon), and only what changed is touched. The status bar icon is `drawable/ic_notification.xml` (Android draws only its
shape), named from Dart and so listed in `res/raw/keep.xml`; opened, a message shows its whole text. They are planned again on load, on resume and 2 seconds after any log.
No server push, key or migration; nothing leaves the phone. Kinds sent today are kept on the phone, so the daily number
holds after a log. iOS: 28 of the 64 pending places are kept for them.
**Phone-only data.** Coach message settings, the week's meals as Diet last showed them, meals the person changed (`diet_edits`, by date, past days dropped), photo reveals and the home screen widget's two lines live in shared_preferences;
the widget (`TodayWidget.kt`) reads them natively and is redrawn over the `levlofit/widget` channel. Sharing uses
`share_plus` (BSD-3-Clause) with a PNG drawn on the phone. The update notice runs in Android's background worker
(`workmanager`, MIT) about every 12 hours with a network, reads `/version.json` and notifies once per build, on channel
`levlo_updates_v2` (high importance) with `res/raw/levlo_update.wav`, generated with `levlo_chime.wav` by `tools/sounds/make_sounds.mjs`
(plain Node arithmetic, no licence beyond the repository's); it is posted `silent` in quiet hours. Android keeps a channel's
sound by file name, so a new sound under the old name reaches everyone and keeps their channel settings. Android fixes a channel's sound at creation, so the old
`levlo_updates_v1` (default sound) is deleted. The sound plays from the first update after the build that ships it: an
older build posts the notification with its own code.
The Hybrid training page's text is one Dart data file (`app/lib/hybrid_rules.dart`: rules with an evidence label and source keys, citations with DOIs); `hybrid_section_test.dart` fails if a non-tip line has no source, a DOI is absent from `docs/content/HYBRID_TRAINING_RESEARCH.md`, a linked Handbook slug is missing from `data/handbook_book`, or copy has an em dash or an approval word.
`wakelock_plus` (BSD-3-Clause) keeps the screen on during a session when chosen. Supplement reference: one JSON file
(`supabase/functions/_shared/supplements.json`, copied to `app/assets/supplements.json`, kept equal by a test). External data in use:
USDA FoodData Central and IFCT (food values), Open Food Facts (barcodes), ExerciseDB (exercise media), Health Connect
(steps), Europe PMC, MedlinePlus and Wikipedia (coach research, topic words only). Coach replies up to 2,400 tokens; when the request leaves less room the model is told a word limit, and a reply the provider reports as cut off (`finish_reason` length) ends at its last whole sentence, list item or table row. Food table totals are added up in code and context field names shown in plain words (`_shared/red-flags.ts`; live since 2026-12-23, v75). Gym codes are drawn with
`flutter_zxing` (already used for food barcodes). Coach context: the app sends two text sheets (`sheet.week` up to
4,000 characters, `sheet.meals` up to 2,500), cleaned and capped by `parseSheet`; meals only for food talk.
**Time.** All logs key on the phone's local day. The server takes `localDay` from the app.

## 4. Secrets (names only, never values)

Supabase: `LLM_API_KEY`, `LLM_DATA_APPROVED`, `MIN_APP_BUILD`, `BREVO_API_KEY`, `FEEDBACK_FROM`. Optional, not yet set:
`TAVILY_API_KEY` (Levlofit AI web search, Tavily free plan: 1,000 credits a month, no card; the owner creates it at
tavily.com), and backup AI providers. Groq needs nothing new: when a model's free limit (8,000 tokens a minute, 100 requests and 200,000
tokens a day each for the whole app, read 2026-12-24; the 30 questions an hour are the app's own limit per account) is spent, the coach goes on with Groq's two other free models. After those,
two backups can answer. **Neither is switched on** (the owner saved the three Cloudflare secrets on 2026-12-24; `LLM_DATA_APPROVED` does not name it). Each gets exactly what Groq gets, so the live privacy page, the policy in
the released app and the Play data safety form must name it **before** its name goes into `LLM_DATA_APPROVED`.

| Backup | Free limit (read 2026-12-24) | Data terms | Slot |
|---|---|---|---|
| Cloudflare Workers AI, `@cf/openai/gpt-oss-120b` (the model the coach already uses first) | 10,000 neurons a day, about 35 coach answers; then it refuses | No training, zero data retention for standard inference | `LLM_FALLBACK_` |
| OpenRouter, a `:free` model | 50 requests a day without credits | Requests ask for hosts that neither train on nor keep them. `z-ai/glm-5.3:free` (host Decart) was the only usable one; check openrouter.ai/api/v1/endpoints/zdr on the day | `LLM_FALLBACK2_` |

1. Cloudflare: the owner checks that the account is on Workers **Free** (Workers Paid bills what goes over the free limit, and the
   code cannot see the plan), creates an API token with the Workers AI permission only, and copies the account id.
2. The owner enters the secrets in Supabase: `LLM_FALLBACK_PROVIDER=cloudflare`, `LLM_FALLBACK_API_KEY`,
   `LLM_FALLBACK_ACCOUNT_ID`. Optional: `LLM_FALLBACK2_PROVIDER=openrouter`, `LLM_FALLBACK2_API_KEY` (free account, no
   credits), `LLM_FALLBACK2_MODEL=z-ai/glm-5.3:free`.
3. Last, after the texts are live: `LLM_DATA_APPROVED=groq,cloudflare` (or `groq,cloudflare,openrouter`). Until then the
   code leaves the backup out and logs `llm_fallback_config`. The body check never uses a backup.

Read and turned down the same day: Cerebras (a trial that ends after 30 days and needs a payment method), Mistral's free
mode (trains on the data unless switched off), Cohere and NVIDIA trial keys (not for production), GitHub Models (retired).
Sources: developers.cloudflare.com/workers-ai/platform/pricing and /data-usage, openrouter.ai/docs/faq,
inference-docs.cerebras.ai/support/rate-limits, help.mistral.ai.

**Not Gemini's free tier.** Its terms (read 2026-12-23) forbid personal information, medical advice and consumer apps, let
people at Google read the prompts and use them for Google's products. Synthetic tests only.
GitHub: `SUPABASE_DB_URL`, `BACKUP_PASSPHRASE`, `STORAGE_S3_KEY_ID`, `STORAGE_S3_SECRET`.
Sign-up bot check (checklist 3.9a): the Cloudflare Turnstile secret key goes only in Supabase Dashboard > Authentication >
Attack Protection (captcha, provider Turnstile); the public site key is a build variable, `TURNSTILE_SITE_KEY`, for
tools/build_site.sh. The live site carries the site key, so that script uses it by default (2026-12-25; it was stored nowhere,
and a release without it would have stopped email sign-ups).
Local: `app/android/key.properties` (ignored by git); keystore in `C:\Projects\Levlofit-private\levlofit-signing\`, with production
backups beside it, both outside this public repository. Never commit or delete the keystore: losing it means no updates
for installed apps. If it moves, update `storeFile` in `key.properties`.

## 5. Testing

| Check | Command |
|---|---|
| Everything but the database | `bash tools/verify.sh` |
| One area | `bash tools/verify.sh flutter` (`functions`, `deno`, `website`, `handbook`) |
| Database (pgTAP) | A throwaway stack, never the dev or cloud database |
| Photo backup drill | `bash tools/storage_restore_drill.sh` |

Keep evidence labels apart: automated, CI, production, real device. Never claim one as another.

## 6. Release

**Handbook releases never delete.** `handbook_reads.chapter_id` references `handbook_chapters` with `on delete cascade`
(game layer), so a delete-and-reinsert book migration, the form the 2026-11 releases used, would erase every person's
read history (shown on a throwaway Postgres 17 on 2026-12-02). `data/handbook_book/build.py` now writes one migration
per release that upserts only the chapters in `RELEASE_SLUGS` by id (`20261202100000_handbook_book_hybrid`: chapter 67).
Ids are reading order, so adding or moving a chapter needs its own plan. Order: `generate-plan` 3.6.0 first (the hybrid
chapter says a beginner's plan keeps one easy run), then the migration, then `coach-chat` (new passages and the hybrid
topic in `_shared/handbook.ts`).

`tools/release_android.sh` (Git Bash, repo root) bumps past the live version, builds the signed APK, deploys the site,
checks `/version.json`, sets `MIN_APP_BUILD` so older builds are told to update (`MIN_BUILD=<n>` to allow them).
It then commits the bump, pushes the branch (never forced) and publishes the APK as GitHub release `vX.Y.Z` with
`gh` (owner rule 2026-11-16). Build from a clean worktree when the folder holds uncommitted work. Then add a dated
section to `docs/release/RELEASE_RECORD.md`. Order: migrations, then functions, then app.

Production changes need the owner's approval each time (`CLAUDE.md`). Migrations only through `supabase/migrations/`.

## 7. Operations

| Job | Schedule | Failure |
|---|---|---|
| `db-backup.yml` | Daily, encrypted, 30 days | GitHub email |
| `storage-backup.yml` | Daily, encrypted, 30 days; green every night since 2026-12-23 | GitHub email |
| `restore-drill.yml` | Weekly | GitHub email |
| `ops-health.yml` | Daily, counts only | GitHub email |
| `keep-alive.yml` | By hand only (owner, 2026-12-23): the nightly backup keeps the project active | GitHub email |

Recovery: `docs/operations/BACKUP_RECOVERY_PLAN.md`. The repository is public: logs print counts only, and no real metrics go in docs.

## 8. Live versions

App 1.2.2 build 27 (bundled fonts, muscle-building volume, lift first on run days, first-week targets and the emulator-run fixes; 1.2.1 build 26 was the audit fixes; 1.2.0 added Hybrid training heat, air and fuelling lines; 1.1.9 added Hybrid training; Handbook migration `20261202100000_handbook_book_hybrid` applied 2026-12-02); `coach-chat` v57 and `generate-plan` v50 (engine 3.6.0) from 2026-12-02; `send-feedback` from 2026-11-03; `body-check` from
2026-11-02; `delete-account` from 2026-10-27. History: `docs/release/RELEASE_RECORD.md`.
