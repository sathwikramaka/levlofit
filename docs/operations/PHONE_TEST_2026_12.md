# Phone test before the January release

Test build of 2026-12-24, about 20 minutes on a cheap Android phone. It installs over the app you have and keeps your data.
More > Levlofit still says 1.2.2: that number changes only in the real release. The app talks to the live service, so the
coach on the phone is the live coach (v95), not the newer one that waits for a deploy.

Which file: `levlofit-test-28-most-phones.apk` for almost every phone. If Android says the app is not compatible, the phone
runs 32-bit Android: use `levlofit-test-28-old-32bit-phones.apk`. (The website offers only the 64-bit file today.)

| # | Do | Should happen |
|---|---|---|
| 1 | Install it, open it twice | Opens in a few seconds, you are still signed in, no update card |
| 2 | Move through the five tabs, scroll each one fast | No stutter, nothing cut off, nothing behind the phone's own buttons |
| 3 | Today: answer the coach's check-in | The next line fits your answer; your Today card changes |
| 4 | Workout: start today's session, tick two sets, press Home, wait five minutes, come back | The sets are still ticked; the rest timer is right |
| 5 | Diet: tap Ate it on a meal, swap another. More > Food diary: search "poha" | The meal is marked "In your diary"; after the swap the day stays near your target; search answers quickly |
| 6 | Levlofit AI: ask about your food, then about a move | An answer in a few seconds; the keyboard never covers the text field |
| 7 | More > Reminders: set a coach message a few minutes ahead, lock the phone | It arrives, perhaps some minutes late; the whole text shows; the icon is not an empty square |
| 8 | Leave the app closed for more than an hour first, then turn off mobile data and Wi-Fi, open the app | Your last plan is there in about five seconds with a clear note, and Diet shows your meals |
| 9 | Phone settings: largest font, then dark mode | Everything can still be read and tapped. With a dark app on a light phone, can you still see the phone's own three buttons? |
| 10 | Use it for a normal day | Battery use and warmth stay normal |

For anything wrong: a screenshot, the phone's name and Android version, and what you did just before.
