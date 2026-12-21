# Handoff: where the work stopped

Rewritten 2026-12-21, at the end of the long session on feature 11 (line clears) and the piece entry. Earlier version: 2026-12-17.
It holds what the other docs don't, plus a map to them. It is a snapshot: **if it disagrees with [CLAUDE.md](../CLAUDE.md) or the design docs, they win.**

## 1. In one minute

- **It plays:** pieces fall, move, turn, soft drop, hard drop (Space), land and pile up. Full lines clear and the pieces over them fall. The picture is plain-looking but heavily animated (squash, hop, pop of the squares, entry of the next piece).
- **Not built:** landing grace, random piece order (feature 9 and 10), speed levels, start/pause/game over screens, sound, real Time and Best. Lines is real.
- **`main` is at `bcc2c0b`. Everything later is only on `prototype-1`** (about 124 commits, head `04944af`). **There is no yes to merge it** (#27 is closed, but features 5 to 11 have not been approved for `main`). #31 and #33 stay open until the designer says the clear looks right.
- **Work in progress: nothing uncommitted.** The working tree was clean at the end of the session.
- No remote, nothing pushed, nothing published (#18).

**Start the next session like this**
1. Read this file, [ISSUES.md](../ISSUES.md) (#31, #33, #34) and [PLAN.md](design/PLAN.md) (feature 11 notes).
2. Run `git status`, `git log --oneline -5` and `npm run check` (2,242 tests, about 10 s). Start the preview with the `minis` config (port 5173). The normal game is `http://localhost:5173/`. The line-clear test boards are on `http://localhost:5173/?test` (R = next setup, T = restart this one, Q = slow motion).
3. Tell the designer in a few lines where things are, then wait. The designer's last open question: **start the motion refactor branch (#34)?** They said "that's fine" to closing the golden-test gaps and have not yet said to start the branch.

## 2. How the designer wants to work (learned the hard way)

The rules are in CLAUDE.md. These are the moments behind them.

- **Build the smallest thing.** A full Debug panel was stopped as "overenginriing". A feature's "With it" lines in PLAN.md are not a shopping list.
- **Quick turns:** "I don't want to wait 5 minutes every time for each new small feature". Slow checks are for check-ins.
- **They judge by playing**, often in the preview while work goes on, so write related files together or they see a broken page. The pane is often about 800 px wide.
- **For feel, give a starting value on a slider.** They pick the number (landing time 280 was theirs). When unsure between looks, they like trying versions.
- **Motion must be round and smooth:** "too clicky", "spiky", "pops" and lots of quick squashes were each sent back.
- **Read for the intent, then confirm:** "squash when it touches" meant that the pile below reacts. "Different chat" was read as "different chunks". They dictate, and sometimes switch to Italian.
- **Ask once, as a visual card:** the picture and "build it?" together. An unanswered card stays open.
- **The ELI5's format took four tries.** Use the one in CLAUDE.md exactly.
- **"Like Breakout Orbit" means look it up** in that game's code and copy the values.
- **Each merge gets its own yes.** "That's fine" was once wrongly taken as one.
- **When a request is vague, say how you read it before building.** "Make the animation way faster" was read as the piece's entry and reverted: they meant that pieces still falling after a clear should hard-drop too. They explain it if asked.
- **Give the reason in plain words and a picture; they said "explain with visuals and cards"** for the refactor.
- They use they/them here: their pronouns haven't been stated.

## 3. Where everything is written

| What | Where |
|---|---|
| How to work, code rules, which skill for which work | [CLAUDE.md](../CLAUDE.md) |
| Gameplay rules, starting values, the brief, open questions | [GAME_DESIGN.md](design/GAME_DESIGN.md) |
| The 26 features, what is done, what was built early | [PLAN.md](design/PLAN.md) |
| The same as animated cards (PLAN.md wins) | [plan-cards](art/plan-cards/index.html) |
| Stack, tests, the prototype's look, UI motion | [TECH.md](design/TECH.md) |
| The real game's look (not the prototype's) | [VISUAL_STYLE.md](design/VISUAL_STYLE.md) |
| History and decisions by date | [ISSUES.md](../ISSUES.md), #4 |
| Where the skills were copied from | [SOURCES.md](../.claude/skills/SOURCES.md) |

## 4. The code today

| File | What it does |
|---|---|
| `src/core/` | `pieces.ts` (the seven shapes, plus test-only `I3`, `Tdown`, `Ivert`), `game.ts` (`stepGame`; rules `lineWait`, `afterClear`, `spawnAbove`), `clear.ts` (full lines, cut bodies, fall), `turning.ts`. |
| `src/config/` | One file per topic; every tunable value (about 90 for motion). |
| `src/input/keys.ts` | Arrows, Z, Space, Q (slow motion), R and T (test boards only). |
| `src/app/main.ts` | Wires it all. `testRows` (the test boards) is true only on the dev server with `?test`. |
| `src/app/test-board.ts` | The test setups (`SETUPS`), `?test` only. Delete when the designer is done with them. |
| `src/app/start-again.ts`, `fixed-step.ts` | Restart after a loss; the fixed-step clock and `StartUp` (waits 0.1 s, caps the first frames). |
| `src/render/motion/line-clear.ts` | The whole line-clear picture (about 950 lines): wobble, pop, hop, fall. `Settling` (`settling.ts`) lets pieces still falling finish at hard-drop speed when the next piece locks. |
| `src/render/motion/injection.ts` | The next piece's intro and entry (rise, go down, fly in; waits for the landed piece to inflate after a clear). |
| `src/render/motion/slam.ts`, `piece-motion.ts`, `fall-pose.ts`, `squish.ts`, `swing.ts`, `run-stretch.ts` | Hard drop, the moving piece, landing, turns, run stretch. |
| `src/render/minimal/` | Board, pile, piece, readouts, fade masks (`BoardWindow`). |
| `tests/unit/motion-golden.test.ts` + `motion-scenes.ts` | **The safety net for the refactor**: 28 scenes played through the motion code, every drawn number pinned in `__snapshots__`. |

Both links (`/` and `/prototype`) still load the same `main.ts`.

## 5. What the designer has approved, and what is just built

- Approved and merged earlier: features 1 to 4 and 7.
- Built and liked while playing, **not approved for `main`**: features 5, 6, 8 (hard drop), 11 (lines clear), the injection, the whole line-clear look, the piece entry rework below.
- Decisions of this session (details in PLAN.md, feature 11):
  - A new piece enters with only its bottom row on the board and comes in as it falls (`spawnAbove`; modern games do it too).
  - The first piece plays a whole intro after a 0.1 s wait; the restart after a loss goes through the same path.
  - After a clear, the next piece starts to come in as the landed piece inflates, and falls later by `afterClear`.
  - The soft fade at the top of the board is always on (they know it blurs a piece near the top; "we will take care of this later").
  - A longer fall after a clear takes longer (square root of the rows). The designer said it "fits more".
  - A piece that comes in already on its line squashes only after it is all in.
  - Pieces still falling when the next piece hard-drops finish the fall at hard-drop speed. If the drop comes **earlier** (during the pop or the vanish), the pile still jumps to its end state: known, not done.

## 6. Lines in the docs that are ahead of the code

- **CLAUDE.md:** "shows up in the debug panel by itself", and "about 10 s" for the browser tests (#30). Ask before rewording.
- **TECH.md, "Tuning", "Tests", "Code layout", "Two games, always playable":** much of it is the destination, not built.
- **ISSUES.md #31 and #33 notes** do not list everything above; PLAN.md feature 11 has the details.

## 7. Known problems and loose ends

- **#23 to #26, #29:** as before (see ISSUES.md).
- The pile jumps to its end state if the next piece hard-drops before the previous clear starts to fall (section 5).
- A piece near the top of the board is a little faded, always (designer's choice for now).
- The dev test boards: the full-board setups do not refill by themselves (they came back under the entering piece); press T.
- The refactor idea (#34) was reviewed by an independent reviewer; its corrections are in the plan.

## 8. Possible next steps

- **#34, share the motion code:** read [REFACTOR_MOTION.md](design/REFACTOR_MOTION.md) (the plan, reviewed and corrected). Five steps (curves, squash, fall, gives after a spike, timeline), each one commit on a **new branch `refactor-motion`** cut from `prototype-1`, each must leave the 28 golden scenes unchanged. Open decisions for the designer: keep the hard drop's and the clear's falls as two parameter sets (recommended) or make them one; all five steps or stop after three. A card version of the plan was shown in chat.
- Or: update the PLAN.md and ISSUES.md notes, run the check-in (`npm run test:browser`, screenshots, fps), and ask the designer about the merge into `main`.
- Then features 9 (landing grace), 10 (piece order), 12 (the picture catches up), 13 (replays).

Load the skill for the work first (CLAUDE.md, "Skills").

## 9. Recipes that were proven

**Lint that keeps `core` pure (postponed from feature 3).** In `biome.json`, in the override for `src/core/**`:

```json
"noRestrictedImports": { "level": "error", "options": { "patterns": [
  { "group": ["*", "!.", "!..", "**/render/**", "**/app/**"], "message": "core imports only config" }
] } },
"noRestrictedGlobals": { "level": "error", "options": { "deniedGlobals": {
  "window": "no browser in core", "document": "no browser in core",
  "performance": "no clock in core", "Date": "no clock in core", "Math": "use core/math"
} } }
```

- Both rules are under `style`. Tested: packages, `Math.random`, `Date`, `window` and `performance` are refused, and `../config` and `./other` imports pass.
- Add `audio`, `input` and `debug` to the group, as in today's override.
- It **also refuses `Math.floor`**, because it denies all of `Math`: it needs a small `core/math` exception, or another way to ban only `random`.
- `biome lint --stdin-file-path` hides these errors. Test on real files.

**The one-file tester build (feature 25).** Proven in Chrome and Edge from `file://`, localStorage included:

```js
await build({ configFile: false, mode: "playtest", base: "./",
  build: { outDir, emptyOutDir: true, assetsInlineLimit: 1e8, modulePreload: false, cssCodeSplit: false,
    rolldownOptions: { input: "prototype/index.html", output: { codeSplitting: false } } } });
```

Then remove the built page's script and stylesheet tags, put the CSS in a `<style>` before `</head>` and the JS in a `<script type="module">` before `</body>`. Escape `</script` inside the JS, and use function replacements so `$` in the code survives.

**Hold the game's time in a browser test:** `holdGameTime` and `playGameTime` in `tests/browser/game-time.ts`.

**A really scaled screen:** emulated `deviceScaleFactor` isn't one. Launch Chrome with `--force-device-scale-factor=N --high-dpi-support=1`, use `viewport: null`, and take pixel checks with CDP `Page.captureScreenshot`.

**An audit with random keys, without drawing:** the recipe is in #23.

## 10. Traps on this PC and stack

- **Git Bash:** start commands with `cd /c/Users/.../tetris`, because a `cd` sticks. A very long command is refused, so write long scripts in parts.
- **Scripted edits:** some files have CRLF and Biome re-wraps lines. Check that every replacement matched exactly once, and write only if all did. A replacement that matched the wrong line once put #4's history out of order.
- **Vite can cache a half-written CSS file as empty.** Compare with `curl` and `touch` the file.
- **PixiJS `BlurFilter`** needs `padding` at 4x its strength, and can't be constructed in Node (the tests mock it).
- **Generated textures are empty after a graphics reset** (#20): rebuild on `webglcontextrestored`, or keep the pixels in memory (`fade-mask.ts`).
- **A PixiJS `Container` already has `label`:** don't use that field name.
- **Measuring an animated element:** `offsetWidth` ignores transforms, `getBoundingClientRect` doesn't. Wait for `document.getAnimations()` to finish.
- **The release test is a text match** on how `main.ts` imports `../debug/tab`.
- **To check a release build for the panel, search for `debug-panel` and `debug-tab`,** not for slider names: those are config labels and always ship.
- **The preview pane can report about 31 fps falsely.** Show it and measure again, or use Playwright.
- **`Breakout Orbit.html`** on the designer's Desktop is the look reference. Read only, never edit it (SHA-256 starts `cd16a1ac9a0abbde`).
- **Only stop processes you started, by id.** An interrupted test run leaves Vitest and headless Chrome running.

## 11. Checked, and never checked

- 2026-12-21: `npm run check` passes (2,242 tests). Many features were looked at in the preview (the pane's clock can be frozen: check with a real tab if timing matters).
- **Not since the early merges:** `npm run test:browser`, the screenshot sweep (light and dark, small and 1080p), draw calls and fps, Edge by eye. All are due at the check-in before any merge.
- **Never:** a weak laptop, Firefox and Safari, a screen reader, long-session memory, sound, play by anyone but the designer.

## 12. Waiting on the designer, and loose ends

- The refactor branch (#34): go or not.
- The merge of `prototype-1` into `main` (needs a full check-in first; no yes yet).
- #28 the hard-drop question is answered by play (it is built), #30 two CLAUDE.md lines.
- #5 rename the folder to `minis`, #6 the domain, #18 publishing ("decide later, publish nothing meanwhile").
- Design questions: GAME_DESIGN.md, "Open questions".
- The branch `prototype-1-look` is old and merged. It stays.
