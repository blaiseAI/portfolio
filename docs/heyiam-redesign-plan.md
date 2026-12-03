# heyiam.dk-style redesign: study and build plan

> **For agentic workers:** work the build steps in order, one commit each, checking in a browser at 1440 and 390 px before moving on. Steps use checkbox syntax.

**Goal:** Blaise's portfolio should look and move like https://www.heyiam.dk/ (same layout rhythm, type scale, colour mood and, above all, the same motion), with Blaise's own content.

**Architecture:** Static `index.html` plus `assets/css/site.css` and a few small classic scripts in `assets/js/`. No build step, no library. heyiam.dk itself loads no animation library (no GSAP, Lenis, Framer, Three, Swiper: verified in the page), only one stylesheet and one script, built on `requestAnimationFrame`, CSS keyframes/transitions, `IntersectionObserver` and the View Transitions API. We do the same.

**Spec:** this document. Everything under "Study" was measured on the live site (Chrome via `opencli`, plus Playwright for phone width and timing samples; computed styles and sampled frames, not eyeballed).

**Not copied:** no text, images, logo, fonts or source from heyiam.dk. The CSS/JS are written fresh from the measured behaviour. heyiam.dk uses the system font, so there is no font file to replace; we use the same `system-ui` stack.

---

## 1. Study: what heyiam.dk is

One page (plus a 404 "lost in space"). Nav links are `#anchors` (`work`, `apps`, `hello`); everything else is an outbound link. There are no other internal pages.

### 1.1 Page structure (top to bottom)

| # | Section | What it is |
|---|---|---|
| 0 | **Chrome** | Fixed text nav top-right (`work apps hello`), 13.5 px, current item ink + a 1px **fill line** under it that grows with progress through that section. Fixed logo mark `DK` top-left, **hidden until the intro scrolls away**. Fixed 76px progressive-blur band at the top edge once the page floats. |
| 1 | **Stage** (pinned, 100svh) | Top-left "corner": `h1` (one line, name as link) + 2-line lede. Below it the **reel**: a horizontal strip of ~14 media frames at mixed aspect ratios, sizes and vertical offsets (staggered, not a grid). Under the reel the **meter**: `01/14` counter left, `scroll, drag or ← →` hint centre-right, `strip / grid` switch right. |
| 2 | **Apps** | `apps` (ink) + one subtle sentence inline. A plain list: 52px icon, name (link), outline platform badges, one-line description, soft-fill pill tags. Hairline between rows. |
| 3 | **Hello** | One question line, then two underlined links, pushed to the bottom of the screen. |
| 4 | **Colophon** | Status dot + words left, tiny legal line right. |

The whole thing is white, one grey and one ink. Colour comes only from the work. There is no hero image, no big type, no cards, no shadows.

### 1.2 Measured design tokens (light; 1440×900)

| Token | Value |
|---|---|
| Font | `system-ui, -apple-system, sans-serif` (SF Pro on Apple). **One size for everything: 13.5px / line-height 1.62.** Exceptions: platform badges 10.5px, legal 11.5px |
| Weights | Two styles only: *prominent* = ink `#151515`, 500; *subtle* = `#858582`, 400 |
| Letter-spacing | h1 `-.004em`, else normal |
| Colours | bg `#fff`, ink `#151515`, ink-2 `#858582`, ink-3 `#8c8c89` (strokes only), hairline `rgb(0 0 0 / .08)`, hairline-2 `/ .18`, empty tile `#f3f3f2`, tag fill `#f4f4f3` (hover `#ececea`). Dark: bg `#0e0e0e`, ink `#ececea`, ink-2 `#73736f`, tile `#1a1a19`, soft `#191918`/`#222221` |
| Accent | none, except the status dot: blue `#2f7cf6` available, yellow `#f2bd00` short, grey busy |
| Gutter / edge | `--gutter: clamp(40px,3.6vw,64px)` (measured 51.84 at 1440), `--edge: clamp(32px,3vw,52px)` (43.2). Phone: 22px / 26px |
| Radius | frames 10px (phone 9px), pills 99px, icon 12px (phone 10), platform badges 5px |
| Easing | `cubic-bezier(.2,.7,.2,1)` for nearly everything |
| Selection | ink background, bg text |
| Focus | 1.5px ink outline, 3px offset |
| Max widths | corner 384px, apps list 630px (body 560px), hello question 384px |
| Frame max height | 640px (`--strip-max`); frame width = height × aspect ratio |

### 1.3 Measured motion

Measured by sampling computed styles every ~110 ms from navigation, and strip transforms every 50 ms after a programmatic scroll.

| # | Motion | Trigger | What moves | Values |
|---|---|---|---|---|
| M1 | **Frame "develop"** | page load | every frame `.frame` | keyframes `blur(18px) opacity 0 scale(.97)` to clear, **1000 ms**, ease `.2,.7,.2,1`, delay `i × 90ms + 80ms` (i = frame index). Backwards fill |
| M2 | **Corner rise** | load | `h1`, lede | `opacity 0, translateY(6px)` to rest, **900 ms**, same ease, delays 0 / 60 / 120 ms |
| M3 | **Chrome rise** | load | nav + meter | same `rise`, **900 ms, delay 500 ms** |
| M4 | **Pinned roll** | vertical scroll (desktop: width ≥ 721, height ≥ 560, hover:hover, pointer:fine) | `.stage` is `position: sticky; top: 0; height: 100svh`; the `.strip` is translated `-x` | `.track` height = (strip width - viewport width) + viewport height, so scroll distance = strip travel distance (1:1). Measured at 1440: strip 11323px, track 10783px |
| M5 | **Roll smoothing** | every scroll | `cur += (target - cur) * k` per animation frame; stops within 0.3px | k = **.14**; **.07** for ~700 ms after a mouse-wheel notch (notches are whole multiples of 120). Sampled: ~36 % of the gap in the first ~3 frames, ~99 % settled after ~14 frames (~230 ms) |
| M6 | **Grab to drag** | mouse down on reel, moved > 5px | scrolls page by -dx, so roll follows; `cursor: grab / grabbing`; links disabled during drag, click swallowed | touch scrolls natively |
| M7 | **Fling** | release a drag while still moving | scroll continues with decaying velocity | `v` px/ms from last <=100ms of pointer trail, clamped ±6; each frame `v *= exp(-dt/325)` (iOS-flick feel), dt capped 32ms; stops under .01 |
| M8 | **Arrow keys** | ← / → | steps frame by frame, centres the frame; before the first frame rewinds, after the last goes to the end; ignores inputs/modifiers | native smooth scroll, instant with reduced motion |
| M9 | **Edge blur** | always | left/right of reel, 8 stacked `backdrop-filter` layers | blur `.5,1,2,4,8,16,24,36px`, each masked by a gradient band (12.5% steps), so blur ramps on a curve. Width `clamp(110px,17vw,300px)`. Opacity = `clamp(x/140)` (left) and `clamp((max-x)/140)` (right), hidden at 0. **Top** band: fixed, 76px, blur ×.75, appears only once the page has scrolled past the roll (`is-float`) |
| M10 | **Counter** | roll position | `01/14` | focal point is screen centre; at the very start and end it ramps to frame 1 and the last frame so the count always names the visible frame; `padStart(2,'0')`; "intro" and "end" phases show 01 and N |
| M11 | **Hint fade** | first movement > 24px | `scroll, drag or ← →` | opacity to 0, .4s. Only shown when the roll is pinned (desktop) |
| M12 | **Spinning asterisk** | always, plus scroll | glyph in the lede | CSS `turn` 3s linear infinite **plus** a scroll-driven extra `rotate = roll px × 0.3deg` (so it spins faster as you roll) |
| M13 | **Nav spy + fill line** | scroll | nav items | section starts at `top - 0.45 × viewport`; current item gets `aria-current` (ink, 500) and its underline `scaleX(--p)` (origin left) fills 0 to 1 across its section; the roll counts as `work` |
| M14 | **Nav jump glide** | click nav item | whole page | custom rAF scroll, ease-in-out cubic, duration `clamp(380 + distance × .28, 450, 950)` ms; **the pinned roll is folded away** so apps and hello are a short trip; scroll input cancels it |
| M15 | **Logo mark in** | the `h1` scrolls off the top | `DK` | `opacity 0→1, blur(4px)→0, translateY(4px)→0`; **.6s** in, **.3s** out. Click returns to top |
| M16 | **Strip / grid switch** | click `strip` / `grid` | frames morph between layouts | View Transitions API with a `view-transition-name` per frame; group animation **.6s `cubic-bezier(.3,.8,.2,1)`**, root crossfade **.35s**; falls back to an instant switch. Grid = justified rows at each frame's true ratio (row height `clamp(200px, min(21vw, 150px + 10.5vw), 400px)`), gaps ~30/20px |
| M17 | **Frame hover** | pointer over a linked frame | image `scale(1.012)` over **.6s**; caption title underlines; unlinked frames stay still | |
| M18 | **Link hovers** | hover | text links: underline colour `line-2` to `currentColor` in .2s; nav items colour .2s; tags bg+colour .2s; outline button border .2s and its `↗` glyph `translate(2px,-2px)` over **.4s** | |
| M19 | **Status dot ping** | always | 7px dot with a ::after that expands | `scale 1→3.2`, `opacity .55→0`, **2.4s** infinite |
| M20 | **Autoplay video** | frame >35 % in view | frames hold a muted looping `<video>` | **Not reproduced** (see section 4) |
| M21 | **Reduced motion** | `prefers-reduced-motion` | all | all keyframes/transitions to .01ms; roll smoothing off (k = 1); fling, glide, spin and view transition off |

There are **no scroll-reveal animations** in the apps / hello / footer sections, and no custom cursor beyond grab/grabbing. (The old portfolio has `.reveal` fades on everything; those go.)

### 1.4 Phone (≤ 720px) behaviour

- No pinning. The reel is a native horizontal scroller (`scroll-snap-type: x mandatory`, centre snap, hidden scrollbar). Frame width `min(84vw, …)` so portrait and landscape weigh about the same.
- The whole intro + first frames + meter fit on the first screen; the apps list begins just below the fold.
- Nav and mark move up to top: 16px; tap targets padded to 12px.
- Grid on phone: rows at 96px, ~22/10px gaps; the `01` numbers drop from captions.
- Edge blurs stay (30px). Hint never shows.
- Footer stacks.

Screenshots from the study live outside the repo (their site's pictures aren't ours to ship) in `/tmp/heyiam/` (`L-*` light, `d-*` dark, `L-m*` phone).

---

## 2. Study: what must survive from Blaise's current page

All content is in `index.html` (62 KB, everything inline). Must survive:

- **Identity:** "Blaise Sebagabo · software, quietly", meta description, Alberta, Canada, GitHub `blaiseAI`, email `seblaise@duck.com` (mailto), solo practice, 5 products.
- **Five products** (order on page: Family Hub, SDA Kinyarwanda Hymnal, Little Light, Selah, Afrixplorer), each with: one-liner kicker, paragraph, stack/platform, status or number, live link(s) (Family Hub QA site; Hymnal site + App Store; Little Light; Selah; Afrixplorer), a product icon (Family Hub has a monogram "FH", no icon file), and 2-3 real screenshots in `assets/img/shots/` (13 screens, all 1440×900).
- **About:** the two bio paragraphs, the "None of these were built to become a company…" pair, the stack list (14 technologies), the facts (Practice / Based in / Shipped) and the closing "one habit, not one stack" paragraph.
- **Selah "try it":** a working replica of the notch pause (dim page, notch drops, verse, Begin, breathing ring, Amen, "In 5 min", Esc/tap to close, focus trap, inert page, reduced-motion handling).
- **Contact form:** Web3Forms POST via `fetch`, hidden `access_key` (**untouched**: `4e720671-…-bea11c`), `subject`, `from_name`, honeypot `botcheck`, name/email/message, status line, sent-state with "Send another", error fallback naming the email.
- **Theme:** light/dark, follows system, a toggle that remembers the choice in `localStorage`, set before paint.
- **Credit line:** the screens are captured from the live products, with links.
- Accessibility: skip link-style anchors, focus-visible, alt text on screenshots, `prefers-reduced-motion`.

Old-design pieces that go: Fredoka/Caveat fonts, sage dithered hero, polaroids, taped cards, stickers, plates/browser-window frames, grain overlay, `.reveal` fades. Their image files (`hero-*`, `selah-polaroid`, `thumbs/`, etc.) stay in `assets/img/` unreferenced; nothing is deleted.

---

## 3. Section map: heyiam.dk to Blaise's page

| heyiam.dk | Blaise's page |
|---|---|
| Fixed nav `work apps hello` + fill line | `work  apps  about  hello` + the theme toggle as a quiet text control (`dark`/`light`) at the end. Same fill line + spy behaviour. (An `about` slot is added because he has about content heyiam.dk has no place for.) |
| `DK` mark, appears after intro leaves | `BS` mark (his initials), same fade/blur in. |
| h1 "I'm *Name*." with name linking to social | h1 "I'm Blaise Sebagabo." with the name linking to GitHub `blaiseAI`. |
| 2-line lede with spinning asterisk | Lede in his own words from the current hero: "software, quietly. five shipped things, not a startup, just things that were needed." + a second line "in QA now: Family Hub." (linked; status taken from his current page). The spinning mark is a small four-point star (the doodle already in his old hero) in place of the asterisk; same rotate + scroll coupling. |
| Reel of 14 videos/images at mixed ratios | Reel of his **13 real product screenshots** at mixed ratios/scales/offsets (native 16:10 for most; a few cropped via `object-position` to 4:3 / 1:1 / wide where the crop reads well; Selah's wide hero crop `selah-hero.jpg` replaces `selah-1`). Grouped by product in his existing order so the caption numbering reads as a tour: `01 Family Hub, the notebook that never gets lost`, etc. Each frame links to that product's live URL. Count shows `01/13`. |
| Last item: `old work ↗` outline button | `github ↗` outline button (`github.com/blaiseAI`), as the end-of-roll item. |
| `strip / grid` switch | Same, same View Transition. |
| `apps` list (2 apps) | `apps` list of **all five products** (this is where his product copy lives): icon, name link, outline platform badges (`Web`, `iOS`, `Android`, `macOS`), his description shortened to 1-2 sentences, soft pills (`In QA`, `25.7K+ downloads`, `Ages 5-7`, `Mac App Store`, `54 countries`, stack). Family Hub gets a drawn monogram tile in the icon slot. The Selah row also gets an outline button `try the notch ↗` that opens the dim-the-lights notch demo. |
| (no equivalent) | **`about` section**, in the same pattern as `apps`: `about` (ink) + a subtle line, then his bio paragraphs as subtle text (max-width ~560px), facts as soft pills (`solo`, `Alberta, Canada`, `5 products`), stack as small soft pills. No cards, no decoration. |
| `hello`: one question + two links | `hello`: "Building something small that needs to exist?" + links `seblaise@duck.com`, `github` then the **contact form**, restyled to this system: three hairline-underlined fields, an outline `send ↗` button, the status line as subtle text; sent-state is two plain lines + `send another`. Same endpoint, same fields. |
| Colophon: pinging dot + "available for small projects", legal right | Pinging dot + "open to small projects" (see decisions), right: "© 2026 Blaise Sebagabo. Screens are captured from the live products." with the five product links. |
| System font, 13.5px | Same stack, same size. Fredoka/Caveat and the Google Fonts request go away (faster page). |
| Dark via `prefers-color-scheme` only | Dark values as heyiam.dk's, applied by `data-theme` so his saved toggle still works; default follows system. |
| Autoplay videos | Not applicable (no screen recordings). See decisions. |
| 404 page | Not needed on GitHub Pages single page; skipped. |

### Decisions made on Blaise's behalf (flagged in the final report too)

1. **Strip uses still screenshots, no video.** heyiam.dk's work is looping screen recordings. Blaise has none, and I will not invent any. The frames get the same "develop" blur-in and hover lean, and the images stay stills.
2. **`about` is a fourth nav section.** heyiam.dk has three. Blaise's about text/stack has to live somewhere, so it follows the `apps` section pattern.
3. **The Selah notch demo is kept**, as a button inside the Selah app row (and the overlay restyled to match). It is his best interactive piece and has no heyiam.dk counterpart.
4. **Contact keeps the form** (heyiam.dk is mailto-only), restyled as plain underlined fields.
5. **Footer status wording** "open to small projects" is my paraphrase of his "Building something small that needs to exist?" invitation: please confirm he wants that line (it replaces heyiam.dk's "available for small projects"). Dot is blue/ping to match; set to grey (`busy`) by changing one attribute.
6. **Lede wording**: reuses his current copy; "in QA now: Family Hub" is taken from the status on his existing page.
7. **Theme toggle stays**, rendered as a text control.
8. **`<base href="/portfolio/">` dropped**; assets use relative paths (works at `/portfolio/` on Pages and at `/` locally).
9. Product icon for Family Hub = drawn `FH` tile (it never had an icon file).

---

## 4. Animations: reproduce or not

All of M1-M19 and M21 are reproduced. **M20 (autoplay video)** is not: no videos exist. Everything else is built with no library, same as the source.

Libraries: **none**. APIs used: CSS keyframes/transitions, `requestAnimationFrame`, `IntersectionObserver`, Pointer Events, View Transitions API (feature-detected), `backdrop-filter` + `mask`, `position: sticky`, `container queries` (as heyiam.dk does for frame sizing; with a plain-calc fallback if needed).

---

## 5. File structure

- `index.html`: semantic markup only; a 6-line inline script sets `data-theme` before paint.
- `assets/css/site.css`: tokens, base, pieces, sections, desktop roll, grid view, phone, motion, selah overlay, contact form.
- `assets/js/site.js`: roll (measure/frame/paint), drag + fling, keys, strip/grid, nav spy + glide, mark, theme toggle.
- `assets/js/selah.js`: the notch pause demo (ported from the current inline script, restyled hooks).
- `assets/js/contact.js`: Web3Forms submit + sent state (ported unchanged in behaviour).

---

## 6. Build steps (one commit each)

- [x] **1. Plan** (this file). Commit `docs/heyiam-redesign-plan.md`.
- [x] **2. Tokens + base + type.** New `assets/css/site.css` with the token set, light/dark by `data-theme`, 13.5px system type, links, selection, focus, skip link. `index.html` reduced to the new shell (chrome, stage, apps, about, hello, colophon) with content in place and *no animation yet*. Old inline CSS/JS removed; contact + notch scripts moved to `assets/js/` untouched in logic. Check: page reads as the heyiam.dk text layout at 1440 and 390; form still works.
- [x] **3. Reel + load sequence (M1, M2, M3).** The strip as a native scroller with mixed ratios, captions, hover lean (M17), develop/rise keyframes. Check the first-paint frames against the sampled values.
- [x] **4. Pinned roll (M4, M5, M10, M11, M12).** Sticky stage, track height, lerped transform, counter, hint, spinning star. Check: wheel, trackpad, scrollbar drag, resize.
- [x] **5. Drag, fling, arrows, focus (M6, M7, M8).**
- [x] **6. Edge blurs (M9).**
- [x] **7. Nav: spy, fill line, glide, mark (M13, M14, M15).** Include theme text control.
- [x] **8. Strip / grid with View Transitions (M16)** + grid layout + phone grid.
- [x] **9. Apps + about + hello + colophon** pieces and hovers (M18, M19), contact form restyle, Selah notch button and overlay restyle.
- [x] **10. Phone pass** at 320 / 375 / 390 / 414 / 768: native snap reel, nav, apps, form, overlay.
- [x] **11. Final pass:** side-by-side screenshots vs heyiam.dk, reduced-motion (M21), scroll performance trace, form submit test (fetch intercepted, `access_key` unchanged), no horizontal overflow, console clean, no references to removed fonts.

## Global constraints

- No push, no merge to `main`. Commits on `heyiam-redesign` only.
- Static site, no build step, no library, GitHub Pages compatible.
- `access_key` in the form is not modified. Contact email stays `seblaise@duck.com`.
- No invented products, clients, testimonials, numbers. Existing screenshots only.
- Nothing from heyiam.dk is copied: text, images, logo, font files, source.

## Review Focus

Inputs most likely to bite, and the step whose check covers each:

1. **Window resized or zoomed while the roll is pinned** (track height must recompute; frame widths use container sizing): step 4 resizes at 1440 to 800 to 1920 and checks the strip end lands exactly on the last frame.
2. **Short/landscape screens (height < 560) or touch laptops**: pin must switch off, native scroller must take over without a dead zone: step 10.
3. **Keyboard users**: Tab through frames (focused frame must scroll into view without breaking the pin), arrows must not fire in the form fields, notch dialog focus trap: steps 5 and 9.
4. **Reduced motion**: no spin, no glide, no blur-in, roll immediate, notch timers shortened: step 11.
5. **Form**: submit failure shows the fallback email; success state and "send another"; honeypot untouched: step 11 (intercepted fetch).

## Final-pass results (step 11)

Run in a real browser against `python3 -m http.server`:

- **Resize while pinned** (1440, 800, 1920): track height equals strip travel + viewport height; last frame and the github button end inside the viewport; counter reads 13/13.
- **Short viewport** (1280x500): pin off, native scroller, no horizontal overflow; pin returns at height 900.
- **Keyboard**: arrow keys inside the form fields do not step the roll.
- **Reduced motion**: frames visible at once, star and dot animations off, roll follows scroll with no lerp, no spin.
- **Form** (fetch intercepted, nothing sent): failure shows the fallback email line and keeps the typed text; success shows the sent state, "send another" resets; honeypot blocks the request; payload carries the unchanged `access_key`.
- **Scroll performance** (1440x900, 475 frames of programmatic scrolling top to bottom and back): avg 16.7ms, p99 18.5ms, max 19ms, no frame over 20ms, no long tasks.
- **Console**: no page errors. No references to the removed fonts or the old page's classes.
- **Screenshots** of this page (light): `docs/screens/`. heyiam.dk captures used for comparison are not committed.

Not reproduced: M20 (autoplaying video inside frames). Blaise has no screen recordings, so frames are stills with the same develop and hover motion.
