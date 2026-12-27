# DESIGN.md: Levlofit

Design system for Levlofit, the India-first fitness app and its marketing website. Format follows [awesome-design-md](https://github.com/voltagent/awesome-design-md).

Visual reference: hi-fi prototype and Levlofit logo lab at https://claude.ai/artifact/MDfxJQhEN1Zc5P7kPkgmDy

## 1. Visual Theme & Atmosphere

**App look, owner decision 2026-12-24 (research and reasons: `docs/design/APP_REDESIGN_2027.md`):** a spirit level. A page that asks for something today opens on one flat colour field whose lower edge is tilted, with a ball resting on it; each finished step brings the edge closer to level. Orange is today's work, green is rest and food, graphite is a running session and the coach. Below the field the page is plain: rows with hairlines instead of cards, 1 heading in Geist 800 at 30 to 32 px, one graphite 48 px pill for the main action and an underlined text for the quieter one. Five named tabs in fixed positions (Today, Train, Coach, Food, Progress); the current one has a filled icon in ink; nothing floats over content except a session's own finish button. Sentence case everywhere, no small capitals, no gradients, no blur, no shadow. The one movement is the edge and its ball settling in 0.45 s, still under reduced motion. Parts: `app/lib/level.dart`. Wording never blames: a missed day is "slipped", weeks are "kept", and a weight, a calorie figure, a zero or a day streak never stands on Today. Purple gradients, fake numbers, stock photos and emoji icons stay banned. Every page follows it: You is plain rows, Progress shows one lift and the weeks kept, levels have no flame and no days in a row. **Website look, owner request 2026-12-24:** two full scenes in flat Levlofit Orange (the opening and the download) with graphite type, graphite scenes for the week and the gym, the app's soft grey and white between them. Unbounded 800 for every section heading. No small uppercase labels above headings, no numbered markers unless the thing is a sequence, no card grids, no generated footage, no gradients, no blur. Pill buttons, as in the app. The orange bubble is the one moving part people should remember. The opening film shows the real app at full sharpness (2560 x 1440 wide, 1440 x 2000 narrow, 60 fps, no lens blur); app pictures are 960 px wide captures of the current app. The page tells the app's own day: three steps, weeks kept, a chapter for today. This wins over older website rules below.

Where this document says otherwise for the app (no gradients, squared buttons, mono labels and numbers, Cloud Dancer page), this paragraph wins; the website keeps the rest.

Dark-first, simple and classic: graphite, one orange, warm white. The orange is rare on purpose, so when it appears it means "act here" or "you levelled up". Calm, confident and evidence-first: every number on screen can point to a source.

Mood words: focused, warm, premium, earned, precise.

Brand idea: **find your level**. The logo is a spirit level's bubble (the orange dot) resting in the corner of an L. Levels 0 to 5 are earned, never given.

## 2. Color Palette & Roles

One accent only. No gradients, no second accent colour.

| Token | Light | Dark | Role |
|---|---|---|---|
| `bg` (website) | `#ECECEE` soft grey, `surface-2` `#E1E1E4`, `muted` `#5C5C63`, `border` `#CFCFD4`: the app's greys since 2026-12-24 | `#0E0E10` Graphite | Website page background |
| `bg` | `#F0EEE9` Cloud Dancer | `#0E0E10` Graphite | Page background |
| `bg` (app) | `#ECECEE` soft grey | `#0E0E10` Graphite | App page background |
| `progress` (app) | `#7DB86A` | `#8CC67A` | Progress and done fills, with a number or label |
| `bar` (app) | `#3A3A3E` charcoal | `#2A2A2E` | Coach header, flat |
| `surface` | `#FFFFFF` | `#18181B` | Cards, sheets, inputs |
| `surface-2` | `#E6E3DC` | `#222226` | Tracks, placeholders, quiet panels |
| `ink` | `#0E0E10` | `#F0EEE9` | Text, outline buttons, selected states |
| `on-ink` | `#F0EEE9` | `#0E0E10` | Text on `ink` fills |
| `muted` | `#5B5953` | `#9A9690` | Secondary text (6.0 : 1 light, 6.5 : 1 dark) |
| `border` | `#D9D5CC` | `#2A2A2E` | Hairlines |
| `accent` | `#FF6A1A` Levlofit Orange | `#FF6A1A` | Fills only: the bubble, the one primary action, progress, level-ups, PRs |
| `on-accent` | `#0E0E10` | `#0E0E10` | Text on orange (6.7 : 1). Never white on orange (2.9 : 1 fails) |
| `accent-text` | `#B8420B` | `#FF8A4C` | Orange used as text or links (4.7 : 1 light, 8.2 : 1 dark) |
| `success` | `#2F7D4F` | `#5FB482` | Done states, checks |
| `danger` | `#B3261E` | `#F2766B` | Errors, destructive confirm |

Rules:
- Website: about 60 % graphite or white, 30 % ink and surfaces, 10 % orange at most, outside its two orange scenes.
- App: one filled main button a page; anything that repeats down the page ("Ate it") or can wait (Allow, Connect) is outlined (usability audit, 2026-12-26).
- App: orange, green and graphite fill the level field at the top of a page. On an orange field the action is graphite, never orange on orange. Below the field orange is only the ball and a mark that needs action.
- Meaning is never colour alone: pair it with an icon or label.

Why this orange: Strava owns red-orange `#FC4C02` and is shown on white. Levlofit Orange is purer and warmer, and lives on graphite. The combination (orange + dark + the bubble) is what is ownable.

## 3. Typography Rules

| Use | Typeface | Notes |
|---|---|---|
| Wordmark, splash, level-up moments, share cards, website hero | **Unbounded** 700 | Wide and rounded. Letter spacing -0.02 to -0.03 em. Not for body or long headings in the app |
| App UI, headings, body | **Geist** 400 to 700 | Headings 700 with -0.02 to -0.03 em |
| Numbers, labels, data | **Geist Mono** 400 to 500 | Uppercase labels at 11 px with 0.14 em tracking |
| Handbook long-form reading | **Noto Serif** (Noto Serif Devanagari for Hindi) | 16 to 17 px, line-height 1.6 |
| Hindi / Devanagari UI | **Anek Devanagari** | Geist has no Devanagari; use Anek as the fallback |

| Style | Size / line-height |
|---|---|
| Hero (web, Unbounded) | 56 to 96 / 0.95 |
| H1 (app, Geist 800, emphasized, 2026-12-01) | 34 / 1.05, letter spacing -1.2 |
| H2 | 22 to 24 / 1.2 |
| Body | 15 to 16 / 1.5 |
| Label | 13 to 14 / 1.3 |
| Caption | 12 to 13 / 1.45, `muted` |

Tabular numbers everywhere a number changes (`font-variant-numeric: tabular-nums`). Minimum 12 px for anything, 14 px for body.

## 4. Logo

- **Mark (L·o):** an L with the orange bubble resting in its corner. L is `ink` (chalk on dark, graphite on light); the bubble is always Levlofit Orange. On an orange background only, the bubble turns Cloud Dancer.
- **Wordmark:** `levl` + an orange bubble (the o) + `fit`, in Unbounded 700: reads "levlofit". Always lowercase, one word, bubble never replaced by a letter. Renamed from Levlo on 2026-09-29 (name clash with an Amazon brand and levlo.com).
- **Files:** `brand/levlo-icon.svg` (app icon master, graphite tile), `brand/levlo-mark-on-dark.svg`, `brand/levlo-mark-on-light.svg`. Website favicon: `website/src/app/icon.svg`.
- **Minimum size:** 16 px for the mark, 80 px wide for the wordmark. Clear space = one bubble diameter on every side.
- **Motion:** the bubble slides in, overshoots slightly and settles (about 1 s, spring ease `cubic-bezier(0.32, 0.72, 0, 1)`). Used for splash, loading and level-up. Static under reduced motion.
- **Never:** rotate, stretch, outline, add gradients or shadows, recolour the bubble (except on orange), or put the mark on busy photos.

## 5. Component Stylings

- **Primary button:** orange fill, graphite text, 48 px tall (44 px minimum), radius 12, weight 700. One per screen.
- **Secondary button:** transparent, 1 px `ink` border, `ink` text, radius 12.
- **Inputs:** 48 px, radius 12, 1 px `border`, `surface` fill. Label above, helper or error text below (error: 1.5 px `danger` border + `aria-invalid`). Password fields always have a show/hide toggle.
- **Chips / choices:** radius 10, 52 px minimum height. Selected = `ink` fill with a check; the primary goal gets a small orange tag. Disabled = dashed border plus a text label.
- **Cards:** not in the app since 2026-12-24: rows and parts end with a hairline. A flat grey panel (`surface-2`, no border) is kept for the coach's question and Handbook notes. Marketing pages may use the double-bezel frame (outer tray + inner core).
- **Progress:** rings and bars in orange on `surface-2` tracks. Level ladders: `ink` = passed, orange = current.
- **Loading and empty (app):** loading shows the shape of what is coming in `surface-2` blocks that breathe; an empty list shows a small line drawing with the orange bubble at its edge and one plain line. No spinners on content.
- **Rank badges (app):** a drawn shield with one to four chevrons, Iron to Gold in `ink` outline, Platinum to Legend filled `ink` with the orange bubble on top. Ranks never get their own colours. The EXP bar is a progress bar (green in the app).
- **Rule and evidence boxes:** full hairline border (rule) or `surface-2` fill (evidence) with an uppercase Geist Mono label. Never a coloured left stripe.
- **Bottom nav:** 5 items maximum, icon plus label, active item `ink` and bold. App: Today, Train, Food, Progress, More.
- **Coach button (app):** the Levlofit AI robot on a 48 px round charcoal badge above the bottom nav, still, no text.
- **Icons:** Phosphor (MIT), Light weight for actions and plain rows, 20 to 22 px. Icon-only buttons need `aria-label`. No emoji.
- **Icons that name an area (app):** Phosphor Fill in `ink`, 22 to 24 px, no tile and no area colours (tiles removed 2026-12-24). An earned badge is an orange medal, one still to earn a grey one. The current bottom-bar tab shows its icon filled.
- **Modals:** confirmation required for destructive actions (delete account, clear logs); destructive button uses `danger`.

## 6. Layout Principles

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 48, 64, 96.
- App: 20 to 24 px side gutters, 16 px between cards, one column.
- Web: 80 px gutters on desktop, 16 px on phones, max content 1280 px, 12-column grid, generous section padding (96 px+).
- One primary (orange) action per screen or section.

## 7. Depth & Elevation

Flat. Separation comes from hairlines and the graphite / surface step, not shadows. Floating layers (sheets, modals, cookie banner, floating contact button) may use one soft shadow; modals sit on a 60 % graphite scrim.

## 8. Do's and Don'ts

Do:
- Cite the source under every number (protein targets, food limits, level criteria).
- Use real Indian foods (dal, roti, rajma, paneer, eggs, soya chunks).
- Show loading, empty, error and success states for every form and list.
- Respect `prefers-reduced-motion` and system dark mode.

Don't:
- Gradients, a second accent colour, purple anything.
- Fake reviews, fake metrics, customer counters, invented stats.
- Emoji as icons, em dashes in product copy, vague hero lines.
- AI stock photos, cursor effects, scroll-jacking.
- Beef or pork anywhere in food content.
- Inter, Roboto or Arial as the visible typeface.

## 9. Responsive Behavior & Agent Prompt Guide

- Breakpoints 375, 768, 1024, 1440. Touch targets at least 44 x 44 px with 8 px spacing.
- Motion 150 to 250 ms for UI, ease-out on enter, exits faster; animate only opacity and transform. App tokens (2026-11-29): short 160, medium 240, long 360, reveal 700 (bars, rings), moment 900 (counts, celebrations), on the brand ease; nothing else.
- App buttons (2026-12-01, Material 3 Expressive): pills at rest; while pressed each morphs to a rounded square (14 px) and springs back (160 ms). Shape carries the press, not a colour flash.
- App reward moments (2026-11-30): a level-up or rank-up takes the whole screen in graphite, with one ring of short flat orange strokes bursting once as the level or badge lands; never a glow or confetti.
- Website opening (2026-12-24): "Find your level" with the o of "your" missing and the words tilted; the chalk bubble drops into its place and the words swing to level, once, in 1.9 s (`find-level`, `drop`). Behind the words a 12 s film fills the opening: three phones with the real app on a balance, the chalk bubble rolling along it (a Blender scene with our own recordings, `media/hero-film`; nothing generated). It sits on flat Levlofit Orange, clear of the words, loops the whole time it is on screen, and is a still picture with reduced motion. No pause button and no black line under it (owner, 2026-12-25).
- Website (2026-12-27): the scenes alternate: orange (opening, day), white (live check and first week), graphite (the week), grey (answers), white (what is agreed, the bad-day plan), graphite (gym), white (running), grey (food, weeks kept), graphite (today's move), grey (five things it will not do, questions), orange (download). In the first week a ball rests on the line on each training day. Choices are pills: chosen is ink on both themes. The Download pill in the bar appears once the page is scrolled past the opening line. Privacy, terms, delete account and "not found" open on one flat field with a tilted lower edge and the bubble at its low end, as in the app (`field.tsx`, `.scene-bar`): charcoal `#2A2A2E` in both themes, orange for "not found". Buttons are pills, fields keep radius 12.
- Website week (2026-12-24): seven days of the app's own messages pinned while the page scrolls at its own speed; the bubble runs along the week and the line tips on the day that is missed. Scroll-driven CSS moves the three gym screens and the food names. Without a script, scroll timelines or motion, everything is a plain page.
- App page titles (2026-12-01): on Workout, Diet, Progress, More and the tool pages the big title fades as the page scrolls and the same title settles into the top bar over the first 44 dp.
- App tab changes (2026-12-01): fade through, 360 ms; the old tab fades out in the first third, the new one fades in while settling from 94 % scale.
- Website details: the live check opens on a person whose goal gets changed, its numbers count in 0.5 s; pressed buttons go to 0.96. Only transform and opacity move.
- Flutter: map tokens into `ColorScheme` (light + dark) and a `TextTheme`; support text scaling to 200 % without clipping.
- Web: CSS variables on `:root` with a `[data-theme="dark"]` override plus `prefers-color-scheme`; print stylesheet hides nav, banners and floating buttons.

When building UI for this project:
1. Read this file first; use only these tokens and typefaces.
2. Orange = one primary action, the bubble, progress and rewards. Nothing else.
3. Every data screen needs loading, empty, error and success states.
4. Every fitness or nutrition number comes from the plan engine or a cited Handbook source, never from the UI layer.
5. Copy: plain, specific, second person, no em dashes, no hype.
6. Check contrast (4.5 : 1 body, 3 : 1 large text) and keyboard / screen-reader access, then run Playwright CLI for console errors on web pages.
