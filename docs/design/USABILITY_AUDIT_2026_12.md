# Usability audit, 2026-12-25

Last updated: 2026-12-26. Owner request: the app "feels somewhat different" and should be easy to use. Every screen was walked on the
emulator (360 x 800 dp) as a new person and as someone five weeks in. The look stays; what gets in the way goes.

## Principles used

| Principle | Source |
|---|---|
| People expect an app to work like the others they use | [Jakob's law](https://jakobnielsenphd.substack.com/p/jakobs-law) |
| Visible, labelled navigation; hiding it cuts discovery almost in half (179 people) | [NN/g, hidden menus](https://www.nngroup.com/articles/hamburger-menus/), [icons need labels](https://www.nngroup.com/articles/hamburger-menu-icon-recognizability/) |
| 3 to 5 equal places in the bottom bar | [Android layout guidance](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns) |
| More choice hurts most when it is complex or people are unsure (99 observations); an earlier review found a mean effect near zero, so this is a guide, not a law | [Chernev 2015](https://www.kellogg.northwestern.edu/academics-research/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual/); Scheibehenne 2010 |
| About half of people hold the phone in one hand, so the main action belongs low | [Hoober 2013](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) (extract) |
| One topic a page | [GOV.UK](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/) |
| Poor user experience is one of six reasons people leave health apps (median 70% within 100 days) | [JMIR 2024](https://jmir.org/2024/1/e56897) |

How other fitness apps lay out each screen: `APP_REDESIGN_2027.md`.

## Findings, by impact

| # | Screen | What got in the way |
|---|---|---|
| 1 | Sign-up | Continue is grey and silent. On the food page the missing answer (allergies) was off screen, and the auditor got stuck |
| 2 | Kitchen | One tap for a home kitchen, none for a hostel or PG; mess meals are last and "optional" |
| 3 | Today | The button says 25 minutes, the Move row and Train say 45 |
| 4 | Today | "Wednesday slipped" opens the day with a failure, after five weeks kept and a session on Tuesday |
| 5 | Today | The daily check-in hides behind Recover, a sheet and a button |
| 6 | Food | Adding a food starts from an empty search, though the same three foods were logged 27 times |
| 7 | Sign-up | "Question 1 of 10" turns into "2 of 9" |
| 8 | Sign-up | The orange top takes 36% of the screen; days 6 and 7 wrap to a second row |
| 9 | Food | "Enough for you is about 118 to 131 g" does not say of what |
| 10 | All tabs | The way to profile and settings is a bare letter, on Today only |
| 11 | Permissions | Continue is below the fold, under an orange Allow |
| 12 | Progress | Weight is closed away, also for someone who wants to lose or gain |
| 13 | Food | Four orange "Ate it" buttons on one page; orange should mean one main action |
| 14 | Settings | "Protocol" for goals, days, diet and budget says nothing to a newcomer |

## What was changed (live since release 1.2.4)

| # | Now |
|---|---|
| 1 | Continue always answers: "Still to answer: allergies. Pick None if you have none.", and the page moves to that question |
| 2 | "Where does your food come from?" with two equal tiles, home kitchen and hostel or PG mess |
| 3 | Move says "25 minutes is enough" when the button says 25; "All 45 minutes" stands beside it |
| 4 | "Start small today." A session done on another day of that week counts, so Tuesday for Wednesday is no miss, on Today, in the week strip and in messages. Messages say "your plan is still on" |
| 5 | "How is today going?" is a row of its own on Today; 1 to 5 stand in one row |
| 6 | "What you log most" opens the food search, one tap to pick; the keyboard waits |
| 7 | "about 10" until the number is certain |
| 8 | Smaller title in sign-up; seven days in one row |
| 9 | "Enough protein for you is about ..." |
| 10 | A ringed profile picture in the same corner on all five tabs |
| 11 | Continue stays in view; Allow is outlined; the reminder text went from five lines to two |
| 12 | The Weight row says in words how it goes ("on track") for someone who loses or gains; the number stays inside |
| 13 | "Ate it", Connect and the 66 days are outlined |
| 14 | "Your plan", first in the You page |

Found on the way: the add-food sheet was taller than the room left above the keyboard on small phones, so its end was cut off. It now shrinks (test in
`food_diary_test.dart`).

## Left on purpose

- **"I am unwell"** left Today on the day after one missed session, where "All 45 minutes" now stands. It stays after a long break; on other
  days the coach answers it in chat.
- **"Left in the tank"** and **Hybrid training** stay: the glossary and the session explain the first, a whole page the second.
- **Orange, green and black tops** stay; the look is the app's own.
- **Not tested with real people.** The findings come from research and one careful walk, not from watching users. Five people signing up
  while someone watches would tell more than another audit.
