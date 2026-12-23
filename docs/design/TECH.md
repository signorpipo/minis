# Minis — technical plan

How the game is built. Gameplay rules are in [GAME_DESIGN.md](GAME_DESIGN.md), the look in [VISUAL_STYLE.md](VISUAL_STYLE.md).
Decided with the designer in question sessions (December 2026). The stack was set up on 2026-12-16. Folders, commands and libraries below are added when first needed, so some don't exist yet.
**December 2026:** the game moved from real-time 3D (three.js) to **2D with PixiJS**, for a layered-paper and sticker look. The old 3D plan is kept at the end as history.

## Platform
- **Browser first**, PC (keyboard and mouse).
- **Steam maybe later**, through a desktop wrapper (Electron or Tauri, to choose then). Until then, use nothing that would block a wrapper (no reliance on a web server, no browser-only services).
- **A normal build doesn't open by double-click** (Chrome blocks module scripts from `file://`). The tester build is **one HTML file** with scripts, styles and fonts inside, built in playtest mode; a trial of it opened and saved in Chrome and Edge (2026-12-16).
- The source code is public on GitHub (designer, 2026-12-23). Builds stay on the dev PC for now, apart from sharing with playtesters: **the game is not released** until the designer decides (issue #18). Where to host it is decided then.

## Stack
| Part | Choice |
|---|---|
| Language | TypeScript 7, strict |
| Build and dev server | Vite 8 |
| Package manager | npm |
| Format and lint | Biome (one tool, standard settings) |
| Tests | Vitest, and Playwright for the tests that need a browser (development only; it drives the installed Chrome and Edge) |
| Drawing | **PixiJS** (8.23 when decided, MIT), a 2D engine on WebGPU or WebGL. Version pinned. Chosen by the designer (a big library, so this pick is the approval). |
| Fonts | Web fonts bundled with the game (open font licence). Prototype: **Nunito**. Real game: **Modak** (title, big moments, machine labels) and **Outfit** (longer text). Load them before drawing any text. |
| Animation (squish, wobble, tweens, slaps, peels) | Our own springs and tweens. GSAP only later, for cutscenes, if needed. |
| Effect particles (paper scraps, sparkles) | Our own simple particles |
| Audio | Our own small Web Audio wrapper |
| Debug panel | Our own, in the style of Breakout Orbit's, built automatically from `config` (replaces lil-gui, which was planned). With an fps and draw-call counter. Development and playtest builds |

Libraries: small ones may be added freely (say so); ask before a big one. Start on the latest versions. `docs/art/lookdev/` and `docs/art/lookdev-bright/` stay on their old versions as frozen history.

**Why PixiJS:** the camera never moves and the look is layered paper and stickers, so 2D is enough and much easier to make look good. PixiJS draws thousands of sprites on WebGPU or WebGL, has vector `Graphics`, text, masks, filters (blur for soft shadows) and render-to-texture, which is what the paper and sticker look needs. **PixiJS v8 changed a lot from v7** (async `app.init()`, the new `Graphics` API, renamed classes): check every API against the pinned version's docs before using it.

## Two games, always playable (decided 2026-12-16)
The prototype and the real game live together. Building the real game never replaces or breaks the prototype.
- **One engine, two rule sets.** The prototype runs ahead with **trial rules**. A rule moves to the real game's **approved rules** when it proves fun. Both sets live in `config`, and both are tested.
- **Two addresses:** `/` is the real game, `/prototype` is the prototype.
- **Who plays which rules:**

  | Build | `/prototype` (minimal look) | `/` (sticker look) |
  |---|---|---|
  | Development and playtests | trial | approved |
  | Release | approved | approved |

- **Players never get trial rules**, so they have one best score, whichever look they play. Trial runs never write to it: they keep their own record (best lines in prototype 1).
- **A key flips the look** while developing, in the middle of a run. The board and the rules stay as they were (only the debug panel can change a rule value during a run). So a view never holds game state, and anything with no sticker art yet is drawn in the minimal style.
- **Both links are playable from the first build.** Until the sticker look exists, `/` is the game with approved rules drawn in the minimal look. At the start both rule sets hold the same falling-block core; they differ from the first trial rule (prototype 2).
- **Both ship to players,** once the game is published (not decided yet, #18). The prototype is not a dev-only tool, so it has to keep working in release builds.

## Code layout
One package at the project root.

```
index.html            the real game (/)
prototype/index.html  the prototype (/prototype)
tests/
  index.html  the list of test pages (/tests, dev only)
  unit/       single rules and motion
  runs/       scenario runs, whole games, saved replays
  bot/        the bot's game batches
  browser/    tests in a real browser (not part of npm test)
src/
  core/     the rules: board, pieces, merging, eggs, Minis, intakes, score. Imports nothing from the other folders, no PixiJS, no browser APIs.
  config/   everything tunable, one short file per topic
    board     size, hidden rows, spawn
    speed     fall, levels, soft and hard drop, landing grace and its limit
    controls  hold-to-repeat, turn slide, restart guard
    pieces    order: weights, fade, what "soon" means
    motion    glide, stretch, squash, wobble, catch-up, durations
    effects   particles, rings, peel
    sound     volumes, pitches, lengths
    look      colours, gaps, corners, seams, cell lines
    ui        readouts and the Debug tab
    rules     the approved values, and the trial changes on top
  render/   PixiJS scene; reads core state, never changes it
    minimal/  the prototype's minimal look
    motion/   plain functions of time, testable without drawing, in four folders: curves/ (ease, squish), fall/ (fall, glide, slam), piece/ (the held piece, injection, turns), clear/ (line clears)
    paper/    the layered-paper world: room, tank frame, pedestal, intakes, injector
    stickers/ pieces, eggs, labels, stamps: shapes, borders, shine, sticker actions
    minis/    the Minis: shapes, poses, signs, tags
  audio/    Web Audio wrapper and the generated sounds
  input/    keys and mouse → commands for core
  app/      the game loop and wiring (main.ts), the board's picture (game-scene.ts), the motion objects (motion-set.ts), the Debug rows (debug-rows.ts), the test boards (test-mode.ts), saving, screens
  debug/    tuning panel, stats, replay tools, test pages, the test bot (development and playtest builds)
assets/     fonts; textures only if an artist provides them
```

**Not enforced yet (set aside until needed, see plan feature 3):** lint doesn't stop `Math.random`, the clock, browser APIs or other packages inside `core`, and has no limits for `input` and `audio`.

**Import rules** (enforced by lint): `core` imports only `config`. `render`, `audio` and `input` may import `core` and `config`, never each other. `app` wires everything. `debug` may import everything, nothing in a release build imports it.

## Game loop and determinism
- **Fixed step: 60 ticks per second.** `core` advances one tick at a time; rendering runs at the screen's rate and interpolates between ticks.
- **After a stall** (a frozen or hidden tab) at most 0.25 s is made up at once (in `config`), so a piece never jumps down the board.
- In `core`, **time is counted in ticks, with whole numbers**. No seconds as decimals, no system clock, no `Math.random`.
- **One seeded random generator** inside `core`. Same seed + same inputs = same game, every time.
- Inputs reach `core` as commands stamped with a tick number. A run can be saved as seed + rule set (its values) + command list and replayed exactly.
- **Rates that don't fit whole ticks** (soft drop is 2.4 ticks a row at level 0) carry their remainder in a whole-number accumulator. Never round them into a wrong speed. Durations round to the nearest tick.
- `config` states values in readable units (seconds, cells, percent) and is the one place that turns them into ticks and whole numbers, at load or when the panel changes one. `core` only ever sees the whole numbers.
- Board: **10 columns × 14 rows** to start (GAME_DESIGN.md). At 1080p a cell is about 51 px.

## Rules now, picture after (decided 2026-12-16)
- **`core` resolves a placement inside the tick of the lock:** clears, splits, falls and chains, until stable. The next piece appears on that final board. There is no "resolving" state and no waiting.
- `core` returns the steps it took as an ordered **list of events** (locked, cleared, split, fell, with cells and chain depth). `render` and `audio` play that list back.
- **The picture may lag, but never decides anything.** When the next piece locks, or the run pauses or ends, any playback left hurries to its end. The picture always ends exactly on the core's board.
- The length of the playback is motion, not a rule: changing it can't change a game or break a replay.

## Tuning
**Everything is easy to fine-tune (decided 2026-12-16):** speeds, drops, chances, and visual values like the squash, in both games.
- **The panel starts small (decided 2026-12-16):** it opened with one value and has ten sliders since 2026-12-17, each wired by hand (#29) and none saved. The rest of this section is where it is heading: add each part only when we need it, not ahead.
- **Each value is described once** in `config`: value, unit, range, step and a plain-language label. The debug panel and the test pages build their sliders, switches and colour pickers from that, so a new value needs no panel code.
- **Trial rules are only the differences** from the approved values, so promoting a rule means moving one line. Motion, effects, sound and look are not rules: each look has its own values, whichever rules are running.
- **Changes apply live.** The few that can't (board size, seed) say "restarts the run".
- **The debug panel stays for good,** in the prototype and the real game, in development and playtest builds (players don't get it). Same design as Breakout Orbit's: a side tab, a panel a little see-through, folding sections. Not frosted: the blur froze the first opening for 0.1 s (2026-12-18).
- **In the panel:** changed values are marked; reset one, a section or everything; tuned values survive a reload; **Copy changes** gives a short text of only what changed, to paste to Claude, who saves it into `config`.
- **Tuning never breaks replays:** a rule change during a run is recorded as a command with its tick. Such a run doesn't write the best score. Visual and sound changes never touch `core`.
- **Tests:** every value sits inside its range and appears in the panel, the bot also plays at both ends of every rule slider, and tests of a mechanic state the values they rely on, so fine-tuning a default doesn't break them.

## 2D drawing playbook
How the look in [VISUAL_STYLE.md](VISUAL_STYLE.md) is drawn. The still tests in `docs/art/comic-test-4/` (SVG) are the visual reference; the game redraws the same shapes in PixiJS.

**Everything is drawn in code** (vector shapes), so it stays editable and sharp at any screen size. An artist may later replace the room, logo or key stickers with painted textures.

**Paper layers (the world)**
- Each paper layer is a shape plus a **soft, short shadow**: the same shape, dark, offset a little down-right, blurred.
- **Give a blur room to fade:** PixiJS 8.23's `BlurFilter` pads by only 2x its strength, which leaves a hard edge. Set `filter.padding` to 4x the strength after creating it, and make the texture's frame that much bigger.
- **Textures generated at run time come back empty after a graphics reset** (WebGL context loss). Rebuild them on the canvas's `webglcontextrestored` event: `app` redraws the board there, and every later cache (bodies, glyphs) must do the same.
- **Draw static layers once into a texture** (render to texture, or cache the container as a texture) and reuse it every frame. Never blur every frame: blur is expensive.
- The weather changes only **tint** the cached layers and fade a cool overlay; it doesn't redraw them.

**Stickers (pieces, eggs, labels)**
- **A body's outline is traced from its cells** (the method in the tests: trace the outline loops, inset them, round the corners). Draw: soft shadow, a border in a pale tint of the colour (8 px), the colour inside, faint seams between cells, one short shine at the top-left.
- **Build a body's sticker texture once when the body changes** (landing, merge, pop) and reuse it. Stretch and squish are transforms of that texture.
- **Sticker actions** are short animations of these textures: slap (drop in, overshoot, settle), peel (a strip rolls back and away), tear (the sticker splits into paper scraps), stamp (thud, slight rotation).

**Minis**
- Built from a few vector parts (body, outline, shading, border, eyes, tuft, feet, blush, tag, signs) so poses can **squash, stretch, lean and blink** without redrawing. Shared parts are cached textures.

**Soft edges**
- A whole thing fades by its container's `alpha`. A soft edge is a sprite mask with a small gradient in its red channel, its pixels kept in memory (`fade-mask.ts`): use it only while something moves, as the injection does coming in.

**Text**
- **Each text starts on a whole screen pixel, and is written at its size, never scaled:** otherwise its texture is smeared and looks blurry (`tests/browser/sharp-text.test.ts`).
- Modak lettering: each letter is its own text sprite, rotated and offset, with an outline and offset shadow; curved labels place letters along an arc. Outfit for longer text.

**Texture overlays**
- One **print-grain** texture over the whole frame, generated once (noise), multiplied lightly. Halftone, if kept, is a tiled dot texture on chosen areas.

**Performance**
- Target **60 fps at 1080p** on a weak laptop, pixel ratio capped at 2.
- Few draw calls: cached textures for static layers and bodies, shared textures for repeated things (fasteners, bulbs, egg stickers), object pools instead of creating and destroying during play.
- Measure at each check-in where rendering changed.

## Audio
- **Every sound is generated in code** with Web Audio (noise, oscillators, filters, envelopes): sticker slaps and peels, paper rustle, squelchy pops, the slurp, rain, the fan, the iris clank, Mini squeaks.
- A small wrapper with volume buses (music, effects, ambience) and a calm-mode softening, following the sound notes in [VISUAL_STYLE.md](VISUAL_STYLE.md).

## Saving
- Browser storage (`localStorage`), one object with a **version number**, so older saves are upgraded instead of breaking.
- Holds: best score (best lines until there is a score), settings (calm mode, volumes, mute), first-launch flag.

## Input
- Keyboard and mouse now, through named actions (move, turn right, turn left, soft drop, hard drop, pause, restart, pop), so rebinding and a gamepad can be added later without touching `core`.

## Tests
**Tests are written as we go, for mostly everything (decided 2026-12-16):** the game as a whole, each mechanic, and how things move. A feature and its test land in the same commit.
- **They run on their own, from one command** (decided 2026-12-16): no browser, no dev server, nobody watching. A command ends with pass or fail (and a matching exit code), so the designer, Claude or a script can run it.

  | Command | Runs | When |
  |---|---|---|
  | `npm test` | everything below, with a short bot batch; aim for under 30 s | every change |
  | `npm run test:unit` | single rules and motion | while working on one feature |
  | `npm run test:runs` | scenario runs, whole games and saved replays | when rules change |
  | `npm run test:bot` | the bot's thousands of games | before each check-in |
  | `npm run test:watch` | reruns the affected tests on each save | while coding |
  | `npm run check` | typecheck, lint and `npm test` | before each commit |
  | `npm run test:browser` | the built game in real Chrome and Edge (graphics reset, falling and real keys, plus the panel, sharp text and lines in Chrome only; 36 s on 2026-12-17) | at a check-in, if drawing, textures or startup changed |
  | `npm run test:look` | screenshot tests of the approved look; also needs a browser | once the look is approved |

- **Scenario runs (broad, logic only):** play part of a game or a whole one through normal commands, using only `core` and `config`, and check what a player would expect, with the expected result written by hand from GAME_DESIGN.md. They test rules working together, for example: fill a row, it clears, the cut bodies fall, that completes a second row, all in the tick of the lock, and the next piece appears on that final board. Boards are written as small text pictures, so the designer can read them.
- **Rules that must always hold** are checked on every tick of every scenario, replay and bot game (no overlaps, nothing outside the board and its hidden rows, nothing floating, no full row left, the same seed gives the same game). Since resolving takes one tick, the board is settled at the end of every tick.
- **A failing test says how to replay it:** what was expected, what happened (as text boards), the tick, the seed and the rule set. Expected results are never updated just to make a test pass.
- **Whole-game tests:** complete seeded runs, from the first piece to game over, in both rule sets.
- **Catch-up tests:** playing back a placement's events always ends on exactly the core's board, also when hurried.
- **Motion tests** for how pieces fall, land and squish: the timing, the size of the squish, the column staying clear and no piece ever covering another, and every effect ending exactly at rest. So motion is written as plain functions of time, which can be tested without drawing.
- **Test pages**, next to the automatic checks: one small page per thing (fall, landing, squish, line clear, rotation, piece order, each sound, and each mechanic as it arrives) to watch, replay, slow down and tune with sliders. They are listed on one page at `/tests`, use the game's own code, never a copy, and are left out of release builds.
- **A bot plays the whole game:** thousands of seeded games through normal commands, looking for crashes, stuck boards and broken rules (for example overlapping cells, floating bodies, a full line left behind). A failing game is reported as seed + rule set + commands and becomes a saved replay test once fixed.
- **Unit tests** for every rule in `core` (merging, egg filling, pop rule, resolve order, Mini movement, scoring).
- **Replay tests:** a recorded seed + rule set + command list must reach exactly the same end state. They catch any change that breaks determinism.
- **Browser screenshot tests** start once the designer approves the prototype's look in play. The sticker look gets its own once approved.

## Debug tools (development and playtest builds)
- Tuning panel for everything in `config` (see Tuning).
- fps and draw-call counter.
- Seed and replay controls (restart with a seed, save and load a replay).
- Step one tick, slow motion.

## First step: prototype 1
"Does the falling-block core feel good?" (the build plan in [GAME_DESIGN.md](GAME_DESIGN.md)). **The features, their order and their progress are in [PLAN.md](PLAN.md).**
- Built **inside the real project**: set up the stack above and write `core` with tests for pieces, movement, rotation, line clears and falling bodies.
- **In this order, stopping after each for the designer to play:** (1) the core working, (2) motion and squish, (3) generated sounds. Each step brings its tests and test pages. All three belong to prototype 1. No music yet.
- **No merging, no eggs and no Minis yet.** The core is made to work and feel juicy first; the other mechanics are added on top, one prototype at a time.
- **Prototype look (decided 2026-12-16):** a **very simple, minimal look**, taken from the designer's old game Breakout Orbit. It is for playtesting; the real visuals come afterwards. Still mockup: [prototype-look](../art/prototype-look/index.html) ([artifact](https://claude.ai/artifact/2PBqUNbwgcqeonDZeAA1X1)).
  - **Colours:** warm beige page (`#e6e2d4`), lighter board (`#eeebdf`), dark olive ink (`#3b392f`), grey-olive labels (`#636050`, darker than Breakout Orbit's so they can be read; dark version `#a5a18e`), every piece and body in **one olive shade** (`#847e6b`, dark version `#bcb69f`), told apart by the gaps between them. Dark version follows the system (`#2a2924`, `#33322b`, `#ece8d8`, `#a5a18e`).
  - **Type:** Nunito 700 and 800, uppercase and letter-spaced, bundled with the game. **18 px at 1080p** for readouts and the Debug tab. **The Debug panel is half that, 9 px** (designer, 2026-12-17: smaller is fine there even against the UI rules, since it's only for debugging).
  - **Readable (decided 2026-12-16, #19):** text at least 4.5:1 against its background and pieces at least 3:1, in both themes. A test guards this and the 18 px (the Debug panel is exempt from the size, not from the contrast).
  - **Shapes:** a board card with 32 px corners and one soft shadow, flat rounded bodies, pill buttons. No stickers, borders, shine or textures. A body is one fused shape: the gap between two bodies is 12.5% of a cell (about 6 px at 1080p), outer corners 27%, inner corners 14%, and short faint seams show its cells so they can be counted (all in `config`).
  - **Cell lines (added 2026-12-16, at the designer's request):** faint dotted lines between the cells, like the dotted orbit in Breakout Orbit. Only in the prototype's look: the real tank has no grid.
  - **Screens:** a thin row of readouts above the board (lines, next piece, time), with the best lines centred below it; start, pause and game over as a veil over the board with one title and one button.
  - **Debug panel:** a vertical tab on the left that opens a frosted panel (later with folding sections, one open at a time, when there are enough values). As in Breakout Orbit: the board darkened by a 22% olive tint, an 8 px blur, roomy padding, and its menu style (uppercase names with the number on the right, a thin slider with a round knob under both). **One gap everywhere:** board to tab, tab to panel, and the board's inside edge to the panel when there is no room beside it (8 px at 1080p). It is 80% solid, where Breakout Orbit's is far more see-through, because our stronger pieces would hide the text (1.8:1 in dark).
  - **UI motion (decided 2026-12-16), for every button, panel and page:** Breakout Orbit's. A button grows to 105% under the mouse and squishes when pressed (106×90%, then 98×103%, 0.3 s). A panel or page grows out of the button that opens it (from 10%, 0.32 s, a tiny overshoot) and shrinks back faster (0.22 s). None of it with reduced motion. New UI uses `src/app/ui-motion`, not its own animation; the values are in `src/config/motion`.
  - **Feedback:** small and short (squash, a jiggle in what was hit, fading cells, a few particles, a thin ring), reduced when the system asks for less motion. **No screen shake.**
  - **Later:** the egg mark waits for prototype 2. (The mockup predates the last-chance rule, and its auto-pop question is answered: nothing is left.)
- Drawing stays on **PixiJS**.
- Try board sizes 10×14 (default), 10×12 and 10×16.
- For the prototype only, including the version players get, the "diegetic UI" rule is set aside: it applies to the real game's visuals.
- The rules engine and the prototype view are both kept (see "Two games, always playable"). The sticker look is built after, as a second view.

## History: the 3D plan (superseded December 2026)
- The game was planned in **three.js** (0.187, `WebGPURenderer`, TSL node materials, `RenderPipeline` post-processing), with Blender-scripted models, baked lighting and an ink-and-dither or soft-toy look.
- `docs/art/lookdev/` (three.js 0.170, WebGL, dusk look) and `docs/art/lookdev-bright/` (three.js 0.187, WebGPU, soft toy look, milestone 1: 120 fps and 115 draw calls at 1080p) are the two 3D tests. Both are frozen history.
- Lessons kept: check every API against the pinned version (in three.js 0.187, `PostProcessing` was renamed `RenderPipeline`; `renderer.init()` must run before `PMREMGenerator.fromScene()`); AgX tone mapping greyed the pastels (Neutral was better); real-time light alone looked hard and basic next to offline-rendered concept art.
