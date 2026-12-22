# Levlofit: Implementation Plan

Last updated: 2026-12-03, for release 1.2.2. 2026-12-22: plan engine 3.7.0 and the Handbook review fixes are in a pull request, not released. 2026-12-22 (second pull request, not released): coach-like intake, log-driven check-ins, coach brief and live web search. 2026-12-23: coach token budget and sore-chest fixes (not deployed). Keep current: see "Keeping these documents current" in `CLAUDE.md`.
Detail: `docs/PROGRESS.md` (log), `docs/release/RELEASE_RECORD.md` (what shipped), `docs/archive/ROADMAP_AUDIT_2026-11-03.md` (roadmap).

Status labels are kept apart: Source, Automated, CI, Deployed, Production verified, Real device.

## 1. Done

| Work | State |
|---|---|
| Core app, plan engine, diet planner, coach, Handbook, website | Deployed |
| Roadmap stages: audit, age gate, safe plan save, Terms link, check-in, weekly report, fewer-days offer, water hours | Deployed in 1.0.9 |
| Food vs targets and lift trend in the report, session length edit, welcome back, midnight check-in fix | Deployed in 1.0.9 |
| Diet accuracy: rice in grams, real servings, raw and dry names | Deployed in 1.0.9 |
| Custom supplements, Supplements card, pre- and post-workout meals | Deployed in 1.0.9 |
| Soft card look, floating bottom bar | Deployed in 1.0.10 (CI green) |
| Steps on Today, plan-sheet Workout and Diet, floating Levlofit AI, chapter buttons, workout settings, Progress activity map, coach week and meal sheets | Deployed in 1.1.0, coach-chat v42 |
| Settings as its own row in More; notification when a new version is out; Handbook book (69 chapters) in app, coach and website | Deployed in 1.0.12, migration and coach-chat 2026-11-12 |
| Habit features: personal bests, forgiving streak, level-up screen, nudges, share pictures, short starter, Today's read, photo reveal, home widget | Deployed in 1.0.11 |
| Handbook update: 77 chapters with figures and the wiki's facts in own words, healthy plate check on Diet | Deployed in 1.1.1, migration applied and coach-chat v45 2026-11-12 |
| Owner report 2026-11-13: long AI questions failed (Groq 8K-token limit; requests now fitted), vitamin D with breakfast, activity map since sign-up without overlapping labels, exercise animations for moves missing from the catalogue, a closing to the Handbook | Deployed in 1.1.2, migration applied and coach-chat v47 2026-11-13; context trimming coach-chat v48 2026-11-14 |
| Owner request 2026-11-14: Levlofit AI may change any Protocol setting, protein powder kind (new column) and supplements, each confirmed on a card; Protocol shows the powder; 413 retried with context trimmed | Deployed in 1.1.3, migration applied and coach-chat v49 2026-11-14 |
| Owner report 2026-11-22: Workout move list shows each move's animation; Handbook and Exercise library search as you type (library results no longer mixed from an older query); AI equipment change no longer fails to save (`equipment_items` is never null); full API check of every protocol change, account deletion and feedback on a throwaway stack | Deployed in 1.1.4, coach-chat v51 2026-11-22 |
| Owner request 2026-11-29: game layer (server EXP ledger, levels and ranks, daily streak with freezes and bonus, quests, weekly challenge, 18 badges, monthly season, opt-in friends board, streak nudge, Today and Profile card, game screen) | Deployed in 1.1.5, migration applied 2026-11-29; not yet run on a real phone |
| Owner request 2026-11-29, design Phase 1: motion tokens, predictive back, shared-element moves, rolling numbers and EXP chip, level-up and rank-up moments, session recap with muscles worked, drawn streak flame, quest checks, water slosh, rest ring with haptic ticks, Today led by session, level card and Your day; website: real app screens in the phone, scroll-found level bubble, plan story, rank and quest section | Source and Automated; not released, not on a phone |
| Owner request 2026-11-29, design Phase 2 and polish: focus mode with plate calculator, week and season stories, plan-so-far in onboarding, loading blocks and empty drawings, streak and level on widgets plus a small streak widget, animated Android 12 splash, Handbook web contents list, title morphs and share images; every new screen tested at 200 % text in light and dark; charts labelled for screen readers; no coloured side stripes | Source and Automated; not released, not on a phone |
| Design Phase 3 (part): Play Store screenshot set, 8 frames at 1080 x 1920 from real web-build captures of the sample account Anand (`media/store`); website hero uses the same captures; focus mode shows the move's demonstration; Progress leads with the week's story | Source; product film made: media/film/levlofit-film.mp4, 23.4 s vertical, silent |
| Owner request 2026-11-30, design finish pass: level-up and rank-up moments on a graphite stage with a one-time burst and the rank ladder; game level-ups say "What is new"; Levlofit AI button slides away while scrolling down; Today's moves show names only and the level card one EXP line; Diet meals closed to food and kcal; Progress leads with the trend only when there is one; website hero plays a 15 s recording of the app, the feature grid became one graphite "Also inside" band, sources joined How it works, the example plan never shows a gap, and on phones the contact button is an icon and back-to-top is left to the header; product film v2 (media/film) | Source and Automated; checked on the web build with the sample account; released in 1.1.6, not checked on a phone |
| Owner request 2026-12-01, top-1% check before 1.1.6: done marks green, not orange (Today, week strip, quick-log, DONE labels); the week strip no longer repeats "weeks on plan"; Progress shows the week once (story button inside the report, no dark card on a light page) and the adherence number in ink; session move list puts the dose under the name and reads muscles in plain order | Source and Automated; checked on the web build with the sample account; released in 1.1.6, not checked on a phone |
| Owner request 2026-12-01, "perfect, no errors" audit after 1.1.6: website crawl (84 pages, 0 broken links, every image has alt, no sideways scroll at 360 or 1440 px); Lighthouse fixes: segment prefetch 404s on every client navigation (Next 16.4 export bug, postbuild copy), logo link name matches its text, hero text animates by CSS so it no longer waits for JS (live LCP 3.2 s, 70 % render delay), WebP hero poster, `/screens/*` cached a day; 404 page titled "Page not found". App at 360 dp dark: the week strip's day names no longer run together | Source and Automated; released in 1.1.7 (site deployed), not checked on a phone |
| Owner request 2026-12-01, viral share layer, part 1: every share picture as Square, Story (9:16) or Your photo (stats over a gallery photo, never uploaded); the site link goes with every share | Source and Automated (727 pass); released in 1.1.7 (site deployed), not checked on a phone |
| Owner request 2026-12-01, expressive redesign, part 1 (Material 3 Expressive): button shape morph on press app-wide; emphasized page titles | Source and Automated (728 pass, 200 % text test included); released in 1.1.7 (site deployed), not checked on a phone |
| Video tooling, owner choice 2026-12-01: Wan2GP (WanGP Community License; outputs ours, credit only if outputs are sold) with Wan 2.2 TI2V 5B (Apache-2.0), installed locally at C:\Projects\Wan2GP outside the repo, uv venv, PyTorch 2.10 CUDA 13 on the RTX 5060; project skill .claude/skills/wan-video; muapi.ai skills declined (paid) | Installed and tested: 704x1280 at 50 steps is clean (about 10.5 min per 2 s); 480p faces fail |
| Film v3 (owner 2026-12-01): A "7:00 am, Hostel Block C" built in media/film-v3a (26.6 s vertical; five local Wan 2.2 shots, real app recorded at a mocked 7:02 including the app's own level-up, ACE-Step 1.5 music); B and C parked by the owner (generation too slow) | A rendered and checked frame by frame; not posted |
| Owner request 2026-12-01, "clean, motion-based, cinematic": app tab changes fade through; website hero becomes a dark scene with a footage window (generated places from film A) behind the real-app phone, whose loop is re-cut from the 7 am recordings | Source and Automated (728 pass; site lint, types, build); hero checked at 1440 and 375 wide; released in 1.1.7 (site deployed), not checked on a phone |
| Owner request 2026-12-01, more cinematic motion: app page titles collapse into the top bar on scroll; website "How it works" pinned on phones too (state switches checked both ways at 375 wide); hero depth parallax (footage leaves faster than the phone) | Source and Automated (728 pass; site lint, types, build); released in 1.1.7 (site deployed), not checked on a phone |
| Owner request 2026-12-01: update notifications get Levlofit's own sound (levlo_update.wav from tools/sounds/make_update_sound.py) on a new high-importance channel; the old default-sound channel is removed | Released in 1.1.8 (sound inside the APK, checked by size); not heard on a phone; plays from the update after 1.1.8 |
| Owner request 2026-12-02, hybrid training: research brief with 44 sources (`docs/content/HYBRID_TRAINING_RESEARCH.md`, Indian fit and gaps included) and an empty-sign-off reviewer package; defaults approved by the owner: Strength + running preset, one easy run for beginners (engine 3.6.0), easy runs only, minutes and RPE logging, no migration; Workout card and run-after-lifting note | Released in 1.1.9; `generate-plan` v50 (engine 3.6.0) is live; **no athlete or trainer has reviewed it**; Handbook chapter 67 fixes and any "main goal only" foundation wording in the book wait for the next book migration |
| Owner request 2026-12-02, dedicated Hybrid training section: page under More (Training) and linked from Workout; week strip, balance, research, tips and safety lines each tagged cited, experts differ, limited evidence or Levlofit tip, six Handbook links, full citations; adds or switches goals through Edit goals; the whole-app redesign was not done (the design system stays); owner approved placing unchosen weekdays for the fewest back-to-back hard days (`_daysForQueue` in `week_schedule.dart`), which can move sessions and reminders of existing mixed plans | Released in 1.1.9; checked on a web preview with a synthetic plan, not on a phone; **not trainer-reviewed** |
| Owner request 2026-12-02, hybrid training in the Handbook so Levlofit AI can cite it: chapter 67 rewritten as "Hybrid training: strength and cardio together" (9 new sources, 48 claims reviewed (14 against quoted abstract passages, 34 marked as Levlofit's own guidance), the contested running result and the Indian heat and air tips included); coach topic and synonyms so questions like "run before or after lifting" and "interference effect" reach it; one new eval case; migration `20261202100000_handbook_book_hybrid` upserts the one chapter and was applied twice to a throwaway Postgres 17 with read history kept | Released in 1.1.9: migration applied 2026-12-02 (verified by hash in the same transaction), coach-chat v57 and the website deployed; the two older whole-book migrations would erase read history if re-run |
| Owner request 2026-12-02, release with everything done by Claude: version rule (each number runs 0 to 9, `tools/next_version.sh`), Handbook migration applied and verified by hash, generate-plan v50, coach-chat v57, APK, website, secret and GitHub release v1.1.9 | Released in 1.1.9 (record in `docs/release/RELEASE_RECORD.md`); not checked on a phone |
| Owner request 2026-12-02, loose ends after release 1.1.9: `20261129200000_foods_fdc_cooked` applied (28 diary-only USDA rows, checked in the same transaction); the release branch fast-forwarded into `levlo/handbook-book`; the temporary build worktree and its copy of the signing file removed | Applied and verified read-only; the cooked foods are in the diary search of every build that reads the foods table |
| Owner request 2026-12-02, open research gaps and the rest: heat, air, fuelling and South Asian cut-off searches (6 sources, abstract level; no temperature threshold, no one-day air level and no Indian athlete fuelling figure found), new lines on the Hybrid training page, site band, README, pgTAP 321/321 on a throwaway stack (stale USDA counts fixed), branches pushed, mp4 deletion committed | Released in 1.2.0 (record in `docs/release/RELEASE_RECORD.md`); sourced at abstract level, not reviewed by a coach, doctor or dietitian; not checked on a phone |
| Owner request 2026-12-02, "inspect everything as a senior trainer and developer": layout sweep at 320 dp and 200% text on every renderable screen (found and fixed overflows in the water card, today's moves strip, Today's Start workout and Log as done buttons, the Your goals row, the rank card and label rows); the easy run's session dose follows the curriculum level; bodyweight progression says "harder version" instead of "add weight" | Released in 1.2.1 (823 pass); not on a phone. Findings for the owner (muscle-building volume, bundled fonts, device testing) are in `docs/operations/AUDIT_2026-12-02.md` |
| Emulator run 2026-12-03 (Android 15, throwaway local backend): sign-in, Today, Workout, Hybrid training, Diet, a session with a lift set, finish, effort and pain, recap all work. Found and fixed: the "How did it go?" sheet hid its Save button below the fold (bottom sheets are capped at 9/16 of the screen); it, the daily-goal picker, the calendar day sheet and the profile-picture sheet now use `isScrollControlled`, with `app/test/sheet_height_test.dart` | Released in 1.2.2 (879 pass); checked on the emulator, not on a real phone. Follow-up fixes the same day, each with a test (`app/test/audit_followups_test.dart`): ticks on non-lift moves are kept on the phone until the session is finished; the bottom bar keeps the tab a page was opened from lit; text buttons in cards start at the text edge; a failed set save blames the connection only for a network failure; Progress no longer shows a Last week report for a week before the account existed, and adherence is a dash until a full week has passed; the food detail, timer, daily-goal and calendar-day sheets scroll; and a layout regression from 1.2.1 is fixed (right-hand text in card headers had moved to the middle of the card). Decisions left to the owner are in `docs/operations/AUDIT_2026-12-02.md` |
| Owner request 2026-12-03, "complete all other remaining tasks" (real-phone test excluded): Muscle building and Aesthetic physique get two accessory moves per session from Level 2 (`docs/content/MUSCLE_VOLUME_PROPOSAL.md`, built as drafted; six moves with guide entries, cues and injury loads; mirrored in `swap.ts`); a run day's strength add-on goes before the run; the first week of an account counts only the planned days from sign-up (weekly rings, Hybrid balance); sign-in and onboarding now have tests, which found and fixed an overflow of the Google button at 200% text on a 320 dp phone | Released in 1.2.2 (879 pass); checked on the emulator, not on a real phone. `coach-chat` redeployed 2026-12-03 with the owner's approval (v62), so Levlofit AI offers swaps for the six new moves. Running minutes stay out of the calorie target (reasoned in the audit note) |
| Owner request 2026-12-22, "make it happen": plan engine 3.7.0 reads the plan generator data (Encyclopedia 17: rules table, dose by goal and level, level tests, timeline, protein per meal, deload and busy-week rules, three findings); coach-chat quotes the dose and the weekly weight aim; powerlifting ladder (`20261222200000_curriculum_powerlifting`); Handbook review fixes (5 statements that misread their source corrected, 8 reworded, 1 new source, 195 claim-free passages marked editorial so the coach can search them, 823 of 1,134 now searchable; `20261222100000_handbook_book_review_fixes`) | Source and Automated (node tests, register check); in a pull request; nothing deployed or applied |
| Owner decision 2026-12-22, "behave like a real coach": day-one onboarding cut to 9 questions with the PAR-Q+ and India health screen; 14 coach check-ins raised only by logged data (`_shared/checkins.ts`, Today card `coach_checkin.dart`); quick tests and levels from them (`fitness_tests`); coach brief in every Levlofit AI reply; Tavily free-plan web search with limits and a Handbook fallback (`_shared/websearch.ts`); migration `20261222300000_coach_intake`. Sign-up hardening (a free bot check) and Play Integrity are left for a later change | Source and Automated (node tests, offline eval, strict tsc, deno check and lint; Flutter analyze and test, and pgTAP, run in CI); in a pull request; nothing deployed or applied |
| Docker test of the coach and body check (2026-12-23): replies were cut off and Handbook passages dropped because the fixed instructions filled the 7,600-token request; proposal rules now go only with their options, and the chapter list is trimmed first. The food settings spell out what each diet never gets (a vegetarian was offered eggs). A sore chest after training with pain denied no longer gets the 112 reply; any real symptom still does. | Source, Automated; not deployed |
| Encrypted Storage backup job and restore drill | Source and drill only: **inactive, see below** |

## 2. Next, in order

| # | Task | Owner | Why now |
|---|---|---|---|
| 1 | Run the device checklist (`docs/operations/DEVICE_CHECKLIST_1_0_12.md`) on 1.1.0, plus steps on Today, screen on and a coach plan question: widget, share sheet, notification taps, update notice, the book | Owner | Nothing since 1.0.10 has run on a real phone |
| 2 | Add `STORAGE_S3_KEY_ID`, `STORAGE_S3_SECRET`; run "Daily Storage backup" once | Owner | Photos are not backed up automatically; the job fails nightly |
| 3 | Finish the 2026-11-07 redesign review (not shipped): later onboarding, Build my plate, coach replies, then a release build on a phone | Claude, owner for the phone | Main screens tested on a phone with a debug build |
| 6 | Enforce the website CSP after a signed-in web app check | Owner, Claude | Report-only today |
| 7 | Handbook book review: 1,453 of 2,843 claims unreviewed (71 cited claims in the new chapters still need their passages checked) (the coach cannot cite them); no clinical review. The book itself is live since 2026-11-12 (migration applied, coach-chat v40, website with the 29 old addresses redirected) | Claude, clinician | Owner shipped the book before review, 2026-11-12 |

## 3. Decisions waiting on the owner

- Plan generator data (2026-12-22): BMI bands stay WHO (owner choice 2026-10-27); the Asian Indian cut-offs (23 and 25) and waist alongside BMI are worth revisiting for Indian users. Protein for a bulk stays 1.6 g/kg (the data allows up to 2.2). The app does not show the new dose, tests or timeline yet; that needs an app release. Session slot templates (Encyclopedia 17, section 6.1 and 6.3) are not wired: the app's session builder still picks the exercises.

- Hybrid training (released in 1.1.9): the easy run raises the energy target about 13% (it adds a training day; owner accepted 2026-12-02); find the reviewer panel in `docs/content/HYBRID_TRAINING_REVIEW_PACKAGE.md`; open gaps: heat and humidity rule, air-quality rule, Indian fuelling guidance.

- INDB (Indian food values) needs written permission from its authors before any import (no licence found). `20261129200000_foods_fdc_cooked` is applied (2026-12-02).



- Handbook book: add a vitamins and minerals section to the supplements chapter (needs a book migration). The
  Supplement guide already covers them in the app.
- Export and gym check-in were removed on 2026-11-12 (owner: data is tied to the account email).

- Not built from the 2026-11-12 screenshots: language (Hindi is later), kg or lb, week starting Sunday, several equipment
  profiles, accent colour (the brand keeps orange), body diagram choice, and effort per set (RIR or RPE per set needs a
  `set_logs` column, so a migration).

- Portions on high-calorie plans (7 rotis, 10 idlis at a meal): cap them, add a meal, or leave.
- Merge duplicate soya chunk rows (touches existing diary rows).
- Ask birth month, to admit people turning 18 this year.
- Training buddy: two people linked by an invite code, each seeing only the other's sessions this week. Needs a new
  table, RLS, a function that returns only that count, and a privacy decision (what a buddy may see, how to unlink).
- The app's onboarding still says "never suggests beef or pork"; the website no longer does.

## 4. Blocked on others

| Item | Needs |
|---|---|
| Higher-BMI protein rule and other nutrition rules | Qualified dietitian (`docs/legal/OUTSTANDING_REVIEWS.md`) |
| IFCT food values for revenue | NIN written permission, or replacement |
| ExerciseDB media for revenue | Paid plan, or own media |
| iOS native app | A Mac |

## 5. Later, only with evidence

Retention measures: `tools/retention_metrics.sql` (D1, D7, D30, adherence, sessions per week), run with approval. More goals with sourced chapters, Hindi. Social features, leaderboards and
subscriptions wait until retention can be measured; accounts are still too few.

## 6. How work is done

1. Read the code first. Fix root causes. Smallest change that works.
2. Add a test for logic; run `bash tools/verify.sh` for what changed; pgTAP on a throwaway stack for schema.
3. Update the six documents in this folder when behaviour changes.
4. Commit when the owner asks. Production changes need approval each time.
5. Release: migrations, functions, then `tools/release_android.sh`; then the release record.
