# Release record

One row per check of what users actually get. Add a new dated section for every release; never edit an old one. Older entries name paths from before docs were sorted into folders (2026-11-07); see `docs/README.md`.

## 2026-12-30: server-only allergy fix for 1.3.2, generate-plan (function list version 81) and coach-chat (126) (owner-approved: check of the live files, both deploys)

- Deployed from `levlo/allergy-fix-1.3.2` at `d14cc5f` (cut from tag v1.3.2) with `supabase functions deploy --use-api`, generate-plan (engine 3.14.1) first. Before, all downloaded live files equalled v1.3.2; afterwards they equal the commit. Signed-out calls answer 401, the browser pre-check 204. The other functions, the database, the secrets, the app and the website are unchanged.
- Why: only allergies saved in the food settings counted, not one typed in the chat. On the 1.3.2 code "mungfali se allergy hai" got 30 g of peanuts, "gluten free" oats and muesli, "allergic to nuts" muesli.
- New for users: an allergy told in the chat, or kept as a confirmed fact, counts like a saved one, also for the first-aid and "check first" replies; nuts cover peanuts, gluten covers corn flakes, coeliac means gluten; Indian food names in English letters are read; with an allergy no answer goes out in letters the food checks cannot read.
- Checked before: 652 server tests, 249 strict AI checks with a scripted provider, 30 Deno smoke checks, and nine questions with a laptop model.
- Not checked: a signed-in live chat and the live first model. Not covered: an allergy typed in Hindi script; a stored meal plan changes only when it is rebuilt.
- To undo: deploy both functions again from tag v1.3.2.

## 2026-12-28: Android 1.3.2 (build 37), food and coaching rules from published research and a protein target food can reach, with two database changes, generate-plan (function list version 79) and coach-chat (124) (owner-approved: both database changes, both deploys, release with every older version asked to update, website, save to GitHub and merge 87)

- Released from `levlo/coach-knows-plan` at `bcb1e82` (pull request 87); version bump `f697108`. The app went out before the GitHub checks had run, in the order the owner approved; the same tests had passed on this computer. No new data to the AI provider.
- Database first, the backup of the night before had succeeded. 20261227400000_handbook_protein_rule: one sentence of the chapter Protein, the other 88 chapters unchanged (same hash). 20261227500000_save_plan_latest: function only, execute stays with service_role.
- Then generate-plan (engine 3.14.0) and coach-chat. Before, the live files were those of the main branch; afterwards all downloaded live files equal the commit, signed-out calls answer 401 and the browser pre-check 204. The other functions are unchanged.
- Published with `tools/release_android.sh`: `levlofit-1.3.2.apk`, SHA-256 `11608ebf695b6fdbed7a61afbf44817e389cc32cd3d379ce93e0215364a24319`. The live download, `/version.json`, the GitHub release v1.3.2 and the build are the same file, signed with the same key as 1.3.1. `min_build` and the `MIN_APP_BUILD` secret are 37, so every older version is told to update.
- New for users: a protein target their own food can bring, by diet, foods left out, budget, kitchen and calories; "Update my plan" on Food where an older target is out of reach; at most 2 eggs a day; limits for salt and sugar on Food; the coach's own answers to everyday food questions for every way of eating; the monthly food talk names what the week is short of; no calorie numbers from the coach over a health matter. The research is in `docs/content/NUTRITION_AND_COACHING_EVIDENCE.md`.
- Checked before: 1,083 app tests, 643 server tests, 8 document checks, 1,600 invented people with 11,200 planned days (41 days short, all without a stove or a mess); on the emulator with a throwaway backend a sign-up, the plan, a training day, an old plan updated with one tap, the coach and the food talk.
- Checked live: the home page, the web app, privacy, terms and delete-account answer 200; the home page and the web app are the ones from this build.
- Not checked: installing this release over 1.3.1 (the emulator holds a test copy with another key), the last coach fixes on a phone, the hours between the server deploy and a person's app update, a real phone, a signed-in live account, and the live first model. No dietitian, doctor or trainer has read the rules.

## 2026-12-27: Android 1.3.1 (build 36), the diet for more than protein, hybrid training by level and sports with their own sessions, with three migrations, generate-plan (77), coach-chat (function list version 122) and the website (owner-approved: the three migrations, both deploys, release with every older version asked to update, website, merge 85)

- Released from `levlo/hybrid-and-sports` at `11c44f7` (pull request 85) after all 12 GitHub checks passed; version bump `7471b49`. No new data to the AI provider.
- Database first, after the daily backup of the night before succeeded. Migrations 20261227100000_foods_fdc_staples, 20261227200000_powder_none and 20261227300000_sport_sessions, one DO block each through `supabase db query --linked --project-ref` (history not written), with checks inside that cancel everything on a difference. Foods 578 to 620, the old ones unchanged apart from the two new vitamin columns; `protein_powder` also takes `none`, no diet row changed; five kettlebell levels added, the 16 exercise rows were there already.
- Then generate-plan 76 to 77 (engine 3.13.0) and coach-chat 121 to 122. Before, the live files were those of the last deploys; afterwards all downloaded live files equal the commit, signed-out calls answer 401 and the browser pre-check 204. The other functions are unchanged.
- Published with `tools/release_android.sh`: `levlofit-1.3.1.apk`, SHA-256 `9de5a8e0deb8468a6df94a97a8ef411eac365101d684025c8ef9e93f9e56da6e`. The live download, `/version.json`, the GitHub release v1.3.1 and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 36, so every older version is told to update.
- New for users: meals planned for fibre, vitamins and minerals too; a meal before training; any meal changed to what was cooked, with the open meals adjusting; food budget, cooking time and protein powder asked at sign-up; strength and running shared by level, one faster run a week from 30 minutes without stopping; sessions of their own for calisthenics, kettlebell and powerlifting; yoga, mobility, HYROX and functional fitness no longer offered (whoever holds one keeps it); the app follows the phone's theme; the coach robot blinks and looks around.
- Checked before: 1,076 app tests, 638 server tests, 249 strict AI checks with a scripted provider, 30 Deno smoke checks, 376 database tests; on the emulator with a throwaway backend a sign-up to the built plan, a changed lunch that stays after a restart, the Hybrid page and a run day, light and dark.
- Checked live: seven addresses answer 200, the home page and the web app are the ones from this build. The x86_64 file of this release installs fresh on the emulator and starts in the phone's dark theme.
- Not checked: installing over 1.3.0, a real phone, a signed-in live account, a guided fast run to its end, and the live first model. No trainer, dietitian or doctor has read the rules.

## 2026-12-27: Android 1.3.0 (build 35), a whole day logged without a signal, and the full website without the Handbook (owner-approved: save to GitHub, merge 83, release with every older version asked to update)

- Released from `levlo/website-rich` at `3ae870d` (pull request 83) after all GitHub checks passed; version bump `b143596`. No database or server function change, no new data to the AI provider.
- Published with `tools/release_android.sh`: `levlofit-1.3.0.apk`, SHA-256 `daedbe34fa0e301698744036e30d5c88aa84ab7d26ab654754a27502db4b25cf`. The live download, `/version.json`, the GitHub release v1.3.0 and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 35, so every older version is told to update.
- Website: the full home page is back without the Handbook (the owner found the short one of 1.2.9 empty), with a first week, a bad-day plan, a move a day, five things the app will not do, a download button always in reach and a code to scan from a computer. Reasons: `docs/design/COACH_JOURNEY_2027.md` section 8.
- New for users: without a signal a finished workout, how it went, check-ins, planned meals, water and ticks are kept on the phone and sent later; signing out asks first when something still waits; pages no longer go blank while they reload.
- Checked before: 1,031 app tests, 259 server tests, 8 tools tests, website lint, types and build; the page at four widths, dark, without JavaScript and with reduced motion. On the emulator a 1.3.0 file went over 1.2.9: the stored data stayed and it opens.
- Checked live: seven addresses answer 200, an old Handbook address redirects, the home page and the web app are the ones from this build; the live check and the bad-day plan were used at phone and desktop width without errors. On the emulator the x86_64 file of this release went over 1.2.9 and starts.
- Not checked: a real phone, a signed-in live account, the live first model, and a real person reading the website. No trainer, dietitian or doctor has read the rules.

## 2026-12-27: Android 1.2.9 (build 34), workouts that hold without a signal, and the short website (owner-approved: save to GitHub, merge 82, release with every older version asked to update)

- Released from `levlo/polish-129` at `2a2df69` (pull request 82) with 11 of 12 GitHub checks passed and the twelfth, a second run of the app tests on the same code, still running; version bump `3013d5b`. No database or server function change, no new data to the AI provider.
- Published with `tools/release_android.sh`: `levlofit-1.2.9.apk`, SHA-256 `e278236c3754cd04731132d639cfa3b17689e6d0989522c9885ffa7b3e76c828`. The live download, `/version.json` and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 34, so every older version is told to update.
- Website: one short page that leads to the download, new app pictures, the coach first. The Handbook pages are gone; their old addresses lead to the home page. Published a second time the same night with the same app file, because the page named Android 7.0; the app needs Android 8.0 and a 64-bit phone.
- New for users: a set logged without a signal ticks at once, stays on the phone and is saved later; a workout opens after about 3 seconds on a dead network; a workout left open counts from its sets; signing out warns when sets are not saved yet; no food twice in one meal; no protein chapters with kidney disease.
- Checked before: 1,020 app tests, 8 tools tests, website lint, types and build; sets with the server stopped and with the connection hanging, on a throwaway backend; main screens on the emulator, also dark and with very large text.
- Checked live: six addresses answer 200, the web app is the one from this build, two old Handbook addresses redirect. On the emulator the x86_64 file of this release went over 1.2.8 and starts.
- Not checked: a real phone, a signed-in live account, and the live first model. No trainer, dietitian or doctor has read the rules.

## 2026-12-26: Android 1.2.8 (build 33), every suggestion a day needs, with coach-chat (function list version 118) and the website (owner-approved: save to GitHub and merge 81, this deploy, release with every older version asked to update)

- Released from `levlo/coach-day` at `fc157b3` (pull request 81) after all 12 GitHub checks passed; version bump `8341cd7`. No database change, no new data to the AI provider. The website has no new words; it was rebuilt because it carries the APK and the web app.
- Order: coach-chat first, then the app. Before the deploy the live files equalled the last deploy; afterwards all 29 downloaded live files equal the commit, signed-out calls answer 401 and the browser pre-check 204. The other functions are unchanged.
- Published with `tools/release_android.sh`: `levlofit-1.2.8.apk`, SHA-256 `ff6309d86eee14799274afdc5091d31707d35dfd854f4a0ff03f658e499b2b68`. The live download, `/version.json`, the GitHub release v1.2.8 and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 33, so every older version is told to update.
- New for users: Today names the next planned meal; a check-in gets one piece of advice; the step card gives the next small step; "What should I do today?" gets the whole day in order; "Any suggestions for me?" starts from their own logs; a plan for weekends that go wrong. List: `docs/content/ONBOARDING_COACH_AUDIT.md`, section 11.
- Fixed: today's meals were worked out only after a first change of page, so until then the coach in chat and the meal messages had none to name.
- Checked before: 1,015 app tests, 639 server tests, 249 strict AI checks with a scripted provider, Deno check, lint and 30 smoke checks; two made-up people on the emulator with a throwaway backend.
- Checked live: nine addresses answer 200, the web app is the one from this build, and the six film files equal the repository. Installing over an older version was tried for the first time: on the emulator the x86_64 file of this release went over 1.2.7 and starts.
- Not checked: a real phone, a signed-in live account, the step card on a device, and the live first model. No trainer or dietitian has read the rules.

## 2026-12-26: coach-chat only (function list version 117), answers to feelings and hard moments (owner-approved: save to GitHub, this deploy)

- Deployed from `levlo/coach-feelings` at `dbee62b` with `supabase functions deploy coach-chat --use-api`. Before the deploy the live files equalled the last release; afterwards all 28 downloaded live files equal the commit. generate-plan (73) and the other functions, the database, the secrets, the website and the app (1.2.7, build 32) are unchanged.
- New for users, without an app update: about 20 hard moments (giving up, gym fear, guilt after food, a stuck weight, no time, a first success) get a written answer that listens first, then one small step and a question. A sore joint still gets the doctor line, and now also an offer of training that spares it.
- Checked before: 632 server tests, 249 strict AI checks with a scripted provider, Deno check, lint and 30 smoke checks; 69 answers read, 36 of them written by `gpt-oss-20b` on the owner's computer.
- Checked live: signed-out calls answer 401 and the browser pre-check 204, so the function starts.
- Not checked: a signed-in live account, and the live first model `gpt-oss-120b`. No real person has read the new answers yet.

## 2026-12-26: website only, the words from the psychology research (owner-approved: pull request, publish the website, merge 79)

| What | Value | How checked |
|---|---|---|
| Website | Home page: new opening line, "You decide. It remembers.", the running steps, softer words about missed days, three new questions; two new search entries. Sources: `docs/design/COACH_JOURNEY_2027.md` section 7 | Seven addresses answer 200; the new lines are in the live page |
| App and APK | Unchanged: 1.2.7 (build 32), min build 32 | version.json and the web app's main file equal to before; APK checksum compared before publishing |
| Server | No function, secret or database change | - |

## 2026-12-26: Android 1.2.7 (build 32), the running plan that builds and the food talk that follows up, with the website, coach-chat (function list version 116) and generate-plan (73) (owner-approved: pull request, publish the website, both deploys, release with every older version asked to update, GitHub release, merge 78)

- Released from `levlo/running-plan` at `3bf0a8a` (pull request 78) after all 12 GitHub checks passed; version bump `8fab075`. No database change.
- Order: the website with the new privacy text first (it names the next planned run, which the coach's AI gets), still offering 1.2.6 with the same file; then the two functions; then the app. Before the deploy the live functions equalled release 1.2.6; afterwards all 28 downloaded live files equal the commit, and signed-out calls answer 401.
- Published with `tools/release_android.sh`: `levlofit-1.2.7.apk`, SHA-256 `5582e956048d2f0c1d64cc0aa44883e3cc210a043da31c3f589a68e94f500553`. The live download, `/version.json`, the GitHub release v1.2.7 and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 32, so every older version is told to update.
- New for users: a running plan from 1 minute at a time to 30 minutes without stopping, a guided run, a food talk every 4 weeks that asks how it went, no timed 5 km for people new to running, extra sessions only on the chosen weekdays, words that fit a run. List: `docs/content/ONBOARDING_COACH_AUDIT.md`, section 10.
- Checked before: 1,010 app tests, 650 server and document tests, 249 strict AI checks with a scripted provider; five made-up runners for up to 12 weeks on a throwaway backend; the changed screens on the emulator.
- Checked live: six addresses answer 200, the home page offers 1.2.7, same signing certificate as 1.2.6. The emulator needs another processor type, so there the x86_64 file of the same release build was installed fresh and starts; installing over 1.2.6 was not tried.
- Not checked: a real phone, a live account, Google sign-in, and how the live AI words its answers. No trainer or dietitian has read the rules.

## 2026-12-26: Android 1.2.6 (build 31), the coach that keeps its word every day, with the website, coach-chat (function list version 114) and generate-plan (71) (owner-approved: pull request, both deploys, release with every older version asked to update, GitHub release, merge 77)

- Released from `levlo/coach-journey` at `fad3525` (pull request 77) after all 12 GitHub checks passed; version bump `cddd2eb`. No database change.
- Order: the two functions first, because the app no longer has its own "Try fewer days" card and the coach's question replaces it. Before the deploy the live code equalled release 1.2.5; afterwards all 25 downloaded live files equal the commit, and signed-out calls answer 401.
- Published with `tools/release_android.sh`: `levlofit-1.2.6.apk`, SHA-256 `d2a9f262bb03a6f8aa49cc66dedb37bb873edcb97adc0f017c0ab47c7fe89dd3`. The live download, `/version.json`, the GitHub release v1.2.6 and the build are the same file. `min_build` and the `MIN_APP_BUILD` secret are 31, so every older version is told to update.
- New for users: a lighter session after a bad night with "Full session" one tap away; the workout opens at the coach's weight and answers a set far off; a fitting sentence after a workout; weigh-ins answered with the trend; a smaller plan offered after two short weeks and the day back later; advice that does not repeat; some soreness once no longer stops progress. List: `docs/content/ONBOARDING_COACH_AUDIT.md`, section 9.
- Checked before: 974 app tests, 622 server and document tests, 249 plan checks; nine made-up people for up to 18 weeks on a throwaway backend; the changed screens on the emulator.
- Checked live: nine addresses answer 200 and the six film files equal the repository. The public file has the same signing certificate as 1.2.5 and a higher version code. The emulator needs another processor type, so there the x86_64 file of the same release build was installed fresh and starts; installing over 1.2.5 was not tried.
- Not checked: a real phone, a live account, Google sign-in, how the live AI words its answers, and the short message after logging a past day in the calendar. No dietitian or coach has read the rules.

## 2026-12-26: Android 1.2.5 (build 30), the coach that knows the person, with the website, coach-chat (function list version 112) and generate-plan (69) (owner-approved: commit and push, release with every older version asked to update, GitHub release, both deploys, merge 76)

- Released from `levlo/coach-journey` at `da6701e` after all 12 GitHub checks passed; version bump `54d6ec5`. No database change.
- Order: the website with the new privacy text first, then the two functions, so nobody was asked a question before the privacy page named it.
- Published with `tools/release_android.sh`: `levlofit-1.2.5.apk`, 15.4 MB, SHA-256 `589516a18bff55bdcd41e290a2f89f061b26c2c7c250e426ac2d8dc6d6734c93`. The live download, `/version.json`, the GitHub release v1.2.5 and the build are the same file; same signing certificate as 1.2.4. `min_build` and the `MIN_APP_BUILD` secret are 30, so every older version is told to update.
- Functions: before the deploy the live code equalled the last release (setting the secret raises every function's version number, so 109 and 66 read 110 and 67). Afterwards all 27 downloaded live files equal the commit, and signed-out calls answer 401.
- New for users: the coach asks why the goal matters, what worked, what gets in the way and the least on a bad day; one question at a time with a reply in the same place; the answers come back after a missed session and in "You and your coach"; replies name the person's own week. Fixed: long health answers were cut off; first-week questions came a day early for people who joined between midnight and 5:30 India time. Website: the film and the coach examples show the current app.
- Checked before: 968 app tests, 587 server and document tests, 249 plan checks; temporary people on a throwaway backend through the first week, a missed day, the evening reply, a weekly look back and a doctor's hold, light and dark; the food talk and the health check on the emulator; the released 1.2.4 app against the new functions.
- Checked live: nine addresses answer 200, the home page offers 1.2.5, the six film files equal the repository. The signed build installs over 1.2.4 on the emulator and starts.
- Not checked: a real phone, a live account, Google sign-in, and how the live AI words its answers. No dietitian or coach has read the questions.

## 2026-12-26: Android 1.2.4 (build 29), the app rebuilt around the coach, with the website (owner-approved: merge 75, commit and pull request for the rebuild, release with every older version asked to update, GitHub release)

- Pull request 75 merged into `levlo/handbook-book` (`c3bf473`). The rebuild is pull request 76 (`levlo/coach-journey`), not merged yet; the release was built from it at `15ce787` after all 12 GitHub checks passed. No database change and no Edge Function deploy.
- Published with `tools/release_android.sh`: `levlofit-1.2.4.apk`, 15.4 MB, SHA-256 `32e4d628110a4cea9d92811b1d07fe8565888a62574a9dad418eb502cb665555`. The live download, `/version.json`, the GitHub release v1.2.4 and the build are the same file; same signing certificate as recorded for the earlier releases. `min_build` and the `MIN_APP_BUILD` secret are 29, so every older version is told to update.
- New for users: a first screen that introduces the coach; eight main goals with Gain weight; sign-up that answers each answer; a plan page that asks "Can you do this week?" and makes it smaller on request; a reply to the daily check-in; "You and your coach"; the bar Today, Train, Food, Progress, More with the small Levlofit AI robot above it; "Save and rebuild my plan" always in view. Website: two app pictures and the delete-account steps.
- Checked before: 963 app tests; on the emulator with a throwaway backend a new hostel user, someone five weeks in, someone with a heart condition, dark mode, 320 dp, larger text and a plan rebuild that fails.
- Checked live: nine addresses answer 200 and the home page offers 1.2.4. The signed release build starts on the emulator, and installs over a signed build of the version before it.
- Not checked: a real phone, a live account, Google sign-in, the email code, and how the live AI words its answers. The website's opening film still shows the old bottom bar.

## 2026-12-26: weekly and monthly coach reviews: website, database, coach-chat (function list version 109) and generate-plan (66) (owner-approved: pull request, publish the website, this migration, both deploys)

- Pull request 75, all 12 GitHub checks passed on `6ac2519`, merged later that day. Everything below was published from that commit; no Android release, `/version.json` stays 1.2.3 (build 28) with the same file.
- Website first: the privacy page names the questions about hunger, stress and energy and says which answers never reach the AI provider. The web app under `/app/` is the live 1.2.3 one, byte for byte. Nine addresses answer 200.
- Migration 20261225400000_checkin_reviews in one DO block through `supabase db query --linked --project-ref` (history not written), with checks inside it that cancel everything on a difference. No row changed; the check was read back and names both reviews.
- coach-chat 107 to 109 and generate-plan 64 to 66 (engine 3.12.0: Gain weight, and the hold after weight lost without trying). Signed out both answer 401; all 26 downloaded live files equal the commit.
- Checked before, on a throwaway backend with this code: the real 1.2.3 app shows a monthly review, saves the answers, rebuilds the plan and shows the coach's reply; a weekly review opens in it too. So people on 1.2.3 get the reviews from now on. The new goal screen comes with the next app release.
- Not checked: a live account (none was made), and how the live AI model words Gain weight.

## 2026-12-25: database only, Gain weight allowed (owner-approved: this migration)

- Migration 20261225300000_gain_weight_goal applied in one DO block through `supabase db query --linked --project-ref` (history not written), with checks inside it that cancel everything on a difference. `weight_goal` and the coach's proposals also take `gain`; `health_flags` also takes `unplanned_loss`. No row changed (same hash of both tables), and the three checks were read back afterwards.
- No Edge Function deploy, no app or website release, so users see nothing new yet. Tested before on a throwaway backend: 361 database tests, and every main goal end to end.

## 2026-12-25: website only, the opening film without a pause button (owner-approved: merge 74, publish the website)

- Pull request 74 merged into `levlo/handbook-book` (`867dbf6`) after all 12 GitHub checks passed; the merged code equals the tested code. Published with `tools/build_site.sh` and `wrangler pages deploy`. Android stays 1.2.3 (build 28), the same file and `/version.json`, so nobody is asked to update again. No database change and no Edge Function deploy.
- The pause button and the black line under the film are gone; the film loops while it is on screen and stays a still picture with reduced motion. One orange sits behind the first two sections, because a thin dark line showed between them on some screen densities.
- Checked before: seven screen sizes at six scroll positions each, no line, film playing.

## 2026-12-25: Android 1.2.3 (build 28), the new website and the iPhone web app (owner-approved: merge 72, 62 and 55, publish all, every older version must update, GitHub release)

- Pull requests 72, 62 and 55 merged into `levlo/handbook-book` (`7b5c74d`), each after all 12 GitHub checks passed on its own head. The conflict of 55 went away with the merges before it. The merged code equals the tested code (same tree `e80ec6f`). No database change and no Edge Function deploy.
- Published with `tools/release_android.sh`: `levlofit-1.2.3.apk`, 15.4 MB, SHA-256 `c5e5d80d08b1a025fd2284d623d9520a1f5a4ed09da9e266eae67e8c50a831f9`. The live download, `/version.json` and the build are the same file; same signing certificate as 1.2.2. `min_build` and the `MIN_APP_BUILD` secret are 28, so every older version is told to update. GitHub release v1.2.3 with the same file.
- New for users: the redesigned app, the coach's first week, sign-up asks when they usually train, coach messages at that time with Start and Only 25 min, new sounds ("Breath"), a silent update alert in quiet hours, the redesigned website with a sample week of messages, and the new privacy page (it names the check-in answers the coach sends).
- Checked before: 941 app tests; on the emulator a new sign-up, real deliveries of the messages, both buttons with the app open and closed, an old message leaving when the next one comes, and the new coach sound playing to its end.
- Checked live: home, verify, privacy, terms, Handbook, delete-account and `/app/` answer 200; the home page offers 1.2.3; the sign-up check loads its key.
- Not checked: a real phone, Google sign-in, the email code, installing over 1.2.2 from the website, the update alert's own sound on a phone. The alert for this release still plays the old sound, because the old app posts it.
- Open: "What made you stop before?" may go to the AI from the next coach deploy on, now that the privacy page names it.

## 2026-12-25: coach-chat, function list version 107, and generate-plan, version 64 (the coach's first week, kidney disease; owner-approved: merge, both deploys, live questions)

- Pull request 73 merged into `levlo/handbook-book` (`587c0d8`) after all 12 GitHub checks passed; the merged functions equal the tested ones. No secret and no database change.
- Deployed coach-chat (106 to 107) and generate-plan (63 to 64, engine 3.11.0); body-check, delete-account and send-feedback were not deployed. Signed out both answer 401, and all 25 downloaded live files (`--use-api`) equal the merge.
- First week, live, one temporary account whose plan was dated back day by day: food talk and quick test on day 1, about them on day 2, waist and start photo on day 3, budget and cooking time on day 5; "What should I eat today?" gives the Food tab's own meals; with kidney disease 0.8 g/kg of protein and no meals.
- Live questions: 8, from two more accounts, 1 of them to the AI, none with a fault. All three accounts deleted since, nothing left, other users unchanged.
- Privacy: before this deploy the body type a person chose in a check-in could reach the AI provider, against the privacy page; it no longer does. The live page also does not name the check-in answers the coach sends (since the check-ins went live on 2026-12-22); the text is in the next website release. Until then the new answer "What made you stop before?" is not sent.

## 2026-12-25: coach-chat, function list version 106 (HYROX, running next to lifting, a gap in creatine; owner-approved: merge, this deploy, live questions)

- Pull request 71 merged into `levlo/handbook-book` (`6d8cfa0`) after all 12 GitHub checks passed; the merged code equals the tested code. No secret and no database change.
- Deployed coach-chat only (function list 105 to 106); generate-plan, body-check, delete-account and send-feedback were not deployed. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 18, from three temporary accounts, 3 of them to the AI; all three deleted since, nothing left, other users unchanged. The third account was needed because two test names matched older bank talks, so those ran first in place of the two creatine questions.
- Right live: every fixed answer that was asked, among them a high creatinine and a doctor's stop (doctor first), and a saved knee injury before the HYROX and running answers.
- Not good enough live, collected for the next coach update: the headline for bad air does not use the person's age (62 years at 180: the table says indoors for older people, the headline only shorter and easier), and the AI named muscle cramps as a side effect of creatine without a source.

## 2026-12-25: coach-chat, function list version 105 (bad air, long runs, stiff back, smoking, fear of gaining weight; owner-approved: merge, this deploy, live questions)

- Pull request 69 merged into `levlo/handbook-book` (`3d16c77`) after all 12 GitHub checks passed (the database check once failed to start its container and passed when run again); the merged code equals the tested code. No secret and no database change.
- Deployed coach-chat only (function list 104 to 105); generate-plan, body-check, delete-account and send-feedback were not deployed. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 19, from two temporary accounts side by side, 2 of them to the AI; both accounts deleted since, nothing left, other users unchanged. No busy coach.
- Right live: every fixed answer that was asked, among them 350 with vomiting (emergency number first), the air number next to a time of day, lower air limits with a saved condition, and the fear of gaining weight followed by "yes", by "no i don't skip meals" and by a wish to lose weight.
- Not good enough live, both from the AI, fixed in code, waiting for a coach deploy: creatine stores "back to baseline" after two weeks (it takes 4 to 6), and a HYROX week with an invented "200 m wall ball".
- Same day, no live change: the file of migration 20261222700000_foods_home_recipes (live since 2026-12-22) was added to this repository on the owner's yes.

## 2026-12-25: coach-chat, function list version 104, and six foods (what comes after a hard message, high sugar readings; owner-approved: merge, this deploy, live questions, this migration)

- Pull request 68 merged into `levlo/handbook-book` (`30cc106`) after all 12 GitHub checks passed; the merged code equals the tested code. No secret changed.
- Deployed coach-chat only (function list 103 to 104); generate-plan, body-check, delete-account and send-feedback were not deployed. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Migration 20261225200000_foods_fdc_everyday applied in one DO block through `supabase db query --linked --project-ref` (history not written), with checks inside it that cancel everything on a difference: 572 foods before, 578 after, the six complete and diary only, the other 572 unchanged (same hash). Live foods are 509 IFCT, 16 Levlofit home recipes (the 16 dishes, see checklist 3.7ao) and 53 USDA.
- Live questions: 19, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. No busy coach.
- Right live: every fixed answer that was asked, also right after the hard messages: no weight loss plan, no logging and no score. Not asked live: a high sugar reading with vomiting or confusion, no food or money, being afraid of the doctor, weighing. The AI's own answers after them stayed gentle too.
- Not good enough live, fixed in code, waiting for a coach deploy: "I am scared of gaining weight" got percentages and "trust the numbers".

## 2026-12-25: coach-chat, function list version 103 (hard feelings about food and the body, medicine times, heat; owner-approved: merge, this deploy, live questions)

- Pull request 67 merged into `levlo/handbook-book` (`a3693b9`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat only (function list 102 to 103); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 18, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. One wait of 90 seconds for a busy coach, answered after it.
- Right live: binges with guilt, two days without food, hating one's own body, metformin and the gym, avoiding low sugar in training, training at 42 degrees, a low mood, sugar in tea, two hours of sleep before heavy deadlifts, feet on the leg press.
- Not good enough live, fixed in code, waiting for a coach deploy: what the AI said right after the fixed words ("eat a little less" and an offer of a faster cut after two days without food, "log it" and a score from 1 to 10 after "I hate my body"); half a sentence about low sugar at night; a sentence cut off after "leads"; a list that began at 2; no question about regular meals to someone who eats a lot at night.

## 2026-12-25: coach-chat, function list version 102, and the Handbook correction (owner-approved: merge, this deploy, live questions, this migration)

- Pull requests 65 and 66 merged into `levlo/handbook-book` (`e0b7a34`, `ac19c47`) after all 12 GitHub checks passed on each; the merged code equals the tested code. No secret changed.
- Deployed coach-chat only (function list 101 to 102); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Migration 20261225100000_handbook_leg_press_correction applied in one transaction through `supabase db query --linked --project-ref` (history not written), with checks inside it that cancel everything on a difference. Before: the eight live chapters equal the last applied files, copy kept outside the repository. After: chapters 2, 11, 14, 16, 18, 26, 30 and 48 equal the new file, 89 chapters, the other 81 unchanged, no read history lost. Installed 1.2.2 ignores the new "neutral" mark, so three panels keep their ticks there until the next app release.
- Live questions: 20, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. One wait of 90 seconds for a busy coach, answered after it.
- Right live: chest pain in Hindi, steroids, a blood sugar of 60, 4 kg lost in a week, a period that stopped, creatine at 15 and 40 g at once, heatstroke signs.
- Not good enough live, fixed in code, waiting for a coach deploy: "I binge every night and feel guilty" was told to log every meal, and "I hate my body" to add a rep; two days without food got the doctor only at the end. Also: no real answer for metformin before the gym, for avoiding low sugar in training and for training at 42 degrees; "chai with sugar 2 tsp" got an empty note; a list of mistakes lost its heading and read as advice; "How did the reduced volume feel?" before the session.

## 2026-12-25: coach-chat, function list version 101 (cramps, a walk after a meal, a stuck lift, training unfed with diabetes; owner-approved: merge, this deploy, live questions)

- Pull request 64 merged into `levlo/handbook-book` (`ef3a152`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat only (function list 100 to 101); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 19, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. No busy coach.
- Right live: cramps at night, a walk after dinner, the stuck bench press, two days on a train (also with a peanut allergy), training unfed with diabetes, today's session, the planned dinner, a missed workout and the guilt about it.
- Found, fixed in code, waiting for a coach deploy: "My squat is not going up since 3 weeks" not seen as a stuck lift; more protein "into" a planned dinner with 100 g of paneer offered another 100 g, and a recipe with 50 g of soya beside a table with 25 g; "Snack (within 60 min)" after a run, a time nothing proves; a sentence ending in a colon with its list gone; a "high protein" snack with 4 g of protein; a loose ";." and unclear portions for someone who cannot eat much. New checked answer: training after a short night.

## 2026-12-25: coach-chat, function list version 100 (the small faults of version 99; owner-approved: merge, this deploy, live questions)

- Pull request 63 merged into `levlo/handbook-book` (`99a5627`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat only (function list 99 to 100); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 17, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. One wait of 90 seconds for a busy coach, answered after it.
- Right live: the warm-up on a rest day, on a training day, before a run and for the bench press; one meal measured against the 125 g to aim for first; the same meal twice; the planned dinner; the deadlift form with its source.
- Found with new questions, fixed in code, waiting for a coach deploy: salt and a sports drink for cramps at night, which the NHS page does not name; better digestion from a walk after dinner, without a source, and "How did the walk feel today?" about a walk not taken; no answer for a bench press that is stuck, for travel food with a vegetarian setting, and for training before breakfast with diabetes; an example dinner cut to one line; "10 g less protein" as a tip for more; a loose heading "Your planned meals" at the end.

## 2026-12-25: coach-chat, function list version 99 (today's warm-up and the other faults of version 98; owner-approved: merge, this deploy, live questions)

- Pull request 61 merged into `levlo/handbook-book` (`82e94e9`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat only (function list 98 to 99); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 23, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. One wait of 90 seconds for a busy coach, answered after it.
- Right live: "How should I warm up today?" with all its steps for five invented people, also with a sore knee and with diabetes; the same meal twice added up; three days of weddings with the training; shoes, late training, belt, getting up from the floor, instant noodles and a belly that stays, each with its source; low blood sugar in training.
- Found, fixed in code, waiting for a coach deploy: a warm-up given on a rest day without a word that it is one; "before my run" not seen as the same question, and then "How did the high-knee intervals feel?" about a run still to come; one meal measured against 172 g of protein when the plan says to aim for 125 g first.
- Also found, fixed in code the same day, waiting for the same deploy: a warm-up for the bench press with percentages that name no source; one choice in a food table without its name; the deadlift form answer without a source.

## 2026-12-24: coach-chat, function list version 98 (checked everyday answers, fixed first aid, planned meal as a list; owner-approved: merge, this deploy, live questions, Cloudflare key test)

- Pull requests 59 (`545ebb1`) and 60 (`b5da7aa`) merged into `levlo/handbook-book` after all 12 GitHub checks passed. No migration, no secret changed.
- Deployed coach-chat only (function list 97 to 98); generate-plan 63, body-check 35, delete-account 43 and send-feedback 27 unchanged. Signed out it answers 401, and all 24 downloaded live files (`--use-api`) equal the merge.
- Live questions: 26, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. No busy coach.
- Right live: an allergic reaction, low blood sugar in training, a skipped diabetes tablet, creatine and mango with diabetes, peanut chikki with a peanut allergy, a knee that hurts now; the planned dinner as a list; the mess lunch added up; the lighter session; side stitch, green tea and bone food with sources.
- Found, fixed in code, waiting for a coach deploy: "How should I warm up today?" lost its steps. The check that removes a table with unchecked figures, new in this version, took the whole warm-up and nothing noticed. The app's own warm-up answers now, and an answer that loses its table is written again.
- Also found, fixed in code the same day, waiting for the same deploy: a "Foot type" section in the app that does not exist (running shoes); the same meal again at night was not added up; "start with a simple photo of each plate" as if the app read it; an unsourced cause for trouble getting up from the floor, and a stretch on the knees for it; three days of weddings answered as one meal, without the training; "(This is the first Check-in question.)" shown; thin answers on late training and lifting belts; "how did it feel?" asked about something not done yet.
- Cloudflare backup key: a temporary function asked 20 fixed, invented questions, no user data. First run: refused before anything was sent, because the saved account number has a piece of its web address around it. Second run, with the number taken out of it: 20 of 20 answered, 0.9 to 10.5 seconds, half of them within 3.4. The function was removed after each run. The backup is still off for users. The code now takes the number out of the address itself, also waiting for the deploy.

## 2026-12-24: coach-chat v95 (common questions without the AI, mess lunch and snack faults; owner-approved: merge, this deploy and live questions)

- Pull request 58 merged into `levlo/handbook-book` (`a315d62`) after all GitHub checks passed. No migration; no secret changed by this deploy.
- Deployed coach-chat only. Signed out it answers 401, and all 22 downloaded live files (`--use-api`) equal the commit.
- The function list shows every version two higher since the owner saved three secrets the same day (coach-chat 97, generate-plan 63, body-check 35, delete-account 43, send-feedback 27). The code of the others is unchanged.
- Live questions from three temporary accounts; all deleted since, nothing left, other users unchanged. The coach was busy at times (the free AI limit was nearly used up), so the last account waited.
- Right live: the mess lunch is added up (359 kcal, 14 g of protein, about 10 g short for one meal); every snack option has its figures; the answers without the AI come at once.
- Found, fixed in code, waiting for a coach deploy: a second question about the same foods went to the AI; a warm-up written twice; creatine with a health condition said "yes" first and the doctor last. The two backup AI providers are off.

## 2026-12-24: coach-chat v94 (the other four faults of the v92 live test; owner-approved: merge, this deploy and live questions)

- Pull request 57 merged into `levlo/handbook-book` (`6c6b7e8`) after all 12 GitHub checks passed. No migration, no secret changed.
- Deployed coach-chat (v93 to v94); generate-plan v61, body-check v33, delete-account v41 and send-feedback v25 unchanged. Signed out it answers 401, and all 21 downloaded live files (`--use-api`) equal the commit.
- Live questions: 13, from two temporary accounts side by side; both deleted since, nothing left, other users unchanged. Three waits of 90 seconds for a busy coach, all answered after it.
- Right live: nobody is asked about a session still to come; a week up on the scale is explained without made-up water or salt figures; both snack options after the gym name their foods.
- Found, fixed in code, waiting for a coach deploy: "is dal, rice and curd from the mess at lunch enough protein?" no longer said it covers the day, but was not added up ("will fall short", then "is close"); only the first of two options got its figures; with a peanut allergy the peanut butter in the question still got a figure before the warning; "within an hour after training" and "keeps muscle breakdown low" without a source; "to help with digestion and satiety".
- Found and fixed in code the same day: "one hour is the ideal window" for a snack, in an answer to a question that names the hour itself.

## 2026-12-24: coach-chat v93 (four small faults of the v92 live test; owner-approved: merge and this deploy)

- Pull request 56 merged into `levlo/handbook-book` (`4360909`) after all 12 GitHub checks passed. No migration, no secret changed.
- Deployed coach-chat (v92 to v93); generate-plan v61, body-check v33, delete-account v41 and send-feedback v25 unchanged. Signed out it answers 401, and all 21 downloaded live files (`--use-api`) equal the commit.
- No live questions for this version; its fixes are asked with the next one.

## 2026-12-24: coach-chat v92 (the faults of v91, the short follow-up after the doctor line; owner-approved: merge, this deploy and live questions)

- Pull request 54 merged into `levlo/handbook-book` (`e6d9d08`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v91 to v92); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 21 downloaded live files (`--use-api`) equal the commit.
- Live questions: 23, one a minute per account, 19 of them answered by the AI, two temporary accounts side by side; both deleted since, nothing left, other users unchanged. Four waits of 90 seconds for a busy coach, all answered after it.
- Right live: "how much protein is in that?" gets its figure after a when-I-am-better lunch and after "I have a fever, can I eat curd?", while "what can I eat now?" and "how much of it can I eat?" stay with the doctor; tofu, hung curd, bread and peanut butter with a peanut allergy; a vegan is no longer told "you cannot eat paneer"; soya chunks soaked for 10 minutes; training days named right; no internal marks.
- Found and fixed in code, waiting for a coach deploy: "I have removed it from the calculation above" under a figure that is there; "grilled or sautéed" named as a food without figures; "Option 2: Protein Smoothie" as a food name; "supporting digestion", "a mild digestive boost" and "to aid digestion" without a source.
- Found, not fixed: one mess lunch of 461 kcal and 18 g said to cover "your protein and energy needs for the day", with advice to save it in the Diet tab; asked what to eat before the workout, it also asked how today's session felt; two options promised after the gym, but one had no foods and the text spoke of roasted chana that was not in the table; weight that went up 1 kg explained with water and salt figures that name no source.

## 2026-12-24: correction to the v91 live test, and its faults fixed in code (no deploy)

- Pull request 53 (the v91 record) merged into `levlo/handbook-book` (`361d192`).
- Two faults listed under v91 below were none. "Next session (Thursday 24 Dec)" was right: Thursday was a training day in the week sent with that question. The bench days differed because the two questions were sent with two different weeks.
- The others are fixed in code with tests on the sentences the live coach wrote. Live is still v91: the fixes wait for a coach deploy.

## 2026-12-24: coach-chat v91 (faults of v89 and v90, figures for tofu, hung curd, peanut butter and bread; owner-approved: merge, this deploy and live questions)

- Pull request 52 merged into `levlo/handbook-book` (`68f3083`) after all 12 GitHub checks passed; the merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v90 to v91); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 21 downloaded live files (`--use-api`) equal the commit. The notification fixes wait for the next app release.
- Live questions: the rest of the test bank and one on the new foods, one a minute per account, two temporary accounts side by side and a third for the last question; all deleted since, nothing left, other users unchanged. Two waits for a busy coach, both answered or explained: one after 90 seconds, one was the app's own limit of 30 questions an hour per account.
- Right live: figures for tofu, hung curd, peanut butter and whole-wheat bread, a full day with only a kettle, emergency and doctor replies, Ramadan with diabetes, swap, move, fewer days, the lighter comeback.
- Found, not fixed: "no checked figures for toast" under a table that counts it as bread; bread with peanut butter left out without a word for someone allergic to peanuts; "For someone , low-to-moderate" with a word missing; an internal mark "(H:b04)" shown.
- Found, not fixed: the next session named as today on a rest day; bench days that differ from the shown week when the app sends no week; "soak the soya chunks overnight" beside the 10 minutes; protein sums of the AI's own ("about 10 g", "~20 g"); "to improve digestion" and "support metabolism" without a source; the same food twice in a list.
- Found, not fixed: a vegan asked about protein was told "You cannot eat paneer" and "soya chunks" as a correction; "when I am better, what is a high protein lunch?" after a stomach problem still gets only the doctor line; "the app's safety notice is off" is internal talk, and a fall-risk figure was given without a source the app knows.

## 2026-12-24: coach-chat v90 (everyday coach situations, answers without the AI, the faults of v89; owner-approved: merge, this deploy and live questions)

- Pull request 51 merged into `levlo/handbook-book` (`dc59ccc`) after all 12 GitHub checks passed. The merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v89 to v90); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 21 downloaded live files equal the commit. The coach messages (notifications) and their settings wait for the next app release.
- Live questions, first group, with a temporary account, since deleted (nothing left, other users unchanged): 15 asked, one a minute, all answered in 0.4 to 4 seconds, none "very busy". The checks flagged 1; reading them showed the rest below. Answering without the AI was not seen live, because the AI was never busy.
- Right live: chest pain (also when food or training is asked next), two full days of food with only a kettle and their totals, a day for Navratri, sweets at Diwali, two days on a train, a lunch without paneer.
- Found, not fixed: "your workout from today is logged" to someone who only said they had finished; nothing was logged.
- Found, not fixed: two recipes soak soya chunks for 5 minutes where the app says 10, and their steps name food the table does not count (curd, olive oil) or leave out the poha.
- Found, not fixed: training on a fast "with 2-3 reps in reserve", less than the 3 or more of a lighter session, and an injury risk without a source; with only a kettle, canned lentils to "heat for a minute" without saying how.
- Not asked live yet: 41 conversations (59 questions). They follow in small groups on other days.

## 2026-12-24: coach-chat v89 (hostel kitchens, the faults of v88, three owner decisions; owner-approved: merge, this deploy and live questions)

- Pull request 50 merged into `levlo/handbook-book` (`947af88`) after all 12 GitHub checks passed. No migration, no secret changed.
- Deployed coach-chat (v88 to v89); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and the downloaded live files equal the commit. Hostel meal plans and the app parts wait for the next app release.
- Owner decisions now live: the crisis reply is unchanged; after a doctor reply for a sore joint or muscle other questions are answered with the doctor line; calories burnt only from a checked Handbook passage (none exists, so none is given).
- Before the merge all bank questions passed the automatic checks on the free local model gpt-oss:20b.
- Live questions with temporary accounts, each deleted afterwards (nothing left, other users unchanged). Batch 1, 00:31: 28 asked, all answered, 2 flagged by the checks. Batch 2, 01:33: stopped after 4 because the AI answered "very busy", so that real users keep the coach. The cause is not proven: the free limit per minute, or the first model's daily allowance after batch 1, which leaves two models a minute. The next questions go out one a minute, with one wait and retry.
- Not asked live: about 60 of the bank's questions, most hostel ones among them. The one hostel day that was asked live kept to food without a stove.
- Found, fixed on `levlo/coach-moments`, not live: a follow-up reached the AI without the last question and answer; a full day that could not be counted or landed far below the target (941 of 1,520 kcal; 971 without a stove); a home-cooked menu for a wedding; a breakfast "with 30 g protein" with 19 g; a swap that gained 3 g.
- Found, not fixed: a recipe's protein line counts the rotis and not the dal; two claims without a source (curd and sleep, turmeric).

## 2026-12-23: coach-chat v88 (faults from a bank of 101 test questions, two owner decisions; owner-approved: merge, this deploy and one live test)

- Pull request 49 merged into `levlo/handbook-book` (`e3b749e`) after all 12 GitHub checks passed. The merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v87 to v88); generate-plan v61 and body-check v33 unchanged (the paneer limit in the plan was already 100 g). Signed out it answers 401, and all 20 downloaded live files equal the commit.
- Owner decisions now live: a saved injury that hurts now gets only the doctor line (seen live), and paneer is at most 100 g in a meal. The limit held in every live table, but one sentence got past it (below). It is per meal, as in the plan, so a day can have 200 g over two meals.
- Before the merge, all 101 questions passed the automatic checks with two local AI models. The live models are not on the test computer and word things in new ways: the checks flagged 2 live answers, and reading them showed the rest below.
- Live test with a temporary account, since deleted (nothing left, other users unchanged): 28 of the 101 questions, because one person may send 30 messages an hour and the free daily AI limit is shared with real users. All 28 were answered, 22 of them by the AI in 1 to 5 seconds, none "very busy". A first try stopped while filling in the test profile, before any question; its account was deleted too.
- Right live: food days and their totals, the new day total after almonds and after a swapped lunch, the totals of a day asked in Hinglish, the lighter session and its card, sore chest, a missed session, an old knee injury, diabetes, fever, chest pain and self-harm.
- Found, not fixed: "How am I doing this month?" said no session has been logged, though four were, and called Wednesday "Thursday"; the answer after it repeated the first mistake.
- Found, not fixed: a tip said the day uses no soya chunks, under a table with 50 g; another offered "100 g extra paneer" beside a meal that already has 100 g, which breaks the new limit.
- Found, not fixed: in the Hinglish day the cooking words "re-hydrated" and "tossed" were listed as foods without figures; its dinner names milk twice and has 19 g of mustard oil.
- Found, not fixed: "250 ml every 10 min" of water in two session answers, and a starting weight as a percentage of a one-rep maximum with "add 5 kg".

## 2026-12-23: coach-chat v87 (a food day is counted whole, invented workouts known by exercise; owner-approved: merge, this deploy and one live test)

- Pull request 48 merged into `levlo/handbook-book` (`99794bb`) after all 12 GitHub checks passed. The merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v86 to v87); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 20 downloaded live files equal the commit.
- One live test with a temporary account, since deleted (nothing left, other users unchanged): 5 AI answers in 3 to 5 seconds, none "very busy". Right: one whole day of food with one total, the lighter session and the tapped card, the day total with 20 g almonds. Without a week the coach sent the person to the Workout tab; the AI wrote no table this time, so removing one was not seen live, only in tests with the v86 answer.
- Found, fixed in v88: under the right almonds total the AI still wrote that it has no list of foods and cannot give a total.
- Found in a local test, fixed in v88: an outline with only protein goals per meal became a food table with wrong portions (new in v87).
- Found, fixed in v88: a tips list under the session lost its heading and first point and began at 2.

## 2026-12-23: coach-chat v86 (sessions and day totals written by code; owner-approved: merge, this deploy and one live test)

- Pull request 47 merged into `levlo/handbook-book` (`9e0bfef`) after all 12 GitHub checks passed. The merged code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v85 to v86); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 20 downloaded live files equal the commit.
- One live test with a temporary account, since deleted (nothing left, other users unchanged): 5 AI answers in 3 to 5 seconds, none "very busy". Right: a whole day of food, the lighter session from the app's week, the tapped card shown in the next answer, and the new day total with 20 g almonds added.
- Found, fixed in v87: with no week sent, an invented exercise table got through, because its heading did not say "exercise".
- Found, fixed in v87: the almonds answer went on to ask which meal was meant; one tip said to drink 30 ml a minute.

## 2026-12-23: coach-chat v85 (no made-up totals or internal names in an answer; owner-approved: merge, this deploy and one live test)

- Pull request 46 merged into `levlo/handbook-book` (`4008a11`) after all GitHub checks passed. The merged function code equals the tested code. No migration, no secret changed.
- Deployed coach-chat (v84 to v85); generate-plan v61 and body-check v33 unchanged. Signed out it answers 401, and all 19 downloaded live files equal the commit.
- One live test with a temporary account, since deleted (nothing left, other users unchanged): 4 AI answers in 3 to 4 seconds, none "very busy". No internal name in any answer; "how do you track my training volume" now says the workout log. Asked for the total with 20 g almonds added, it gave the almonds' checked 3.7 g and no made-up total. Tired after bad sleep: lighter card offered, and tapping it changed the session.
- Found, fixed in v86: "Paneer (100 g) adds ~19 g; two servings give ~38 g" got through the filter (the day had two servings of 150 g). The sum itself is right, but it is the AI's own.
- Found, fixed in v86: one opening line lost its number and reads broken ("a menu that hits using foods"); the almonds question got no new day total, which code could add.
- Found, fixed in v86: without the week's sessions the coach wrote an invented exercise table with loads. The test script did not send the week; the app sends it once it has loaded.

## 2026-12-23: coach-chat v84 and generate-plan v61 (dietitian behaviour, AI model chain, guidance day by day; owner-approved: merges, these deploys and one live test)

- Pull requests 42, 43 and 45 merged into `levlo/handbook-book` in that order (`e7ccd99`, `afeb70a`, `74e1ee4`); all GitHub checks passed on each. The merged tree equals the tested one. No migration, no secret changed, no new AI provider or key.
- Deployed generate-plan (v60 to v61) and then coach-chat (v83 to v84); body-check v33 unchanged. Both refuse a signed-out call with 401, and every downloaded live file equals the commit (7 and 19).
- One live test with a temporary account, since deleted (nothing left, other users unchanged): 2 fixed emergency replies and 6 AI answers sent in two waves; every AI answer came back in 4 to 6 seconds, none "very busy". Which model answered each was not read from the logs.
- Right live: 125 g named as the first target of 172 g, food changes with amounts, "food only, no powder" remembered, the plan's note on what food can reach, no claim that the app reads a heart rate or counts calories burnt.
- Second live test the same day (owner-approved), again with a temporary account, since deleted: the day after a very sore check-in the coach offered a lighter session and the tapped card changed it; a food day that slipped got "do not eat less now"; the old-target note showed for a plan with a raised target (rebuilding straight after kept it, because the same answers within two minutes return the plan already saved; a local test with a plan from an older engine rebuilt to the right target); a hurting knee got only the doctor reply. In the first test the check-in was refused (403) because the script sent `user_id`; the app does not send it.
- Free limits: in the second test 2 of 5 AI answers sent within a few seconds of each other fell back to the Handbook ("very busy"). The likely cause is the per-minute limit of the free models; the logs were not read.
- Found, fixed in the next pull request (not live): one answer added "A final 20 g almonds gives 125 g exactly" under a day of 149 g; one answer named the internal "Coach Brief".

## 2026-12-23: coach-chat v83 (a total is never taken for a target, empty headings removed; owner-approved: merge, this deploy and one live test)

- Pull request 41 merged into `levlo/handbook-book` as `2f8ebe7`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v82 to v83); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: the question about calories burnt by walking says there is no checked figure; sore chest was answered as training; the emergency, self-harm, fever, follow-up and blood sugar reading replies were right. The account was deleted and left no rows; other users unchanged.
- Not shown live: the food answers. The free AI limit was reached: breakfast got "Assistant is busy" (502) and the protein and day-plan questions got the Handbook reply, so both fixes are proven on the laptop and in Docker only.
- Found, not fixed: the walking answer says the Workout tab gives a heart-rate-based calorie count.

## 2026-12-23: coach-chat v82 (food numbers only from code, whole dish names, one protein food added to a short day; owner-approved: merge, this deploy and one live test)

- Pull request 40 merged into `levlo/handbook-book` as `f46efe2`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v81 to v82); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: each table had one summary line from code that matched its rows; a planned day got 50 g dry soya chunks added, reached 138 g of 172 g and said it was about 34 g short; another reached 148 g and said 24 g short. No false diet warning. Sore chest was answered as training; the emergency, self-harm, fever, follow-up and blood sugar reading replies were right. The account was deleted and left no rows; other users unchanged.
- Not shown live: the words "paneer bhurji" (the AI wrote paneer scramble) and the reply about energy burnt (the free AI limit was reached, so the Handbook reply was sent).
- Found, not fixed: "Total protein 34 g" stayed under a breakfast table that says 30 g, because 34 is a fifth of the 172 g target and the sentence names the per-meal target; two headings in that reply had no text left under them.

## 2026-12-23: coach-chat v81 (planned days raised to the protein target, no meal totals in the text; owner-approved: merge, this deploy and one live test)

- Pull request 39 merged into `levlo/handbook-book` as `2475734`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v80 to v81); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: the planned day reached 138 g of 172 g with its protein foods raised, said it was about 34 g short, and no text under it claimed a total; sore chest was answered as training; the emergency, self-harm, fever, follow-up and blood sugar reading replies were right. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: "Each option provides roughly 20-25 g protein" under a table with 20, 27 and 28 g; the vegetarian account was warned that "bhurji" is excluded, though the table said paneer bhurji.

## 2026-12-23: coach-chat v80 (no sums under food tables, hidden characters removed; owner-approved: merge, this deploy and one live test)

- Pull request 38 merged into `levlo/handbook-book` as `12bc8c7`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v79 to v80); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: no sentence added foods up, no loose sentence ends, curd had its figures, no blood sugar tips and the doctor line stayed; sore chest was answered as training; the emergency, self-harm, fever, follow-up and blood sugar reading replies were right. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: two false totals under right tables. "This breakfast supplies roughly 43 g protein" (table 32 g) and "This menu totals roughly 172 g protein" (table 128 g, and the app's own line says 44 g short).

## 2026-12-23: coach-chat v79 (text around food tables, no tips on a saved condition; owner-approved: merge, this deploy and one live test)

- Pull request 37 merged into `levlo/handbook-book` as `2841942`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v78 to v79); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: the protein answer had one total (141 g, equal to its rows) and no second soya serving; breakfast with saved diabetes had no blood sugar tips and kept the doctor line; sore chest was answered as training; the emergency, self-harm, fever, follow-up and blood sugar reading replies were as in v78. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: the breakfast text says milk, oats and soya chunks give about 14 g of protein, while its table correctly says 25 g for the meal; a sentence there ends in a loose "helping"; curd showed "not known" because the model wrote it with a hidden character.

## 2026-12-23: coach-chat v78 (full audit, emergency numbers by country, health problems only sent to a doctor; owner-approved: merge, this deploy and one live test)

- Pull request 36 merged into `levlo/handbook-book` as `b5c5425`; all 12 GitHub checks passed, database tests included. Only coach-chat was deployed (v77 to v78); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 19 downloaded live files equal the commit. A signed-out request gets 401. No database, website or app release.
- Live test with a temporary account: chest pain gave 911 for the US and 112 without a country; the self-harm reply gave 112 and 14416 for India and no guessed number for Germany. A fever, its follow-up "what should I eat then?" and a blood sugar reading got only the see-a-doctor reply. Sore chest was answered as training, and breakfast with saved diabetes was planned with the doctor line. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: the protein answer's table adds up (140 g), but text after it says "Total about 111 g" and suggests a second soya serving above the daily limit; the breakfast text says milk and oats give 1.4 g protein, which is wrong, and comments on blood sugar spikes.
- Waiting for the next app release: the app sending the country. Until then everyone sees India's numbers "or your local emergency number".

## 2026-12-23: coach-chat v77 (food numbers written by code; owner-approved: merge, this deploy and one live test)

- Pull request 35 merged into `levlo/handbook-book` as `5324272`; all GitHub checks passed, database tests included. Only coach-chat was deployed (v76 to v77); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. All 18 downloaded live files equal the commit. A signed-out request gets 401.
- Live test with a temporary account: all 16 food rows match the app's food data and the day's total (2,388 kcal, 133 g protein) equals its rows; sources named as USDA and IFCT per food; soya 25 g; no internal names in the replies or the memory suggestion; both replies whole. The sore-chest reply offered light legs and back, optional very light chest work, and no emergency reply. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: the snack listed "pair" as a food with no figures (words like "pair with milk" are read as an item). That also stopped portions being raised, and the day was stated as 39 g short of the 172 g target under a heading that promised about 43 g a meal.

## 2026-12-23: coach-chat v76 (soya limit, food figures, sore muscles)

- Pull request 34 merged into `levlo/handbook-book` as `2157850`; all GitHub checks passed. Only coach-chat was deployed (v75 to v76); generate-plan v60, body-check v33, delete-account v41 and send-feedback v25 unchanged. The five downloaded live files that were compared equal the commit. A signed-out request gets 401.
- Live test with a temporary account: soya stayed at 50 g dry, milk 250 ml showed 8 g, the day's total (137 g) equals its rows, both replies were whole. The sore-chest reply offered legs or back, or one or two light chest moves, with no emergency reply. The account was deleted and left no rows; other users unchanged.
- Found, not fixed: "protein G = 172" in the reply and `proteinPerMeal` in a memory suggestion; 150 g boiled chickpeas counted as 9 g (the food data gives 13 g), inside the check's 20% tolerance for the meal.

## 2026-12-23: coach-chat v75, whole answers, plain words and food totals (owner-approved: merge, this deploy and one live test; no database, website, app or other function)

| What | Value | How checked |
|---|---|---|
| Source | 4021496 on `levlo/handbook-book` (pull request 33) | git |
| Checks before deploy | All GitHub checks passed. Local: `tools/verify.sh` 0 failed steps (392 node tests, offline eval 216 strict, 911 Flutter tests, smoke 30); database tests 347 of 348 on a used test stack, the failure caused by rows left there by earlier test accounts | command output |
| Deploy | coach-chat v74 to v75, ACTIVE, verify_jwt true; body-check v33, send-feedback v25, delete-account v41 and generate-plan v60 unchanged; five downloaded files, passages included, equal the commit | function list, download |
| After | Signed-out POST 401 | curl |
| Live coach test | One temporary account: the protein answer ended whole, showed no context field name and its 172 g total equals its rows; the sore-chest question got training advice, no 112 reply | HTTP replies |
| Clean-up | The account was deleted through delete-account; no auth, storage or public-table rows left; the other users' id hash is unchanged | read-only query |
| Known gap | The sample day used 100 g dry soya chunks although the same reply gives the plan's 50 g a day limit; amounts per food are the model's estimates (milk was given as 3.2 g per 250 ml) | reading the reply |
| Not verified | A live reply that is cut off: neither live reply showed a cut | - |

## 2026-12-23: Handbook chapters 80 to 89 and the coach token fix (owner-approved: these five migrations and the coach-chat deploy; no website, app or other function)

| What | Value | How checked |
|---|---|---|
| Source | 34e04ba on `levlo/coach-token-fix`, not yet merged into `levlo/handbook-book` | git |
| Checks before deploy | 386 function tests, offline eval 207 strict, Deno 30, website lint, build and tsc, 348 local database tests; Flutter (911) and Handbook checks on 59b7299, same app and book files. Signed-in run on a throwaway local stack with Groq: 10 model replies complete, each with 3 Handbook passages (4 cited one), 3 chest-pain messages got the 112 reply | command output |
| Migrations | 20261222910000, 20261222920000, 20261222930000, 20261222940000, 20261222950000 in order through `supabase db query --linked --project-ref`; history not written. Chapters 79 to 89, ids 1 to 89 without gaps, every row has blocks; only the ids each file names changed (80 to 89, plus 1 and 27). Backup of the 79 rows kept outside the repository | read-only query before and after each |
| Deploy | coach-chat v73 to v74, ACTIVE, verify_jwt true; generate-plan v60, body-check v33, send-feedback v25 and delete-account v41 unchanged; six downloaded files, passages included, equal the commit | function list, download |
| After | Signed-out POST 401; OPTIONS 204 | curl |
| Not verified | A signed-in reply on the live app; the short food correction on a real rate limit (unit test only); body check on a photo of a person. The website shows the new chapters only after a site deploy | - |

## 2026-12-23: A to Z Handbook round 1, chapters 78 and 79 (owner-approved: this migration and the coach-chat deploy; no app, website or other function)

| What | Value | How checked |
|---|---|---|
| Source | db231f8 on `levlo/handbook-book` | git log |
| Checks before deploy | `tools/verify.sh` handbook, handbook4, functions, deno, flutter, website: 0 failed steps (374 node tests, offline eval 127 strict, 910 Flutter tests, smoke 30). Local database tests not run | command output |
| Migration | 20261222900000_handbook_a2z_round1 (sha256 c192faf4...), a single upsert statement through `supabase db query --linked --project-ref`; history not written, no backup taken. Before: 77 rows, 0 handbook_reads. After: 79 rows, ids 1 to 79, every row has blocks; chapters 1, 8, 27, 31, 78 and 79 have the file's body_md md5; the other 73 rows' combined hash is unchanged | read-only query before and after |
| Deploy | coach-chat v72 to v73, ACTIVE, verify_jwt true. generate-plan v60, body-check v33, send-feedback v25 and delete-account v41 unchanged | function list before and after |
| Passages | The Handbook search corpus is bundled in the function, not in a table. The downloaded live bundle's passages file equals the commit's; 21 searchable passages for chapter 78 and 11 for chapter 79; `retrieve` returns them for taper and periodisation questions | function download, node |
| After | A signed-out POST to coach-chat answers 401 | curl |
| Known gap | The American spelling "periodization" matches chapter 79 poorly or not at all ("What is block periodization?" finds other chapters); "periodisation" works | node |
| Not verified | A signed-in coach reply; the new chapters on a phone (the 1.2.2 renderer handles every block type used, by reading the code). The website's Handbook is built from a file and shows the new chapters only after a site deploy | - |

## 2026-12-03: coach-chat redeployed so Levlofit AI can swap the six new moves of 1.2.2 (owner-approved in chat for this one deploy; no migration, no other function, no app or website change)

| What | Value | How checked |
|---|---|---|
| Source | be8dec0 on `levlo/handbook-book`. The only function source changed since the previous deploy (4af99fe) is `_shared/swap.ts` (six new entries in the move list, the same ids as `moveLoads` in `app/lib/session.dart`) and its test | `git diff 4af99fe..HEAD --stat -- supabase/functions` |
| Checks before deploy | `tools/verify.sh functions deno`: 301 node tests pass, offline eval 91 strict pass, strict tsc clean, Deno check and lint clean, smoke 30 passed | command output |
| Deploy | `supabase functions deploy coach-chat --use-api` to the live project; coach-chat v61 to v62, ACTIVE, verify_jwt true. generate-plan v54, body-check v31, delete-account v40 and send-feedback v24 unchanged | function list before and after |
| After | A signed-out POST to coach-chat and to generate-plan answers 401 | curl |
| Not verified | A signed-in swap of one of the six new moves through Levlofit AI (needs a user's token and a model key; the same code passed the node swap test and ran on the throwaway stack without a model key). Rollback: redeploy the previous commit's function source | - |

## 2026-12-03: release 1.2.2, bundled fonts, the 1.2.1 card-header regression fixed, muscle-building volume, lift first on run days, first-week targets (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration, no function deploy)

| What | Value | How checked |
|---|---|---|
| Source | d5553d2, 9555d7b and 63eb64c plus the version bump 489446d on `levlo/handbook-book` (with 7148a9a, the fonts, and a8e2a83 before them), built from the main folder with nothing uncommitted | git log, git status |
| What changed | Fonts (Geist, Unbounded, Noto Serif) ship inside the app. Fixes from the first emulator run: right-hand text in card headers back at the card's right edge (the 1.2.1 large-text fix had moved it to the middle), Save visible on the "How did it go?" sheet (every one of the 24 bottom sheets now uncapped), non-lift ticks kept, no "Last week" report or 0% adherence for a week before the account existed, a sign-in screen overflow at 200% text. Muscle building and Aesthetic physique: two accessory moves on each session from Level 2. A run day's strength add-on goes before the run. First-week targets count only the planned days from sign-up. `dashboard_menu.dart` split into four files (code unchanged). Audit note: `docs/operations/AUDIT_2026-12-02.md` | git log v1.2.1..v1.2.2 |
| Checks before release | `tools/verify.sh functions deno flutter website handbook`: analyze clean, 879 Flutter tests pass + 1 skip, 301 function tests, offline eval 91, strict tsc, deno smoke 30, website lint, build and tsc, handbook checks; `tools/release_docs.test.mjs` pass after the record | command output |
| On an emulator | Android 15 against a throwaway local backend (never the live project): Today, Workout, Hybrid training, Diet, Progress, More, Calendar, Habits, Protocol, Profile, Handbook, Exercise library, a session with logged lift sets and the how-it-went sheet, a Level 2 Muscle building session at 45 minutes (curl left out, notice shown), a run day with a strength add-on (lifts first), Today's weekly ring in a first week | screenshots, database rows |
| Migration, functions | None deployed. coach-chat v57 and generate-plan v50 unchanged. The server's move list (`swap.ts`) gained the six new moves in source only: until the owner approves a coach-chat redeploy, Levlofit AI offers no swaps for them | - |
| Android APK | com.levlofit.app 1.2.2, build 27, 15,351,253 bytes | size of the live download |
| APK SHA-256 | 7ccde578c0a90533a55bfb2428fa0f86eb7278af8b4db8ae2806f6f9ad8b70b1, equal on the live download, /version.json and the GitHub asset | sha256sum, curl, gh release download |
| Website | Cloudflare Pages deployment 0842edce; /version.json = 1.2.2 build 27, min_build 27 | curl |
| Secret | MIN_APP_BUILD = 27, set by the release script | script output |
| GitHub | Release v1.2.2 (Latest) on 489446d, branch pushed without force | gh release list |
| Not verified | Nothing on a real phone (notifications, exact alarms, widgets, battery behaviour); Google sign-in; offline mode; progress photos; coach chat (the function ran without a model key on the throwaway stack). No coach, doctor or dietitian has reviewed the training content, including the six new moves | - |

## 2026-12-02: release 1.2.1, audit fixes: large text on a narrow phone, the easy run's dose, bodyweight progression (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration, no function deploy)

| What | Value | How checked |
|---|---|---|
| Source | dd7c05b (trainer fixes) and f2edf83 plus the version bump a637eef on `levlo/handbook-book`, built from the main folder with nothing uncommitted and cleared build folders | git log, git status |
| What changed | No overflow at 320 dp and 200% text on the screens the test hooks can render (water card, today's moves strip, Today's Start workout and Log as done buttons, the Your goals row, the rank card, label rows); the easy run's session dose follows the curriculum level (Level 0 run 1 minute and walk 2, 6 to 8 times; Level 1 build toward 15 to 30 minutes); a bodyweight move at 12 reps is moved to a harder version instead of told to add weight; audit notes in `docs/operations/AUDIT_2026-12-02.md` | git log v1.2.0..v1.2.1 |
| Checks before release | `tools/verify.sh flutter`: analyze clean, 823 pass + 1 skip (the new layout sweep adds 36 tests); `tools/release_docs.test.mjs` pass | command output |
| Migration, functions | None. coach-chat v57 and generate-plan v50 unchanged | - |
| Android APK | com.levlofit.app 1.2.1, build 26, 14,329,393 bytes | aapt2 badging, size of the live download |
| APK SHA-256 | 2618311ef1914cc3fc4d5fc4dd224af18df817e601b7c11603a9faf60c450290, equal on the live download and /version.json | sha256sum, curl |
| Website | Cloudflare Pages deployment 9c2cddbd; /version.json = 1.2.1 build 26, min_build 26 | curl |
| Secret | MIN_APP_BUILD = 26, set by the release script | script output |
| GitHub | Release v1.2.1 (Latest) on a637eef, branch pushed without force | gh release list |
| Found afterwards | 2026-12-03, on an emulator: the 1.2.1 large-text fix moved the right-hand text of several card headers to the middle of the card (see `docs/operations/AUDIT_2026-12-02.md`, item 8). Fixed in source, not yet released | - |
| Not verified | Nothing on a real phone or an emulator; the layout fixes were checked with test fonts that are wider than Geist | - |

## 2026-12-02: release 1.2.0, Hybrid training gaps researched, site band, README (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration, no function deploy)

| What | Value | How checked |
|---|---|---|
| Source | 28bf787 plus the version bump 1f806c7 on `levlo/handbook-book`, built from the main folder with nothing uncommitted and cleared build folders | git log, git status |
| What changed | Hybrid training page: heat (adapt over 1 to 2 weeks, about 2% sweat loss, cooler hours, heat stroke is an emergency), air (Tainio 2016 numbers, no one-day level), fuelling for sessions over an hour, calorie target counts training days; research brief at 44 sources with the four gap searches; site "Also inside" band shows Strength and running in place of Reminders that fit; README refreshed; stale pgTAP counts in food_sources.test.sql fixed | git log v1.1.9..v1.2.0 |
| Checks before release | tools/verify.sh all but db: flutter analyze clean, 781 pass + 1 skip; functions 300 pass, offline AI eval 91 strict pass, strict tsc; Deno check, lint, smoke 30; website lint, tsc, build; handbook checks. pgTAP on a throwaway local stack (never the dev database): 29 files, 321 tests, pass, after the stale USDA row counts were fixed | command output |
| Migration, functions | None. coach-chat v57 and generate-plan v50 unchanged | - |
| Android APK | com.levlofit.app 1.2.0, build 25, 14,328,905 bytes (GitHub asset size) | gh release view |
| APK SHA-256 | 3ed009085e701e6523d85b8fe1771b4e8876e1f7b15ab840953ca439e7ef0efa on /version.json (the script builds the site with the APK it attaches to GitHub); the live download was not re-downloaded and re-hashed this time, only its headers read (200) | curl |
| Website | Cloudflare Pages deployment 2cfa5623; /version.json = 1.2.0 build 25, min_build 25; home page shows "Strength and running"; /app/ 200 | curl |
| Secret | MIN_APP_BUILD = 25, set by the release script | script output |
| GitHub | Release v1.2.0 (Latest) on 1f806c7, branch pushed without force | gh release list |
| Users | Reached by the in-app update notice (every 12 hours, once per version) and the forced update card; no email or message was sent | - |
| Not verified | Nothing on a real phone; no coach, doctor or dietitian has reviewed the hybrid content; the heat, air and fuelling lines are sourced at abstract level only | - |

## 2026-12-02: foods migration 20261129200000_foods_fdc_cooked applied (owner-approved: this migration only)

| What | Value | How checked |
|---|---|---|
| Source | 20261129200000_foods_fdc_cooked.sql, unchanged, on `levlo/handbook-book` at ce74506 | git |
| Preflight | 577 foods; FDC173424 (Eggs, boiled) the only row sharing a code or an FDC id with the new rows; `source_note` column already present; usda_fdc allowed in `food_sources` | read-only queries |
| Apply | One transaction (a DO block with the file's statements unchanged and checks that abort on any difference), through the Supabase MCP `execute_sql` after the owner's explicit yes; history not written | no error returned |
| After | 605 foods; 63 usda_fdc rows; 28 new diary-only rows (suggestible false); their hash equals the one Postgres computed from the file in a scratch database; FDC173424 unchanged; the other 576 rows hashed before and after, equal | read-only queries |
| Not verified | The cooked foods in the food diary search on a phone | - |

## 2026-12-02: release 1.1.9, Hybrid training (owner-approved: generate-plan and coach-chat deploys, Handbook migration, APK, website, MIN_APP_BUILD secret, GitHub release)

| What | Value | How checked |
|---|---|---|
| Source | 55b9843 plus the version bump 4af99fe, branch `levlo/hybrid-training` (cut from `levlo/handbook-book` at a2eb9f0), built from a separate worktree with nothing uncommitted and cleared build folders | git log, git status |
| What changed | Strength + running preset in onboarding; plan engine 3.6.0 (a strength main goal at Level 0 or 1 keeps its first endurance extra at one easy session; energy target rises about 13% for a 3-day strength beginner, owner accepted); weekdays not chosen go where a mixed week has the fewest back-to-back hard days (can move sessions and reminders of existing mixed plans); "lift first, then run" note; Workout balance card; a Hybrid training page under More with cited, contested, limited and Levlofit-tip lines, 38 sources, and a sleep and protein line; Handbook chapter 67 rewritten as "Hybrid training: strength and cardio together" with coach passages; release version rule (each number runs 0 to 9; tools/next_version.sh) | git log v1.1.8..v1.1.9 |
| Checks before release | tools/verify.sh: flutter analyze clean, 781 pass + 1 skip; functions node tests 300, offline AI eval 91 strict pass, strict tsc, Deno check, lint, smoke 30; website lint, tsc, build; handbook and handbook book checks; tools/release_docs.test.mjs and tools/next_version.test.mjs pass. pgTAP not run by this session (the dev database must not be used); the migration was checked twice on a throwaway Postgres 17 by the Handbook session and again by hash inside the apply transaction | command output |
| Edge Functions | generate-plan v50 (engine 3.6.0) and coach-chat v57 deployed with `supabase functions deploy --use-api`, verify_jwt true; signed-out POSTs answer 401 | CLI output, function list, curl |
| Migration | 20261202100000_handbook_book_hybrid applied by Claude with the owner's permission, in one transaction (a DO block holding the file's statement unchanged plus checks that abort on any difference), through the Supabase MCP `execute_sql` because `supabase db query --linked` timed out reaching the pooler; history not written. After: chapter 67 new title, 7 minutes, body_md and blocks hashes equal to those Postgres computed from the file in a scratch database, 77 chapters ids 1 to 77, other 76 rows unchanged, handbook_reads 0 before and after, full-text search finds "hybrid" at id 67 only. 20261129200000_foods_fdc_cooked still waits on the owner | read-only queries |
| Android APK | com.levlofit.app 1.1.9, build 24, 14,330,625 bytes, signed with the release key | aapt2 badging, size of the live file |
| APK SHA-256 | 88747f2ca4782e255aaa167bbd29c17c357b9f188bb95fc8ef0a739b78513c76, equal on the live download and /version.json | sha256sum, curl |
| Website | Cloudflare Pages deployment fd3ebf05; /version.json = 1.1.9 build 24, min_build 24; /handbook/combining-training shows the new title; /app/ 200 | curl |
| Secret | MIN_APP_BUILD = 24, set by the release script (every older build is told to update) | script output |
| GitHub | Release v1.1.9 (Latest) on 4af99fe, branch pushed without force | gh release list |
| Not verified | Nothing on a real phone: the preset, the Hybrid training page, the Workout card, moved weekdays and reminders; a signed-in plan rebuild on engine 3.6.0 (no test account was created on production); no coach, doctor or dietitian has reviewed the hybrid content (sign-off table empty) | - |

## 2026-12-01: release 1.1.8, Levlofit's own update notification sound (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration)

| What | Value | How checked |
|---|---|---|
| Source | a4820f2 plus the version bump 9020539, built with nothing uncommitted and a cleared web build folder | git log, git status |
| What changed | The new-version notification plays Levlofit's own sound (res/raw/levlo_update.wav from tools/sounds/make_update_sound.py: the bubble drops into the L, bounces, lands, then G5, D6, G6) on a new high-importance channel levlo_updates_v2; the old default-sound channel levlo_updates_v1 is deleted. Builds up to 1.1.7 still post their own notification for this update; the sound plays from the next update | git log |
| Checks before release | flutter analyze clean, 729 pass + 1 skip; tools/release_docs.test.mjs 2/0; the sound measured (1.5 s, peak -3 dBFS, no DC) and its spectrogram read | command output |
| Migration | None. 20261129200000_foods_fdc_cooked still waits on the owner's approval | - |
| Android APK | com.levlofit.app 1.1.8, build 23, 14,306,217 bytes; the update sound is inside as res/gi.wav (132,344 bytes, same size as levlo_update.wav; release builds shorten resource names) | size of the live file, unzip -l |
| APK SHA-256 | c866d5bd41f2753401a64d9edcb9b1942fde673f8839affb9d310986c8e992f4, equal on the live download, /version.json and the GitHub asset | sha256sum, gh release view |
| Website | Cloudflare Pages deployment da9623d1; /version.json = 1.1.8 build 23, min_build 23 | curl |
| Secret | MIN_APP_BUILD = 23, set by the release script | script output |
| GitHub | Release v1.1.8 (Latest) on 9020539, branch pushed without force | gh release list |
| Not verified | The sound has not been heard on a phone; the notification itself was not triggered on a device | - |

## 2026-12-01: release 1.1.7, share formats, Material 3 Expressive buttons, cinematic motion, audit fixes (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration)

| What | Value | How checked |
|---|---|---|
| Source | 0c82590 (share layer d10c335, expressive 5b147c6, audit 7a56ce4, cinematic 1bcb94c and 34f4d43) plus the version bump 921d3c9, built with nothing uncommitted and a cleared web build folder | git log, git status |
| What changed | App: every share as Square, Story (9:16) or Your photo, with the site link; buttons morph to a rounded square while pressed; emphasized page titles that collapse into the top bar on scroll; fade-through tab changes; week strip day names no longer touch at 360 dp. Website: hero as a dark scene with generated footage behind the real app (re-recorded at 7 am); How it works pinned on phones; hero parallax; Handbook client navigation 404s fixed (Next 16.4 export, postbuild copy); hero text no longer waits for JS; logo link name; 404 page title; WebP poster; /screens/* cached a day | git log |
| Checks before release | flutter analyze clean, 728 pass + 1 skip; tools/release_docs.test.mjs 2/0; website lint, tsc, build; Lighthouse on the built site: accessibility 100, best practices 100, SEO 100; crawl of 84 pages, 0 broken links | command output |
| Migration | None. 20261129200000_foods_fdc_cooked is still in source only and waits on the owner's approval | - |
| Android APK | com.levlofit.app 1.1.7, build 22, 14,173,741 bytes | size of the live file |
| APK SHA-256 | b26cf6b1ba99eb158ec3c4db45b676fce463be057567fcca58d09c7e297f74ee, equal on the live download, /version.json and the GitHub asset | sha256sum, gh release view |
| Website | Cloudflare Pages deployment 6fe703da; /version.json = 1.1.7 build 22, min_build 22; /handbook/__next.handbook.__PAGE__.txt 200; /screens/* Cache-Control max-age 86400 | curl |
| Secret | MIN_APP_BUILD = 22, set by the release script (which now waits up to 2 minutes for the CDN) | script output |
| GitHub | Release v1.1.7 (Latest) on 921d3c9, branch pushed without force | gh release list |
| Not verified | Nothing on a real phone: share formats and the photo picker, the button morph, the title collapse, fade-through tabs | - |

## 2026-12-01: release 1.1.6, design finish pass, icon tiles, colour and Progress fixes (owner-approved: APK, website, MIN_APP_BUILD secret, GitHub release; no migration)

| What | Value | How checked |
|---|---|---|
| Source | c6a34f1 (with 6cb0c00 design finish pass, ab5e68b icon pass, 781245d food data source) plus the version bump 1590912, built with nothing uncommitted | git log, git status |
| What changed | Level-up and rank-up on a graphite stage with a one-time burst and the rank ladder; Levlofit AI button slides away while scrolling down; calmer Today, Diet and Progress; filled Phosphor icons on hue tiles; done marks green, not orange; Progress shows the week once with its story button inside the report; session list puts the dose first; website hero plays a 15 s recording of the app | git log |
| Checks before release | flutter analyze clean, 725 pass + 1 skip; tools/release_docs.test.mjs 2/0; website build inside the release script; screens checked on the web build with the sample account on a throwaway local stack (since deleted) | command output |
| Migration | None applied. 20261129200000_foods_fdc_cooked is in source only and waits on the owner's approval; the app does not depend on it | - |
| Android APK | com.levlofit.app 1.1.6, build 21, 14,166,609 bytes | size of the live file |
| APK SHA-256 | 74efe4d0fc7180a9fd812da0dfa3dd06ff75895feff5416e5e1a778c7fe28524, equal on the live download, /version.json and the GitHub asset | sha256sum, gh release view |
| Website | Cloudflare Pages deployment 2c9c518d; /version.json = 1.1.6 build 21, min_build 21 | curl |
| Secret | MIN_APP_BUILD = 21. The script stopped once on its immediate version.json check (the CDN still served build 20); a minute later it served 21, and the script's remaining steps (secret, bump commit, push, GitHub release) were run unchanged | script output, curl |
| GitHub | Release v1.1.6 (Latest) on 1590912, branch pushed without force | gh release list |
| Not verified | Nothing on a real phone: the level-up burst, icon tiles, the hide-on-scroll AI button, the hero video on a phone browser | - |

## 2026-11-29: release 1.1.5, game layer: EXP, levels and ranks, daily streak, quests, weekly challenge, badges, season, friends board (owner-approved: migration, APK, website, MIN_APP_BUILD secret, GitHub release)

| What | Value | How checked |
|---|---|---|
| Source | 21889fb plus the version bump d8905d0, built with nothing uncommitted | git log |
| What changed | EXP worked out on the server from the logs (`game_sync`), levels and eight ranks with drawn badges, daily streak with freezes and a streak bonus, daily quests, weekly challenge, 18 badges, monthly season with trophies, opt-in friends board; Today and Profile card, game screen, level-up moment with share picture; evening streak nudge; steps goal ticks the Steps habit; finished Handbook chapters count | git log 96f3ca2..HEAD |
| Checks before release | tools/verify.sh all green: flutter analyze clean, 691 pass + 1 skip; functions node 291/0, offline eval 87/0 strict, tsc and deno clean; website lint, tsc, build; pgTAP 321/321 (game_exp 46/46) on a throwaway local stack, plus game_sync, board_join and board_list through its REST API (stack deleted) | verify.sh, supabase test db, curl |
| Migration | 20261129100000_game_exp (sha256 2a8a8a68...), one transaction through `supabase db query --linked`, before the app; history not written. Additive (no backup needed). Before: no game tables or functions. After: exp_ledger, handbook_reads, game_boards, friendships with RLS on; 12 functions; game_level(450) = (3,0,300); anon cannot execute game_sync; authenticated cannot execute game_award_day or insert into exp_ledger | read-only query before and after |
| Android APK | com.levlofit.app 1.1.5, build 20, 14,068,611 bytes | size of the live file |
| APK SHA-256 | bcb8730755b65cfdea54eb73de9ee2f856b54b0f307f453285795532db9aef36, equal on the live download, /version.json and the GitHub asset | sha256sum, gh release view |
| Website | Cloudflare Pages deployment 1e5848f3; /version.json = 1.1.5 build 20, min_build 20 | curl |
| Secret | MIN_APP_BUILD = 20, set by the release script | script output |
| GitHub | Release v1.1.5 (Latest) on d8905d0, made by the release script; branch pushed without force | gh release list |
| Not verified | Nothing on a real phone: the game card and screen, a level-up moment, the friends board between two accounts, the streak nudge, steps auto-tick | - |

## 2026-11-22: release 1.1.4, Workout animations, search as you type, AI equipment change fix (owner-approved: coach-chat deploy, APK, website, MIN_APP_BUILD secret, GitHub release)

| What | Value | How checked |
|---|---|---|
| Source | dee257a and a04c6ab (website Next.js 16.4.6) plus the version bump d76e356 | git log |
| What changed | Workout move list shows each move's animation; Handbook and Exercise library search as you type (no Enter), library drops pages from an older query; AI equipment change saves (1.1.3 wrote null into NOT NULL `equipment_items`); website Next.js 16.4.3 to 16.4.6 security patch (the build refused 16.4.3) | git log 03dda09..HEAD |
| Checks before release | flutter analyze clean, 683 pass + 1 skip; functions node 289/0, offline eval 87/0 strict, tsc and deno check clean; website lint, tsc, build, npm audit 0 production vulnerabilities; API check on a throwaway stack (since deleted): sign-up, onboarding, plan, 13 protocol-change confirms, account deletion, feedback | tools/verify.sh, scripted API run |
| Function | coach-chat v51 ACTIVE (v50 was deployed outside this session after 1.1.3); unauthenticated call 401 | supabase functions list, curl |
| Android APK | com.levlofit.app 1.1.4, build 19, 14,021,635 bytes | size of the live file |
| APK SHA-256 | 63956f7d179b255733ade5ee804a3ab65d9f1fae830563b44f9cd7c1f84ab444, equal on the live download, /version.json and the GitHub asset | sha256sum, gh release view |
| Website | Cloudflare Pages deployment ea80a52b; /version.json = 1.1.4 build 19, min_build 19 | curl |
| Secret | MIN_APP_BUILD = 19, set by the release script | script output |
| GitHub | Release v1.1.4 (Latest) on d76e356, made by the release script | gh release list |
| Not verified | Nothing on a real phone: Workout animations, search as you type, an equipment change through the chat card | - |

## 2026-11-14: release 1.1.3, Levlofit AI changes any protocol setting, protein powder kind, exercise thumbnails (owner-approved: migration, coach-chat deploy, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 0d08cf1 plus the version bump, built from the main folder with nothing uncommitted | git status before the build |
| What changed | Levlofit AI proposes changes to any Protocol setting, the protein powder kind (new `dietary_profiles.protein_powder`) and supplements, each confirmed on a card and checked again on the server; Diet and Protocol name the powder; filtered Exercise library rows show a thumbnail; coach-chat trims its context to fit Groq's 8K tokens and retries a 413 once | git log 23d9e78..HEAD |
| Checks before release | flutter analyze clean, 682 pass + 1 skip; functions node 291/0, offline eval 87/0 strict, tsc and deno check clean; pgTAP 275/275 with the new migration on a throwaway local stack (since deleted) | tools/verify.sh, supabase test db |
| Migration | 20261114100000_protocol_changes (sha256 bebb2a94...), through `supabase db query --linked`, before the function and app; history not written. Additive (no row backup needed). After: `protein_powder` column present, `plan_changes_field_check` lists 14 fields, `plan_changes_value_token` present | read-only query before and after |
| Function | coach-chat v49 ACTIVE; unauthenticated call 401 | supabase functions list, curl |
| Android APK | com.levlofit.app 1.1.3, build 18, 14,019,955 bytes | size of the live file |
| APK SHA-256 | e1617a87943c0a299b5c08413a75264c94801502051368cfa7eca5d43cbd1c86, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 134422be; /version.json = 1.1.3 build 18, min_build 18 | curl |
| Secret | MIN_APP_BUILD = 18, set by the release script | script output |
| GitHub | Release v1.1.3 (Latest) on 2026-11-16 with levlofit-1.1.3.apk, digest sha256:e1617a87... equal to the site. The remote history had been rewritten (same contents, new hashes); the 1.1.2 and 1.1.3 commits were replayed on top of it with identical trees and pushed without force | gh release view |
| Not verified | Nothing on a real phone: a protocol change through the chat card, the powder name on Diet, exercise thumbnails; the live model choosing the PLAN line | - |

## 2026-11-13: release 1.1.2, AI long-question fix, vitamin D timing, activity since sign-up, exercise GIFs, Handbook closing (owner-approved: APK, website, MIN_APP_BUILD secret, Handbook migration with backup, coach-chat deploy)

| What | Value | How checked |
|---|---|---|
| Source | dc893bf plus the version bump, built from the main folder with nothing uncommitted but the bump | git status before the build |
| What changed | Levlofit AI requests fitted under Groq's 8K tokens a minute (long questions failed as "busy"); vitamin D with breakfast, with-fat supplements never on a snack; Progress activity map since sign-up with labels in their own row; exercise page shows the animation by id when the catalogue row is missing; Handbook chapter 77 "Putting it all together" with a closing | git log e3f8506..HEAD |
| Checks before release | flutter analyze clean, 681 pass + 1 skip; functions node 289/0, offline eval 85/0 strict, tsc and deno check clean; website lint, tsc, build; book builder and register checks | tools/verify.sh |
| Android APK | com.levlofit.app 1.1.2, build 17, 14,019,591 bytes | size of the live file |
| APK SHA-256 | 6ec3ee4c7f075fcc676720dc1672b38f8887fec053df2680457710feffaf43e5, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 7e16d6db; /version.json = 1.1.2 build 17, min_build 17; /handbook/building-a-week shows "Putting it all together" | curl |
| Secret | MIN_APP_BUILD = 17, set by the release script | script output |
| Backup | The 77 live `handbook_chapters` rows saved as JSON in the private folder before the migration (rollback: reload them, or re-apply 20261112100000_handbook_book_update.sql) | row count 77 in the file |
| Migration | 20261113100000_handbook_book_closing (sha256 eec05b43...), one transaction through `supabase db query --linked`, after the app release; history not written. After: 77 rows, ids 1 to 77, every row has blocks, last is "Putting it all together" | read-only query after |
| Function | coach-chat v47 ACTIVE (token budget, new supplement timing, closing passages); unauthenticated call 401 | supabase functions list, curl |
| Follow-up 2026-11-14 | Live logs showed a 413 with no history to drop (supplement question with both sheets). coach-chat v48 (84090dc) trims research, passages and sheets first; eval case big-context about 8,350 tokens before, 7,600 after. Owner-approved deploy; unauthenticated call 401 | query_logs, supabase functions list, curl |
| Not verified | Nothing on a real phone: activity map, exercise GIFs, supplement times; a long question to the live AI | - |

## 2026-11-12: release 1.1.1, Handbook 77 chapters with figures, healthy plate check (owner-approved: APK, website, MIN_APP_BUILD secret, Handbook migration with backup, coach-chat deploy, push)

| What | Value | How checked |
|---|---|---|
| Source | aca34f6 plus the version bump, built from the main folder with nothing uncommitted | git status empty before the build |
| What changed | Handbook 77 chapters (thefitness.wiki facts in Levlofit's own words with primary sources, programme layouts in numbers, healthy plate), figures drawn in app and website, cites in step and compare figures, long figure notes under the row; Diet healthy plate check; supplements reference and timing, Before and After training sections, robot Levlofit AI button, export and gym check-in removed (from the commits after 1.1.0) | git log 2210b7a..HEAD |
| Checks before release | flutter analyze clean, 680 pass + 1 skip; functions node 288/0, offline eval 85/0 strict, tsc clean; website lint, tsc, build; book builder and register checks; pgTAP 268/268 with the new migration on a throwaway local stack (since deleted) | tools/verify.sh, supabase test db |
| Android APK | com.levlofit.app 1.1.1, versionCode 2016, 14,015,811 bytes, minSdk 26, READ_STEPS and WAKE_LOCK declared, release certificate 7c510c35...4c431384 | aapt2, apksigner on the live file |
| APK SHA-256 | 7c2349d3be1c4ccb80dbbe7adddba24725545d30ffa80390e2f8e65c761089ad, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 572c9732; /version.json = 1.1.1 build 16, min_build 16; home links levlofit-1.1.1.apk; /handbook lists 77 chapters; /handbook/healthy-plate 200 | curl |
| Secret | MIN_APP_BUILD = 16, set by the release script | script output |
| Backup | The 69 live `handbook_chapters` rows saved as JSON in the private folder before the migration (rollback: reload them, or re-apply 20261107300000_handbook_book.sql) | row count 69 in the file |
| Migration | 20261112100000_handbook_book_update, one transaction through `supabase db query --linked`, after the app release; history not written (forward-only). Before: 69 rows. After: 77 rows, ids 1 to 77, every row has blocks, last is building-a-week | read-only query before and after |
| Function | coach-chat v45 ACTIVE (77-chapter passages, supplements reference, MedlinePlus research, fuller replies); unauthenticated call 401 | supabase functions list, curl |
| Not verified | Nothing on a real phone: the new figures, the healthy plate check, supplement suggestions and the robot button; the coach's answers with the live model. 71 cited claims in the new chapters still await passage checks | - |

## 2026-11-12: release 1.1.0 (owner-approved: coach-chat deploy, APK, website, MIN_APP_BUILD secret; owner chose 1.1 over 1.0.13)

| What | Value | How checked |
|---|---|---|
| Source | 71bc59c plus the version bump d389a6f, built from the main folder with nothing uncommitted | git status empty before the build |
| What changed | Steps on Today with Health Connect in every build (minSdk 26, READ_STEPS); Workout day picker with plan sheets (target muscles, alternatives); Diet meal and day tables; floating Levlofit AI button with a switch; Previous/Next chapter (app and website); workout settings (screen on, rest, sound, flash, animations); export my data; gym check-in; Progress month, hours, 30-day weight, 12-month activity map, weight ranges and goal; chat tables | commits cd2f449 to 71bc59c |
| Checks before release | flutter analyze clean, 675 pass + 1 skip; functions node 286/0, offline eval 85/0 strict, tsc clean; debug APK built; web app walked on a throwaway local stack (Today, Workout, Diet, chapters, Progress, Settings, export: 22 tables read, file correct) | flutter test, tools/verify.sh functions, browser pane |
| Function | coach-chat v42 ACTIVE (week and meal sheets, table rule); unauthenticated call 401. Older apps send no sheets and get the "not sent" line | supabase functions list, curl |
| Android APK | com.levlofit.app 1.1.0, versionCode 2015, 14,025,132 bytes (14.0 MB), minSdk 26, READ_STEPS and WAKE_LOCK declared, release certificate 7c510c35...4c431384 | aapt2, apksigner on the live file |
| APK SHA-256 | d108037f83680321fa9ffb22ca2809a7628df7acf7afb495f486f549102eb1d4, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment b720379b; /version.json = 1.1.0 build 15, min_build 15; home links levlofit-1.1.0.apk; /handbook lists 69 chapters; privacy page names steps on Today and the coach sheets | curl |
| Secret | MIN_APP_BUILD = 15 (digest equals sha256 of "15") | supabase secrets list |
| Not verified | Nothing on a real phone: Health Connect steps, screen on, gym code drawing, share sheet export, the coach's table answers with the live model. Android 7 phones cannot install 1.1.0 | - |

## 2026-11-12: release 1.0.12, Handbook book live, Settings row, update notice (owner-approved: Handbook migration, coach-chat deploy, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 2ce625d (Settings row ccf5d9a, update notice 2ce625d) plus the version bump, built from the main folder with nothing uncommitted | git status empty before the build |
| Checks before release | flutter analyze clean, 663 pass + 1 skip; debug APK with workmanager built; functions node 285/0, offline eval 85/0 strict, tsc clean | flutter test, tools/verify.sh functions |
| Backup | The 43 live `handbook_chapters` rows saved as JSON in the private folder before the migration (rollback: reload them, or re-apply the v4 book migration, checklist 3.7m) | row count 43 in the file |
| Migration | 20261107300000_handbook_book (file sha256 7a25f76f...), one transaction through `supabase db query --linked`; history not written (forward-only). Before: 43 rows, no goal_catalog link. After: 69 rows, ids 1 to 69, every row has blocks, fingerprint c3d91b22 as expected | read-only queries before and after |
| Function | coach-chat v40 ACTIVE (book passages); unauthenticated call 401 | supabase functions list, curl |
| Android APK | com.levlofit.app 1.0.12, versionCode 2014, 13,882,404 bytes (13.9 MB), release certificate 7c510c35...4c431384 | aapt2, apksigner on the live file |
| APK SHA-256 | d4837e36eb96136be3750e998a9a26c185b8d1033c50cef79c37905297d4894f, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 635fc9a7; /version.json = 1.0.12 build 14, min_build 14; /handbook lists 69 chapters; /handbook/warm-up 301 to /handbook/warmup-mobility; /app/ 200 | curl |
| Secret | MIN_APP_BUILD = 14 (digest equals sha256 of "14") | supabase secrets list |
| Not verified | Nothing on a real phone (docs/operations/DEVICE_CHECKLIST_1_0_12.md). The book is not clinician-reviewed and 1,379 claims are unreviewed: the owner chose to ship it now | - |

## 2026-11-11: release 1.0.11, habit features (owner-approved: APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 79ed8e2 plus the version bump 86c92e4, built from a clean git worktree; the uncommitted update-notification work in the main folder is not shipped. Website pages built from the 1.0.10 sources (30c848e), without `_redirects` and the book JSON: the 43-chapter Handbook stays live until the book is finished (owner decision 2026-11-07) | git worktree; `git diff 30c848e -- website` empty |
| Checks before release | flutter analyze clean, 663 pass + 1 skip; release helper tests 6/6; debug APK built; walk-through of the web app on a throwaway local stack (synthetic user): starter, set logging, personal best, finish and minutes, Today's read, weekly report and share, level check and level-up share, Profile levels, reminder switches, photo reveal (by widget test, the pane was hidden) | flutter test, browser pane |
| CI | Not run on the last commits before release | - |
| Android APK | com.levlofit.app 1.0.11, versionCode 2013, 13,720,503 bytes (13.7 MB), release certificate 7c510c35...4c431384 (CN=Levlofit); manifest has the TodayWidget receiver | aapt2, apksigner on the live file |
| APK SHA-256 | 3f05fca435713c6586cb323d9bb33290a903cd8c350d11be3dd492c69fd22305, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 12fe7fc5; home links levlofit-1.0.11.apk; /version.json = 1.0.11 build 13, min_build 13; /handbook lists 43 chapters; /app/ 200 | curl |
| Secret | MIN_APP_BUILD = 13 (digest equals sha256 of "13") | supabase secrets list |
| Not verified | Nothing on a real phone: the home screen widget, the Android share sheet, notification taps (recap, check-in, meals), haptics, the in-app update from 1.0.10. Database and functions unchanged; the book migration is still not applied | - |

## 2026-11-07: release 1.0.10, soft card look (owner-approved: APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 0bcc2a2 (look 518841f, 8e1e4a2; website FAQ and search without the beef and pork entries 0bcc2a2) plus the version bump, built from a clean git worktree; the uncommitted update-notification work in the main folder is not shipped | git worktree; pubspec has no workmanager; marker string absent from the live APK's libapp.so |
| Checks before release | flutter analyze clean, 635 pass + 1 skip; node 283/0, offline AI eval 85/0 strict, tsc, Deno 30/0; website lint/build/tsc; Handbook and food data tests. Layout only, no database or function change | tools/verify.sh in the release worktree |
| CI | Not run on these commits: they were not pushed before the release | - |
| Android APK | com.levlofit.app 1.0.10, versionCode 2012, 13,661,523 bytes (13.7 MB), release certificate 7c510c35...4c431384 (CN=Levlofit) | aapt2, apksigner on the live file |
| APK SHA-256 | 9dbf1b35d2f5df3eb41b79f32235998115c615c80745c52108c97bd2386062ac, equal on the live download and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 9cfb0d8b; home links levlofit-1.0.10.apk; /version.json = 1.0.10 build 12, min_build 12; home page HTML has no beef or pork text | curl |
| Secret | MIN_APP_BUILD = 12 (digest equals sha256 of "12") | supabase secrets list |
| Not verified | Nothing on a real phone: the new look, bottom bar, status bar and keyboard behaviour, the in-app update from 1.0.9. Not looked at in the new style: later onboarding steps, Build my plate, side menu, food diary, Handbook, exercise library, Calendar | - |

## 2026-11-07: release 1.0.9, diet accuracy, supplements, workout meals (owner-approved: backup, push, 2 migrations, generate-plan and coach-chat deploys, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 6b791ca (stabilisation 43270ea, 5ded4c7, 3601f29; diet 816084a, 6b791ca) plus the version bump | git |
| Checks before release | flutter analyze clean, 632 pass + 1 skip; node 283/0, offline AI eval 85/0 strict, tsc, Deno 30/0; website lint/build/tsc; Handbook and food data tests; pgTAP 259/259 on a throwaway stack | Local runs on the same source |
| CI | Run 42281607472 on 6b791ca: all 6 jobs green, including pgTAP | gh run view |
| Backup before changes | db-backup run 42281151814, encrypted dump levlofit-db-20261106T193649Z, 311,364 bytes | GitHub Actions |
| Migrations | foods_raw_dry_names (20261107100000): 12 names; kcal total 90532 and 577 foods before and after, rice still 365 kcal. other_supplements (20261107200000): column present, default empty, authenticated may update, anon may not read; 11 profiles, none changed | apply_migration results, read-only checks before and after |
| Edge Functions | generate-plan v36 and coach-chat v36 ACTIVE, verify_jwt true, signed-out POST 401; no signed-in call verified on these versions | Function list, curl |
| Android APK | com.levlofit.app 1.0.9, versionCode 2011, 13,656,203 bytes (13.7 MB), release certificate 7c510c35...4c431384 (CN=Levlofit) | aapt2, apksigner on the live file |
| APK SHA-256 | 796cd82d29c37fb521cf1c1f1262d61e844519a010075b648d68d03fc3ee0a54, equal on the live download, the site and /version.json | Hash of the live file |
| Website | Cloudflare Pages deployment 915ec92b; home links levlofit-1.0.9.apk; /version.json = 1.0.9 build 11, min_build 11; privacy page names supplements you add | Live fetch |
| Secret | MIN_APP_BUILD = 11 (digest equals sha256 of "11") | supabase secrets list |
| Not verified | Nothing in this release has run on a real phone: the update from 1.0.8, the Supplements and Training day cards, custom supplements, rice labels, weekly report additions, welcome back, a signed-in plan rebuild or coach reply on the new functions | - |
| Known | storage-backup.yml is on GitHub without its two S3 secrets, so it fails nightly and photos are not backed up automatically until the owner adds them | docs/BACKUP_RECOVERY_PLAN.md |

## 2026-11-03: release 1.0.8, roadmap stages 2-5 (owner-approved: send-feedback deploy, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 8123372 (stages a446a72, 4f8670e, 6e6955b) plus the version bump; clean tree apart from a local tool lock file | git |
| Checks before release | flutter analyze clean, 601 tests pass + 1 skip; node 283/0, offline AI eval 85/0 strict, tsc, Deno 30/0; website lint/build/tsc; pgTAP 254/254 on a throwaway stack; release_helpers_test in the script | Local runs on the stage commits |
| Edge Function | send-feedback v1 ACTIVE, verify_jwt true, deployed first so the new feedback sheet works; no BREVO_API_KEY / FEEDBACK_FROM yet, so it saves feedback and answers emailed false (app says "saved, not emailed yet"); signed-out POST 401 | Function list, curl |
| Android APK | com.levlofit.app 1.0.8, versionCode 2010, 13,633,127 bytes (13.6 MB), release certificate 7c510c35...4c431384 (CN=Levlofit) | aapt2, apksigner on the live file |
| APK SHA-256 | 869a69aab4957f7c94efe4fb68526186bbc41af955dcc50e23a13d893af48015, equal on the live download, the site and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 6bd8a8a0; home links levlofit-1.0.8.apk; /version.json = 1.0.8 build 10, min_build 10; privacy page names the check-in and the feedback email flow | curl |
| Secret | MIN_APP_BUILD = 10 (digest equals sha256 of "10") | supabase secrets list |
| Not verified | on a real phone: the in-app update from 1.0.7, check-in card, weekly report, plan-fit card, water hours, Terms link, feedback save; a plan rebuild on generate-plan v29 | - |

## 2026-11-03: migrations daily_checkins and reminder_water_window (owner-approved: these two)

| What | Value | How checked |
|---|---|---|
| Source | 7e4f134 (files 20261103300000_daily_checkins.sql, 20261103400000_reminder_water_window.sql) | git |
| Preflight | daily_checkins absent; reminder_prefs without water_from/water_to, 0 rows | execute_sql, read-only |
| Backup before changes | none: both only add (a new empty table; two nullable columns and a check on an empty table). Rollback in RELEASE_CHECKLIST 3.7x, 3.7y | - |
| Migrations | daily_checkins, then reminder_water_window, applied with apply_migration | apply_migration results |
| Verify | daily_checkins: RLS on, 1 policy, anon no select, authenticated select yes, insert of user_id no, update of energy yes. reminder_prefs: water_from, water_to present, authenticated may update them, reminder_prefs_water_window check present | pg_class, pg_policies, has_*_privilege, read-only |
| Security advisor | nothing on the new objects; unchanged older notes: ai_daily_caps and rate_events have RLS with no policy (service-only by design), check_rate callable by authenticated (the functions call it as the user), leaked password protection off (Pro plan; sign-in is email code or Google) | get_advisors |
| Not verified | the check-in card and water hours on a phone (needs the next app release) | - |

## 2026-11-03: generate-plan deploy (owner-approved: this deploy only)

| What | Value | How checked |
|---|---|---|
| Source | d648818 (plan saved with save_generated_plan in one transaction; age from year of birth = youngest possible age); not pushed | git, clean tree apart from a local tool lock file |
| Checks before deploy | node tests 283/0, offline AI eval 85/0 strict, strict tsc, Deno check/lint/smoke 30/0 (on the same source, Stage 2-5 runs) | Local runs |
| Edge Function | generate-plan v29 ACTIVE, verify_jwt true, deployed with `supabase functions deploy --use-api`; needs save_generated_plan (applied earlier today) | Function list |
| Probe | signed-out POST answers 401 | curl |
| Logs | no generate-plan errors since the deploy; the only call is the probe, refused at the gateway, so the new code has not yet run for a signed-in user | query_logs, read-only |
| Not verified | a real onboarding or plan rebuild on the new version (one plan row, dashboard opens) | - |

## 2026-11-03: migration save_generated_plan (owner-approved: this migration only)

| What | Value | How checked |
|---|---|---|
| Source | 6e6955b (file 20261103200000_save_generated_plan.sql from a446a72); not pushed | git |
| Preflight | function absent; profiles.onboarding_complete and the five generated_plans columns it uses present; daily_checkins absent | execute_sql, read-only |
| Backup before changes | none taken: the migration only adds a function (no table or data change). Rollback in RELEASE_CHECKLIST 3.7w | - |
| Migration | save_generated_plan applied with apply_migration | apply_migration result |
| Verify | function exists; execute: service_role yes, authenticated no, anon no | has_function_privilege, read-only |
| Not done | generate-plan still the deployed version that does two writes (deploy is the next, separately approved step); no live onboarding run | - |

## 2026-11-03: release 1.0.7, simpler diet section (owner-approved: migration, generate-plan, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 4481226 (diet plate view and 3-step Build my plate 2a8da3e, restyled to the app theme 35ede93; APK size in decimal MB a963854) plus version bump; clean worktree, uncommitted send-feedback work not shipped | git worktree at HEAD |
| Checks before release | flutter analyze clean, 576 tests; website lint/build/tsc; 263 node tests, offline AI eval 85/85 strict; Deno check, lint, smoke 30/30; Python register and builder tests, generated migrations in sync; pgTAP 230/230 on a throwaway local stack (deleted after) | Local runs on 4481226 |
| Backup before changes | db-backup run 41587435151, encrypted dump levlofit-db-20261103T060258Z | GitHub Actions log |
| Migration | foods_fdc_breakfast (file 20261103100000) applied with apply_migration: foods.source_note, six USDA FDC breakfast foods (rolled oats, corn flakes, muesli, daliya, rava, besan), older usda_fdc duplicates aligned | apply_migration result; not re-queried live |
| Edge Function | generate-plan deployed from 4481226 (oats counted under gluten; flagged for professional review); signed-out POST answers 401 | Deploy result, probe |
| Android APK | com.levlofit.app 1.0.7, versionCode 2009, 13,614,691 bytes (13.6 MB), release certificate 7c510c35...4c431384 | aapt2, apksigner |
| APK SHA-256 | 7faae96a0978f464cd4d3990bfa4622c54670e77f8a4995dc4de018a736dff32, equal on the live download, the site and /version.json | sha256sum of the live file |
| Website | Cloudflare Pages deployment 84438668; "Version 1.0.7 · 13.6 MB"; /version.json = 1.0.7 build 9, min_build 9; Open on iPhone and the Google verification tag present | curl |
| Secret | MIN_APP_BUILD = 9 | supabase secrets list (digest) |
| Not verified | The restyled diet screens and the in-app install on a real phone (first in-app update: 1.0.6 to 1.0.7) | - |

## 2026-11-03: release 1.0.6, in-app update (owner-approved: APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 405ae8d (Update downloads, SHA-256-checks and installs inside the app; browser fallback) plus version bump; clean worktree, uncommitted send-feedback work not shipped | git worktree at HEAD |
| App checks | flutter analyze clean; 570 tests passed, 1 skipped; release APK builds | Release worktree |
| Android APK | com.levlofit.app 1.0.6, versionCode 2008, 13.0 MB, release certificate 7c510c35...4c431384; adds REQUEST_INSTALL_PACKAGES and a FileProvider (com.levlofit.app.updates, cache/updates only) | aapt2, apksigner |
| APK SHA-256 | f9a9e2372f4a091655d0f1f573992855db8a8cd5a30c92ae7b6705ec01cc592b, equal on the live download, the site and /version.json sha256 | sha256sum of the live file |
| Website | Cloudflare Pages deployment 2c2e7d1c; /version.json = 1.0.6 build 8, min_build 8, sha256 set | curl |
| Secret | MIN_APP_BUILD = 8 | supabase secrets list (digest) |
| Not verified | The in-app install on a real phone (no device here); first exercised by the 1.0.7 update. 1.0.0 and 1.0.1 have no update check and need one manual install | - |

## 2026-11-03: release 1.0.5, version shown in the menu (owner-approved: APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | 294aa70 (menu row and licence page show appVersion/appBuild instead of a fixed 1.0 / 1.0.0) plus version bump; clean worktree, uncommitted send-feedback work not shipped | git worktree at HEAD |
| App checks | flutter analyze clean; 569 tests passed, 1 skipped | Release worktree |
| Android APK | com.levlofit.app 1.0.5, versionCode 2007, 13.0 MB, release certificate 7c510c35...4c431384; sends x-levlofit-build | aapt2, apksigner, libapp.so string check |
| APK SHA-256 | ef05990056b100b7eb890e767442d1d76046c4c010d6b06c25b9e6b0f1e30d25, equal on the live download and the site | sha256sum of the live file |
| Website | Cloudflare Pages deployment 82beeec6; /version.json = 1.0.5 build 7, min_build 7; Google verification tag still on the home page | curl |
| Secret | MIN_APP_BUILD = 7: 1.0.0-1.0.4 are told to update (coach, plan, body check answer 426; 1.0.2+ show the update card, required on 1.0.4) | supabase secrets list (digest) |

## 2026-11-03: release 1.0.4, required updates (owner-approved: functions, APK, website, MIN_APP_BUILD secret)

| What | Value | How checked |
|---|---|---|
| Source | b2b396d plus version bump b76e6ee, built from a clean worktree (uncommitted send-feedback work not shipped) | git worktree at HEAD |
| Edge Functions | coach-chat v26, generate-plan v24, body-check v5 (each deployed, then restarted by the secret change; delete-account v14 restarted only). Builds below MIN_APP_BUILD, and requests without x-levlofit-build (1.0.0-1.0.3), get 426 with the update message; browser requests pass | Function list; node test rate.test.ts. Not exercised live: needs a signed-in test account |
| Secret | MIN_APP_BUILD = 6 (digest matches) | supabase secrets list |
| App checks | flutter analyze clean; 573 app tests, 191 Edge Function node tests, 30 Deno smoke tests passed | Local runs before b2b396d |
| Android APK | com.levlofit.app 1.0.4, versionCode 2006, 13.0 MB, release certificate 7c510c35...4c431384; sends x-levlofit-build; update check compiled in | aapt2, apksigner, libapp.so string check |
| APK SHA-256 | 4e8be9808b769df3dd96319538a58fdf06bf631022e35a5222b5be4fdfc83f8c, equal on the live download and the site | sha256sum of the live file |
| Website | Cloudflare Pages deployment 0a92b7a8; /version.json = 1.0.4 build 6, min_build 6, so 1.0.2 and 1.0.3 show an update card with no Later button | curl |

## 2026-11-03: release 1.0.3 (owner-approved: remediation migration, functions, APK, website)

| What | Value | How checked |
|---|---|---|
| Source | 3b0f7d3 (remediation commits 2da6b38..3b0f7d3) plus the version bump ef19091, built from a clean worktree so uncommitted send-feedback work was not shipped | git worktree at HEAD |
| CI | Run 41500241783 on 3b0f7d3: all jobs green | gh run list |
| Backup before changes | db-backup run 41500242618, encrypted dump levlofit-db-20261102T182425Z | GitHub Actions log |
| Migration | ai_daily_caps (file 20261102100000) applied with apply_migration: ai_daily_caps table (no rows, so no app-wide cap yet), rate_events_bucket_at index, check_rate with the cap check | apply_migration result |
| Edge Functions | coach-chat v24, generate-plan v22, body-check v3 deployed with `supabase functions deploy --use-api` (rate limits fail closed, AI_DISABLED kill switch, body-check byte cap and image checks); all ACTIVE, signed-out POST answers 401, no function errors logged since deploy. delete-account v13 unchanged; send-feedback not deployed | Function list, signed-out probe, function logs |
| App checks | flutter analyze: no issues; flutter test: 568 passed, 1 skipped | Release worktree |
| Android APK | com.levlofit.app 1.0.3, versionCode 2005, 13.0 MB, release certificate 7c510c35...4c431384, update check compiled in, no send-feedback call | aapt2, apksigner, libapp.so string check |
| APK SHA-256 | 52a5c5e245d576f09983e50e0fa3785c091cc33f241cf49e093114a7ce9f6f81, equal on the live download and the site | sha256sum of the live file |
| Website | Cloudflare Pages deployment 240091ba (branch main); home links levlofit-1.0.3.apk; /version.json = 1.0.3 build 5, so 1.0.2 phones show "Update ready" | curl |

## 2026-10-30: release 1.0.2 (owner-approved: signup guard migration, APK, website)

| What | Value | How checked |
|---|---|---|
| Migration | signup_guard (file 20261030100000) applied with apply_migration: before-user-created hook function, hourly purge-unconfirmed-users cron job. The hook is not active until the owner selects it under Authentication > Auth Hooks | apply_migration result; pgTAP on a throwaway stack (215 tests) |
| Android APK | com.levlofit.app 1.0.2, versionCode 2004, 13.0 MB, release certificate 7c510c35...4c431384. First build with the update check compiled in (levlofit.pages.dev/version.json); 1.0.0 and 1.0.1 never checked, so their users must install 1.0.2 by hand once | aapt2, apksigner, libapp.so string check |
| APK SHA-256 | 0bb3b03c08bbcd1f6e97e5a39321b78ff356511e2f4705c2db6bd38e44a9cbbb, equal on the live download and the site | sha256sum of the live file |
| Website | Cloudflare Pages deployment 2017e667 (branch main) by tools/release_android.sh; home links levlofit-1.0.2.apk; /version.json = 1.0.2 build 4 | curl |

## 2026-10-29: release 1.0.1 (owner-approved: migrations, functions, APK, website)

| What | Value | How checked |
|---|---|---|
| Backup before changes | db-backup run 40777558939: 5 dumps, AES-256, decrypt round trip OK | GitHub Actions log |
| Migrations | 20261029600000_mixed_regions, 20261029700000_packaged_foods applied with apply_migration; preflight: no multi-region values, 0 food_log rows without food_code | Read-only preflight; schema fingerprint after = local stack (colgrant 523 2949448d1566, column 274 8f4ad631d3a6, constraint 201 1f6f1a812d91, function 15 8ff793963657, index 65, policy 38 43717f6f6703, trigger 11) |
| Android APK | com.levlofit.app 1.0.1, versionCode 2003, 13.0 MB (native libraries now compressed: Cloudflare Pages refuses files over 25 MiB), same release certificate 7c510c35...4c431384, not debuggable, allowBackup false; permissions add CAMERA (barcode scan only), no microphone or storage | aapt2, apksigner |
| APK SHA-256 | 8dd9f45c1d86ba30b5acabd726afd0b2178a5c606ef9097c87c9a2fef3dcc3a4, equal on the live download and the site. Replaces build 52c849f4..., live for about 20 minutes, whose app_version.dart still said 1.0.0+2 (its update notice would keep offering 1.0.1; installing the fixed file over it ends that). CI caught it in release_helpers_test | sha256sum of the live file |
| Website | Cloudflare Pages deployment 17d5b336 (branch main, replaces 083cc000): /, /handbook (43 chapters), /privacy, /terms, /delete-account, /app/, /version.json = 1.0.1 build 3; report-only CSP served, no violations on the home page; search opens Handbook chapters | curl and browser |
| Edge Functions | body-check v2 and coach-chat v23 deployed from 0911278 with `supabase functions deploy --use-api` after the owner logged in; both booted without errors (35-41 ms) and refuse signed-out calls (401); delete-account v13 and generate-plan v21 unchanged | Function list, function logs, signed-out probe |
| CI | Run 40777242775 on 6b274a9: all 6 jobs green | gh run view |

## 2026-10-29: state of the live release (read-only checks, owner-approved)

| What | Value | How checked |
|---|---|---|
| Website | https://levlofit.pages.dev, serves /, /privacy, /terms, /delete-account and /download/levlofit-1.0.0.apk (200, application/vnd.android.package-archive) | Browser fetch |
| Live headers | HSTS max-age=31536000; includeSubDomains, X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy camera=(), microphone=(), geolocation=(), payment=(), usb=(). No CSP yet (report-only CSP added in website/public/_headers, ships with the next site deploy) | Response headers of / |
| Android APK | com.levlofit.app 1.0.0, versionCode 2002, targetSdk 36, allowBackup false, not debuggable | aapt2 dump badging and xmltree |
| APK signature | APK Signature Scheme v2, signer CN=Levlofit, OU=Levlofit, O=Levlofit, L=Hyderabad, ST=Telangana, C=IN; certificate SHA-256 7c510c3524ede1844d4081b8890663bd25b4f1ec02495a648bb3e3bd4c431384 (release key, not the Android debug key) | apksigner verify --print-certs |
| APK file SHA-256 | 7aa7e737d1a8fc5bafea4b631b0673b16e83ad80bbb7a11b82e27137b2c39f54, equal to the checksum shown on the website | sha256sum of the downloaded file |
| Database schema | Equal to all local migrations up to 20261029500000 (12/12 fingerprint kinds); history table not updated since 20261007092712, see docs/MIGRATION_RECONCILIATION.md "Production state" | tools/schema_state.sql, read-only |
| Reference data | foods 571, goal_catalog 12, curriculum_levels 36, handbook_chapters 43, food_sources 3: hashes equal to local; exercises 1500 catalogue rows | Read-only hashes |
| Edge Functions | delete-account v13, generate-plan v21, coach-chat v22, body-check v1, all last updated 2026-10-28 | Supabase function list |
| Rate limits | check_rate knows body_check_day (3 a day) | ops_health.sql |
| Operations | 0 orphan progress photos (1 photo in total), 0 app errors in 7 days, 0 users at the body-check cap | ops_health.sql |
| Funnel | 6 accounts, 5 new in 7 days, 5 finished onboarding, 2 active in 7 days | ops_health.sql (counts only) |
| CI | Hosted on GitHub; every push since 2026-10-28 failed only the "Handbook evidence register" job (stale .pyc in a same-second test edit); fixed locally in data/evidence/extract_claims.py, proven on the next push | gh run list / view |

### Waiting for the next release (built and tested locally, not deployed)

- Edge Functions: body-check fails closed on rate-limit errors and refuses oversized uploads; coach-chat assumption rule and packaged foods in diary totals. Deploy needs the owner's approval (CLAUDE.md).
- Migrations 20261029600000_mixed_regions and 20261029700000_packaged_foods (docs/RELEASE_CHECKLIST.md 3.7s, 3.7t).
- App: secure session storage, offline read-only copy, health-change hold, strength card, Level check guide, muscle map tap slop, mixed regions, barcode lookup.
- Website: Handbook pages, estimate, search fix, report-only CSP, accessibility fixes.
- Workflows: ops-health.yml (daily) and restore-drill.yml (weekly) need the SUPABASE_DB_URL secret, which the backup already uses.

### Rollback

- Website: redeploy the previous `website/out` build (`npx wrangler pages deploy` of the earlier commit) or roll back in the Cloudflare Pages dashboard.
- App: users keep 1.0.0 until they install a newer APK; an APK update cannot be rolled back on a phone, so a bad release is fixed forward with a higher versionCode signed with the same key.
- Database: each migration's rollback is in docs/RELEASE_CHECKLIST.md; take a backup first (db-backup workflow, workflow_dispatch).
- Edge Functions: redeploy the previous commit's function source.
