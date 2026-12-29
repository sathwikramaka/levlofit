# Cloud migration history reconciliation (prepared 2026-10-13, extended 2026-10-16 to seven pending items and 2026-10-17 to eight, 2026-10-24 to fourteen; nothing applied)

> **Corrections 2026-10-16 (Levlofit-4, independent audit, PROGRESS batch CE). Where this file disagrees,
> docs/release/RELEASE_CHECKLIST.md section 3 is authoritative.** Option A is not used (it needs `supabase link`, which is
> forbidden, and pushes all seven at once); Option B applies one file per approval. P2 must export the 10 stored
> columns (`search` is generated). Item 2's rollback must also drop the four new goal_levels policies, the
> contact_messages_created_at index and both limit triggers. Items 4 and 6 need Q3b in their preflight. Item 7 must
> record table and column ACLs, not only table grants. Q8/W4 must order inside `string_agg` by name. The `data`
> fingerprint kind hashes reference tables only, never user data. The local migration count is now 33.


Project `levlo` (ref ndeozgxowggkljluaccz). Evidence: read-only queries through the Supabase MCP on 2026-10-13
(migration records, whitespace-normalised md5 of each recorded migration's SQL, and a full fingerprint of the public
schema, storage buckets/policies, auth triggers and extensions; see tools/schema_state.sql). No write was made.

## Result

Cloud history was written by `apply_migration` with apply-time versions; local files use hand-picked versions. Content:

| Local file | Cloud record(s) | Status |
|---|---|---|
| 20260928120000_init | 20260928174658 init | Applied, same SQL |
| 20260928130000_six_goals | 20260928182245 | Applied, same SQL |
| 20260928140000_other_restrictions | 20260928182954 | Applied, same SQL |
| 20260929090000_goal_catalog | 20260928183912 | Applied, same SQL |
| 20260929130000_ensure_profile | 20260929123123 | Applied, same SQL |
| 20260929140000_trim_goal_catalog | 20260929124453 + 20260929124512 rename_hybrid_category | Applied as two records; concatenated SQL identical |
| 20260929150000_curriculum_levels | 20260929134407 | Applied, same SQL |
| 20260929160000_profile_self_insert | 20260929134655 | Applied, same SQL |
| 20260929170000_foods_ifct2017 | 20260929135530 + 20260929135833 (part1/part2) | Applied in two parts; SQL text differs, resulting `foods` data identical |
| 20260929180000_coach_profile_v2 | 20260929142821 | Applied, same SQL |
| 20260929190000_waitlist | 20260929164332 | Applied, same SQL (table later dropped) |
| 20260929200000_contact_messages | 20260929170329 | Applied, same SQL |
| 20260929210000_handbook_v1 | 20260929171600/171749/172515 (schema, content, q3 wording) | Applied in three parts; text differs; content superseded by v3 |
| 20260929220000_handbook_grades | 20260929173613 | Applied, same SQL |
| 20260929230000_exercises_catalog | 20260929180006 + 20260929180518 exercises_import_cleanup | Text differs; schema identical; exercise rows were imported outside migrations (local DB has none) |
| 20260930000000_exercises_has_media | 20260930045317 | Applied, same SQL |
| 20261003000000_revoke_truncate | 20261003044920 revoke_truncate_from_api_roles | Applied, same SQL |
| 20261003100000_coach_memory | 20261003053618 | Applied, same SQL |
| 20261003200000_threads_measurements_photos | 20261003081358 | Applied, same SQL |
| 20261003300000_handbook_v2 | 20261003090315 | Text differs; content superseded by v3 |
| 20261003400000_levels_water_habits_reminders | 20261003090402 + 20261003091951 goal_levels_upsert_grant | Text differs; schema and grants identical |
| 20261003500000_protocol_sets_budget | 20261003101127 | Applied, same SQL |
| 20261007100000_soya_chunks | 20261007072328 | Applied, same SQL |
| 20261007200000_profile_avatar | 20261007083557 | Applied, same SQL |
| 20261007300000_app_feedback | 20261007084949 + 20261007085015 app_feedback_user_index | Applied as two records; concatenated SQL identical |
| 20261007400000_handbook_v3 | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical (handbook_chapters 43 rows, hash 354d94b9 = local). Earlier state: **Partly applied, unrecorded**: v3 columns exist; 38 chapters hold a pre-correction draft (data hash 432c7c6f; committed daaea96 version fe8b8740; current builder output af1ea000 [superseded 2026-10-24 by b3b87df6: current builder output after the item 4 and item 5 Handbook edits, computed read-only from the migration's VALUES list with the same md5 expression and the table's generated search column (tools/handbook_fingerprint_sql.py; validated: it reproduces af1ea000 from the commit 1803009 file, which a throwaway DB also returned after applying it); check b3b87df6 after any production apply] (fresh local DB, all 34 migrations, 2026-10-18; was 81a79a56 before the 2026-10-18 handbook changes)) |
| 20261007500000_remove_pilates | 20261007092712 | Applied, same SQL (0 pilates rows remain) |
| 20261013100000_reliability_and_limits | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical. Earlier state: **Not applied** (all 23 schema differences between cloud and local are this migration's objects plus the old "own levels" policy it replaces) |
| 20261014100000_custom_reminders | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261016100000_food_diary | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261016200000_food_micronutrients | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261016300000_recipes | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261016400000_revoke_anon_user_tables | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261017100000_revoke_anon_sequences | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261023100000_coach_facts | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261023200000_thread_summaries | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261024100000_exercise_swaps | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261024200000_session_changes | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261025100000_food_sources | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261025200000_foods_usda_fdc | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261027100000_diet_pace_region | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261027200000_body_check_rate | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261027300000_app_errors | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261028100000_ifct_release | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261028200000_handbook_v4_book | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029100000_plate_conditions_account | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029200000_plan_changes | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029300000_cooking_and_schedule | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029400000_replace_user_goals | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029500000_kitchen_equipment_mess | none | Applied outside the history table; verified 2026-10-29 (read-only): schema fingerprint = all local migrations, reference data identical |
| 20261029600000_mixed_regions | 2026-10-29 apply_migration mixed_regions | Applied 2026-10-29 after the daily backup run 40777558939 passed; fingerprint after = local stack with all migrations (11/11 kinds) |
| 20261029700000_packaged_foods | 2026-10-29 apply_migration packaged_foods | Applied 2026-10-29, same backup and fingerprint check |
| 20261030100000_signup_guard | 2026-10-30 apply_migration signup_guard | Applied 2026-10-30 (docs/release/RELEASE_RECORD.md, release 1.0.2); row added 2026-11-02 from that record, not re-inspected. The hook is active only once selected under Authentication > Auth Hooks |
| 20261102100000_ai_daily_caps | 2026-11-03 apply_migration ai_daily_caps | Applied 2026-11-03 (docs/release/RELEASE_RECORD.md, release 1.0.3); row updated 2026-11-03 from that record, not re-inspected |
| 20261103100000_foods_fdc_breakfast | 2026-11-03 apply_migration foods_fdc_breakfast | Applied 2026-11-03 (docs/release/RELEASE_RECORD.md, release 1.0.7); not re-inspected |
| 20261103200000_save_generated_plan | 2026-11-03 apply_migration save_generated_plan | Applied 2026-11-03 (docs/release/RELEASE_RECORD.md); function and execute privileges verified read-only |
| 20261103300000_daily_checkins | 2026-11-03 apply_migration daily_checkins | Applied 2026-11-03 (docs/release/RELEASE_RECORD.md); RLS, policy and grants verified read-only |
| 20261103400000_reminder_water_window | 2026-11-03 apply_migration reminder_water_window | Applied 2026-11-03 (docs/release/RELEASE_RECORD.md); columns, grants and check verified read-only |
| 20261107100000_foods_raw_dry_names | 2026-11-07 apply_migration foods_raw_dry_names | Applied 2026-11-07 (docs/release/RELEASE_RECORD.md, release 1.0.9); names and values verified read-only |
| 20261107200000_other_supplements | 2026-11-07 apply_migration other_supplements | Applied 2026-11-07 (docs/release/RELEASE_RECORD.md, release 1.0.9); column and privileges verified read-only |
| 20261107300000_handbook_book | 2026-11-12 one transaction through `supabase db query --linked` (history not written) | Applied 2026-11-12 (docs/release/RELEASE_RECORD.md, release 1.1.0); 69 rows and fingerprint verified |
| 20261112100000_handbook_book_update | 2026-11-12 one transaction through `supabase db query --linked` (history not written) | Applied 2026-11-12 (docs/release/RELEASE_RECORD.md, release 1.1.1); 77 rows verified |
| 20261113100000_handbook_book_closing | 2026-11-13 one transaction through `supabase db query --linked` (history not written) | Applied 2026-11-13 (docs/release/RELEASE_RECORD.md, release 1.1.2); 77 rows verified |
| 20261114100000_protocol_changes | 2026-11-14 through `supabase db query --linked` (history not written) | Applied 2026-11-14 (docs/release/RELEASE_RECORD.md, release 1.1.3); column and checks verified |
| 20261129100000_game_exp | 2026-11-29 one transaction through `supabase db query --linked` (history not written) | Applied 2026-11-29 (docs/release/RELEASE_RECORD.md, release 1.1.5); 4 tables with RLS, 12 functions and grants verified |
| 20261129200000_foods_fdc_cooked | 2026-12-02 one transaction (a single DO block: the file's statements unchanged plus checks that abort on any difference) through the Supabase MCP `execute_sql` after the owner's explicit yes (history not written) | Applied 2026-12-02 (docs/release/RELEASE_RECORD.md); before: 577 foods, only FDC173424 present, no other row sharing an FDC id; after: 605 foods, 29 codes present, the 28 new rows hash-equal to the file as loaded by Postgres in a scratch database (md5 9e90cd6f), FDC173424 and the other 576 rows unchanged (hashed before and after in the same transaction), 28 diary-only rows, 63 usda_fdc rows |
| 20261202100000_handbook_book_hybrid | 2026-12-02 one transaction (a single DO block: the file's statement unchanged plus in-transaction checks) through the Supabase MCP `execute_sql` (history not written; `supabase db query --linked` could not reach the pooler that day: connection timed out) | Applied 2026-12-02 (docs/release/RELEASE_RECORD.md, release 1.1.9); before: 77 chapters, ids 1 to 77, `handbook_reads` 0, chapter 67 old title, body md5 a336dce7; after: new title, minutes 7, body_md md5 c1b1f180 and blocks md5 1744f25d equal to hashes Postgres computed from the file in a scratch database, 77 chapters, other 76 rows unchanged (checked in the same transaction), `handbook_reads` still 0, full-text search finds "hybrid" at id 67 only |
| 20261222100000_handbook_book_review_fixes | 2026-12-22 through the Supabase MCP `apply_migration`, one chapter per record (`handbook_book_review_fixes_<slug>`, ten records), each the file's own row and upsert clause unchanged; after a verified backup (db-backup run of 12:01 UTC, all five dumps non-empty, decrypt round trip passed) and the owner's go-ahead | Applied 2026-12-22; before: 77 chapters, `handbook_reads` 0, heart-rate-calories lacked "only explosive strength gains were blunted"; after: for each of the 10 rows, md5 of the metadata, `body_md`, `sources` and `blocks` equal to the file's values (computed from the file's literals), 77 chapters, `handbook_reads` 0, both checklist phrases present |
| 20261222200000_curriculum_powerlifting | 2026-12-22 through the Supabase MCP `apply_migration`, file unchanged, same backup and go-ahead | Applied 2026-12-22; 5 powerlifting rows, Levels 0 to 4, `goal_catalog.curriculum` true for powerlifting |
| 20261222300000_coach_intake | 2026-12-22 through the Supabase MCP `apply_migration`, file unchanged, same backup and go-ahead; the live `check_rate` was first confirmed equal to the 20261102100000 version it replaces | Applied 2026-12-22; `coach_checkins` and `fitness_tests` with RLS and two own-row policies each, no anon read and no authenticated insert, `ai_daily_caps` web_search_day 30, `check_rate` knows web_search_day, anon cannot execute it |
| 20261222400000_remove_beef_pork_foods | 2026-12-22 about 14:27 UTC by direct SQL (execute_sql, not apply_migration: no history row) on the owner's yes, after the 12:01 UTC verified backup and a re-check of 0 food_log and 0 recipe_items references | Applied 2026-12-22; 33 IFCT beef and pork rows (O025 to O057) deleted; re-running the file is a no-op |
| 20261222700000_foods_home_recipes | 2026-12-22 16:49 UTC through the Supabase MCP `apply_migration`, file unchanged (history version 20261222164956, statement md5 a8988a92 equal to the file's), after the verified 15:07 UTC database backup and the owner's go-ahead | Applied 2026-12-22; the 16 dishes changed in place from `usda_fdc` (20261222600000) to `levlofit_recipe`, hash-equal to the local test; total 572 before and after, the other 556 rows unchanged (same hash); 0 null kcal, 0 beef or pork. The file came into the repository on 2026-12-25 (owner's yes), rebuilt from the SR Legacy download and equal to the applied one |
| 20261222500000_remove_empty_fdc_dishes | same time, same way (no history row) | Applied 2026-12-22; 16 USDA survey dishes with every nutrient empty deleted; re-running the file is a no-op |
| 20261222600000_foods_fdc_dishes | 2026-12-22 15:09 UTC through the Supabase MCP `apply_migration`, file unchanged (history version 20261222150948, statement md5 964e01a7 equal to the file's) | Applied 2026-12-22; 16 dishes added, all with kcal, protein, fat and carbohydrate; 0 foods with null kcal, 0 beef or pork; every other row unchanged (same hash before and after) |
| 20261222800000_checkin_about_you | 2026-12-22 17:08 UTC through the Supabase MCP `apply_migration`, file unchanged (history version 20261222170802, statement md5 47cac020 equal to the committed file's), after the verified 15:07 UTC database backup and the owner's go-ahead | Applied 2026-12-22; `coach_checkins_kind_check` went from 14 to 15 kinds; coach-chat v71 deployed after it |
| 20261222900000_handbook_a2z_round1 | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 78 and 79; checks in RELEASE_RECORD.md |
| 20261222910000_handbook_a2z_round2 | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 80 and 81; checks in RELEASE_RECORD.md |
| 20261222920000_handbook_a2z_round3 | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 82 to 84; checks in RELEASE_RECORD.md |
| 20261222930000_handbook_a2z_fixes | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 27 and 81 (update); checks in RELEASE_RECORD.md |
| 20261222940000_handbook_a2z_round4 | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 85 and 86; checks in RELEASE_RECORD.md |
| 20261222950000_handbook_a2z_round5 | 2026-12-23 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-23, chapters 87 to 89; checks in RELEASE_RECORD.md |
| 20261225100000_handbook_leg_press_correction | 2026-12-25 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-25, chapters 2, 11, 14, 16, 18, 26, 30 and 48; checks in RELEASE_RECORD.md |
| 20261225200000_foods_fdc_everyday | 2026-12-25 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-25: 572 foods before, 578 after, the other 572 unchanged (same hash). Live foods: 509 IFCT, 16 Levlofit home recipes, 53 USDA |
| 20261225300000_gain_weight_goal | 2026-12-25 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-25: three checks widened and read back; profiles and plan_changes rows unchanged (same hash) |
| 20261225400000_checkin_reviews | 2026-12-26 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-26: one check widened and read back; coach_checkins rows unchanged (same hash) |
| 20261227100000_foods_fdc_staples | 2026-12-27 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-27: 578 foods before, 620 after, the other 578 unchanged apart from the two new columns (same hash); 109 foods hold vitamin A or B12 |
| 20261227200000_powder_none | 2026-12-27 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-27: one check widened and read back; dietary_profiles rows unchanged (same hash) |
| 20261227300000_sport_sessions | 2026-12-27 through `supabase db query --linked --project-ref` (one DO block that cancels everything on a difference), history not written | Applied 2026-12-27: all 16 exercise rows were there already (1,500 before and after, same hash); five kettlebell levels added, other levels and goals unchanged (same hash) |
| 20261227400000_handbook_protein_rule | 2026-12-28 through `supabase db query --linked --project-ref` (one DO block), history not written | Applied 2026-12-28: one sentence of chapter Protein; the other 88 chapters unchanged (same hash) |
| 20261227500000_save_plan_latest | 2026-12-28 through `supabase db query --linked --project-ref`, history not written | Applied 2026-12-28: function replaced and read back; execute stays with service_role only |

Schema fingerprint: grants, columns, constraints, indexes, policies, functions, triggers, storage buckets/policies,
auth trigger and extensions are identical between cloud and a local `supabase db reset`, except the
20261013100000 objects. Reference data `foods`, `goal_catalog`, `curriculum_levels` identical.

## Data-loss risks
- `supabase db push` today would try to re-run all 28 local files (versions unknown remotely). `init` would fail
  inside its transaction (objects exist), so the likely outcome is an aborted push, but do not rely on it: never run it
  before reconciliation. Never run `supabase db reset --linked` (wipes the cloud database).
- Applying the current handbook_v3 file replaces all 38 chapter rows (content only). Only `goal_catalog.handbook_chapter`
  references them; 0 rows set (checked). No user data involved.
- 20261013100000 deletes nothing; it adds objects and swaps the goal_levels policy within one transaction.
- `migration repair --status reverted` deletes rows from `supabase_migrations.schema_migrations` (history only, including
  the stored SQL of each record). Export that table first (step 2 below).
- The cloud `exercises` rows exist only in the cloud; never seed or reset them from a local copy.

## Backup requirement (must be confirmed by the owner before any write)
Dashboard > Database > Backups shows a completed backup (or PITR) dated within the last 24 hours, or the owner takes a
fresh logical dump (`supabase db dump --linked -f <secure path outside the repo>`; it contains personal data, store it
encrypted, never in git). Backup status was not visible to the read-only tools used here.

## Options (owner chooses; none run)
**A. Re-align history to local files, then push (recommended: makes `db push` usable again).**
1. Confirm backup. 2. Export history: `supabase db query --project-ref ndeozgxowggkljluaccz "select version, name from
   supabase_migrations.schema_migrations order by version" > <secure path>` (keep with the backup).
3. `supabase link --project-ref ndeozgxowggkljluaccz`
4. `supabase migration repair --status reverted 20260928174658 20260928182245 20260928182954 20260928183912 20260929123123 20260929124453 20260929124512 20260929134407 20260929134655 20260929135530 20260929135833 20260929142821 20260929164332 20260929170329 20260929171600 20260929171749 20260929172515 20260929173613 20260929180006 20260929180518 20260930045317 20261003044920 20261003053618 20261003081358 20261003090315 20261003090402 20261003091951 20261003101127 20261007072328 20261007083557 20261007084949 20261007085015 20261007092712`
5. `supabase migration repair --status applied 20260928120000 20260928130000 20260928140000 20260929090000 20260929130000 20260929140000 20260929150000 20260929160000 20260929170000 20260929180000 20260929190000 20260929200000 20260929210000 20260929220000 20260929230000 20260930000000 20261003000000 20261003100000 20261003200000 20261003300000 20261003400000 20261003500000 20261007100000 20261007200000 20261007300000 20261007500000`
6. `supabase migration list` must show those 26 as applied and only the fourteen items under "Pending production items"
   pending (20261007400000, 20261013100000, 20261014100000, 20261016100000, 20261016200000, 20261016300000,
   20261016400000, 20261017100000); `supabase db push --dry-run` must list exactly those eight.
7. `supabase db push`. 8. Verify (below).

**B. Forward-only, leave history as is.** Apply the fourteen pending files' SQL as new records (Dashboard SQL editor or
`apply_migration`) in the order of "Pending production items", handbook_v3 first. History stays mismatched; `db push` must then never be
used for this project, and every future migration must be applied the same way.

No new migration file is proposed: the pending local files are already safe to apply in order (ALTERs are
`if not exists`; FK refs 0; reliability objects absent remotely). A copy-named handbook file would duplicate 130 KB.

## Verification after either option (read-only; values below are for items 1-2 only, see "Expected fingerprint after all seven")
`supabase db query --project-ref ndeozgxowggkljluaccz -f tools/schema_state.sql` must equal the local result:
colgrant 447 18aa28f3d534, column 163 37752a1a59a5, constraint 110 5c013aebb422, function 6 4aff81f36859, grant 64
3751b1e2ab49, index 40 c614a2c5128f, policy 27 16e4c8f9aa56, trigger 2 5c55166e758e. `data` will differ only by the
cloud's exercise rows; handbook_chapters must hash af1ea000 [superseded 2026-10-24 by b3b87df6: current builder output after the item 4 and item 5 Handbook edits, computed read-only from the migration's VALUES list with the same md5 expression and the table's generated search column (tools/handbook_fingerprint_sql.py; validated: it reproduces af1ea000 from the commit 1803009 file, which a throwaway DB also returned after applying it); check b3b87df6 after any production apply] (fresh local DB, all 34 migrations, 2026-10-18; was 81a79a56 before the 2026-10-18 handbook changes) (check with the handbook line of the query). Then deploy the
three functions and run the release smoke test.

## Forward-only preflight (Option B, recommended 2026-10-14; still not authorised)

Inspection results (read-only, 2026-10-14):
- handbook_v3: `alter table ... add column if not exists` (all five columns already exist in the cloud, so the whole
  ALTER is a no-op, including `unique` on slug), `delete from public.handbook_chapters`, one `insert` of 38 rows with
  explicit ids. `search` is a generated column, recomputed on insert. Cloud ids 1-38 and slugs are identical to the
  new rows (id:slug hash dfba87e4ff both sides), so app deep links and the plan engine's chapter references keep working.
  Only FK into the table: goal_catalog.handbook_chapter, 0 rows set. No user data.
- reliability_and_limits: rehearsed locally on a recreated cloud pre-state (old "own levels" policy, no new objects),
  inside a rolled-back transaction: applies cleanly, leaves 4 goal_levels policies and 4 functions. Cloud data is tiny
  (2 users, 2 threads, 4 messages, 0 goal_levels, 0 contact messages, 0 feedback), so index builds and locks are brief.
  The unique index is on a new all-null column: cannot fail on duplicates.
- Compatibility with the deployed (old) functions: old coach-chat keeps inserting messages without client_msg_id
  (allowed); old generate-plan unaffected. Old app builds that try to save a level of 4 or 5 now get a permission error
  (intended level lock).

Remaining uncertainty: backup status and plan tier (not visible); whether the chosen execution path wraps each file in
one transaction (wrap explicitly, below); the provenance of the current cloud handbook draft (irrelevant once replaced,
but it cannot be restored without the backup or the export in P2).

### Backup verification (owner)
1. Dashboard > Project levlo > Database > Backups: note plan tier and the newest completed backup time (must be < 24 h).
   Free-tier daily backups may not be self-restorable; if no restorable backup or PITR is listed, do step 2.
2. Logical dump to an encrypted location outside the repo (contains personal data):
   `supabase db dump --db-url "<connection string from Dashboard > Connect>" -f <secure>/levlo-schema.sql`
   `supabase db dump --db-url "<same>" --data-only -f <secure>/levlo-data.sql`
   Never paste the connection string (it holds the DB password) into chat or files in the repo.
3. Optional (CLI token): `supabase backups list --project-ref ndeozgxowggkljluaccz`.

### Migration 1: 20261007400000_handbook_v3 (content replacement)
Preflight (read-only, all must hold):
- P1 `select count(*) from public.goal_catalog where handbook_chapter is not null;` = 0
- P2 export current rows for rollback: `supabase db query --db-url "<conn>" "select * from public.handbook_chapters order by id" -o json > <secure>/handbook_before.json`
- P3 `select count(*) from information_schema.columns where table_schema='public' and table_name='handbook_chapters' and column_name in ('slug','part_title','summary','minutes','blocks');` = 5
Apply (owner, after approval): run the file wrapped as `begin;` + file + `commit;` in one execution.
Verify:
- V1 `select count(*), min(id), max(id), left(md5(string_agg(id||':'||slug, ',' order by id)),10) from public.handbook_chapters;` = 38, 1, 38, dfba87e4ff
- V2 `select count(*) filter (where body_md like '%Vanaspati (trans fats) and oil reused for frying%') as fixed, count(*) filter (where body_md like '%not a week off%') as old_text from public.handbook_chapters;` = 1, 0
- V3 `select left(md5(string_agg(h::text, '' order by h::text)),8) from public.handbook_chapters h;` = af1ea000 [superseded 2026-10-24 by b3b87df6: current builder output after the item 4 and item 5 Handbook edits, computed read-only from the migration's VALUES list with the same md5 expression and the table's generated search column (tools/handbook_fingerprint_sql.py; validated: it reproduces af1ea000 from the commit 1803009 file, which a throwaway DB also returned after applying it); check b3b87df6 after any production apply] (fresh local DB, all 34 migrations, 2026-10-18; was 81a79a56 before the 2026-10-18 handbook changes) (local result; a different value with V1/V2 passing means a text-search config difference, not a content error: then compare `md5(string_agg(body_md,'' order by id))` with local)
Rollback: restore rows from P2 export (or backup).

### Migration 2: 20261013100000_reliability_and_limits
Preflight:
- R1 `select count(*) from pg_policies where tablename='goal_levels';` = 1 (policy "own levels")
- R2 `select count(*) from pg_proc where proname in ('coach_commit_turn','check_rate','limit_app_feedback','limit_contact_messages');` = 0
- R3 `select count(*) from information_schema.columns where table_name='coach_messages' and column_name='client_msg_id';` = 0
- R4 `select count(*) from public.goal_levels where level > 3;` = 0
Apply (owner, after approval): `begin;` + file + `commit;`.
Verify:
- W1 `select string_agg(policyname, ', ' order by policyname) from pg_policies where tablename='goal_levels';` = add own self-assessed levels, change own self-assessed levels, delete own levels, read own levels
- W2 `select string_agg(proname, ',' order by proname) from pg_proc where pronamespace='public'::regnamespace;` = check_rate,coach_commit_turn,handle_new_user,limit_app_feedback,limit_contact_messages,words
- W3 `select has_function_privilege('anon','public.check_rate(text,int,interval)','execute') as anon_exec, has_function_privilege('authenticated','public.check_rate(text,int,interval)','execute') as auth_exec, has_function_privilege('anon','public.coach_commit_turn(uuid,text,bigint,uuid,text,text)','execute') as anon_commit;` = false, true, false
- W4 `select string_agg(event_object_table||'.'||trigger_name, ',' order by 1) from information_schema.triggers where trigger_schema='public';` = app_feedback.app_feedback_limit,contact_messages.contact_messages_limit (listed once per event)
- W5 `select string_agg(indexname, ',' order by indexname) from pg_indexes where indexname in ('coach_messages_client_msg','rate_events_lookup','contact_messages_created_at');` = all three
- W6 `select relrowsecurity from pg_class where oid='public.rate_events'::regclass;` = true; `select count(*) from information_schema.role_table_grants where table_name='rate_events' and grantee in ('anon','authenticated');` = 0
- W7 full fingerprint: `tools/schema_state.sql` equals the local values listed above.
Rollback: see "Rollback limits" in docs/PROGRESS.md runbook (drop the new triggers/functions/table/index/column, restore
policy "own levels"); no data is deleted by the forward migration.

Then: deploy coach-chat, generate-plan, delete-account; smoke test with a test account.

## Production state, verified 2026-10-29 (read-only, owner-approved)

Every migration up to 20261029500000_kitchen_equipment_mess is in production, applied outside
`supabase_migrations.schema_migrations` (history still ends at 20261007092712 remove_pilates, 33 rows). Evidence:
tools/schema_state.sql on production equals a local stack with all migrations for all 12 kinds (colgrant 489
b1763f400336, column 260 dea69c4b4686, constraint 187 a0f5cf9b97b1, defacl 6, fngrant 6, function 13 cdd978170ba2,
grant 64, index 62, policy 37 85c03301eb8a, seqgrant 27, trigger 9); per-table data hashes equal for foods (571),
goal_catalog (12), curriculum_levels (36), handbook_chapters (43, 354d94b9), food_sources (3); exercises differ only by
the 1500 catalogue rows imported outside migrations. check_rate knows body_check_day. Functions deployed: delete-account
v13, generate-plan v21, coach-chat v22, body-check v1 (last update 2026-10-28; source edits after that are not deployed).
Because history is not recorded, `supabase db push` must never be run against production; apply new files with
tools/apply_prod.ps1 or `apply_migration`, one at a time, after a backup.

## Pending production items (4), updated 2026-12-29

20261229100000_doctor_cleared (checklist 3.7bh): NOT applied to the live project. Adds `profiles.doctor_cleared` (empty default, checked list, update right for its owner); no row changes. Apply before generate-plan and coach-chat, which read the column, and before the app.

20261229200000_set_reps_left (checklist 3.7bi): NOT applied to the live project. Adds the empty column `set_logs.reps_left` and its insert right; no row changes. Apply before coach-chat and the app, which read the column.

20261228110000_handbook_paper_reading (checklist 3.7bg): NOT applied to the live project; ran twice on a throwaway local database 2026-12-29: read history and EXP followed the two moved chapters, the second run changed nothing and the other 12 chapters stayed the same. Data only: 83 upserted chapters of `handbook_chapters` (6 new), by id with no delete; Glossary moves 88 to 94 and Sources 89 to 95. With the coach-chat deploy that carries the same passages.

20261228100000_level_texts_match_training (checklist 3.7bf): NOT applied to the live project; ran twice on a throwaway local stack 2026-12-29, the second run changed nothing. Data only: 14 rows of `curriculum_levels` get words that match the training. With generate-plan 3.15 and the app release that trains them.

20261227400000_handbook_protein_rule (checklist 3.7bd): applied 2026-12-28 (RELEASE_RECORD.md). One sentence of the Handbook chapter Protein. With generate-plan 3.14.

20261227500000_save_plan_latest (checklist 3.7be): applied 2026-12-28 (RELEASE_RECORD.md). Function only. A setting changed and changed back within two minutes kept the plan of the first change.

20261227300000_sport_sessions (checklist 3.7bc): applied 2026-12-27 (RELEASE_RECORD.md). Data only: 16 exercise rows where missing, five kettlebell levels, and `goal_catalog.curriculum` true for kettlebell. Before generate-plan 3.13.0, coach-chat and the app, which logs sets on those exercises.

20261227100000_foods_fdc_staples (checklist 3.7ba): applied 2026-12-27 (RELEASE_RECORD.md). Two new nullable columns on foods, 42 USDA foods inserted by code, vitamin A and B12 filled in for the USDA rows and home recipes already there; no delete. Before the app, whose Food page reads the new columns.

20261227200000_powder_none (checklist 3.7bb): applied 2026-12-27 (RELEASE_RECORD.md). Widens one check, no data. Before the app, which saves the answer at sign-up, and before coach-chat.

20261225400000_checkin_reviews (checklist 3.7az): applied 2026-12-26 (RELEASE_RECORD.md). Widens one check, no data. Before coach-chat, which comes before the app.

20261225300000_gain_weight_goal (checklist 3.7ay): applied 2026-12-25 (RELEASE_RECORD.md). Widens three checks, no data. Before generate-plan 3.12.0 and coach-chat, which come before the app.

20261225200000_foods_fdc_everyday (checklist 3.7ax): applied 2026-12-25 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: inserts six USDA foods for the diary search (firm tofu, hung curd, peanut butter, white bread, whole wheat bread, egg whites), `on conflict (code) do nothing`. Diary only, so no plan changes. Rollback: delete those six codes (no food_log or recipe_items row may use them first).

20261222950000_handbook_a2z_round5 (checklist 3.7av): applied 2026-12-23 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: inserts chapters 87 to 89 by id and updates chapter 1, no delete. Apply after 20261222940000_handbook_a2z_round4, with the coach-chat deploy that ships the matching passages. Rollback: delete ids 87 to 89, re-apply the earlier chapter 1 row. Owner approval needed.
20261225100000_handbook_leg_press_correction (checklist 3.7aw): applied 2026-12-25 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: updates chapters 2, 11, 14, 16, 18, 26, 30 and 48 by id, no delete. Also swaps the sides of five comparison panels that drew ticks on the wrong idea (chapters 11, 26, 30, 48) and marks three as neutral (2, 14, 30). Rollback: re-apply those eight rows from the last migration that carries each. Owner approval needed.

20261222940000_handbook_a2z_round4 (checklist 3.7au): applied 2026-12-23 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: inserts chapters 85 and 86 by id and updates chapter 1, no delete. Apply after 20261222930000_handbook_a2z_fixes, with the coach-chat deploy that ships the matching passages. Rollback: delete ids 85 and 86, re-apply the earlier chapter 1 row. Owner approval needed.

20261222930000_handbook_a2z_fixes (checklist 3.7at): applied 2026-12-23 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: upserts chapters 27 and 81 by id, no delete (sourced iron and menopause advice; Morton study count). Apply after 20261222920000_handbook_a2z_round3, with the coach-chat deploy that ships the matching passages. Rollback: re-apply the earlier rows for 27 and 81. Owner approval needed.

20261222920000_handbook_a2z_round3 (checklist 3.7as): applied 2026-12-23 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: inserts chapters 82 to 84 by id, no delete. Apply after 20261222910000_handbook_a2z_round2, with the coach-chat deploy that ships the matching passages. Rollback: delete ids 82 to 84. Owner approval needed.

20261222910000_handbook_a2z_round2 (checklist 3.7ar): applied 2026-12-23 through `supabase db query --linked --project-ref` (history not written; RELEASE_RECORD.md). Data only: inserts chapters 80 and 81 by id, no delete. Apply after 20261222900000_handbook_a2z_round1, with the coach-chat deploy that ships the matching passages. Rollback: delete ids 80 and 81. Owner approval needed.

20261222900000_handbook_a2z_round1 (checklist 3.7aq): applied 2026-12-23 through `supabase db query --linked --project-ref` (no link made, history not written; docs/release/RELEASE_RECORD.md). Data only: upserts 6 `handbook_chapters` rows by id (78 and 79 new; 1, 8, 27 and 31 changed), no delete, so read history is kept. coach-chat v73 ships the matching passages. Rollback: delete ids 78 and 79, then re-run the earlier file that last wrote 1, 8, 27 and 31.

20261222800000_checkin_about_you (checklist 3.7ap): applied 2026-12-22 (history table above). Schema only: the `coach_checkins` kind check gains `about_you`; existing rows stay valid. Apply it before deploying the coach-chat that raises the new card (until then that coach-chat logs checkin_save_failed for it and shows no card that day). Rollback: re-add the check without `about_you` after deleting any `about_you` rows. Owner approval needed.

20261222600000_foods_fdc_dishes: applied 2026-12-22 (history table above). Data only: inserts the 16 USDA FNDDS dishes removed by 20261222500000, now with values and corrected allergen tags, `on conflict (code) do nothing`. Rollback: delete those 16 codes (no food_log or recipe_items row may use them first).

The three earlier files of 2026-12-22 were applied that day (history table above; checklist 3.7ai, 3.7aj and 3.7ak).

20261222400000_remove_beef_pork_foods: applied 2026-12-22 about 14:27 UTC by direct SQL on the owner's yes (not through apply_migration, so it is not in the history table; re-running the file is a safe no-op: the guard passes and the delete matches no rows). 49 rows deleted with the next item, after a re-check of 0 food_log and 0 recipe_items references. Data only: deletes the 33 IFCT beef and pork rows (O025 to O057). Guarded: it raises and deletes nothing if any food_log or recipe_items row uses them (none did on 2026-12-22). The rows are in the verified encrypted backup of 2026-12-22 12:01 UTC and in 20260929170000 (lines 398 to 430), which is the rollback.

20261222700000_foods_home_recipes (checklist 3.7ao): applied 2026-12-22 (history table above); file in this repository since 2026-12-25. Built from the SR Legacy download (SHA-256 in data/fdc/SOURCE.md) with `python -I data/build_home_recipes.py <folder>`. Data only, upsert by code of the 16 dishes as Levlofit home recipes. Rollback: set the 16 rows back to the values in 20261222600000_foods_fdc_dishes (that file is `on conflict do nothing`, so it needs an update, not a re-run).

20261222500000_remove_empty_fdc_dishes: applied the same way at the same time (no history row; re-running is a no-op). Data only: deletes the 16 USDA FNDDS survey dishes that 20261129200000 loaded with every nutrient empty (any of them in a search result made the app's food search fail). Guarded the same way (no diary or recipe row used them on 2026-12-22). Rollback: re-run 20261129200000's insert for those codes; they come back with values when data/build_foods_fdc.py is re-run from the USDA download.

20261129100000_game_exp applied 2026-11-29 before release 1.1.5 (checklist 3.7af).

20261129200000_foods_fdc_cooked applied 2026-12-02 (checklist 3.7ag): data only, 28 USDA FoodData Central rows (cooked rice, dals, roti, paratha, idli, dosa, biryani, curries, samosa, pakora and similar), diary only (`suggestible` false); the older row `FDC173424` (Eggs, boiled) shares a code and was skipped by `on conflict do nothing`; no existing row changed.

20261202100000_handbook_book_hybrid applied 2026-12-02 before release 1.1.9 (checklist 3.7ah): data only, one upserted row, chapter 67 `combining-training`, by id with no delete. Never replace it with a delete-and-reinsert: `handbook_reads` references the table with on delete cascade. Rollback if ever needed: re-insert chapter 67 from `20261113100000_handbook_book_closing` with `on conflict (id) do update` (its body md5 a336dce7162319db6836c3d5a5bf05b9 equalled production's before the apply).

Applied 2026-11-07 (kept for the record):

- 20261107100000_foods_raw_dry_names and 20261107200000_other_supplements: applied with apply_migration before release
  1.0.9 (docs/release/RELEASE_RECORD.md); names, values and column checked read-only.

Applied 2026-11-03 (kept for the record):

- 20261103300000_daily_checkins and 20261103400000_reminder_water_window: applied 2026-11-03 with apply_migration
  (docs/release/RELEASE_RECORD.md); RLS, policy, grants and the window check verified read-only.
- 20261103200000_save_generated_plan: applied 2026-11-03 with apply_migration (docs/release/RELEASE_RECORD.md); verified
  service_role-only execute. generate-plan v29 (d648818) uses it since 2026-11-03.
- 20261103100000_foods_fdc_breakfast: foods.source_note column; six USDA FoodData Central breakfast foods (rolled oats,
  corn flakes, muesli, daliya, rava, besan); earlier usda_fdc rows with the same FDC id take the same values. Applied
  2026-11-03 (release 1.0.7). Preflight: count usda_fdc rows sharing a source_ref with a new code. Verify and roll back:
  docs/release/RELEASE_CHECKLIST.md 3.7v.
- 20261102100000_ai_daily_caps: new service-only table ai_daily_caps and check_rate with the cap block; new index
  rate_events_bucket_at (docs/release/RELEASE_RECORD.md, release 1.0.3).

Applied 2026-10-29 (kept for the record):

- 20261029600000_mixed_regions: widens dietary_profiles.cuisine_region's check to allow several regions
  ("north,south"). Preflight: `select cuisine_region, count(*) from public.dietary_profiles group by 1` (all values
  must already pass the new check, they do by construction). Verify: the new check constraint text. Rollback: restore the
  old check only after any multi-region values are reset to 'any'.
- 20261029700000_packaged_foods: new owner-only table packaged_foods (barcode products), food_log.food_code nullable
  plus packaged_food_id with exactly-one check and an ownership trigger. Preflight: `select count(*) from
  public.food_log where food_code is null` = 0. Verify: pgTAP packaged_foods 9/9 locally; in production the table,
  policy "own packaged foods", constraint food_log_one_food and both triggers exist. Rollback: `delete from food_log
  where packaged_food_id is not null`, drop the column, constraint, trigger and table, `alter column food_code set not null`.

### Earlier pending list (superseded by the verification above, kept for history)

**Read-only state, 2026-10-28 (step A1, owner-approved, no writes):** migration history has 33 rows, last
20261007092712 remove_pilates; none of the 17 items below is recorded. Functions: delete-account v8, generate-plan v13,
coach-chat v13 (body-check absent). Exact counts: auth.users 2, profiles 2, generated_plans 1, workout_logs 0,
coach_messages 4, progress_photos 0, handbook_chapters 38 (fingerprint 432c7c6f, the pre-correction draft, as expected),
goal_catalog 12, curriculum_levels 36, foods 543, exercises 1500 (all with gif_url), contact_messages 0, app_feedback 0.
Tables from items 2-17 (rate_events, custom_reminders, food_log, recipes, coach_facts, food_sources, app_errors, ...) are absent.

**Backup and rehearsal, 2026-10-28:** owner ran tools/backup_prod.ps1 (folder levlo-pre-migration-20261027T190443Z):
roles, schema, data, platform schema and migration history OK; the Storage copy failed (scoped tokens are refused by
`storage cp`), so the one stored file (progress-photos, 34 KB) is not in the backup; owner accepted. Isolated restore
(postgres 17.6.1.171, --network none, tmpfs, removed after): every count equal to the A1 values, handbook 432c7c6f,
RLS on every public table. Rehearsal on the restored copy, as postgres, one --single-transaction file at a time: all 17
items plus remove_pilates (already live under 20261007092712; re-runs cleanly) applied without error. After: handbook
f17e603d, user rows unchanged (2 users, 2 profiles, 1 plan, 4 coach messages), foods 571 (28 USDA), food_sources
ifct2017 hidden / usda_fdc and levlofit_recipe allowed, the 10 new tables present with RLS, 0 tables without RLS.

**Production apply log** (owner runs tools/apply_prod.ps1; Claude verifies read-only; one approval per item):
- 2026-10-28 item 1, 20261007400000_handbook_v3 (sha256 63373479ed6a5618...): APPLIED. Verify: handbook 38 rows,
  fingerprint f17e603d (= rehearsal), body-measures uses WHO, no waist-to-height; users 2, profiles 2, plans 1,
  coach messages 4 (unchanged). First run did not execute (script parse error, fixed in 5430365); nothing applied then.
- 2026-10-28 item 2, 20261013100000_reliability_and_limits (sha256 2b06bc0ba5a84572...): APPLIED. Verify: rate_events
  present; check_rate (security definer), coach_commit_turn and limit_app_feedback present, anon cannot execute any;
  app_feedback_limit trigger present; goal_levels has 4 policies; users 2, profiles 2, coach messages 4 (unchanged).
- 2026-10-28 item 3, 20261014100000_custom_reminders (sha256 8aacfb31834fcc16...): APPLIED. Verify: table present, RLS on,
  1 policy, 1 limit trigger, anon has no select; users 2, profiles 2 (unchanged).
- 2026-10-28 item 4, 20261016100000_food_diary (sha256 25057b24bd7f9e13...): APPLIED. Verify: food_log present, RLS on,
  1 policy, 1 limit trigger, 2 foreign keys, anon has no select; users 2, foods 543 (unchanged).
- 2026-10-28 item 5, 20261016200000_food_micronutrients (sha256 8cab69a8b6b477e7...): APPLIED (owner ran it before the
  written approval; approved afterwards in chat). Verify: 8 micronutrient columns, A013 calcium 10.93, 527 of 543 foods
  with calcium; users 2 (unchanged).
- 2026-10-28 items 6-18 as one owner-approved batch (apply_prod.ps1, stop at first failure): recipes,
  revoke_anon_user_tables, revoke_anon_sequences, coach_facts, thread_summaries, exercise_swaps, session_changes,
  food_sources, foods_usda_fdc, diet_pace_region, body_check_rate, app_errors, ifct_release: ALL APPLIED. Verify: the 7
  new tables present, 0 public tables without RLS, coach_threads summary columns 2, dietary_profiles pace/region 2,
  foods 571 (28 USDA), sources ifct2017/levlofit_recipe/usda_fdc all allowed, anon has no grants on profiles, food_log,
  coach_messages, dietary_profiles and cannot run check_rate; check_rate has body_check_day; app_errors: authenticated
  may insert message but not user_id and cannot select, limit trigger present; users 2, profiles 2, plans 1, coach
  messages 4 (unchanged). All 18 pending items are now applied.
- 2026-10-28 functions (A21, owner-approved; deployed by Claude with the owner's CLI login from this repository):
  generate-plan v18, coach-chat v18, delete-account v13, body-check v1 (new); all entrypoints from
  supabase/functions/*, new bundle hashes. Earlier owner attempts had only bumped versions (secret updates) without new
  code. Secrets (A22): LLM_API_KEY and LLM_DATA_APPROVED present (names checked; values never read).

**Update 2026-10-24 (later):** item 13, `20261025100000_food_sources` (food licence gate). Tested only on a disposable
local stack (levlo_mig_fs: all migrations and the seed, pgTAP 129/129). **Behaviour change in production:** once
applied, every IFCT food value is hidden from the app and the coach (`food_sources.ifct2017.release_allowed = false`).
The diet plan, food library and diary then show the "food values are not available" note until USDA rows are
imported or NIN grants permission. Apply it together with item 14 (the USDA import, 2026-10-24), or decide explicitly to ship without food
values. `supabase/seed.sql` turns IFCT on for local stacks only: never run `db push --include-seed` against production.

**Update 2026-10-24:** items 9-12 below (coach memory facts, chat summaries, exercise swaps, session changes), written
after the 2026-10-17 list, tested only with pgTAP on throwaway local stacks (121/121) and in the CI database job
definition (CI not yet run: no Git remote). Never applied to the dev DB or production. Preflight, verify and rollback
for each are rows 3.7c-3.7f of RELEASE_CHECKLIST.md; the handbook_v3 file (item 1) changed on 2026-10-27 (BMI chapter moved to the WHO bands, waist-to-height removed), so b3b87df6 is superseded; the file now produces f17e603d (computed read-only, 2026-10-28).

**Update 2026-10-17:** an 8th item, `20261017100000_revoke_anon_sequences` (revokes anon on the 4 public sequences,
all backing identity columns of per-user tables; and the matching default privilege). Written locally with a pgTAP
assertion; run 2026-10-17 (batch 2I) only on fresh throwaway local databases (all 34 migrations, pgTAP 64/64); never on
the dev DB or production. Rehearse it after item 7.

Nothing below has been run against the cloud. Each item needs the owner's explicit approval after the backup, and is
applied in this order, each wrapped as `begin;` + file + `commit;` in one execution. Local state: all seven are applied
to the isolated local stack and covered by pgTAP (59/59) and the CI database job (rehearsed from scratch, batch AZ).

| # | Item | Cloud state (2026-10-13 read-only) | Changes | Data risk | Depends on |
|---|---|---|---|---|---|
| 1 | 20261007400000_handbook_v3 (corrected content) | Partly applied, unrecorded (pre-correction draft) | Replaces 38 handbook rows | Content only; restore from export P2 | Backup |
| 2 | 20261013100000_reliability_and_limits | Not applied | rate_events, coach_commit_turn, check_rate, limits, goal_levels policies | Deletes nothing | 1 (order only) |
| 3 | 20261014100000_custom_reminders | Not applied (not checked; created later) | New table custom_reminders, RLS, limit trigger | None (new table) | 2 |
| 4 | 20261016100000_food_diary | Not applied | New table food_log (FK foods.code), RLS, 60/day trigger | None (new table) | foods present |
| 5 | 20261016200000_food_micronutrients | Not applied | Adds 8 nullable columns to foods and fills them by code | Updates reference table foods only; no user data | foods = local (543 rows) |
| 6 | 20261016300000_recipes | Not applied | New tables recipes, recipe_items, save_recipe(), limit triggers | None (new tables) | 4 not required; foods present |
| 7 | 20261016400000_revoke_anon_user_tables | Not applied | Revokes anon privileges on 6 per-user tables | None (policies are authenticated-only) | 1-6 |
| 8 | 20261017100000_revoke_anon_sequences | Not applied | Revokes anon on the 4 public sequences and the default privilege | None | 7 |
| 9 | 20261023100000_coach_facts | Not applied | New table coach_facts, RLS, stamp trigger; copies coach_notes lines as unconfirmed suggestions | coach_notes unchanged | none |
| 10 | 20261023200000_thread_summaries | Not applied | Adds coach_threads.summary, summary_upto (+ update grant) | None (new nullable columns) | none |
| 11 | 20261024100000_exercise_swaps | Not applied | New table exercise_swaps (FK exercises), RLS, server-only writes | None (new table) | exercises present |
| 12 | 20261024200000_session_changes | Not applied | New table session_changes, RLS, server-only writes | None (new table) | none |
| 14 | 20261025200000_foods_usda_fdc | Not applied | Inserts 28 USDA FoodData Central rows (CC0; generated by data/build_foods_fdc.py from the SR Legacy 2018-04 release); adds foods.source_note; corrects soya chunks X001 to available carbohydrate (16.42 g, was the by-difference 33.92 g) | Reference data only; X001 values change | 13 |
| 15 | 20261027100000_diet_pace_region | Not applied | Adds dietary_profiles.diet_pace (easy/balanced/hard, default balanced) and cuisine_region (any/north/south/east/west, default any); plan engine 3.1.0 reads diet_pace | None (defaults keep plans unchanged) | 14 |
| 16 | 20261027200000_body_check_rate | Not applied | Redefines check_rate with a body_check_day bucket (3 a day) for functions/body-check | None | 15 |
| 17 | 20261027300000_app_errors | Not applied | New table app_errors (insert-only for users, 30 a day, 90-day removal, cascade on account delete) | None (new table) | 16 |
| 18 | 20261028100000_ifct_release | Not applied | Sets food_sources ifct2017 release_allowed = true (owner decision A20) | Reference visibility only | 13 |
| 19 | 20261028200000_handbook_v4_book | Not applied | Replaces handbook_chapters with the 43-chapter v4 book (ids renumbered, slugs unchanged); stops if any goal_catalog.handbook_chapter is set (owner step A24) | Handbook text only | 1 |
| 20 | 20261029100000_plate_conditions_account | Not applied | Adds dietary_profiles.health_conditions (8 allowed keys, default '{}') and whey_scoops (0 to 3, default 0) for Build my plate (batch B2); generate-plan with plan engine 3.3.0 and coach-chat read them | None (defaults keep every row and plan unchanged) | 15 |
| 21 | 20261029200000_plan_changes | Not applied | New table plan_changes (body goal, diet pace or training days proposed by Levlofit AI; server-only writes, owner may read and delete); coach-chat with plan-change confirm reads and writes it (batch B5) | None (new table) | 20 |
| 22 | 20261029300000_cooking_and_schedule | Not applied | Adds dietary_profiles.kitchen (full/stove_only/no_stove, default full) and cook_time (plenty/short, default plenty); profiles.training_days (weekdays 1-7, default empty) and training_time (default varies) with update grants; plan engine 3.4.0 and the meal planner read them (batch B6) | None (defaults keep every row, plan and meal plan unchanged) | 21 |
| 23 | 20261029400000_replace_user_goals | Not applied | New function replace_user_goals(jsonb), security invoker, authenticated only: replaces a person's goals in one transaction (audit F3; the app falls back to delete then insert until it exists) | None (no table changes) | none |
| 24 | 20261029500000_kitchen_equipment_mess | Not applied | Adds dietary_profiles.kitchen_equipment (9 allowed values, default '{}' = use the older kitchen answer), kitchen_other (up to 200 characters) and mess_meals (breakfast/lunch/snack/dinner); widens cook_time to allow 'minimal' (owner request 2026-10-29) | None (defaults keep every row and meal plan unchanged) | 22 |
| 13 | 20261025100000_food_sources | Not applied | New table food_sources (licence metadata); foods.source, source_ref; the foods read policy shows only allowed sources | No rows changed or deleted. **Hides IFCT values from app roles** (see the update above) | foods present |

Items 3-7 were written after the 2026-10-13 cloud inspection, so their preflight checks below are the first evidence
for the cloud side and must all hold before applying.

### Migration 3: 20261014100000_custom_reminders
Preflight: `select to_regclass('public.custom_reminders') is null, to_regprocedure('public.custom_reminders_limit()') is null;` = t, t
Verify: `select relrowsecurity from pg_class where oid='public.custom_reminders'::regclass;` = t; `select count(*) from pg_policies where tablename='custom_reminders';` = 1; `select count(*) from information_schema.role_table_grants where table_name='custom_reminders' and grantee='anon';` = 0
Rollback: `drop table public.custom_reminders; drop function public.custom_reminders_limit();` (only reminders created after the apply are lost).

### Migration 4: 20261016100000_food_diary
Preflight: `select to_regclass('public.food_log') is null;` = t; `select count(*) from public.foods;` = 543 (FK target)
Verify: food_log RLS on, 1 policy "own food log", trigger food_log_limit present, anon grants 0.
Rollback: `drop table public.food_log; drop function public.food_log_limit();`

### Migration 5: 20261016200000_food_micronutrients
Preflight: `select count(*) from public.foods;` = 543; `select count(*) from information_schema.columns where table_name='foods' and column_name in ('calcium_mg','iron_mg','zinc_mg','sodium_mg','potassium_mg','magnesium_mg','vitamin_c_mg','folate_ug');` = 0. The file must equal `python data/build_food_micros.py` output (CI check).
Verify: `select count(calcium_mg), count(iron_mg), count(vitamin_c_mg), count(folate_ug) from public.foods;` = 527, 527, 229, 347; `select calcium_mg from public.foods where code='A013';` = 10.93
Rollback: drop the 8 columns (removes only the added values). Licence note: IFCT values are NIN data (reuse permission unconfirmed).

### Migration 6: 20261016300000_recipes
Preflight: `select to_regclass('public.recipes') is null, to_regclass('public.recipe_items') is null, to_regprocedure('public.save_recipe(text,int,jsonb)') is null;` = t, t, t
Verify: both tables RLS on; policies "own recipes" and "own recipe items"; triggers recipe_limit and recipe_item_limit; `select has_function_privilege('anon','public.save_recipe(text,int,jsonb)','execute'), has_function_privilege('authenticated','public.save_recipe(text,int,jsonb)','execute');` = f, t
Rollback: `drop table public.recipe_items; drop table public.recipes; drop function public.save_recipe(text,int,jsonb); drop function public.recipe_limits();`

### Migration 7: 20261016400000_revoke_anon_user_tables
Preflight: record the current anon privileges for rollback: `select table_name, string_agg(privilege_type, ',') from information_schema.role_table_grants where grantee='anon' and table_name in ('body_metrics','dietary_profiles','user_goals','workout_logs','generated_plans','profiles') group by 1;`
Verify: the anon_access query from supabase/tests/database/anon_access.test.sql returns '' (no anon privilege on any per-user table).
Rollback: re-grant exactly the privileges recorded in the preflight (not recommended; no app path uses them).

### Expected fingerprint after all seven (local, 2026-10-16)
`tools/schema_state.sql` on the local stack with all migrations applied: colgrant 388 682aff87dbf5, column 196
0b982e42ce0a, constraint 136 37ea2a261cdb, function 10 6eb323f36ac1, grant 54 95762d421802, index 48 485b6a69e1cc,
policy 31 bc1cd8cd2a05, trigger 6 78ac34100923. (`data` differs by design: cloud exercise rows and user data.)
Since 2026-10-16 tools/schema_state.sql has 12 kinds; the three newer ones on the same local state: defacl 6
9ce03ca47096 (order-insensitive), fngrant 3 240853d99cff, seqgrant 24 2f305b7bd611 (Levlofit-4, PROGRESS BZ). The
nine original kinds and their values are unchanged; for the "items 1-2 only" values below the newer kinds were never
computed, so compare them against production values taken in the backup window instead.
The values in "Verification after either option" above describe the state after items 1-2 only.
Item 8, measured 2026-10-17 on a fresh throwaway local database with all 34 migrations (project_id levlo_fresh_2h,
pgTAP 64/64): it changes only seqgrant 24 2f305b7bd611 -> **12 12aaba92b25e** (the 12 anon rows go) and defacl
9ce03ca47096 -> **35ea73e534f5**. The same run shows function **10 71dd873b0b71**, not 6eb323f36ac1: the value above
predates the batch CE function fixes; the dev DB (read-only check, refreshed in 2D) also has 71dd873b0b71. All other
kinds equal the values above; `data` differs by design.
