# portfolio-voxel: context for Claude Code

Carried over on 2026-11-10 from the claude.ai Chat project "portfolio", chat "Voxel portfolio direction".
How the site works, what to edit where and how to test is in README.md; this file only holds what lives in that chat.

## Where it stands

Home (2026-12-01): intro + the project carousel on the left, "my journey" on the right. The three demos are NOT on home any more: they live
only on `demos/{dog-lab,sfm,golf}.html`, with cards on `demos.html` (the tab row, the split between projects and demos and `js/split.js` are gone).
Smoke tests open the demo pages (open_page's `tab` picks `demos/<tab>.html`). All the suites pass:

```
node tests/brain.test.js
node tests/sfm.test.js
node tests/golf.test.js
node tests/projects.test.js
```

Gradient golf: 5 holes, total par 38 (bowl 5 / fake hole 6 / ravine 8 / plateau 10 / windy 9). Score = steps (hops),
not swings. Ball stopping in the fake hole restarts from the tee and keeps the step count. 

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

- Home lists the first 6 of the 8 projects in `js/projects.js` (`HOME_PROJECTS` in `js/site.js`: it sets the carousel's tabs, since 8 don't fit one row at 1280x800; the link list is sr-only and its rows are tabindex -1), with "all 8 →" by the heading; each row opens `projects/<slug>.html`. NeRF + SfM are folded into raster (same project).
- `node tools/build.js` writes `projects/<slug>.html`, `projects/index.html` and `sitemap.xml` from `js/projects.js`;
  `node tools/build.js --check` fails if they are stale. Generated files are committed. `demos.html` and `demos/*.html` are hand-written.
- The build also stamps every page's own css/js links with `?v=<hash of the file>` (hand-written pages too), so after editing any css/js
  run `node tools/build.js` or `--check` fails. GitHub Pages caches for 10 min; the stamps make a plain reload pick up a deploy.
- Add a project: add an entry to `js/projects.js` (slug, title, year, role, myPart, oneLiner, tags, overview, figures, optional
  `with`, `pdf` + `pdfLabel`, `link` ({ href, label }) + `qr` (an svg of that link); its place in the list is its place on the site), put figures in `assets/projects/<slug>/`, give it a voxel shape in `SHAPES` (js/emblem.js), run `node tools/build.js` (it also deletes pages of removed projects), run the tests.
- Add a demo: its own `demos/<name>.html` page (the section lives there, not on `index.html`) and a card on `demos.html` (see README, "Adding a demo").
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

- Rebuilt in plain JS/CSS (no React): sliding ink on home/projects/demos (from the key you left); every key (home/projects/demos) dips when
  pressed; the role line under the name decodes in once per visit (green while scrambling, 1.8s; 0.7s was too fast for Manish).
  A dot-matrix footer clock was tried and dropped (he didn't like it); instead the clock's digits are slot-machine reels
  (like beui.dev's number ticker, which he picked), hours and minutes only (seconds dropped), rolling in on load and when the minute
  turns: the ONLY rolling numbers on the site (his ask); the time is also in an sr-only span. All off under prefers-reduced-motion. Kept out on purpose: glowing/rainbow buttons,
  starfield/blob/matrix-rain backgrounds, intro loaders, cursor followers.

## Voxel emblems and motion between pages (2026-11-30, after bricelab.dev which Manish loves)

- Home layout NOW (2026-11-30, after a tester found the index confusing): a carousel. One big emblem with ‹ › beside it, its title,
  one-liner, tags and "view project →" under it, a row of named tabs (`short` in js/projects.js), clicked never hovered; it plays every
  6s until the visitor touches anything on the page (a demo too: a morph of ~7k cubes every 6s slowed the demos beside it). Over the shape it grows (scale 1.08) and a "view project →" pill shows (.stage-box.is-hot,
  set by emblem.js's hit test). With a mouse: click the shape to open it, hold and drag left/right (>60px) for the next/previous
  project (the scene follows the drag, emblem.drag(); the morph starts from where it was let go; short drags spring back); a
  trackpad two-finger sideways swipe (wheel deltaX) also switches (he found click-drag alone did nothing for him). The link list is kept for screen readers only. Phones: the same, with dots instead of tabs.
- Home layout before that (his pick of four): an index. The emblem fills the whole projects area; the list is a numbered index top-left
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
  project in colour (his ask: "use internet references"): raster = (2026-12-01, his ask: not a drone) a small camera on a tripod
  photographing the Statue of Liberty, a real ArUco 4x4 id-0 marker on the pedestal's front wall (he asked for it ON the statue, not the
  ground); the statue is ~16k solid voxels (LIB_ST 0.06; "voxels only, not point cloud": a sparse cloud and dotted camera rays were dropped),
  proportions from the real one, square to the voxel grid in a three-quarter view (at 45 degrees its walls became staircases), baked once into its own image (libBake), and
  LIFE.raster reveals it left to right with a scan edge at half size, then scales it up to true size and the marker glows (scale recovered);
  the voxels are built a few layers a frame (libVoxels) so the page never stalls; RES = 5 cubes per unit (he asked for more detail each time the emblem grew; up to ~7.6k cubes, 60fps even mid-morph); each
  shape is sized to fill its stage on its own (fitU), not to the tallest shape; arrows are 52px keys with pixel chevrons; debris = bottle and can on sand in YOLO-palette detection frames (#FF3838, #FF701F) with label tabs; ohlone-ar = tule-reed house
  (black doorway, pole tips; a plain dome read as a mountain), campfire, patterned basket, AR plane grid, map pin on top (a Quest headset
  was tried and dropped); jacaranda = purple umbrella canopy, forking dark trunk, petals. Hovering a row rains the
  cubes into the next shape: a MORPH (2026-11-30; the pour-and-rain was dropped as not looking good): every cube flies from its old
  spot to its new one on an arc, sweeping the way you moved (next: builds from the right); the first shape on load rains in; no rain otherwise (the constant trickle and the pour at the water were removed at his ask); the cursor interaction is OFF for now (`STIR = false` in js/emblem.js; he didn't like it). When on: the cursor drags the cubes it passes along its path (by cursor velocity), lit, then they flow home; keep stirring and their pull home weakens (`stir`), so circling sweeps the shape into a ring that rebuilds once
  the cursor stops (checked against bricelab frame by frame; a push-aside hole was rejected);
  the shape leans a little toward the cursor. Still drawing under prefers-reduced-motion; the loop stops when off screen or hidden. It
  starts as focused (like the demos): checking document.hasFocus() at load froze it on first visits until a reload.
- Page changes use cross-document View Transitions (`@view-transition`, css): a short crossfade, and the emblem flies from home into
  the project page header (same `view-transition-name: emblem`). Back on home it opens on the project you came from (referrer).
- Project pages (js/reveal.js): blocks fade in as they scroll into view (no slide: moving content felt like the page shifting); numbers stay plain (they used to roll on reels; he didn't want every number animating).

## Emblem life (2026-11-30)

- LIFE in js/emblem.js: a small always-on animation per project, drawn over the settled shape in the same lean, stateless (a function
  of time): jacaranda petals falling (small: big ones looked wrong); Ohlone campfire flicker and sparks, and the AR map pin floating up
  and down (mapPin(); hut smoke removed at his ask; 'space' cubes keep its room in the shape's bounds); RASTER's statue reconstructed then scaled up, camera flashes; a YOLO scan line down the bottle's box (the trash now has thin 3D boxes fitted round it, wire(), not flat frames); terminal cursor and antenna light; data samples dropping on the SFT stack; AI-Town "…" typing and
  chimney smoke; price forecasting's bars growing one by one, then the forecast line with an arrowhead (the bars and line are no longer
  in the static shape). Off under reduced motion. The home label has a fixed height so the arrows and tabs never move between projects.

## Demos usability (2026-11-30, after a tester)

- Every demo control is a key-like button (the selected one filled); the " · " text-link look read as plain text.
- sfm: clicking the scene adds a camera on the ring at that side (inverse iso to the ground, atan2 round TARGET). (A glowing "+ camera"
  with a hint was tried; visitors now see only "film it", so the glow and hint were removed, 2026-12-01.)

- golf (it felt passive): pull back from the ball and let go to swing (the pull's length sets the learning rate; the gradient picks the
  direction, which is the lesson); click the course to move the ball (that hole's score starts over); a dotted preview (paper colour) shows the
  next 12 hops for the current settings. The second intro line says so. root.dataset.ball = the ball's canvas position, for tests.

## Dog lab as a story, in Manish's room (2026-12-01, after testers: "way too many buttons for someone here to see me")

- One button walks a visitor through six chapters (STORY in js/dog.js: meet the dog (waits) → guessing (little practice, so it
  visibly falls) → practice (fast-forward ×4) → what he learned (the brain outlined) → your turn (lay a plank across the dancers) →
  a loophole (treats, reward hacking)), then free play brings the six pieces out; seen once = free play next time (localStorage
  `dog-story`). The story writes the context line ("2/6 guessing · …"); the old timed teaching lines are gone.
- 2026-12-01, later: a party in his studio (his asks: "a real room", his Pinterest loft, "make it a party", "people scattered", "the DJ
  playing", "not one big line"). Kenney Furniture Kit sprites (recoloured) stand on tiles as walls (FURN: bed, bookcase, plant,
  speaker that thumps, floor lamp, sofa); guests (Kenney Mini Characters, frames rendered with three.js from the models) dance in
  small groups on lit squares scattered round the room (CROWD: the −1 cells; the brain's river is replaced in dog.js); a DJ in
  headphones plays at his decks; the homework sits on his desk (with chair, lamp, laptop) at the goal; abstract paintings and the SCU
  pennant on the concrete walls (no plants along the wall tops: he didn't like them). The dog walks at a steady trot (eased only
  when he sets off or stops), no hop-and-stop. The laundry pile below was the step before (the room is a party now: no socks, no laundry; the dancers are the −1 squares).
- "Relate it to me": the dog ate my homework. The goal is Manish's homework (drawn sheets, chewed corner, "hw"), the gaps are a laundry
  pile he gets lost in, the room is Manish's loft after his inspo picture (concrete, black steel window, hanging plants and vines,
  warm pendant lamps, a rug, his SCU pennant, a lit shelf), his DJ set is a wall on the rug (DJ, plants round it, records spin, notes
  drift up); walls the visitor places are big potted plants. Everything is small voxels ("more voxels, more detail"); the static
  room is baked once per map change (bakeGround). The brain's world/tests still say "bone": only the look and copy changed.
- Nice to watch (his ask): paw prints of the last 3 attempts (green if they reached the homework), shredded homework at the goal, dust
  on zoomies, and an attempts strip (a square per attempt: green / red / grey). The per-tile policy arrows (and `brain.policyMap()`)
  were taken out again at his ask; the green plan line and the tile tints stay. The room is a party now, so the laundry and the flying
  socks are gone too.
- sfm shows only "film it" (his ask); golf keeps sgd / momentum / adam (its lines say "try momentum"), swing and reset; the sliders and
  hole chips are hidden (pulling back on the ball sets the learning rate). Hidden controls still work; smoke tests that drive them set
  `data-all-controls` on <html> (open_page(all_controls=True)), which only tests do.
- The demos.html card picture (assets/demos/dog-lab.jpg) was retaken from the party room.
- A camera "join the party" page (guests' faces dancing in the room) was built and removed again: people won't share their faces with
  a portfolio site. Not coming back; nothing of it is left in the code.

## Home journey timeline (2026-12-01)

- The right column is "my journey" (`.journey` in index.html, js/journey.js): a thin line with dots, a voxel landmark at each stop drawn from his photos (Mission Santa Clara, the Dimaag-AI glass office with its M, ITC Infotech's terracotta-and-grey building, IISc's Main Building, VIT's main pillar), and a small walking figure. Pointing at a stop (hover or focus) walks him there and turns the carousel to that stop's project (`data-show`; the ITC stop has none, its projects aren't among the carousel's six). Logo badges beside three stops are in `assets/journey/` (hci-lab, dimaag, airl: third-party marks, used only to say where he was; see LICENSES.md). Phones hide the whole journey. Still drawn under prefers-reduced-motion, but the walker jumps instead of walking.
- No demos on home: the "my dog … learning to eat my homework →" line links `demos/dog-lab.html`. The old split (a draggable divider between projects and demos) and the demo tab row were deleted in the same pass (js/split.js, the tab code in js/site.js).
- Demos start on `showcase:show` and re-size on `showcase:fit`, both sent by js/site.js on the demo's own page; there is no `showcase:hide` any more (a hidden page or off-screen demo pauses itself).

## Journey logos (2026-12-01)
- Logo badges beside the titles were hard to read and crowded (his words: "all logos are hard to read"), so they went. Instead, clicking a
  building on the journey (js/journey.js `LOGOS`, `morph()`) flies its voxels into a voxel version of that place's logo; click again for
  the next (SCU shield → HCI Lab, IISc emblem → AIRL), then back to the building (his idea). Logos are sampled from assets/journey/*.png
  onto a voxel grid; each stop's look is cached in its own small canvas; only a morph in flight animates. A "click a building" hint sits
  by the heading.

## Still open

- Hole 5: a lucky momentum setting can sink it in 3 (par 9). Left as is: under par is fine.

## SCU HCI Lab projects (2026-11-29)

- `ohlone-ar` and `jacaranda` (after debris). Ohlone: Manish was one of the team on the tour stops (testing, some UI elements), now on the
  Meta Quest version; links the App Store app with a QR code. Jacaranda: Manish joined for the user study for the next paper; NOT an
  author of the UIST 2026 poster, so the page doesn't mention it. App and prototype pictures are from scuhci.com (used with his OK); the
  team photo (Pow Wow stop launch, with Prof. Kai Lukoff) is his own, metadata stripped.
- Demo pages: before site.js decides whether a page fits one screen, it sends the demo 'showcase:fit' so the demo sizes itself for one
  screen first (else a demo sized for scrolling kept the page scrolling); each demo sets data-used-width and the text column sits beside it.

## Phone pass (2026-12-01)
- No cross-document crossfade under 600px (it ghosted two pages at different scroll spots on phones).
- Phones: no footer on home (his ask: "even credits remove it"); other pages hide the place and clock. A sun / moon key (.theme-key,
  made by js/theme.js) ends the nav row; resume is the one filled pill, github / linkedin / email are plain links.
- Phone emblem: bigger (--fit .96, --water .93); the scene follows the finger while swiping; a tap dips it (.is-press) then opens the project.
- RASTER's statue animation starts from the first photo once its shape lands (lifeT0; g.hold() while the statue builds), ~3.5s for the story.
- Home scrolls (snaps) down to "all projects" (2026-12-01, his ask): every project as a voxel tile on one screen, 4 x 2 on desktop,
  2 x 4 on phones (#all-cards, built by js/site.js; "all 8 →" scrolls there). The projects page has the same voxels: cards with the scene
  beside the text on desktop, a 2-column tile grid on phones (no swiping: he tried a full-screen card stack and side-swiping cards and said no).
