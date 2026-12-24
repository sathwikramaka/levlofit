# Coach moments

Last updated: 2026-12-24 (on branch `levlo/coach-moments`, not released).

What a good human coach does on the days that matter, and what does it here. Owner request 2026-12-23: the coach guides
each person day by day and writes first, in messages that feel written for them, about two a day.

**Where a rule comes from.** "Study" means a published trial, read as its abstract. "Practice" means what coaching guides
advise, which is experience, not proof. "Levlofit rule" is our own choice, with no source claimed.

## The moments

| Moment | What a real coach does | What does it here | New |
|---|---|---|---|
| Start of the day | Says what today holds, in one line | Morning message: session, first move and time, or rest; breakfast from their plan | Yes |
| Before a session | Reminds at their training time, with what they did last time | Workout message with the first move and the last heaviest set | Yes |
| Just finished | Notices it, says something specific | Session summary; the evening message names a new best or a finished week; in chat no advice for a session that is over | Partly |
| One missed session | Writes the next day without blame; no doubling up | Next-morning message; the coach answers the same in chat | Yes |
| Two missed in a row | Makes the return smaller | Message: one set fewer on each move | Yes |
| Silence | Asks what happened, then gives space | Messages stop after the third missed session with nothing logged for 5 days; the "haven't seen a session" check-in, at most twice | Partly |
| Back after weeks | Restarts lighter | Welcome-back check-in and lighter first sessions | No |
| Fewer sessions than planned | Fits the plan to the life | Check-in after 3 weeks: fewer days or shorter sessions | No |
| Meals | Says the next meal, not a diet | Dinner or lunch message from their own plan, gone once that meal is logged | Yes |
| Eating well under target | Asks what gets in the way | Food check-in after 5 logged days | No |
| Bad food day, party, festival | No skipping meals to make up; how to choose there, not a menu | Day-after line; a wedding, party or festival is answered by code | Yes |
| Water | Reminds once, while it is short | Water message with litres so far, gone at the target | Yes |
| Bad sleep, low energy | Lightens the session | Day-after advice, lighter session card, check-in after 3 low days | No |
| Plateau | Looks at sessions, food and sleep before changing anything | Stall check-in after 6 sessions or 3 weeks of weigh-ins | No |
| Travel or a long journey | Gives a version that needs nothing | Answered by code: food that keeps without a fridge, what to buy, rest or a short routine | Yes |
| Fasting | Moves meals and training; sends anyone with a condition to their doctor | A vrat gets a counted day without grains or pulses; with a saved condition the doctor comes before any menu; training while fasting is lighter, 3 or more reps left (all by code) | Yes |
| Exams, a heavy work spell | Cuts to the least that keeps the habit | Answered by code: one or two short sessions a week, the first three moves | Yes |
| Bored | Changes a few moves, keeps the plan | The coach in chat, by its own rule: swaps, never longer sessions | Yes |
| Pain, illness, pregnancy | Stops and sends to a doctor | Doctor line, pain check-in; no training message is sent at all | No |
| Emergency, crisis | Gets help first | Fixed replies written by code | No |
| End of the week | Looks back and names the next session | Sunday message, then the week's story | Yes |
| Every 4 weeks | Goes over the food again | Food talk | No |

## Rules for the messages

1. Two a day by default, one to four by choice. A message that was sent counts even when its subject is done later.
2. Most useful first: the week (on Sunday), the session, a missed session or the morning plan, a best, dinner, water, lunch.
3. Each message carries at least one fact of theirs: name, session, last lift, planned meal, litres, sessions done.
   On the weigh-in day the morning message, or the one after a missed session, asks for it and goes first.
4. What is done is never asked for: every log writes the coming days again.
5. Nothing about body weight, health, injury or pregnancy: a lock screen can be read by others. With a medical hold,
   pregnancy or pain logged in the last 7 days there is no training message, and the reason is not said.
6. No guilt and no streak threats. After two messages about missed sessions the coach goes quiet.
7. Nothing comes in quiet hours (10 pm to 7 am unless changed). Each kind has its own switch and time.
8. The person's own reminders and fixed water reminders are theirs: they come on top, at the times they chose. With
   fixed water reminders the coach sends no water message of its own, and its row says so.

In chat, a rule of one or two sentences for the day goes to the AI only with a message about that day (`momentRule`).

All thresholds are Levlofit rules. Messages are written by code on the phone: no server push, no key, no AI text.

## What the studies say

- Suggestions fitted to the moment raised steps in the next 30 minutes by 14% on average (not quite significant), with a
  far bigger effect at the start than later (HeartSteps, 44 adults, 6 weeks, up to 5 a day;
  [doi 10.1093/abm/kay067](https://doi.org/10.1093/abm/kay067)). So: few messages, and not the same line every day.
- A tailored message made people 3.9% more likely to use the app in the next 24 hours (1,255 users, 89 days;
  [doi 10.2196/10123](https://doi.org/10.2196/10123)).
- About one activity or salt message a day did not raise steps in the next hour (287 adults with high blood pressure;
  [doi 10.2196/78218](https://doi.org/10.2196/78218)). So: messages help someone come back to a plan; no claim that they make anyone fitter.
- Missing one chance to do a new habit did not materially change how it formed (96 volunteers, 12 weeks;
  [doi 10.1002/ejsp.674](https://doi.org/10.1002/ejsp.674)). So: "One missed day changes nothing."

Practice: use check-ins to find what got in the way and solve that, and plan outreach ahead
([NFPT](https://nfpt.com/client-check-ins-checking-in-is-good-for-business-and-results/)).

## Not covered yet

- A message can only know what is logged on this phone or was loaded when the app was last open. Someone who logs on two
  devices can get one message about something already done; the wording allows for it ("If you trained, log it").
- Meals are named only after Diet has been opened once for the current plan.
- On the web, messages appear only while the app is open.
