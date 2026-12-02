# More weekly volume for Muscle building and Aesthetic physique (drafted 2026-12-02, built 2026-12-03)

**Built 2026-12-03 as drafted**, on the owner's instruction to complete all remaining tasks. The four decisions at the end were
taken as proposed: the four moves and two moves per session; the extra 12 minutes, with the time fit protecting short
settings; two bodyweight moves for the no-kit tier; no new wording on the goal card. The six ids' names, muscles, equipment
and animations were read again in the live catalogue on 2026-12-03 (read-only) and match the table below. Where: `_growthExtras`
and `moveLoads` in `app/lib/session.dart`, the guide entries and cues in `app/lib/exercise_guide.dart`, the server's copy of the
move list in `supabase/functions/_shared/swap.ts` (source only: `coach-chat` is not redeployed until the owner approves, so
until then Levlofit AI does not offer swaps for the six new moves), and `app/test/muscle_volume_test.dart`. The text below is the
proposal as it was written.

## The problem, in numbers

Muscle building (`bodybuilding`) and Aesthetic physique (`aesthetic`) use the same two five-move full-body sessions, A and B,
as every other strength goal (`app/lib/session.dart`, `_strength`). A and B alternate through the week; a move gets 2 sets
at Level 0 or 1 and 3 sets from Level 2 (`setsFor`).

Hard sets a week per muscle group at the gym tier (A: squat, bench press, seated row, Romanian deadlift, dead bug. B:
deadlift, shoulder press, pulldown, lunge, carry):

| Sessions a week, level | Chest (bench) | Shoulders (press) | Back (row, pulldown) | Quads (squat, lunge) | Hamstrings and glutes | Arms, direct |
|---|---|---|---|---|---|---|
| 3, Level 0 to 1 | 4 | 2 | 6 | 6 | 6 | 0 |
| 4, Level 2 or more | 6 | 6 | 12 | 12 | 12 | 0 |
| 5, Level 2 or more | 9 | 6 | 15 | 15 | 15 | 0 |

## What the evidence says, and how far it goes

ACSM's 2026 position stand (Currier et al., Med Sci Sports Exerc 2026;58(4):851-872, PMID 41843416, an overview of 137
reviews, abstract read 2026-12-02) found muscle hypertrophy was enhanced by higher volumes, 10 or more sets a week. The same
abstract says few resistance-training variables consistently affected the main adaptations, and that equipment type and
periodisation did not consistently change outcomes. So 10 sets is the one volume figure the source supports for growth,
and the effect is not large or certain. The proposal is therefore modest and limited to the two goals whose promise is growth.

## The proposal

For `bodybuilding` and `aesthetic` only, at Level 2 or more, add two accessory moves to each of A and B, after the existing
moves (the time fit already drops the last-listed moves first, so a short session loses them before it loses a main lift).
Levels 0 and 1 stay as they are (foundation phase).

| Tier | Added to A | Added to B |
|---|---|---|
| Gym | Dumbbell incline bench press (`ns0SIbU`), dumbbell biceps curl (`NbVPDMW`) | Dumbbell lateral raise (`DsgkuIt`), dumbbell seated triceps extension (`kont8Ut`) |
| Home (dumbbells) | the same four moves | the same four moves |
| No kit | Close-grip push-up (`x6KpKpq`) | Triceps dip (`X6C6i5Y`) |

All ids have an animation in the live catalogue (checked read-only 2026-12-02). Result at four sessions a week and Level 2:
chest 12, shoulders 12, triceps 6 direct, biceps 6 direct (back, quads and hamstrings stay at 12).

Cost: about 6 minutes per added move (3 sets, 40 seconds of work and 90 seconds of rest each), so 12 minutes a session.
For a 45 minute setting the time fit leaves the extras out first, so those users see little change; people with 60 minutes
or more get the volume.

## What building it needs

1. The four new moves added to `_strength` for the two goals only, and to `moveLoads` (`session.dart`) so the injury check
   knows lateral raises load the shoulder and curls and extensions load the elbow (the check has no elbow area today: add one
   or report "not checked", never "safe").
2. Exercise guide entries (`exercise_guide.dart`) for each id: name, muscles, equipment, an easier and a harder version.
3. Tests: sets a week per muscle at 3, 4 and 5 sessions for both goals; the time fit drops extras first; the other goals
   are unchanged.
4. A device or emulator check of the longer session screen.
5. Docs: PRD, App Flow if the session screen changes, Implementation Plan.

## Decisions for the owner

1. Approve the four moves and the 2-moves-per-session shape, or ask for a different one (for example 4 sets on the main lifts).
2. Is 12 more minutes acceptable at 60 minutes or more, with the time fit protecting shorter settings?
3. Should the no-kit tier get the two bodyweight moves above, or nothing?
4. Wording: the plan sheet says nothing new, but the goal card could say "Higher volume from Level 2".
