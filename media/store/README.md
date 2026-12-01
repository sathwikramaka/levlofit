# Play Store screenshot set

`out/01-today.png` to `out/08-handbook.png`, 1080 x 1920, one line each over a real app screen in a phone frame.

- Screens in `screens/` are real captures of the app's own web build (2026-11-29), 1170 x 2532, from a **sample account
  on a local test stack** (since deleted). The numbers on them are sample data, not users.
- Regenerate: serve `media/` (launch config `media-review`, port 8095) and render
  `store/frame.html?shot=<name>&kicker=<label>&line=<headline>[&dark=1]` at 1080 x 1920 (Playwright).
- The website's hero phone plays `website/public/screens/app-loop.mp4`: 13 s cut from film v3 A's morning recordings (`media/film-v3a/assets/clips`), with its first frame as the still. Behind it, `hero-world.mp4` (10 s) is cut from film v3 A's generated shots (`media/film-v3a/assets/gen`).
