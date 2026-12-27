# App redesign: research and proposal

Status 2026-12-24: approved by the owner ("redesign the whole app as well as the website according to it") and being built
on the branch `levlo/app-redesign`. All five tabs, the workout screen, You, levels and the website are built. Nothing is live. Drawn screens (private to the owner):
https://claude.ai/artifact/L6PXfg4MFcGYf2WUtCFbhU

Sources marked **read** were opened and read. Those marked **extract** were only seen as search extracts, because the page
refuses automated reading; treat them as weaker.

## What brings people back

| Finding | Source | What we do with it |
|---|---|---|
| A health habit takes long: medians of 59 to 66 days, single people 4 to 335. Only 4 of 20 studies measured it, and many had a high risk of bias. Morning habits and self-chosen ones were stronger. | Singh, Healthcare, 2024 (read) | People choose their own time and goal. Nothing in the app calls 21 days a habit. |
| Among 53 programmes for more than 60,000 gym members, the best one gave a tiny reward for coming back after a missed workout: 27% more visits. | Milkman, Nature, 2021, as told by Penn Today (read) | The day after a miss gets its own screen, with a 15 minute start. |
| A log that shows a broken streak lowers what people do next, most of all when they blame themselves. Being able to repair it softens that. | Silverman and Barasch, J Consumer Research, 2023 (abstract read) | We count weeks, not days. One missed session a week is covered. The screen never shows a zero. |
| Duolingo separated the daily goal from the streak: one lesson keeps it. | Duolingo blog, 2020 (read) | A short session keeps the day. |
| Food and fitness apps go together with disordered eating in several studies: a link, not proof of cause. In a small study, 24 women with an eating disorder said apps made it worse by their focus on numbers, by overuse and by some kinds of feedback; rigid diets, negative messages and competition were named too. | Eikey, BJPsych Open, 2021; a review in Body Image, 2025 (extracts) | See "Never" below. |

## How leading apps handle each screen

| Screen | What they do | What we take, and what we do differently |
|---|---|---|
| First questions | Long: a study of 26 health apps found a median of about 20 screens (extract). Runna uses the length to make people believe they can do it (extract). | Six questions. The first week is visible and grows with each answer. |
| Today | Google Health puts coach messages on top and uses a weekly target, so a busy day can be made up (read). WHOOP leads with three dials and is criticised for too much (extract). Gentler Streak counts rest and sick days (extract). | One plan, one button, three steps. Rest is a plan too. |
| Workout | Hevy shows last time beside today, and a tick starts the rest timer (extract). | The same clear row, with one very large weight to read from the floor. |
| Food | MacroFactor logs on a timeline (read) and is neutral about missed targets (extract). Healthify lets people say, type or photograph Indian food (extract). | A timeline by clock time, and a range called "enough" in place of a limit. |
| Coach | Google Health lets people change workouts by talking to the coach (read). | Each change shows was and now, and one tap accepts it. |
| Progress | Strava counts weekly streaks (extract). MacroFactor shows a trend, not the single weight (extract). | Strength and everyday wins first. Weight is closed until someone opens it. |

Not found: public pages that show today's screens of cult.fit or Apple Fitness in detail.

## The idea: the level

Each main screen has a coloured area that ends in a level, with a ball resting on it. Every finished step brings it closer
to level. A missed day tilts it a little. It is the logo and the slogan, "Find your level", turned into the way the app works.

- **Colour:** flat only. Orange for today, graphite for training, green for food and rest, white and grey for reading.
  The gradients left in the app go (coach header, icon tiles, share card).
- **Type:** Geist, very large headings that say the point in words. No small capital labels.
- **Cheap phones:** drawn at 360 by 800. Only one flat shape turns and one ball moves; no blur, shadows or video.
  Aim: no dropped frames on a phone with 3 GB of memory, measured in a release build before and after.
- **Menu:** Today, Train, Coach, Food, Progress. The coach gets the middle; what is in More moves behind the profile button.

## The day as a loop

1. **Morning:** one message from the coach with today's plan, at the time the person chose.
2. **During the day:** three steps, move, eat, recover. Each is done with one tap.
3. **After training:** what got better than last time, in one line. Then the coach asks one question.
4. **Evening:** the day is level, and the app says there is nothing left to do.
5. **After a miss:** a smaller start, the plan moved for them, the weeks kept.

## Never

- A reward, streak or praise for eating under the target, for losing weight, or for training while ill or in pain.
- Red figures for food, a guilty text, a countdown, "you lost your streak", an endless feed, a random reward.
- More than two personal messages a day, or any in quiet hours.
- Weight on Today, or a comparison with other people's bodies.

## If approved

Build in steps, each tested on the emulator and a cheap phone: colours, type and the level; Today with rest day and comeback;
Workout; Food; Coach; Progress; first questions; then all other pages. `DESIGN.md` and the design brief change in the same step.
