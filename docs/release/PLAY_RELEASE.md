# Getting Levlofit on Google Play

Written 2026-12-27 from Google's own help pages, read that day. The steps marked **Owner** need the owner's own account,
money or decision. Nothing here has been sent to Google.

## What is ready

- `tools/build_play.sh` builds the signed bundle (`app/build/app/outputs/bundle/release/app-release.aab`). It is the same app
  without the in-app updater: Play allows updates through Play only, and the permission to install apps
  (`REQUEST_INSTALL_PACKAGES`) is not allowed for an app that updates itself. The script stops when either is still inside.
- Checked 2026-12-27: signed with the same certificate as the live app, version code 10034. On the emulator the same build as an APK went over the
  released 1.2.9, opened to the welcome page and no longer holds the install permission. Not yet run on a real phone or signed in, and never uploaded.
- It targets Android 16 (API 36), which Play has required for new apps since 31 August 2026.
- Privacy policy and delete-account page: `levlofit.pages.dev/privacy` and `/delete-account`. Answers for the data form:
  `PLAY_DATA_SAFETY_DRAFT.md`.

## Steps

| # | Step | Who | Cost and time |
|---|---|---|---|
| 1 | Open a Play Console account. Google asks for an organization account for "health apps such as medical apps" and does not name fitness apps, so personal should do; an organization account needs a D-U-N-S number and has no 12-tester rule. If the console asks for one, stop and decide then | Owner | 25 US dollars once |
| 2 | Decide the signing key: give Play the key we already use ("use an existing key"). Then people who have the website version can move to the Play version without deleting the app. The Play build is numbered 10,000 higher for the same reason: Android refuses a lower number. With a new Google key they would have to uninstall first; their account data stays safe either way | Owner decides, Claude prepares | - |
| 3 | Settle the food table and the exercise pictures (`docs/legal/SOURCE_LICENCE_REGISTER.md`, "Decision for the owner"). A free app may keep the pictures; the food table needs permission or a replacement even in a free app | Owner | see there |
| 4 | Closed test: at least 12 testers opted in, without a break, for the 14 days before applying. Ask 15, because one who leaves stops counting. Use `docs/operations/FRIENDS_TEST_WEEK.md`; Google asks afterwards what testers said and what was changed | Owner | 14 days |
| 5 | Fill in App content: privacy policy, data safety, health apps ("Activity and fitness" and "Nutrition and weight management"; also needed for a closed test), Health Connect (steps, read only), content rating, target age 18 and over, account deletion link | Owner, Claude reads along | about 1 to 2 hours |
| 6 | Store page: name, short and full text, icon, pictures. Only current app pictures; no claim about results, doctors or users; no price until subscriptions exist | Claude drafts, owner approves | - |
| 7 | Apply for production; the review usually takes up to seven days | Owner | about a week |

## Two versions side by side

- The website release tells older apps to update by raising `MIN_APP_BUILD`. A Play update can wait days for review, so from the
  first Play release on run `MIN_BUILD=<the build that is live on Play> tools/release_android.sh`. Otherwise the coach refuses
  people whose Play update has not arrived yet.
- The refusal text names the website (`UPDATE_MESSAGE` in `supabase/functions/_shared/rate.ts`). Change it to "Update Levlofit" before the
  first Play release; it is a function deploy.
- Each Play upload needs a higher build number in `app/pubspec.yaml` than the last one, also after a rejected upload. Google shows it plus 10,000.
- Someone on the Play version cannot go back to the website's file without uninstalling.

## Sources, read 2026-12-27

- Closed test and applying: https://support.google.com/googleplay/android-developer/answer/14151465
- Permission to install apps: https://support.google.com/googleplay/android-developer/answer/12085295
- Target Android version: https://support.google.com/googleplay/android-developer/answer/11926878
- Account type: https://support.google.com/googleplay/android-developer/answer/13634885
- Health apps form: https://support.google.com/googleplay/android-developer/answer/14738291
- Fee: https://support.google.com/googleplay/android-developer/answer/6112435
