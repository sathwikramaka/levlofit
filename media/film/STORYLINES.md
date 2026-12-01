# Levlofit product film: storylines

Owner approved making the film on 2026-11-30 and asked for the work without stops, so the recommendation was built.
All screens are real captures of the app (sample account Anand, local test stack); nothing is drawn as product UI.
Silent: no music source is set up (no catalog sign-in); a music bed can be added later in the HyperFrames desktop app.

## Version 3 storylines (2026-12-01)

A is built: `media/film-v3a` (26.6 s, `levlofit-film-a.mp4`). B and C were parked by the owner the same day because
generation is slow (about 11 min per 2 s shot on the RTX 5060). Generated so far, outside the repo: B's street and tea
stall shots in `C:/Projects/Wan2GP/filmBC/out`, C's Handbook and references recordings in `C:/Projects/Wan2GP/filmBC/app_clips`.

Owner on v2: "looks very normal"; the bar is Higgsfield-level cinematic. New since v2: free local generated footage
(Wan 2.2 via Wan2GP, `.claude/skills/wan-video`) and free local music (ACE-Step 1.5 in Wan2GP). Generated shots show
places, light and objects only: no faces and never exercise technique (the 5B model draws people poorly, and form
must be real). The app is always the real app, recorded from the web build.

Assumptions for all three: 20 to 25 s, vertical 1080 x 1920 (Reels, Shorts, WhatsApp status), instrumental music bed
generated locally plus a few effects, no voice, nothing paid. About 7 generated shots, about 1.5 h of unattended
generation.

### A. 7:00 am, Hostel Block C (building first; owner liked all three, 2026-12-01, and moved the time to 7)
- Device and form: a moment in someone's day, as an endless zoom. We never see the person, only their morning; each
  shot dives into a detail that becomes the next world.
- Sees and feels: a hostel in early-morning haze before the first class, one lamp lighting a room orange. The camera falls into the
  phone, into focus mode's rest ring, out onto a rooftop with a water tank as the sun breaks the haze; the week plays as a story,
  the shield draws itself. It feels like the quiet, private win of training before class.
- First 2 s: frame 0, a hazy hostel corridor, rows of shut doors, one door edged in orange light; the line "7:00 am."
  lands, then "Class at 9."
- Beats: corridor (hook) → push into the orange-lit door → phone face up on a steel trunk, Levlofit Today glowing
  (real screen composited) → dive into Start workout → focus mode, rest ring counting (real) → the ring becomes the
  rising sun over a rooftop with a water tank (generated) → recap lights the muscles (real) → "Day 24." flame →
  shield draws, "Earned, never given." → mark and levlofit.pages.dev.
- Look: cool early-morning haze, one practical orange light per shot (lamp, phone, sun), 35 mm grain; Unbounded
  titles, five words at most a line.
- Sound: low lo-fi pulse about 85 bpm, quiet in the corridor, the beat drops as the sun clears the tank; soft
  tick under the rest ring, one riser into the shield.

### B. One light (the bold one)
- Device and form: one object across worlds, by match cuts: a single orange point of light holds the same place in
  frame while everything around it changes.
- Sees and feels: a streetlight on an empty Indian street at night, then the one bulb over a rack in a dark gym, then
  the rest-timer ring, the streak flame, the rank shield's bubble, and last the dot of the Levlofit logo dropping into
  the L. Pure style: hypnotic, and it makes the orange bubble mean something.
- First 2 s: frame 0, black street, wet road, one sodium lamp dead centre; it does not move as the cut lands on the gym
  bulb in the same spot. No title until 2 s: "Find your level."
- Beats: streetlight → gym bulb → chalk dust in its beam → rest ring (real) → flame, 24 days (real) → shield bubble
  (real) → logo bubble drops into the L → "Find your level." end card.
- Look: near-black frames, the orange point always at the same coordinates, hard cuts; type only at the start and end.
- Sound: one deep sustained synth note under everything, a muffled kick on each cut, the full beat only on the logo.

### C. Not a guess (type carries the argument)
- Device and form: type carries the argument, cut on the beat: giant words fill the frame over generated texture and
  real screens, changing every half beat.
- Sees and feels: "Your plan is a guess." in huge Unbounded over a blur of gym; then "Not anymore." and the screen
  answers why: real Levlofit screens showing the reason behind a set, the plan checked against your answers, rules
  from ICMR-NIN and WHO. Confident and loud, like a sports brand ad.
- First 2 s: frame 0, "Your plan is a guess." filling the frame edge to edge over a generated gym in motion.
- Beats: "Your plan is a guess." → "Not anymore." → real screen: the reason under a set → "Checked." → "Sourced."
  (the sources the site and the Handbook cite, by name) → "Earned." (rank-up, real) → mark.
- Look: graphite and cloud white type fields, orange on one word per card, hard cuts every 0.5 to 1 s.
- Sound: driving 120 bpm beat from frame 0, a hit on every word card.

## Version 2 (built 2026-11-30)

Owner asked for something "more attractive and trending" and picked A with a bit of B and C:
- **A, real motion cut to the beat.** Hook line "POV: your gym app finally explains why." on screen from frame 0; from
  6 s a hard cut every 2 s (120 bpm grid, so a track can be laid under it) between screen recordings of the app moving:
  focus mode with the rest ring counting down, the recap lighting the muscles, the week story ring drawing.
- **B, one continuous dive.** 2 to 6 s: the phone rises with Today, taps Start workout and Focus, and the camera pushes
  in until the screen fills the frame. No cut until focus mode.
- **C, the streak.** 12 to 14.5 s: Day 1 to Day 24, one dot a day, speeding up; then the app's own 24-day flame and
  the rank-up shield drawing itself ("Earned, never given."), then the mark.
- Clips (`assets/clips`) are trimmed from Playwright recordings of the web build at 390 x 844 (captured at 584 x 1266),
  each cut past the app's own crossfades so no cut opens on a half-faded frame. Text stays inside the TikTok, Reels
  and Shorts safe band (x 120 to 888, y 288 to 1248). Version 1 (stills, "A morning with Anand") is in git history.

## Version 1 storylines

1. **A morning with Anand (built, recommended).** A moment in someone's day, object-to-object chain. 6:40 am, the
   Today screen; the orange Start workout button opens focus mode; the finished session lights up the muscles it
   worked; the rank-up lands; the week plays as a story; the mark settles. A stranger follows one person through one
   real session. Look: graphite ground, Levlofit Orange used once per beat, Unbounded for the lines, Geist Mono labels.
2. **The number that moves.** A number lands: EXP climbing from one action to the next until the level rolls over and
   the shield draws itself. Bold, but it shows the game more than the training.
3. **Before and after the plan.** Life before (a notes app full of crossed-out sets) and after (one set per screen,
   the week as a story). Clear, but the "before" would have to be drawn rather than captured.
