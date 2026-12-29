# Levlofit: Backend Schema

Last updated: 2026-11-14, read from the live project. 2026-12-29 (in code, not released): `20261229200000_set_reps_left` adds `set_logs.reps_left` (file only, not live; apply it before the functions and the app). 2026-12-29 (in code, not released): `20261228110000_handbook_paper_reading` was built again with the two-week restart and sore-joint sources; no new table or column (`goals[].run.returned` lives in the plan JSON). 2026-12-29 (in code, not released): `20261229100000_doctor_cleared` adds `profiles.doctor_cleared` (file only, not live). 2026-12-28 (file only, not live): `20261228110000_handbook_paper_reading` upserts 83 chapters of `handbook_chapters` by id (6 of them new), moves Glossary from 88 to 94 and Sources from 89 to 95 together with `handbook_reads.chapter_id` and `exp_ledger.ref`; no delete, no table changes. `20261228100000_level_texts_match_training` rewrites level texts in `curriculum_levels` (strength 1 to 4, powerlifting 1 to 3, running 4, muscle building and aesthetic physique 2 to 4) so they say what the app trains; no table changes; it goes live with the app release of engine 3.15.0. 2026-12-28 (live): `20261227400000_handbook_protein_rule` rewrites one sentence of the Handbook's protein chapter in `handbook_chapters`, and `20261227500000_save_plan_latest` lets `save_generated_plan` reuse only the newest plan, so a setting changed and changed back within two minutes is stored again. No table changes. 2026-12-27 (live): `20261227100000_foods_fdc_staples` adds `foods.vitamin_a_ug` and `vitamin_b12_ug` with 42 USDA foods, and `20261227200000_powder_none` lets `dietary_profiles.protein_powder` hold `none` (asked at sign-up; null means not asked); `20261227300000_sport_sessions` adds five kettlebell rows to `curriculum_levels`, marks kettlebell as having levels, and puts in 16 `exercises` rows where they are missing. `run` in a plan's goal may also hold `quick` (the week's run with fast parts) and `fast` (how many were done), and `workout_logs.notes` may hold `run: fast`. 2026-12-26 (live with release 1.2.7): `generated_plans.plan` goals of kind endurance carry `run` {step, done, first, last, hard, at}; `workout_logs.notes` may hold `run: short`; `coach_checkins.answers` of the food talk may hold `did` and `hard`. No migration. 2026-12-26 (live with release 1.2.6): new values in `coach_checkins.answers` (`adjust`: `fewer_days`, `add_day`, `lighter_week`, `as_planned`), no migration. 2026-12-26 (live since release 1.2.5): new answer names in `coach_checkins`, no migration. 2026-12-26: latest applied migration `20261225400000_checkin_reviews` lets `coach_checkins.kind` take `weekly_review` and `monthly_review`. 2026-12-23 (A to Z Handbook rounds 1 to 5 and claim check, all applied that day; 89 chapters live): migration `20261225300000_gain_weight_goal` (applied 2026-12-25) lets `profiles.weight_goal` and `plan_changes` take `gain` and `profiles.health_flags` take `unplanned_loss`; before it `20261225200000_foods_fdc_everyday` (applied 2026-12-25) adds six everyday foods to `foods`, diary only; before it `20261225100000_handbook_leg_press_correction` (applied 2026-12-25) corrects chapters 16 and 18 and the comparison panels of chapters 2, 11, 14, 26, 30 and 48; before it `20261222950000_handbook_a2z_round5` inserts chapters 87 to 89 (benchmarks, glossary, sources) and updates chapter 1; before it `20261222940000_handbook_a2z_round4` inserts chapters 85 and 86 and updates chapter 1; before it `20261222930000_handbook_a2z_fixes` upserts chapters 27 and 81 by id; before it `20261222920000_handbook_a2z_round3` inserts chapters 82 to 84; before it `20261222910000_handbook_a2z_round2` (80 and 81) and `20261222900000_handbook_a2z_round1` upserts 5 `handbook_chapters` rows by id (new 78 and 79), no schema change. 2026-12-22 (applied that day, file in the repository since 2026-12-25): `20261222700000_foods_home_recipes` upserts the 16 Indian dishes in `foods` by code as Levlofit home recipes (source `levlofit_recipe`), no schema change. 2026-12-22 (fourth pull request, applied that day by direct SQL): latest migration `20261222500000_remove_empty_fdc_dishes` deletes the 16 USDA survey dishes loaded with every nutrient empty; before it `20261222400000_remove_beef_pork_foods` deletes the 33 IFCT beef and pork `foods` rows (O025 to O057), guarded so it deletes nothing if a diary or recipe row uses them; no schema change. 2026-12-22 (second pull request, applied that day): latest migration `20261222300000_coach_intake` adds `coach_checkins` and `fitness_tests`, widens `profiles.health_flags` to the PAR-Q+ and India answers, and adds the check_rate bucket `web_search_day` with an `ai_daily_caps` row of 30. 2026-12-22 (pull request, not applied): `20261222100000_handbook_book_review_fixes` upserts 10 `handbook_chapters` rows by id with no delete; then `20261222200000_curriculum_powerlifting` adds 5 `curriculum_levels` rows (powerlifting, Levels 0 to 4) and sets `goal_catalog.curriculum` for powerlifting. No schema change; `generated_plans.plan` gains the engine 3.7 fields. 2026-12-02: no schema change for strength plus running (the preset uses existing `goal_catalog` rows; logging stays on `workout_logs` minutes and RPE). Latest applied: `20261202100000_handbook_book_hybrid` (2026-12-02, release 1.1.9: rewrites one `handbook_chapters` row, chapter 67, by id with no delete; verified by hash in the same transaction). Latest migration: the same file. Before it: `20261114100000_protocol_changes` (applied 2026-11-14: `plan_changes` takes every Protocol setting, value-format check, `dietary_profiles.protein_powder`). Before it: `20261129200000_foods_fdc_cooked` (applied 2026-12-02: 28 cooked foods and Indian dishes from USDA FoodData Central, diary only; the older row FDC173424 was kept). Before it: `20261129100000_game_exp` (applied 2026-11-29 for release 1.1.5: EXP ledger, Handbook reads, friends board and the game functions; 4 tables with RLS and 12 functions verified read-only). 2026-12-22 (pull request, not applied): latest migration `20261222800000_checkin_about_you` adds the check-in kind `about_you` to `coach_checkins` (build, daily activity and sleep, asked once after the first logged session). 2026-12-22 (applied that day): migration `20261222600000_foods_fdc_dishes` adds the 16 USDA Indian dishes back with values and corrected allergen tags; data only, no schema change.
Keep current: see "Keeping these documents current" in `CLAUDE.md`; a test fails when a migration or table is missing here.
Source of truth: `supabase/migrations/`. Never change the schema any other way.

## 1. Rules for every table

- Row level security is on everywhere. "Own rows" means `auth.uid() = user_id`.
- Personal tables cascade from `auth.users`, so deleting an account removes them. Storage files are removed first by the
  `delete-account` function.
- Anon has no access to personal data. Column grants limit what signed-in users may write.

## 2. Person

| Table | Columns | Notes |
|---|---|---|
| `profiles` | id, display_name, birth_year, sex, height_cm, weight_kg, weight_goal, equipment, equipment_items, onboarding_complete, created_at, body_type, waist_cm, days_per_week, session_minutes, daily_activity, sleep_hours, health_flags, injuries, water_target_ml, avatar, training_days, training_time, doctor_cleared (not live yet: which health answers a doctor has cleared) | Own row. `onboarding_complete` only through `save_generated_plan` |
| `dietary_profiles` | user_id, diet_type, restrictions, other_restrictions, supplements, other_supplements, protein_powder, budget_tier, budget_min_inr, budget_max_inr, diet_pace, cuisine_region, health_conditions, whey_scoops, kitchen, cook_time, kitchen_equipment, kitchen_other, mess_meals | Own row. `supplements` is protein_powder or creatine; `other_supplements` is free text, 10 at most. `kitchen_equipment`, `kitchen_other` and `mess_meals` also decide what the coach may suggest cooking |
| `user_goals` | user_id, goal, experience, priority | Own rows, 1 to 6. Replace through `replace_user_goals` |
| `goal_levels` | user_id, goal, level, assessed_at | Own rows |
| `reminder_prefs` | user_id, enabled, workout_at, water_every_h, water_from, water_to, weigh_in_weekday, updated_at | Own row |
| `custom_reminders` | id, user_id, name, remind_at, weekdays, enabled, created_at, updated_at | Own rows, limit by trigger |

## 3. Plans and changes

| Table | Columns | Notes |
|---|---|---|
| `generated_plans` | id, user_id, engine_version, input, plan, created_at | Read own; written by the server. History kept. A running goal in `plan` carries `run` {step, done, first, last, hard, at}, its place in the running plan (2026-12-26, live with release 1.2.7) |
| `plan_changes` | id, user_id, field, value, from_value, status, created_at, confirmed_at | Coach proposals for any Protocol setting (goal, pace, days, minutes, equipment, activity, diet, training time, budget, cooking time, water, protein powder, supplement add or remove); server-written |
| `exercise_swaps` | id, user_id, day, from_exercise, to_exercise, status, created_at, confirmed_at | Coach proposals |
| `session_changes` | id, user_id, day, kind, to_day, status, created_at, confirmed_at | Lighter day, moved session |

## 4. Logs

| Table | Columns | Notes |
|---|---|---|
| `workout_logs` | id, user_id, performed_on, goal, duration_min, rpe, notes, created_at | `notes` holds the pain answer, and `run: short` for a run that was cut short, which does not move the running plan on (2026-12-26, live with release 1.2.7) |
| `set_logs` | id, user_id, performed_on, exercise_id, set_no, reps, kg, reps_left, created_at | `reps_left` (0 to 10, empty when not asked): from `20261229200000_set_reps_left`, not live |
| `food_log` | id, user_id, day, meal, food_code, packaged_food_id, grams, created_at | Exactly one of food or packaged food; limit by trigger |
| `daily_checkins` | user_id, day, workout, food, energy, sleep, soreness, note, updated_at | One a day; the answers never reach the AI provider. Since 2026-12-22 the coach check-in rules (coach-chat, `_shared/checkins.ts`) read sleep and energy to raise a low-recovery check-in; since 2026-12-23 (coach-chat v84) neither that check-in nor its reason reaches the model (the health, pain, break and stopped-logging check-ins go without their reason), and `dayAdvice` reads the newest row of today or yesterday (workout, food, sleep, energy, soreness) for a line written by code, which is taken out of the chat history before a model sees it |
| `coach_checkins` | id, user_id, kind, reason, created_at, answered_at, dismissed_at, answers | Own rows read and delete; written only by coach-chat (service role) after checking the answers. One open row per kind. The kind `food_setup` holds the first food talk, the budget and cooking time card and the 4-week food talk, told apart by `reason`; `You told me in chat.` marks a powder answer the chat stored already answered (2026-12-23, pull request; no migration). Its answers (`protein_powder`, `eat_more`, `avoid`, `target`) are read by generate-plan and the coach. Kinds: level_test, week_one, food_setup, extras_body, retest, stall, too_hard, pain, low_recovery, food_off, fewer_sessions, stopped_logging, back_after_break, health_refresh, about_you; with `20261225400000_checkin_reviews` also weekly_review and monthly_review, whose `answers` also keep `offered` (the change offered) and `reply` (the coach's words, shown on Progress). A review may add a `body_metrics` row and, for a lighter week, seven confirmed `lighter` rows in `session_changes`. Since release 1.2.5: every answered row keeps `reply`; the first talk (kind `about_you`, told apart by its `reason`, `_shared/talk.ts`) keeps `reason_now`, `worked`, `gets_in_way`, `bad_day` and the lines `why_line` and `bad_day_line`; reviews also `kept`, `work_on`, `coaching`. None of these is sent to the AI provider |
| `fitness_tests` | id, user_id, test, value, variant, tested_on, created_at | Own rows read and delete; written only by coach-chat from a level-test or re-test check-in. Tests: pushup_max, pullup_max, squat_bw_ctrl, sit_to_stand_30s, plank_hold, run_5k |
| `habit_logs` | user_id, day, habit | |
| `water_intake` | id, user_id, taken_at, ml | |
| `body_metrics` | id, user_id, measured_on, weight_kg, waist_cm, body_fat_pct, neck_cm, chest_cm, hips_cm, arm_cm, thigh_cm | One a day |
| `progress_photos` | id, user_id, taken_on, path, created_at | Path starts with the user id |
| `packaged_foods` | id, user_id, barcode, name, brand, kcal, protein_g, fat_g, carb_g, fiber_g, source, source_date, created_at | Own products |
| `recipes` | id, user_id, name, servings, created_at | Save through `save_recipe` |
| `recipe_items` | id, recipe_id, user_id, food_code, grams | Raw weights |

## 4a. Game (EXP, streak, board)

| Table | Columns | Notes |
|---|---|---|
| `exp_ledger` | user_id, day, action, ref, exp, created_at | One row per action per day (key user, day, action, ref); handbook, level, challenge and badge rows once ever. Written only by `game_sync`; own rows readable |
| `handbook_reads` | user_id, chapter_id, read_on | A chapter read to the end, dated by `game_read_chapter`; own rows readable |
| `game_boards` | user_id, name, code, opted_in, updated_at | Opt-in friends board: chosen name (2 to 24 characters) and an 8-character code; reached only through `board_*` |
| `friendships` | user_id, friend_id, created_at | Both directions stored; removed when either person leaves the board; reached only through `board_*` |

## 5. Coach

| Table | Columns | Notes |
|---|---|---|
| `coach_threads` | id, user_id, title, updated_at, summary, summary_upto | |
| `coach_messages` | id, user_id, thread_id, role, content, client_msg_id, created_at | Saved by `coach_commit_turn` |
| `coach_notes` | user_id, notes, updated_at | |
| `coach_facts` | id, user_id, category, fact, status, source, created_at, updated_at, confirmed_at | Memory; used once confirmed |

## 6. Reference data (public read)

| Table | Columns | Notes |
|---|---|---|
| `foods` | code, name, name_hi, food_group, tags, kcal, protein_g, fat_g, carb_g, fiber_g, suggestible, kcal_estimated, calcium_mg, iron_mg, zinc_mg, sodium_mg, potassium_mg, magnesium_mg, vitamin_c_mg, folate_ug, vitamin_a_ug, vitamin_b12_ug, source, source_ref, source_note | Per 100 g, mostly raw or dry; 29 cooked foods and Indian dishes from USDA (`suggestible` false: diary search only, never in plans). Hidden unless its source is allowed |
| `food_sources` | source, name, licence, url, attribution, verified_on, release_allowed, note | ifct2017, usda_fdc and others |
| `exercises` | id, name, gif_url, body_parts, equipment, target_muscles, secondary_muscles, instructions, source, search, has_media | ExerciseDB V1 |
| `goal_catalog` | id, name, category, kind, coach_led_from_level, curriculum, handbook_chapter, sort | |
| `curriculum_levels` | goal, level, title, practice, advance_when, coach_recommended, source | |
| `handbook_chapters` | id, part, title, body_md, sources, search, slug, part_title, summary, minutes, blocks | Never delete and reinsert: `handbook_reads` cascades from it. Book updates upsert by id |

## 7. Operations

| Table | Columns | Notes |
|---|---|---|
| `rate_events` | user_id, bucket, at | Server only |
| `ai_daily_caps` | bucket, per_day, updated_at | Server only; app-wide caps |
| `app_errors` | id, user_id, created_at, app_version, platform, message, stack | Own insert, limit by trigger |
| `app_feedback` | id, user_id, message, created_at | 5 a day |
| `contact_messages` | id, email, message, utm, created_at | Website form, anon insert only |

## 8. Functions and triggers

| Function | Runs as | Purpose |
|---|---|---|
| `save_generated_plan(uuid, text, jsonb, jsonb)` | service role | Plan and onboarding flag in one transaction, 2-minute retry safety (from `20261227500000` it compares with the newest plan only) |
| `check_rate(text, int, interval)` | definer | Per-user and app-wide limits |
| `coach_commit_turn(...)` | invoker | Saves a chat turn atomically |
| `replace_user_goals(jsonb)`, `save_recipe(...)` | invoker | Atomic saves |
| `handle_new_user()` | definer | Creates the profile on sign-up |
| `hook_before_user_created(jsonb)`, `purge_unconfirmed_users()` | invoker | Sign-up guard; hook active only if selected in Auth settings |
| `words(text[])` | invoker | Search helper |
| `game_sync(int)` | definer | Recomputes today and yesterday's EXP from the logs (offset in minutes decides the day), level checks, weekly challenge and badges; returns level, rank, streak, quests, season and board |
| `game_award_day(uuid, date, int)`, `game_streak(uuid, date, boolean)` | definer | Internals of `game_sync` and `board_list`; not callable by users |
| `game_level(int)`, `game_rank(int)`, `game_season_rank(int)` | invoker | Level curve (200 + 50 per level), rank and season bands |
| `game_read_chapter(int, int)` | definer | Records a finished Handbook chapter |
| `board_join(text)`, `board_leave()`, `board_add(text)`, `board_remove(text)`, `board_list(int)` | definer | Opt-in friends board; adding limited to 20 tries a day and 50 friends |

Triggers: limits on `app_errors`, `app_feedback`, `contact_messages`, `custom_reminders`, `food_log`, `packaged_foods`,
`recipes`, `recipe_items`; `coach_facts_stamp`; `food_log_own_packaged`.

## 9. Storage

Bucket `progress-photos`: private, 8 MB, jpeg, png, webp. Policy: first path folder must equal the user id. Holds progress
photos and profile pictures.

## 10. Edge Functions

| Function | Auth | Tables written |
|---|---|---|
| `generate-plan` | Signed in | `generated_plans`, `profiles` (through `save_generated_plan`) |
| `coach-chat` | Signed in | Coach tables and proposals (the app writes `food_log` after the person confirms a meal) |
| `body-check` | Signed in | None (photo not stored) |
| `send-feedback` | Signed in | `app_feedback` |
| `delete-account` | Signed in | Removes Storage files and the auth user |
