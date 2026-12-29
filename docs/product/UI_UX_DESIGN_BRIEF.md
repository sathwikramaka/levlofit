# Levlofit: UI/UX Design Brief

Last updated: 2026-12-30, for release 1.3.2. 2026-12-30 (in code, not released): all words the app shows are English; no other language is planned. Names of Indian dishes stay. 2026-12-29 (in code, not released): another 100 bookish Handbook words replaced (threshold, contested, convention and the like). 2026-12-29 (in code, not released): Handbook wording: short sentences, every gym or food term explained at the top of the chapter, no statistics words, reading level checked by `data/handbook_book/plain_check.py`. 2026-12-28 (in code, not released): words for evidence: a link between two things is "goes with", never "causes"; a number from one study says so. the research page uses the rule card of the Hybrid page (tag, title, one or two plain sentences, sources). each training style tile has one line on what it is, and the leading one the tag "Leads"; in a session that trains several goals each move has a muted line "Trains: Calisthenics, Muscle building base", in the plan list and in the session; a goal trained that way reads "Also training, in the same sessions as Calisthenics". 2026-12-27 (live with release 1.3.2): a short text part under the vitamins and minerals table. 2026-12-27 (live with release 1.3.1): the stages card on the Hybrid page. 2026-12-27 (live with release 1.3.1): the "Change this meal" sheet and the vitamins and minerals table (component list). 2026-12-27 (live with release 1.3.0): the website is rich again: things to try (the live check with a first week, a bad-day plan, a move a day) between things to read, and one Download button always in reach. 2026-12-27 (live with release 1.3.0): what is kept on the phone is said in one line without blaming the network; a page never goes blank while it reloads. 2026-12-27 (live with release 1.2.9): without a connection the app says once that sets are kept on the phone; the website shows only what helps someone decide to download: four app pictures, questions, download. 2026-12-26 (live with release 1.2.8): a line on Today names the next thing to do (a meal, a time for bed), never the same sentence every day, and says it once on the page. 2026-12-26 (live, website only, no new app version): two new home page parts, both from existing pieces: four questions as plain rows, and the running steps drawn to scale (orange is running, a thin line is walking). 2026-12-26 (live with release 1.2.7): the guided run uses the level field with one big clock: orange while running, graphite while walking. A session without sets shows no "0 sets" row. 2026-12-26 (live with release 1.2.6): no new component; the coach's words after a workout are body text under the session's name. Weigh-ins are "2 or 3 mornings a week" everywhere. 2026-12-26 (live since release 1.2.5): the coach question card and sheet drawn as a talk. 2026-12-26 (live since release 1.2.4): the app rebuilt around the coach, see `docs/design/COACH_JOURNEY_2027.md`. 2026-12-26 (live since release 1.2.4): the ease-of-use round. See `docs/content/ONBOARDING_COACH_AUDIT.md` and `docs/design/USABILITY_AUDIT_2026_12.md`. 2026-12-25 (live since release 1.2.4): eight main goals at sign-up with Gain weight, see `docs/content/ONBOARDING_COACH_AUDIT.md`. 2026-12-25 (live since release 1.2.3): new notification sounds, and a silent update alert in quiet hours. 2026-12-22 (live since release 1.2.3): the coach check-in card. 2026-12-24 (branch `levlo/coach-moments`, live since release 1.2.3): the coach writes first, see `COACH_MOMENTS.md`. Keep current: see "Keeping these documents current" in `CLAUDE.md`. 2026-12-24 (coach part live in coach-chat v91, app part live since release 1.2.3): the notification icon is the mark alone, in one colour. 2026-12-24 (pull request): the website's new look, rules in `DESIGN.md` section 1. 2026-12-24 (pull request, live since release 1.2.3): the website's opening film. 2026-12-25 (live that day): its pause button and the black line under it are gone. 2026-12-24 (live since release 1.2.3): faults of the small-screen walk of the release build. 2026-12-24 (branch `levlo/app-redesign`, live since release 1.2.3): the app redesign, see `docs/design/APP_REDESIGN_2027.md`. 2026-12-25 (branch `levlo/app-redesign`, live since release 1.2.3): the pages behind You, the libraries and the exercise page in the new style. 2026-12-25 (branch `levlo/app-redesign`, live since release 1.2.3): food figures are plain text colour, never orange or red; section headings use one bold style. 2026-12-25 (live since release 1.2.3): the website's inner pages open on the tilted field with the bubble, see `DESIGN.md` section 9; a Handbook comparison ticks its better side, or neither when the book marks it neutral.
Tokens and logo rules in full: `DESIGN.md`. Code: `app/lib/theme.dart`.

## 1. Direction

Calm, plain and easy to scan: rows with hairlines on soft grey, one coloured field on top, one accent, and the next action obvious. Premium and trustworthy
for Indian users, and never looking AI-made. Redesigned 2026-11-07 at the owner's request after reviewing Apple Fitness,
Google Fit and Google Health, and the strength loggers Hevy and Strong. Patterns were learned from them; the look, words
and data are Levlofit's own.

What the review changed:

| Pattern seen | What Levlofit does |
|---|---|
| Apple Fitness and Google Health: a few fixed bottom tabs, and a first screen you can customise | Five named tabs that never move: Today, Train, Coach, Food, Progress. Today is one plan and three steps, nothing to arrange |
| Google Health: a weekly target beside the day's plan | Two weekly rings, training days and active minutes (WHO), with plain numbers beside them |
| Hevy and Strong: open, tap the routine, start lifting | Workout opens on today's session. A session opens on its exercises, with warm-up folded |
| Coach inside the app, not on top of it | Levlofit AI is the middle tab; nothing floats over content |
| One score, not three | The game level is the only one: the older XP rank and the 0 to 100 rating are gone (2026-12-24); the 66-day challenge stays on Progress |

Not copied: Apple's three coloured rings, Google's names, any layouts or artwork.

Principles: one clear next action per screen; useful information before decoration; real data only; no guilt; every
number has a label or unit.

## 2. Colour

| Role | Light | Dark |
|---|---|---|
| Page | `#ECECEE` | `#0E0E10` |
| Card | `#FFFFFF` | `#18181B` |
| Track, quiet panel | `#E1E1E4` | `#222226` |
| Text | `#0E0E10` | `#F0EEE9` |
| Muted text | `#5C5C63` | `#9A9690` |
| Accent, orange | `#FF6A1A` | `#FF6A1A` |
| Orange as text | `#B8420B` | `#FF8A4C` |
| Progress and done, green | `#7DB86A` | `#8CC67A` |
| Bar, filled panels | `#3A3A3E` charcoal | `#2A2A2E`, panels `#18181B` |

Text on orange is dark, never white. Orange marks the main action, level and rank progress, and the bubble. Green only
for progress and done, always with a number or label: done marks (Today's "Done today", the week strip's done days, DONE labels
in green text `#2F7D4F` / `#5FB482`) are never orange. No other accents.

## 3. Type

Geist everywhere in the app; numbers with tabular figures. Unbounded for the wordmark and moment numbers (level up, share card). Noto Serif for long Handbook
reading. Headings 30 to 32 px in 800, part headings 16 to 17 px, body 15 to 16, captions 13; sentence case, no small capitals. 12 px minimum.

## 4. Shape and motion

- No cards: a part of a page ends with a hairline. Flat grey panels (no border) for the coach's question and notes in the Handbook. Pills for buttons and chips; inputs 18 px.
- No gradients anywhere: the coach header is one flat charcoal field, share pictures on a photo have one flat dark cover. The
  phone's own button bar takes the page colour, light and dark.
- Motion (redesign 2026-11-29): five durations only, `Motion` in `theme.dart` (short 160, medium 240, long 360 ms,
  reveal 700, moment 900) on the brand ease. Android uses predictive back (the back gesture previews the screen below)
  and the platform fade-forwards move otherwise. Shared elements fly between screens: rank badge (card to game screen),
  chapter number (list to chapter), move animation (library to move). Numbers roll like an odometer; an EXP chip rises
  into the level bar. Everything settles at once under reduced motion.

## 5. Components

| Component | Rule |
|---|---|
| Notification sounds | "Breath", picked by the owner by ear on 2026-12-25 out of seven: soft held notes that swell in over 85 ms like a breath before a lift, A4, D5, F#5, 1.35 s (coach messages, reminders, rest timer). A new version plays the same notes, then one step higher to A5, 1.8 s. Both at -14 LUFS, a little under the sounds they replace. No drums, claps or sharp starts: three such versions were turned down as irritating. Almost nothing between 2500 and 5500 Hz, where sounds were rated most unpleasant ([2008](https://doi.org/10.1121/1.3006380)); notes that fit one harmonic series ([2010](https://doi.org/10.1016/j.cub.2010.04.019)); tones that fade ([2021](https://doi.org/10.1016/j.apergo.2021.103432)). No study shows that a sound builds a habit: the message and what is inside do. At most the chosen number of messages a day and none in quiet hours. No second sound for streaks, sales or missed days |
| Page titles | Big title (Geist 800, 34) fades over the first 44 dp of scroll while the same title settles into the top bar (titleMedium, 700), so the page always says where you are |
| Tab change | Fade through (360 ms): the old tab is gone in the first third, the new one fades in; none with reduced motion |
| Coach button | Levlofit AI's robot (sweatband, visor, antenna) on a round charcoal badge, 48 dp, bottom right, standing still: no label, no ring, no shadow (owner 2026-12-26: a big "Ask your coach" button was in the way). The name stays for screen readers. The website draws the same robot (`website/src/components/fit-bot.tsx`) beside the coach's answers |
| Bottom bar | Docked; five named tabs in fixed positions, the last one More with three lines; current tab has a filled icon and a bold name in ink, no mark behind it |
| Icons for areas | Phosphor Fill in ink, 22 to 24 px, no tile behind them |
| Activity card | Grey panel with two arcs, white stats panel beside it |
| Parts of a page | Heading in sentence case, content, a hairline; no box |
| Plate meal card | Plate picture, name and time, kcal and protein; closed, one line per food with its kcal; a tap opens the table with grams, protein, carbs and fat; Swap, Change and Ate it. Tags say "as you cooked it" and "changed to fit your day" |
| Change this meal | Bottom sheet: each food with round minus and plus buttons, household servings, like-for-like swaps as chips, "Add something else"; one Save button |
| Vitamins and minerals | A table under the day: what the meals bring, "Enough" or "Short" in words as well as colour, then foods that bring more. No red, no blame. Under it a small title and two or three plain sentences, "What I cannot count for you" (live with release 1.3.2) |
| Info card | Label plus short lines: training day, supplements |
| Coach | Opens on "What do you need today, <name>?" and five questions as rows; your messages in charcoal, replies on the page, pill composer |
| Level field | One flat colour at the top of a page, its lower edge tilted up to 6 degrees with a 30 px ball on it; each finished step brings it nearer to level (0.45 s, none with reduced motion). Orange: today's work. Green: rest and food. Graphite: a running session (`level.dart`) |
| Step row | A round 48 dp mark that ticks, a name, one line of detail, a hairline below; the mark and the row are separate touch targets |
| Week row | Seven flat lines with a ball resting on days kept; a rest day counts as kept; a missed day is an empty ring, never red or crossed out; days before joining are plain |
| Activity map | 53 weeks of squares, Monday on top, green in four strengths by minutes trained, today ringed in orange text colour |
| Book figures | Drawn, never images: stat tiles, numbered steps, do (green) and avoid, bars, a donut plate, yes and no flows, ranges, scales; a short note sits at the row end, a sentence goes under it; cites as [n] in tertiary; fit a 320 dp phone |
| Healthy plate check | Three thin bars on Diet's day totals: share by weight and the aim; green inside the aim, orange outside, with one plain fix line |
| Plan tables | Meal and day tables: item left, numbers right in Geist tabular figures, hairline rows, a total row on a faint orange tint with orange numbers |
| Dark panels | Water, Habits, Progress verdict: charcoal, light text |
| Pages behind You | Big title, plain rows with a title, one line and an arrow, no icons and no cards. Nothing logged yet says so in words, never as a row of zeros |
| Filters | One line of chips that scrolls sideways, below the search; they never push the list off the screen |
| Switch | On: orange. Off: a dark ring and thumb on the page colour, so it can be seen (over 3 : 1) |
| Exercise page | Picture, name, how to do it, then muscles and needs as plain lines, then other versions as rows |
| Water | A green level field: the ball rolls to the middle as the day's water adds up; it holds still in between |
| Moments | Level up, on a whole graphite screen like the week story: the bubble drops into the L and settles (haptic on landing), the level rolls up in Unbounded 56 and one ring of short orange strokes bursts out once (flat, no glow; none with reduced motion); the game's moment adds the rank ladder with an orange dot under the current rank; what is new sits on one dark card; Share and Continue. Rank up puts the shield (140 dp) in the L's place, drawing itself (outline, fill, chevrons stamping in with a tap each, bubble last), and bursts as it finishes. Session done: minutes count up, sets, lifted and bests land in turn, worked muscles light up on the body, then EXP. New best: heavy haptic and a short note. No confetti |
| Weeks kept | Eight columns, one block per planned session, green when the week was kept; one missed session keeps it. No day streak, flame or freeze is shown |
| Level row | Shield, "Level n, Rank", green EXP bar, EXP to go; "+n EXP today" only when there is some |
| Workout screen | Graphite field: move, how to stand, its picture (never the last move's while a new one loads), weight and reps in big type with 48 dp minus and plus, one Set done; the ball nears level as sets are done. Below: Set, Last time, Today. Rest bar at the foot, gone after the last set |
| Last week | The report on the page: headline, "Play your week as a story", rows in words ("4 of 4"); a row with nothing in it is left out |
| Session move list | Picture, name, then the dose (sets, reps, rest) in ink; muscles ("anterior deltoid", not "deltoid, anterior") and swaps muted below |
| Buttons and titles (Material 3 Expressive) | Filled, outlined and text buttons are pills that morph to a 14 dp rounded square while pressed and spring back; page titles, the greeting and big questions in Geist 800 at 34, tight (-1.2) |
| Share pictures | Always dark, laid out at 360 x 360 (Square) or 360 x 640 (Story, Your photo) and scaled, exported 1080 px wide; the tall ones print levlofit.pages.dev at the foot; on a photo, one flat graphite cover at 55 %, no box behind the text |
| Stories | Full-screen graphite cards with progress bars on top, one fact each in Unbounded 52, art (ring, drawn shield) above; tap sides to step, hold to pause; still under reduced motion |
| Loading and empty | Loading: blocks in the shape of the content, breathing between 45 and 100 % opacity. Empty: a 96 dp line drawing (plate, search glass, camera, speech bubble) with the orange bubble at its edge and one plain line |
| Widgets | Today widget: session, week, "Level n, Rank" and a thin green bar (hidden until there is something in it); small widget: the ball on its level and the weeks kept ("Week 1, under way" before the first); graphite, 20 dp corners |
| Launch | Android 12+: graphite, the mark scaled into the system circle, its bubble sliding in with a slight overshoot (about 1 s) |
| Small moments | Quest checks draw themselves and finished quests fold into a "done" line; the water bar sloshes as it rises; the rest timer is a ring with a haptic tick on each of the last three seconds |
| Rank badge | Drawn shield with one to four chevrons; Iron to Gold in ink outline, Platinum to Legend filled ink with the orange bubble on top. No colours per rank, no gradients |
| Fonts | Geist, Unbounded and Noto Serif ship inside the app (`app/assets/google_fonts`, 2.1 MB, OFL texts on the licence page): the first launch needs no network and no phone asks Google's servers for them. A weight used in code needs its file |
| Bottom sheets | Every sheet opens with `isScrollControlled` (Flutter caps a plain sheet at 9/16 of the screen, which hid Save on phones) and scrolls its content, so Save stays reachable at large text on a small screen. `app/test/sheet_height_test.dart` pins it for the how-it-went sheet |
| Update card | Today, only when a newer version is out: one sentence as the title, Later and Update under it on the right, wrapping at large text. No Later when the update is needed |
| Small label above a title | Only when it adds something the title does not say ("Step 2 of 4", "In this chapter"). A label that repeats the title is left out. A condition on a field goes in the helper line under it, which wraps, never in the field's name, which is cut |
| Text buttons in cards | Use `flushTextButton` (theme.dart) so the label starts at the card's text edge, not 12 dp in; the height stays 44 dp |
| Large text on a narrow phone | At 150% text and up or 320 dp a row that cannot fit wraps or stacks instead of overflowing: label and action rows use a Wrap inside a full-width box (never a loose `Flexible` beside an `Expanded`: it splits the row 50/50 and leaves the right-hand text at the middle), the Today Start workout and Log as done buttons stack, the water card and the moves strip grow with the text. New screens must pass `layout_sweep_test.dart` |
| Hybrid training card | Workout, under the week's notices: label HYBRID TRAINING, two plain lines ("Strength: 1 of 3 sessions", "Running: 0 of 1 run"), then two small grey lines: the ACSM range, and tips marked "Levlofit tips". Soft card like the others; no colour for done or behind, no guilt wording; reads at 200% text. The day picker's cells grow with large text instead of a fixed 60 dp |
| Coach check-in card | Today, under today's session, only on days the coach has a question (no empty gap otherwise): label FROM YOUR COACH, the title, a grey "Why now:" line naming the logged fact ("You have logged 3 workouts."), then Not now and one filled button (Answer, or Start the test). The sheet: title, one-line intro, at most 3 questions as chips or a number field, each skippable except the health check. Words are neutral about missed or unlogged days ("No judgement. I only know what you log"); never streaks or guilt. Added 2026-12-22 (pull request). Since release 1.2.5: the small robot stands beside the words, the reason stands without "Why now:", and the buttons start on the left, clear of the floating robot. The sheet is a talk: the coach's lines in grey on the left, theirs in graphite on the right, answers as full-width rows of 48 dp or more, one question at a time |
| Hybrid training page | Large title, then YOUR HYBRID WEEK: one soft card with seven equal cells (day letter, a Phosphor icon, one word: Lift, Run, Flex, Mix or Rest, a green check once logged; today has a 1.5 px ink outline; training days sit on surface-2), the plan's notices in small grey, the Hybrid training card. Then one card with the three stages, a thin line between them; the current one says "You are here" in the mono label and opens its detail, the ones behind have a check. Below, groups of rules in one card each: an evidence tag (surface-2 chip, mono label: CITED, EXPERTS DIFFER, LIMITED EVIDENCE, LEVLOFIT TIP), a 17 px semibold title, a grey body, a small grey source line. One orange action only when the plan lacks a half. Never colour alone for evidence: the tag is words. Reads at 200% text, light and dark |
| Share card | Square, always dark, wordmark, one big line, up to three facts; never food or weight |
| Home widget | Graphite, 20 dp corners, orange-text label, cloud title, muted line |

## 6. Words

Plain English, short, specific. Never shame a missed day. Say what is missing rather than guessing. Household units: rice
in grams with cooked and raw, ml only for liquids, no katori or sabzi. No em dashes, no emoji, no vague hero lines.

## 7. Banned

Purple gradients, fake reviews or counters, stock or AI photos, emoji icons, cursor effects, heavy scroll animation,
and any metric the app does not measure.

## 8. Accessibility

48 dp touch targets, text scaling to 1.5, 4.5:1 text contrast, labels on inputs, screen-reader labels on icon buttons,
errors with icon and text. Check at 320 and 390 dp, light and dark.

## 9. Review status

Seen in the 2026-11-07 redesign, on a real Android phone (debug test build, local test account): sign-in, permissions, Today,
Workout, session, Diet, Progress, More, Handbook list, Protocol, exercise library, Habits, Profile, Settings, dark mode. On web
only: a book chapter and its link, coach, Calendar, food diary, Water. **Not reviewed:** later onboarding steps, Build my plate.
