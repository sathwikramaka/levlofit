# Film v3 A: "7:00 am, Hostel Block C"

GOAL:    a student who trains before class sees their own morning, and remembers "the app that makes it count" (rank up).
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps; 9:16 for Reels, Shorts, WhatsApp status.
TIME:    about 25 s = 756 frames; music 85 bpm, one beat = 21.2 frames; the beat drops at the sun (13.6 s).
LOOK:    world shots are generated (Wan 2.2, 704 x 1280 upscaled, places and light only, no people); app shots are the
         real app recorded from the web build, full bleed, cropped top and bottom, never inside a drawn phone.
         Grade: cool haze in the hostel, warm orange from the moment the rooftop door opens; 4 % grain over all,
         6 % vignette on world shots only. Ink #F0EEE9 (cloud). Accent #FF6A1A on one word per title at most.
         Display Unbounded 700, 104 px, tracking -3 %, at most 5 words a line, left aligned at x 120.
OBJECTS: the hostel corridor (green doors, one with lamp light at its edge), a steel trunk with a glowing phone,
         a concrete stairwell to a sunlit door, iron dumbbells on a rooftop, a rooftop water tank and the sun.
MOTION:  camera pushes only (scale 1.00 to 1.10 over a shot, power2.inOut); hand-offs are a fast push (8 frames,
         expo.in) into the next shot's subject: door gap, phone screen, rest ring to sun. Titles cut in hard (no fade,
         no slide) and hold still; they leave on a cut.
SHOTS (as built):
  1  0.0-2.0   corridor push; "7:00 am." from 0, "Class at 9." under it from 0.6; push into the light at its end.
  2  2.0-3.9   room, phone glowing on the steel trunk; push into the phone.
  3  3.9-8.1   real, recorded at a mocked 7:02: "Morning, Anand" Today -> Start workout -> session -> Deadlift focus.
  4  8.1-9.9   stairwell to the sunlit door; "Rooftop." in accent.
  5  9.9-11.9  dumbbells in sun, slow side move.
  6  11.9-13.9 real: focus mode, rest ring counting; last 8 frames fall into the ring.
  7  13.9-15.9 rooftop sun opens from where the ring was; music lifts at 14 s; "Day 24." from 14.4.
  8  15.9-17.9 real: 24-day streak.
  9  17.9-19.9 real: session recap lighting the muscles worked.
  10 19.9-23.1 real, same morning: the app's own level-up, Level 7 rolls to 8 with the burst and the rank ladder.
  11 23.1-26.6 end card: the L draws, the bubble drops in, "levlofit", "Earned, never given.", levlofit.pages.dev.
SOUND:   ACE-Step 1.5 take seed 101 (MIT, generated locally), normalized to -13.7 LUFS, -1.2 dBTP; quieter 12-14 s, lifts
         at 14 s, fades from 25.4 s. Music only: the tick and riser are not in yet.
BANNED:  the spec.md defaults; generated people, faces or hands; exercise technique on generated footage; drawn app
         UI; a phone mock frame; titles that fade, slide or drift; the logo before the end card; "5:40" or pre-dawn.
QA:      frames at 0.0 (thumbnail reads "7:00 am." over the corridor), 2.3, 4.2, 8.2, 14.2 (sun in the ring's place),
         21.0 (level-up stage), 25.0 (end card); every title inside x 120-888, y 288-1248.
