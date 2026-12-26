# The coach's journey: how the app is built around a person and their coach

Last updated: 2026-12-27 (section 8, the website). Owner request: understand the psychology of the user and of the coach, and give the app one clear structure from
making an account to the plan and the daily updates, so that it feels like a real coach. Adds to `USABILITY_AUDIT_2026_12.md` (how people use
screens) and `ONBOARDING_COACH_AUDIT.md` (what a coach does when). "Read" means the page was read; "extract" only a search result or abstract.

## 1. What goes on in the person

| What research says | Source | What it asks of the app |
|---|---|---|
| Wanting it for its own sake predicts staying; feeling able predicts taking part (66 studies) | Teixeira 2012, [PMC3441783](https://pmc.ncbi.nlm.nih.gov/articles/PMC3441783) (extract) | Let them choose, show what they can already do, never push |
| Feedback on what someone did raises belief in themselves. Persuading them does not, and listing barriers goes with less of it. So did rising step by step in difficulty, which speaks against shrinking a plan for everyone (27 studies, small effects) | Ashford 2010, [PubMed 19586583](https://pubmed.ncbi.nlm.nih.gov/19586583/) (extract) | Say what they did, with the fact. No pep talk. Do not open a page with what went wrong. Offer a smaller week, never impose it |
| Planning when and where, clear instruction and praise for effort go with more activity | Williams and French 2011, [PubMed 21321008](https://pubmed.ncbi.nlm.nih.gov/21321008/) (extract) | A day, a time, a first step |
| How exercise feels while doing it predicts doing it again; how it feels after does not | Rhodes and Kates 2015, [Springer](https://link.springer.com/10.1007/s12160-015-9704-5) (extract) | A first session that is easy on purpose; ask how it felt and act on it |
| The best of 53 gym programmes paid people a few cents for coming back after a miss | Milkman 2021, [Nature, via Caltech](https://authors.library.caltech.edu/records/mys88-cc756) (extract) | The return is the moment that counts, not the miss |
| People stay with health apps for guidance, little to think about, good reminders, tailoring | Szinay 2021, [JMIR](https://mhealth.jmir.org/2021/12/e29098) (extract) | One next thing at a time |
| People leave fastest right after installing; a median of 70% are gone within 100 days | [PMC11694054](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11694054/) (extract) | The first week carries the most care |

## 2. What goes on in the coach

A good working relationship is three things: agreeing on the goal, agreeing on the tasks, and a bond. In a study of a text coach for physical activity
the relationship went with sticking to it, and making the coach look human did not help ([Leiden](https://scholarlypublications.universiteitleiden.nl/handle/1887/4245583), extract).
So the coach here gets no face and no made-up name. It earns trust by behaviour:

1. **Listens, and shows it.** Says back what it heard and what it will do with it.
2. **Agrees the plan** instead of handing it over, and asks how sure they are. Precision Nutrition only sets a task the client is 9 to 10 out of 10 sure of.
3. **Says when it will be back**, and is.
4. **Remembers** what was agreed, and brings it up on the day it matters.
5. **Answers what it asked.** A question without a reply is a form.
6. **One change at a time**, never without a yes.

## 3. Where the app fell short

| Stage | Coach | App before |
|---|---|---|
| First screen | Says how working together goes | "Create your account" and a form |
| Questions | Reacts to each answer | Ten forms in a row; "Your plan so far" lists, it does not answer |
| Plan | "Can you do this?" | A long page to read, then "See my first day". Nobody asks whether it is doable, until the third session |
| After the plan | "We talk again on Sunday" | Nothing says when the coach is back |
| Each day | Remembers the week's agreement | The agreement stands in Progress, under the report |
| Evening | Replies to "how was it" | "Saved. Tap to change it." The answer to a bad night comes the next day |
| Any time | One message away | A tab like the others, one of five |

## 4. The structure

Six stages. Each has one question the person has, one thing the coach does, and one thing to do.

| Stage | The person asks | The coach | On screen |
|---|---|---|---|
| 1 Meet | What is this, can I trust it? | Says how it works in three lines | First screen: asks, plans, stays; then the account |
| 2 Listen | Does it get me? | Answers each answer | One topic a page; under the title, what the coach took from the last answer |
| 3 Agree | Can I do this? | Shows the week, asks how sure they are, makes it smaller if not | Plan page: this week, when we talk, "Can you do this week?"; numbers and reasons below |
| 4 Day | What now? | One thing now, then a reply in the evening | Today: the field with one button; the week's agreement; the coach's reply to the check-in |
| 5 Week | Is it working? | Looks back, one win, one fix, next week | The weekly review; what was agreed goes to Today |
| 6 Month and on | What next? | Decides with them | The monthly review; "You and your coach" keeps every talk and says when the next one is |

**Navigation.** Bottom bar: Today, Train, Food, Progress, More (three lines). The coach is a small floating button on those pages, because a coach is
someone beside you, not a place. It is the small robot of earlier versions, without words (owner, 2026-12-26: a wide button with a label covered too much), and opens "Levlofit AI". It is hidden while
someone types, and is not there in a workout, a question sheet or the chat; the pages leave room below their last line for it. More takes the place of the profile picture.
Risk: hidden or moved things are found less ([NN/g](https://www.nngroup.com/articles/hamburger-menus/)). Against it: the four daily pages stay named and visible, the coach's own
questions stay on Today, and the plan page says what the robot is.

**The website** kept its build, and its words were written before this research; they were gone through line by line on 2026-12-26 (section 7). Its
Food and Progress pictures were retaken and the steps on its delete-account page changed; both go out with the app release. The opening film was
recorded again the same day (robot, Levlofit AI, daily check-in, new bar), and the four coach answers on the home page now show the robot and its name.

**The talk (2026-12-26, live since release 1.2.5).** Questions come one at a time beside the small robot, the answer stays in view, and the reply arrives in the same place, one thought
a line. A form collects; a talk shows someone listened. The answers then have to come back, or asking was a form again: the bad-day plan on Today after a missed session,
the reason in the month's look back, last week's agreement as the first question of the next review. The evening reply names their own week ("That is 2 of 3 this week.
Next is Strength on Friday"), because people stop reading a coach that repeats itself.

## 5. Never

No guilt, no pretending to be a person, no "I am proud of you" for weight lost or food not eaten, no confidence question to someone on a medical hold
(a doctor decides there), no praise without a fact behind it.

## 6. Not known

No real person has used this. The research is about people in studies, mostly not in India. Five people signing up while someone watches would tell more than
another table.

## 7. The website's words (2026-12-26)

Owner question: were the website's lines written from this research? Mostly not. Each line on the home page was then held against it. "Read" and
"extract" as above. Two pages could not be opened and rest on their abstracts: Szinay 2020 and Baretta 2019.

| Line or part | Why it says that | Source |
|---|---|---|
| Opening: "It asks about your life first, agrees a week you can keep, and helps you back in after a bad one" (was: checks answers, builds the week, writes to you) | What the person gets, in the order a coach works: listen, agree, be there after a miss | Section 2; Milkman 2021 |
| New part "You decide. It remembers.": four real questions, from the first plan to the month | Agreeing goal and tasks makes the relationship. In a trial on vegetables, having a choice helped; soft wording alone did not | Section 2; [choice trial, 2019](https://dare.uva.nl/id/34e1735f-5e50-4a10-813c-b8838575b8f1) (extract) |
| New part "Never run? Start with one minute.": all eleven steps to scale | A clear first step, and feeling able. That the steps suit people is our own judgement, and the page says so | Teixeira 2012; Williams and French 2011 |
| "The very first one is easy on purpose" | How it feels during it decides whether they come back | Rhodes and Kates 2015 |
| "Miss a day": a short week is "Short, and fine", and "Coming back is what counts" (was: "Let off", "never tells you off") | The return counts, not the miss; words of guilt went | Milkman 2021 |
| Questions first: do I have to be fit, will I get results, what does the AI see | Doubts answered before the download. No result is promised | [NN/g on trust](https://www.nngroup.com/articles/trustworthy-design/) (read; small studies of shops and services, not health apps) |
| Download: what happens next, and that an account is needed | Say it before they give anything | NN/g, as above |
| Kept as they were: the day, the week with the coach, the four answers, the live check, gym, kitchen, Handbook | They already show what the app does instead of praising it | Own judgement |

Not used: gain against loss wording. A 2012 meta-analysis found a small gain for good news, a 2026 review of inactive adults found no clear advantage
([Gallagher and Updegraff](https://link.springer.com/content/pdf/10.1007/s12160-011-9308-7.pdf), [2026 review](https://www.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2026.1782478/full), extracts).
Not said: the price. Low cost is among the things that bring people to a health app ([Szinay 2020](https://www.jmir.org/2020/5/e17572), abstract) and people leave
sites that hide it (NN/g), but the PRD keeps the word "free" off the site. The owner decides.
Not known: whether these words bring more people. Nobody has been watched reading them.

## 8. The website that has to convince (2026-12-27)

Owner decision 2026-12-27: the short page of the day before was a mistake ("very dull, without any information"). The rich page is back; only the
Handbook stays off it. The page has one job: someone who sees it wants the app, installs it and uses it. "Read" and "extract" as above.

| What research says | Source | What the page does with it |
|---|---|---|
| People judge how a page looks within 17 to 50 ms, and like pages that are simple at a glance and look like their kind | [Google Research](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/) (read; about looks, not trust or downloads) | The opening is one line, one sentence, the app itself moving, one button. The detail comes below it |
| 57% of viewing time goes to the first screen and 74% to the first two; people do scroll | [NN/g](https://www.nngroup.com/articles/scrolling-and-attention/) (read; 120 people, 2018) | The live check with the visitor's own first week moved up, right after the day |
| Trust comes from good design, saying things up front, complete and current content, and links to the outside | [NN/g](https://www.nngroup.com/articles/trustworthy-design/) (read) | What the AI sees, who the coach is, that nobody can promise results, and why Android asks a question at install, all before the button. App pictures are current. There are no outside reviews yet, and the page does not pretend |
| Someone who puts in a little fitting effort keeps going more: about 1.6 times the trips on a carpool site. The same effort made 25% fewer people join | [HBS, "The Buy-In Effect"](https://www.library.hbs.edu/working-knowledge/want-people-to-commit-make-signing-up-a-little-harder) (read) | The visitor can build a first week and a bad-day plan. Neither stands in front of the download: the button is in the opening and in the bar on top |
| A plan of the kind "when this happens, I do that" helps people reach goals (94 tests, medium to large); for exercise the effect is small to medium | [Gollwitzer and Sheeran 2006](https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f), Bélanger-Gravel 2013 (extracts) | "Make your plan for a bad day now": two taps, and the coach's own sentence comes back |
| A long page can win for something people doubt, a short one for something simple; the published cases disagree | [CXL](https://cxl.com/long-form-or-short-form/) (extract, practitioners) | A health app from outside the Play Store raises doubts, so the page answers them. Weak evidence: own judgement |

New parts: the first week under the live check; the bad-day plan; "Today's move", one a day, so a visit tomorrow has a reason; "Five things it will
not do"; a Download button in the bar on every page; a code to scan from a computer; three install steps.

Left out on purpose: countdowns, "only today", invented counts, reviews or logos, before-and-after pictures, a pop-up when someone leaves, a price.
They may lift downloads. They cost the trust a coach needs, and most of them would be untrue here.

Could not be opened: the review of what makes people take up health apps (Szinay 2020), tried at three addresses. Not known: whether this page brings more
downloads than the short one. Nobody has been watched using it, and the site counts no visitors.
