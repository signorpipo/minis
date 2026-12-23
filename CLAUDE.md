# Minis: A Tetromino Experiment

A fast, stressful, endless falling-block game for PC. Landed pieces merge when their cell counts match, slowly fill with eggs, and hatch into Minis. The player pops bodies at the right moment and builds stairs so the Minis can reach an open intake, where the lab collects them as specimens (they don't escape). Points come only from collected Minis.
The look: a glass culture tank in a **bright, pastel lab built as a layered-paper shadow-box** (stacked paper cutouts with soft shadows, like framed paper art). Pieces are **glossy vinyl stickers** with **puffy amber egg stickers**; the **Minis are white paper-sticker cutouts**; labels and big moments use the bubbly **Modak** font as stickers, longer text uses **Outfit**. Big moments are sticker actions (slaps, stamps, peels). The current target is `docs/art/comic-test-4/`.

**Name:** the full title is **Minis: A Tetromino Experiment** (title screen, store page). Everywhere a short name or ID is needed (project, package, code, folders, file names), use **Minis** / `minis`. Never use "Tetris" or a "-tris" name as a name, or in anything players will see (title, store page, menus, code identifiers): it is a trademark. Internal design notes may compare the game to it. "Tetromino" is a free maths word. The reasoning is in [GAME_DESIGN.md](docs/design/GAME_DESIGN.md#name).

Phase: building **prototype 1, the falling-block core** (issue #4: no merging, eggs or Minis; those start with #17), **one feature at a time from [PLAN.md](docs/design/PLAN.md)**. Build only the feature the designer asked for, then stop for them to try it. What is done is ticked in PLAN.md, so check there instead of assuming: many rules below describe things that are planned and not built yet. The source code is meant to be public on GitHub; releasing the game to players is still undecided (#18).
Target: the browser first (Steam maybe later), PC. TypeScript, **PixiJS** (2D, WebGPU or WebGL), Vite. (three.js was the plan until December 2026; it remains only in the look tests.)

## Sources of truth

- [docs/design/GAME_DESIGN.md](docs/design/GAME_DESIGN.md): the gameplay rules, open questions and the build plan. Read it before any gameplay work.
- [docs/design/VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md): the visual direction, the rules every screen must follow, the Mini design, and the evidence. **Read it before any visual work** (rendering, materials, colors, effects, menus, Minis).
- [docs/design/PLAN.md](docs/design/PLAN.md): prototype 1 feature by feature, in build order, with what is done. Read it before building, and keep its ticks current.
- [docs/design/TECH.md](docs/design/TECH.md): the stack, code layout, game loop, rendering playbook, tuning, audio, saving and tests. Read it before setting up or changing code structure.
- [ISSUES.md](ISSUES.md): the project's issue list (bugs, tasks, chores). No online tracker is used. See "Issues" below.
- If code and these docs disagree, the docs win. When we decide something new in chat, update the matching doc in the same step (no extra confirmation needed). **Except** when the designer says not to save or to wait, or during a grilling: then hold the changes, say what is held, and write it all up when they say so.

## Design rules that are never broken

- **Diegetic UI only.** No interface drawn over the game. Every readout (score, gauges, next piece, menus, settings) is a physical object in the lab.
- **Reserved colours:** white for Minis only, amber for eggs, cyan for open intakes, red-orange for danger ([VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) rule 4).
- These two rules are for the real game's visuals. The prototype, which stays playable next to the real game and also ships to players, uses a very simple minimal look (warm beige, rounded shapes, no stickers) and may show readouts plainly (see [TECH.md](docs/design/TECH.md), "First step").

## Project layout

- `src/`, `package.json`, `index.html` at the root: the real game; `prototype/index.html`: the prototype's link. Run with `npm run dev` (port 5173, `/` and `/prototype`; preview config `minis`). `tests/`: the automatic tests (`npm test`; `npm run check` for everything). Folders inside `src/` and `assets/` are described in TECH.md and created when first needed.
- `docs/art/lookdev-bright/`: the failed real-time 3D render of the bright look (three.js 0.187, WebGPU, TSL). History only. Run with `npm --prefix docs/art/lookdev-bright run dev` (port 5175).
- `docs/art/lookdev/`: the old 3D look test (TypeScript + Vite + three.js 0.170, WebGL, dusk look). History only (the game is 2D now). Run with `npm --prefix docs/art/lookdev run dev`.
- `docs/design/`: the living design docs.
- `docs/presentations/`: the PDFs and slideshow made to discuss the game, with the scripts that build them. They predate the name, the collecting story and the current paper-sticker look: history, not sources of truth.
- `docs/art/`: concept art (`concept/`: the designer's PNG images set the world, layout and colours; `v1`-`v7` and `gen*.py` are the old dusk frames), the shader pickers (`shader-picker/`), the board size comparer (`board-size/`), the 10×14 mockup of the bright look (`mockup/`), the comic look tests (`comic-test/`, `comic-test-2/`, `comic-test-3/` = sticker diorama, `comic-test-4/` = paper shadow-box), the minimal playtest look (`prototype-look/`), the animated plan cards (`plan-cards/`), the long-text font check (`long-text/`) and the first 3D mood test (`mood-test/`).
- `ISSUES.md` at the root: the issue list.
- `docs/art/references/`: **everything that comes from other people** (screenshots, art and pages about other games or works, downloaded material). Put it here and nowhere else. Git ignores it: the repository is public, so it is never committed. The reference game pickers are in `docs/art/references/visual-inspiration/`. A fresh clone does not have this folder.
- The prototype's look comes from the designer's old game, `Breakout Orbit.html` (outside this repo, on their Desktop; never edit it). The values taken from it are in TECH.md, "First step".
- `.claude/skills/`: skills copied from others (see Skills below). Kept on this PC only, not in the repository. Work time is no longer tracked (designer, 2026-12-23: it was not useful), so don't add it back.

## Code rules

- **The prototype and the real game are both always playable.** One engine, two rule sets (trial and approved), two views. A change to one must not break the other: see TECH.md, "Two games, always playable".
- English for code, comments and docs. Use the game's words in names (`Mini`, `Body`, `Egg`, `Intake`).
- Strict TypeScript. Formatting and linting are done by Biome (standard settings, so tabs: run `npm run format`), not by hand.
- **The rules engine is separate from rendering (PixiJS).** Game logic (board, merging, eggs, Minis, intakes, score) lives in `src/core`, plain TypeScript that imports only `src/config`: no PixiJS, no browser APIs. Rendering only reads the game state. Import directions are in TECH.md and enforced by lint (only partly for now, see TECH.md).
- **Fixed step, ticks, whole numbers.** `core` runs at 60 ticks per second and counts time in ticks with whole numbers. No system clock, no `Math.random` in `core`.
- **Everything tunable lives in `src/config`**, one short file per topic: speeds, drops, chances, timers, and also motion (squash, stretch), effects, sound and look. No magic numbers anywhere else, in logic or in drawing. Each value is described once and shows up in the debug panel by itself (TECH.md, "Tuning"). The debug panel stays for good, in the prototype and the real game (development and playtest builds).
- **Rules now, picture after.** A placement resolves completely in the tick of the lock; `render` and `audio` play back its events and never make the game wait (TECH.md, "Rules now, picture after").
- **Randomness is seeded.** The same seed and the same inputs give the same game, so bugs and runs can be replayed (replay tests check this).
- **Check every PixiJS API against the pinned version's docs** before using it; v8 changed a lot from v7 (for example the `Graphics` API and async `app.init()`), so don't rely on memory. Read the release notes before any upgrade. (The same rule applied to three.js in the look tests.)
- Small libraries may be added freely (say so). Ask before adding a big one (physics engine, UI framework, state library).

## Checking work

The designer wants quick turns (2026-12-17: "I don't want to wait 5 minutes every time for each new small feature"):
- **Small feature (the default):** its logic tests, `npm run check` (seconds), and one look in the preview. Then hand it over and say what wasn't checked. No extra browser scripts, size sweeps, fps readings or putting bugs back.
- **Check-in (before a merge into `main`, and at the three play stops):** the slower checks below marked "check-in".

Before saying something is done:
- **Tests are written as we go, for mostly everything:** the whole game, each mechanic, and motion (falling, landing, squish). Every feature lands in the same commit as its test. Besides unit tests, every mechanic gets broad logic-only scenario runs that play a sequence and check it against the rules (TECH.md, "Tests").
- All tests run on their own from npm. Run `npm run check` (typecheck, lint, all tests) before each commit of code, and at a check-in `npm run test:bot` once it exists (PLAN.md feature 4).
- Check-in: run `npm run test:browser` (installed Chrome and Edge, about 10 s) if drawing, textures or startup changed. Anything cached in a texture must survive a graphics reset (#20).
- A test for a bug must be seen failing with the bug put back. Never change an expected result just to make a test pass.
- Check-in, for visual changes: open the preview in the browser and **look at** screenshots: light and dark, a small window and 1080p, both links. Earlier bugs (a cut-off shadow, nearly invisible lines in dark mode, pictures breaking the rules) all passed the tests and showed only in screenshots.
- Headless Chrome on Windows can't make a window narrower than about 500 px: test narrow layouts in the preview pane or with a fixed-width page.
- The browser preview pane **may have no internet** (Google Fonts did load there in December 2026, so check). If pages that load three.js from a CDN (the pickers in `docs/art/`) stay blank there, test them with the `static` config in `.claude/launch.json` and a temporary copy whose import map points to `/docs/art/lookdev/node_modules/three/` (same version, 0.170), then delete the copy.
- Check-in, for rendering changes: check fps and draw calls. Show the preview pane first and measure more than once: a single reading can be far off (31 fps once, where four repeats gave 120).
Say plainly what was checked and what was not.

Before recommending a rule or a number:
- **Try it against edge cases first** with a small throwaway script in the scratchpad: floor, walls, top of the board, fastest level, whole ticks, neighbouring pieces. Rules that sounded right failed this way ("never push a piece upward" broke 26% of turns on the floor).
- **Simulations are signals, not proof.** Say what the bot can't do, and check that a comparison is fair to every option before quoting it.
- **Look up what standard falling-block games do** and explain it, as a reference for feel and controls. Don't copy their name, look or identity (#18).
- **When an earlier claim or recommendation turns out wrong, say so first and plainly,** with the corrected number.

## Git

- Commit after each finished step, with a clear message.
- **Never push unless the designer asks for it explicitly, themself** (2026-12-23). The repository is public, so a push publishes. One request covers that push only, not later ones; approving a commit or a merge is not asking for a push.
- `main` is the base (2026-12-22: `prototype-1` was merged into it, and the prototype is built from `main` on). Small chores (tidying folders, docs) go straight onto `main`. Each feature or refactor step goes on a short branch cut from `main` (now `refactor-draw`, for the optional step 8.3 of #34), and is merged into `main` locally only after the designer approves that piece of work. Approving a plan, or liking something, isn't approving a merge; if unsure, ask.
- Ignored: `node_modules/`, `dist/`, `.env` files, `references/` (any folder with this name), `.claude/skills/`, `.claude/settings.local.json`.

## Issues

[ISSUES.md](ISSUES.md) is the issue tracker. Keep it current without being asked:
- **Read it** at the start of any work session, and check whether the task at hand matches an open issue.
- **Add an issue** for anything found that is to do or fix and isn't done right away: bugs, follow-ups, chores, things waiting on the designer. Use the template in the file, take the "Next number" and raise it by one. Numbers are never reused.
- **Update it** as work moves: status, findings and decisions go in the issue's notes.
- **Close it** by moving it to Done with the date and the commit hash, in the same commit as the work when possible. Mention the issue number in the commit message (for example "Closes #4").
- Design questions stay in the open-question lists of GAME_DESIGN.md and VISUAL_STYLE.md, not here.

## Working together

**Pace**
- Very small steps. Do the piece that was asked, show it, stop. "Wait" means stop at once.
- Fast turns, short replies. Split anything big into smaller blocks (designer, 2026-12-18).
- **Ask once:** put the picture of the smallest version and "build it?" on the same card, without first asking whether to show it.
- Nothing is approved by silence: an unanswered question stays open. Don't build, merge or save a plan on a guess.
- It's meant to be a fun game: when a question is about feel, propose a starting value on a slider and let the designer judge it by playing, instead of debating it further.

**Asking questions**
- **Ask in the chat, as clickable visual cards** (the visualize widget's question form), not with the pop-up question tool.
- One round at a time, **about 4 questions at most**, fewer is better.
- Each question explains itself to someone who doesn't know the jargon: the situation, a picture (ideally one per answer), what normal games do, what our design says today, and the recommendation with its reason.
- Word it so "Yes" means the recommendation, and allow "Still unclear" or a note.
- If a card and a typed message disagree, ask again about that one point only.
- Say clearly at the end whether the designer needs to answer anything, and what happens if they do.

**Explaining**
- **Show, don't list.** For plans and mechanics use pictures, ideally small animations, one idea per card to go through one by one (the designer loved [plan-cards](docs/art/plan-cards/index.html)). A long table or wall of text doesn't land.
- **Explain a change with pictures of the game itself: moving cubes on a small board, and a few plain lines beside them. Not box-and-arrow diagrams** (designer, 2026-12-22: they don't help).
- **After each change to motion, name a test setup** (`?test`, R for the next one; small boards are fine) and draw what to look for (designer, 2026-12-22).
- **After each refactor step (#34), draw what changed** (a before and after picture in the chat) before asking about the next step (designer, 2026-12-22).
- Short, plain sentences and everyday words ("slides aside to turn" before "wall kick").
- **End replies with an ELI5:** one `---` line to set it apart, `**ELI5**`, then 3 or 4 short phrases told like talking, each on its own line with a blank line between, and a few key words in bold: what was asked, what you did, found or fixed, and last what the designer must do. Quick to read. No headings, bullet points, or dividers inside (both were tried and rejected, and so were bare one-liners).
- The designer's messages can contain dictation slips ("Thetis" for Tetris, "ClodeMD" for CLAUDE.md). Read for the intent; when a slip could change a decision, say how you read it.

**Deciding**
- Claude looks up facts itself (files, versions, the web) and tests them; the designer makes the decisions. Recommend one option, don't just list them.
- When Claude fills in a detail nobody asked about, list it as such so the designer can change it.
- For bigger visual choices (styles, variants, layouts), build a live picker page: source in `docs/art/`, published as a private artifact, with ratings and a Copy button whose text the designer pastes back.
- When asked to review a plan or a big piece of work, use an independent reviewer too, and verify each of its findings before passing it on.
- Docs are written in plain, short sentences.

## Skills

The skills are in `.claude/skills/` (local only: a fresh clone does not have them). **Before each piece of work below, load its skill with the Skill tool** (not from memory), read the reference it points to, and say in the report what was checked against it. They are written for many engines: take the rules, not the Godot or Unity code. **Where a skill and our docs disagree, our docs win.**

| Work (PLAN.md feature) | Skill | Take from it | Ignore, because we decided otherwise |
|---|---|---|---|
| Anything on screen: readouts, shapes, panel, screens (1, 2, 15, 16) | `game-ui-ux` | text size and contrast minimums, scaling, focus, readouts driven by events, never colour alone | gamepad, safe areas and phones (PC only); HUD patterns in the real game (diegetic only) |
| Rules: landing, clears, chains, bot, replays (4, 11, 12, 13) | `puzzle` | resolve until stable, the view plays back events, seeded tests over many boards | locking input during a chain (rules now, picture after); undo; match-3 rules |
| Randomness and seeds (3, 10, 13) | `procedural-gen` | our own generator with its first outputs pinned in a test, a separate stream per system, seed sweeps | maps, noise, dungeons |
| Keys (2, 3, 5 to 9, 15) | `input-systems` | named actions, physical key positions, no lost taps, ignore the system's key repeat, clear held keys on pause | press buffering (held keys only); gamepad and touch |
| Any PixiJS drawing: shapes, textures, effects (1 to 4, 12, 17 to 21) | `pixijs-rendering` | v8 API traps, destroying what is removed, textures lost on a graphics reset | game logic in the ticker with delta time (fixed ticks in `core`); `window.app` in the game; `resizeTo` (we lay out ourselves) |
| Playing the built game: each feature with input, each check-in, the tester build (4 to 16, 25) | `web-game-playtest` | real keys in Chrome and Edge, before, input and after, screenshots that get looked at | phones and touch; downloading browsers (use `--channel chrome` or `msedge`); it never replaces the designer playing |
| Motion and juice (17 to 21) | `game-feel` | feedback in small, medium and large tiers, easing, always back to exact rest, reduced motion | screen shake; white flashes (white is for Minis); freezes on a hard drop |
| Sound (22 to 24) | `audio-design` | buses, a squared volume slider, small pitch variation, headroom, a limit on sounds at once | music and ducking |
| The brief and each playtest verdict (26) | `prototype-fast` | one question, keep or kill signals, the written verdict | "throwaway" and "greybox only": this prototype is kept, and juice is part of it |
| Docs after a feature or playtest | `game-docs` | sync numbers with the code, run its checker with `--gdd GAME_DESIGN.md` on `docs/design` | its folder layout, and "don't commit unless asked" |
| When the designer asks to be grilled | `grilling` | walk every open decision, recommend an answer | asking everything in one round (see "Asking questions") |

Later: `game-ai` when Minis start moving (prototype 3).
Not for the game: the website-design skills (`hallmark`, `design-taste-frontend`, `impeccable`, `ui-ux-pro-max`, `web-design-guidelines`). The game's look follows VISUAL_STYLE.md and TECH.md, "First step".
