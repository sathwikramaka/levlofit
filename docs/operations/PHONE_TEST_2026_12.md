# Phone test before the January release

Test build of the redesigned app, about 20 minutes on a cheap Android phone. It installs over the app you have and keeps
your data. You (the round button on Today) > Settings still shows 1.2.2: that number changes only in the real release. The
app talks to the live service, so the coach on the phone is the live coach, not a newer one that waits for a deploy.

Which file: the one named `most-phones` for almost every phone. If Android says the app is not compatible, the phone runs
32-bit Android: use the one named `old-32bit-phones`. (The website offers only the 64-bit file today.)

| # | Do | Should happen |
|---|---|---|
| 1 | Install it, open it twice | Opens in a few seconds, you are still signed in, no update card |
| 2 | Move through the five tabs (Today, Train, Coach, Food, Progress), scroll each one fast | No stutter, nothing cut off, nothing behind the phone's own buttons |
| 3 | Today: tick Eat, then tap Recover and pick one line | The edge of the coloured field turns a little more level each time and the ball settles |
| 4 | Today: Start workout. Change the weight with plus and minus, press Set done twice, press Home, wait five minutes, come back | The sets are still there, the rest time is right, and the picture always belongs to the move on screen |
| 5 | Finish the workout early | It asks once, says what you did counts, then shows the recap with Share and Done at the bottom |
| 6 | Food: Add what you ate, then Ate it on a meal, then Swap another. You > Food diary: search "poha" | The protein line on top goes up; the meal says "In your diary"; after the swap the day stays near your target |
| 7 | Coach: tap one of the ready questions, then ask your own | An answer in a few seconds; the keyboard never covers the text field |
| 8 | Progress: look at the top, then "Play your week as a story" | What got stronger comes first, then the weeks kept; no scolding anywhere |
| 9 | You > Reminders: set a coach message a few minutes ahead, lock the phone | It arrives, perhaps some minutes late; the whole text shows; the icon is not an empty square |
| 10 | Leave the app closed for more than an hour first, then turn off mobile data and Wi-Fi, open the app | Your last plan is there in about five seconds with a clear note, and Food shows your meals |
| 10a | Still without a connection: start a workout, log two sets, finish it and say how it went; tap Ate it on a meal, add a glass of water, do the check-in. Close the app completely, open it, then switch the connection on | Each one says it is kept on the phone and stays there after reopening. A few seconds after the connection is back, everything is in the app once, nothing twice |
| 11 | Phone settings: largest font, then dark mode | Everything can still be read and tapped. With a dark app on a light phone, and a light app on a dark phone (You > Settings), can you still see the phone's own three buttons? |
| 12 | Add both home screen widgets | They show today's session, the week and your level, and the weeks kept |
| 13 | Use it for a normal day | Battery use and warmth stay normal |

For anything wrong: a screenshot, the phone's name and Android version, and what you did just before.
