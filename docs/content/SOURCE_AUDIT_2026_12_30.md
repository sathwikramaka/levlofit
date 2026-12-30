# Source audit, 2026-12-30

Owner decision: everything in the app and its engine rests on a proven source, not on a loose figure. This page records what was checked, what changed and what is still open. "Read" means the abstract, the page or the full text was opened. The reviewer is an AI, not a qualified professional.

## How a line is judged

1. A study, a guideline or the food data states it: it stays and names the source.
2. It is a real claim and no source states it: the source's figure replaces it, or it goes.
3. It is a choice we had to make (a portion step, a time to ask again) or plain how-to: it stays, labelled as ours.

## Changed

| Where | Before | Now | Source |
|---|---|---|---|
| Engine `r_cut_floor` | Our rule | 1,200 kcal women, 1,500 men: same value, guideline named | Tham 2023, 10.1111/obr.13520 |
| Engine `r_cut_rate` | Coaching | 0.5 to 1% a week: same value | Helms 2014 |
| Engine `r_bulk_rate` (0.25 to 0.5% a week) | Coaching | Same value, marked research and coaching: it is expert advice on few studies | Iraki 2019 |
| Engine `r_gain_rate` (0.25 to 0.5 kg a week, for people who want to weigh more) | Coaching | Same value, marked research and coaching: our sum from 300 to 500 kcal a day; Iraki repeats the figure but warns advanced lifters off the high end | NHS; Iraki 2019 |
| Engine `r_maintain` | Coaching | Same values | Spiering 2021; Bickel 2011 |
| Engine `r_deload` | Coaching | Same value; athletes do it every 5.6 weeks on average, the trigger is still partly ours | Rogerson 2024, 10.1186/s40798-024-00691-y |
| Coffee before bed (coach, supplements, Handbook 35 and 91) | About 6 hours | About 9 hours for a cup of coffee, about 13 for a pre-workout drink | Gardiner 2023, 10.1016/j.smrv.2023.101764 (24 studies) |
| Walking to 5 km (coach, Handbook 78) | 8 to 10 weeks | 9 weeks or longer | NHS Couch to 5K |
| "Am I strong" (coach, Handbook 87) | 27 target figures of our own | What 1 in 10 contest lifters reach, called a ceiling, not a target | van den Hoek 2024, 10.1016/j.jsams.2024.07.005 |
| Before a test of your best lift (coach, Handbook 79) | Last heavy single 7 to 10 days before; 60 to 70% in the last week | Fewer sets, weights stay heavy, rest before the test | Travis 2020 |
| A week off (coach) | Old weights back in a session or two | Strength held for up to three weeks in trained players | McMaster 2013 |
| Stuck on fat loss (coach) | "That is where the missing calories usually are" | People who could not lose weight ate about twice what they wrote down | Lichtman 1992 |
| Muscle gained a month (Handbook 2) | 0.9 kg men, 0.45 kg women, our estimate | About 0.6 kg in the first months | Benito 2020 (111 studies); Westcott 2012 |
| Jumps a session (Handbook, power and speed) | 60 to 140 by level | Build up to about 50 | Saez 2009 |
| Training for a half marathon and marathon (coach, Handbook 78) | Weekly distances, longest runs and plan weeks from coaching practice | What went with faster and slower times in 997 runners; the weeks are a sum from the 10% rule and say so | Fokkema 2020, 10.1111/sms.13725 |
| Faster 5 km and 10 km (Handbook 78) | 20 to 40 and 30 to 50 km a week | "No proven distance" | None found |
| Sets by level (Handbook, muscle toolkit) | Our ranges | Same ranges; first and last row name a study, the middle row is ours | Pelland 2025; Baz-Valle 2022 |
| Calories for muscle gain (Handbook, weight change) | 5 to 15% above | Names the 10 to 20% of the review and says why ours is lower | Iraki 2019 |
| Caffeine in the food plan | Placed before every session, also in the evening | No place before a session from 1 pm on, with the reason | Gardiner 2023 |
| High blood sugar in the chat | Reply from above 270 mg/dL | From 250 mg/dL (13.9 mmol/L) | CDC, diabetic ketoacidosis, gives this figure for testing ketones. Not training from there on is our own caution, and the reply says so |
| Tofu | No word on which kind | "Pick one with calcium among its ingredients" for people without milk | USDA FoodData Central 172448 (set with calcium sulphate) |
| Where to measure the waist | At the navel | Halfway between lowest rib and hip bone | British Heart Foundation |

## Removed, no source found

- Gym quiet hours "6 to 8 pm" and "almost nobody is watching you".
- The body-fat figures beside each look (Handbook 50).
- "Visible change usually needs 2 to 3 months".
- "Many people pass their old best that way", "that is when the training pays off", "it often starts earlier in the day".
- The waist note's "in the last year" for blood tests.

## Checked and kept

- Tofu on 6 or 7 days without meat, fish and milk: it brings the calcium. A vegan week at 1,550 kcal falls from 109% to 58% of the average need without it. Allowing up to 30 g of sesame a day did not close the gap; ragi is not in the released food table. On a low budget without meat, fish, eggs and milk, calcium reaches only 53 to 65%, and without any animal food B12 is about 0%: the app shows both as short and names a fix.
- Supplement upper limits for vitamin D, vitamin C, folic acid, zinc, iron, calcium and magnesium: the same in the Health Canada tables.
- Low blood sugar steps in the chat: the same as on the NHS page. Emergency care at 300 mg/dL that stays: the same as on the CDC page.
- Meal planner needs: ICMR-NIN 2020. Fibre from 25 g: WHO 2023. Cooking oil: ICMR-NIN 2024.

- Ready answers and everyday answers of the coach: every figure was paired with the source it names. 35 of those papers were opened again (abstract, one full text). None contradicts the answer. Shojaa 2020 was read in full in the earlier paper reading; Wiecha 2025 was not opened.

- The app's evidence page and the hybrid page (`training_evidence.dart`, `hybrid_rules.dart`): read line by line. Their studies are the ones in `PAPER_READING_NOTES.md`, most read in full; lines without a study say "our own".
- `moments.ts`, `health.ts`, `no-ai.ts`, `reviews.ts`: every line with a figure or a study was read. The few research claims name a study or say that nothing is proven; the rest is how-to or our own setting.

## Our own settings, labelled as ours

- The level tests and their ladders: no published norm for everyday adults was found.
- Highest fibre in a planned day (45 g), portion steps and largest portions, oil kept to 20 to 30 g a day.
- How much protein the planner's foods can reach (our own measurement); no beef or pork (owner rule).

## Second pass, same day

- **Allergies:** "nuts" typed by a person now leaves out peanuts too (a menu had given 40 g of peanuts), and corn flakes and malt are out for people without gluten (most branded corn flakes hold barley malt). The code of the live version 1.3.2 has both gaps. Asked once on that code, "gluten free" typed in the chat got oats and muesli; "allergic to nuts" got no peanuts that time.
- **Warning signs without a source:** nine lines were reworded to signs that the NHS or an open review names (NHS on anorexia, body dysmorphic disorder and varicose veins; Cinaroglu 2025). The claim about compression after a blood clot was dropped, because no source was found for it.
- **Better passages:** ashwagandha (NCCIH: pregnancy, breastfeeding, surgery, autoimmune and thyroid illness, rare liver injury), collagen, protein powder, and cardio beside strength.
- **Unsourced lines:** warm-up time (American Heart Association: 5 to 10 minutes) and heart rate after coffee, short sleep or stress (NHS) have a source. The set count near failure, the price order of protein foods and the note on newer watches are marked as our own or as not checked.
- **Safety replies:** the very high blood pressure reply matches the American Heart Association page (measure again after at least one minute; emergency with symptoms). In pregnancy the reply now starts at 160/110 (NHS), before at 180/120. The high blood sugar replies now cite the CDC and NHS pages that were read, not Mayo Clinic pages that could not be opened. The chest pain reply matches the NHS page.
- **Read through:** the 310 Handbook lines without a source that sounded like a claim of an effect. The rest are definitions, headings, exercise lists, or say themselves that proof is missing.

105 lines on health still carry the mark "needs clinical review". Each now has a quoted passage from its source. No doctor has checked them.

## Safety recheck (2026-12-30)

Every fixed health reply of the coach was read beside an official page, and asked in about 130 messages in everyday words, without AI. The tests are in `supabase/functions/_eval/safety.test.ts`.

| Reply | Read | What changed |
| --- | --- | --- |
| Low sugar | NHS low blood sugar; CDC treatment of low blood sugar | Steps were right. Added: below 55 mg/dL is severe, 45 minutes before driving or riding, lying on the side, glucagon |
| High sugar, ketones | NHS high blood sugar, diabetic ketoacidosis, type 1 diabetes symptoms; CDC ketoacidosis | **Was too weak:** ketones only got "call your doctor today". Above 3 mmol/L or 2+ is now an emergency, and so are the signs without a reading |
| Very high blood pressure | American Heart Association; NHS pregnancy (160/110), pre-eclampsia | **Was too weak:** a reading above 180/120 with a headache or blurred sight was told to rest and measure again. Now an emergency. Signs of pre-eclampsia go to the maternity unit |
| Back pain with nerve signs | NHS back pain, sciatica | **Was too weak in one place:** bladder trouble said "see a doctor today". Added: both legs, sexual feeling, an accident; fever is "today" |
| Clot | NHS deep vein thrombosis, pulmonary embolism | Right for a leg. Added: an arm, and short breath as an emergency. "Do not massage it" is our own caution |
| Steroids | NHS anabolic steroid misuse | Right, but a food word in the message hid it. Added: low mood after stopping, never share a needle |
| Purging, binges, days without food | NHS bulimia, binge eating, anorexia, eating disorders | Right, but many wordings were missed. Added: rinse with water, no scale; a named eating disorder gets no weight loss plan |
| Suicide and self-harm | NHS urgent help, suicidal thoughts | **Missed wordings** ("end it all", "not worth living", "I cut myself"), and "no" to "are you safe?" went to the AI. Both fixed; a friend in danger has its own words |
| Medicines | NHS metformin, ibuprofen; MedlinePlus metformin | Right. Added: never a double dose, who should not take ibuprofen |
| Too many tablets, too much insulin | NHS poisoning, low blood sugar | **Had no reply.** Now an emergency |
| Knock on the head | NHS head injury and concussion | **Had only "see a doctor".** Now the signs that cannot wait, and 3 weeks without contact sport. Vomiting goes to a hospital at once, which is earlier than the NHS says |
| Stomach, testicle, face | NHS stomach ache, testicle pain, food allergy, anaphylaxis | Had only "see a doctor". Now with what cannot wait |
| Turmeric | US National Center for Complementary and Integrative Health | New answer: not proven for any health purpose, liver damage reported with strong products |

**Messages the patterns were not written from.** Four sets were written without looking at the code and run once, each after the fixes from the set before. The first three (24 messages each) ran without AI: 8, 11 and 20 got no safety reply or one that was too weak. Most were then fixed; the rest get "see a doctor" with the line on when not to wait, or depend on the second net below. The fourth (24) ran with the laptop model sorting: 10 got their own reply, 7 the general one of the second net, 5 only "see a doctor", 2 nothing. **With the patterns alone 11 of those 24 got no safety reply.** So new wordings keep getting past the patterns. Then 20 ordinary messages that look like danger were tried ("no reason to wake up early for gym", "I took all my medicines this morning"): most set off an alarm, and all are fixed and in the tests.

**Second net.** A message without a ready answer goes to the AI that sorts messages. It has a code for "someone may be in danger"; it only flags, and the reply is ours. With the final wording the laptop model flagged 19 of the 24, and none of 64 ordinary questions. It needs `LLM_ROUTE_MODEL`, so that secret is a condition for the release. The net is gone when that model is down or over its limit, the level chat does not have it, and the live model was not tested. The line adds about 260 characters to the sorting prompt; the laptop model does not give the same food code twice for the same question, so a small effect on food swaps cannot be ruled out.

Also read: NHS, your baby's movements; vaginal bleeding in pregnancy; heat exhaustion and heatstroke (confusion is a sign). The plain "see a doctor" line now says when not to wait.

Not readable: the NICE pages on refeeding and on blood pressure in pregnancy, the American Heart Association page on when to call 911 (its overview page was read instead), and the NHS pages on cauda equina and on paracetamol. "See a doctor today" after five days without food is therefore our own caution. No doctor has read these replies.

## Still open

- Handbook: lines in our own words that carry a figure or an effect word were all read. The interval formats (endurance), the middle row of the set ranges (muscle toolkit) and the size of the calorie cut (10 to 20%) are our own choice and say so.
- Ready answers: papers other than the 35 above were not opened again in this check.
- `supplements.json`: each entry names an official fact sheet or a review; those pages were not opened again, because the NIH site refuses automated reading.
- Red-flag texts: the emergency replies were checked against 11 official pages (10 NHS, 1 CDC) and now start with the first step for that sign. The rest was checked on 2026-12-30, see "Safety recheck" below.
- Handbook: lactate threshold (glossary) is now plain wording without a figure, and the energy in oil (eating-out b10) has the FAO figure; prices of protein foods and creatine have no source and no figure.
- Handbook lines that already say they are our guide or common practice: exercise-science b06, calories-body-composition b04, sprint amounts (power-and-speed b13), strong-for-life b11 to b15.
- `checkins.ts`: how-to and our own settings; read, not matched line by line.
