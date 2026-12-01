# portfolio-voxel: context for Claude Code

Carried over on 2026-11-10 from the claude.ai Chat project "portfolio", chat "Voxel portfolio direction".
How the site works, what to edit where and how to test is in README.md; this file only holds what lives in that chat.

## Where it stands

Three showcase tabs on the right, in this order (2026-11-29): sfm in a box (shown first; snack machine default, temple, cat),
dog lab (RL dog + lucky cat) and gradient golf (`#golf`). The tabs are one row of joined keys under "three concepts … pick one:"
so visitors see there are three; the selected key's ink is one `.key-ink` that slides between them (same on home/projects/demos) (2026-11-30). Smoke tests open home on `#dog-lab` (open_page's `tab`), since most checks are the dog's. All three test suites pass:

```
node tests/brain.test.js
node tests/sfm.test.js
node tests/golf.test.js
```

Gradient golf: 5 holes, total par 38 (bowl 5 / fake hole 6 / ravine 8 / plateau 10 / windy 9). Score = steps (hops),
not swings. Ball stopping in the fake hole restarts from the tee and keeps the step count. Tab labels were made a bit
smaller on all three tabs so three tabs + "expand" fit at narrow widths.

Golf props (`assets/models/golf-props.js`): Kenney minigolf windmill (default green/terracotta colours, not the purple
variant), NZFawkes golf cart (CC BY, credited in footer + LICENSES.md), Kytric tree-3, tree-5, stone-3.
Deliberately skipped: brown bushes, Kenney flag (custom drooping flag instead), castle.
VoxelVillagePack (in ../portfolio-voxel-design) has no licence file: keep it out until its source is known.

Source assets live in ../portfolio-voxel-design; screenshots in ../portfolio-voxel-shots.

## Done in Claude Code (2026-11-10)

- Hop timing: `GolfCore.pace()` — hop time ∝ √length (clamped 40–450ms), whole swing ≤ 3s; arc height ∝ length, so the
  fall looks like constant gravity. Tested in tests/golf.test.js.
- Golf speech bubble removed (dog lab keeps its bubble). Context line resets to the hole's line when a swing starts.
- Columns in front of the ball and taller than it are redrawn over it. −gradient arrow is ink on a paper halo.
- After the cup: "swing again" (fresh try from the tee, hole score cleared) + a separate "next hole →" (#golf-next);
  "reset hole" hides then, since two buttons just fit the 212px side column.
- Smoke test runs with `uv run --with playwright python tests/smoke.py` (uses installed Chrome; no Chromium download).

- Resume at assets/Manishwaran-Murugan-Resume.pdf (header link on every page). Papers live in assets/papers/ and show on each project page (projects/<slug>.html): raster-poster.pdf (IISc RASTER
  poster, as-is) and uav-debris-paper.pdf (VIT UAV debris paper — a copy with all four authors' emails redacted; the
  original is in ~/Documents/Resume/Context/IISC; not found on IEEE Xplore as of 2026-11-10, so this is its first public copy).

## Project pages (2026-11-10)

- Home lists the first 6 of the 8 projects in `js/projects.js` (`HOME_PROJECTS` in `js/site.js`: 8 rows don't fit one screen at 1280x800), with "all 8 →" by the heading; each row opens `projects/<slug>.html`. NeRF + SfM are folded into raster (same project).
- `node tools/build.js` writes `projects/<slug>.html`, `projects/index.html` and `sitemap.xml` from `js/projects.js`;
  `node tools/build.js --check` fails if they are stale. Generated files are committed. `demos.html` and `demos/*.html` are hand-written.
- The build also stamps every page's own css/js links with `?v=<hash of the file>` (hand-written pages too), so after editing any css/js
  run `node tools/build.js` or `--check` fails. GitHub Pages caches for 10 min; the stamps make a plain reload pick up a deploy.
- Add a project: add an entry to `js/projects.js` (slug, title, year, role, myPart, oneLiner, tags, overview, figures, optional
  `with`, `pdf` + `pdfLabel`, `link` ({ href, label }) + `qr` (an svg of that link); its place in the list is its place on the site), put figures in `assets/projects/<slug>/`, give it a voxel shape in `SHAPES` (js/emblem.js), run `node tools/build.js` (it also deletes pages of removed projects), run the tests.
- Add a showcase: its section on `index.html`, its own `demos/<name>.html` page, and a card on `demos.html` (see README, "Adding a showcase").
- Tests: `node tests/{brain,sfm,golf,projects}.test.js` and `uv run --with playwright python tests/smoke.py`. The smoke run also checks
  phone home in WebKit (Safari's engine) as iPhone 14 / SE / SE 3 / 15 Pro Max (needs `uv run --with playwright python -m playwright install webkit`;
  skipped with a note otherwise). The iOS Simulator needs Xcode's first-launch setup done (not done as of 2026-11-30).

## Demos chooser (2026-11-24)

- `demos.html` is a chooser: three cards (gradient golf, dog lab, sfm in a box), each one link to `demos/<name>.html`; no demo scripts on it.
  Card pictures are screenshots of the running demos in `assets/demos/*.jpg` (also each page's og:image).
- Each demo page: back link, title, the demo (section copied from `index.html`, `data-fill`: grows to fill its column, one screen at
  1280×800 / 1440×900) and "the idea / what you see / try this / why I built it". The dog lab's line names Dr. Tianxin Zhou (one place, `demos/dog-lab.html`).
- The three pages are in the sitemap via `DEMOS` in `tools/build.js`.

## Small motion borrowed from easyui.site (2026-11-30)

- Rebuilt in plain JS/CSS (no React): sliding ink on the demo tabs and on home/projects/demos (from the key you left); every key (home/projects/demos, expand, the tabs) dips when
  pressed; the role line under the name decodes in once per visit (green while scrambling, 1.8s; 0.7s was too fast for Manish).
  A dot-matrix footer clock was tried and dropped (he didn't like it); instead the clock's digits are slot-machine reels
  (like beui.dev's number ticker, which he picked), hours and minutes only (seconds dropped), rolling in on load and when the minute
  turns: the ONLY rolling numbers on the site (his ask); the time is also in an sr-only span. All off under prefers-reduced-motion. Kept out on purpose: glowing/rainbow buttons,
  starfield/blob/matrix-rain backgrounds, intro loaders, cursor followers.

## Voxel emblems and motion between pages (2026-11-30, after bricelab.dev which Manish loves)

- Home layout (his pick of four): an index. The emblem fills the whole projects area; the list is a numbered index top-left
  (lowercase mono, the selected one underlined, in the site's own voice, not bricelab's uppercase/brackets, which he said didn't match);
  the label (serif title, one-liner, tags, "view project →") sits top-right with a thin leader line. Recruiter-friendly browsing (his ask): rows show the
  serif title with "year · two tags" under it, a green bar on the selected one; "← prev · n of 6 · next →" under the label (fixed
  height so the buttons never move); ↑/↓ in the index. A row is selected only by a real mouse move (pointermove with movement), never by
  rows sliding under a still mouse while the page scrolls. Only the shape itself is a link (Emblem hit test), not the empty stage round it.
  Narrow desktop column (expanded demo): the plain list. Phone (<600px): home is ONE screen, no scrolling (his ask): picture/name/role/
  availability, keys, one row of links (the email shows as "email"), only the first intro line (the header already says the rest), then the projects; no demos
  (the "demos" key still opens their pages); the emblem takes the height left (≥120px) on top, its label and prev / next, no list (his ask); swipe the emblem left/right to
  change project (site.js). Project pages on phones have no emblem (his ask); desktop keeps it in the header.
- Phones, every page (recruiter-friendly pass): one header like home's (brand() in tools/build.js adds the picture, role and
  availability to sub pages, shown only on phones; the build rewrites the copies in demos/*.html): availability in green, resume
  as a filled button, github · linkedin · "email". Home: title and one-liner above the emblem, a dot per project under it,
  "swipe ← →" and "view project →". Project pages: "← all projects · n of N", then results and my part before the pictures.

- Home preview: the project's voxel emblem over a strip of water (js/emblem.js) instead of a figure crop. Each emblem pictures the real
  project in colour (his ask: "use internet references"): raster = drone + camera ray + a real ArUco 4x4 id-0 marker + sparse point-cloud
  rock; RES = 4 cubes per unit (he asked for more detail each time the emblem grew; 60fps even while switching, ~4k cubes); debris = bottle and can on sand in YOLO-palette detection frames (#FF3838, #FF701F) with label tabs; ohlone-ar = tule-reed house
  (black doorway, pole tips; a plain dome read as a mountain), campfire, patterned basket, AR plane grid, map pin on top (a Quest headset
  was tried and dropped); jacaranda = purple umbrella canopy, forking dark trunk, petals. Hovering a row rains the
  cubes into the next shape (the old shape pours down into the water first, as on bricelab, never just vanishes); no rain otherwise (the constant trickle and the pour at the water were removed at his ask); the cursor interaction is OFF for now (`STIR = false` in js/emblem.js; he didn't like it). When on: the cursor drags the cubes it passes along its path (by cursor velocity), lit, then they flow home; keep stirring and their pull home weakens (`stir`), so circling sweeps the shape into a ring that rebuilds once
  the cursor stops (checked against bricelab frame by frame; a push-aside hole was rejected);
  the shape leans a little toward the cursor. Still drawing under prefers-reduced-motion; the loop stops when off screen or hidden. It
  starts as focused (like the demos): checking document.hasFocus() at load froze it on first visits until a reload.
- Page changes use cross-document View Transitions (`@view-transition`, css): a short crossfade, and the emblem flies from home into
  the project page header (same `view-transition-name: emblem`). Back on home it opens on the project you came from (referrer).
- Project pages (js/reveal.js): blocks fade in as they scroll into view (no slide: moving content felt like the page shifting); numbers stay plain (they used to roll on reels; he didn't want every number animating).

## Still open

- Hole 5: a lucky momentum setting can sink it in 3 (par 9). Left as is: under par is fine.

## SCU HCI Lab projects (2026-11-29)

- `ohlone-ar` and `jacaranda` (after debris). Ohlone: Manish was one of the team on the tour stops (testing, some UI elements), now on the
  Meta Quest version; links the App Store app with a QR code. Jacaranda: Manish joined for the user study for the next paper; NOT an
  author of the UIST 2026 poster, so the page doesn't mention it. App and prototype pictures are from scuhci.com (used with his OK); the
  team photo (Pow Wow stop launch, with Prof. Kai Lukoff) is his own, metadata stripped.
- Demo pages: before site.js decides whether a page fits one screen, it sends the demo 'showcase:fit' so the demo sizes itself for one
  screen first (else a demo sized for scrolling kept the page scrolling); each demo sets data-used-width and the text column sits beside it.
