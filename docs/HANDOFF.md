# Handoff: where the work stopped

Rewritten 2026-12-22, at the end of the long session on the motion refactor (#34, steps 5 to 8.3) and the merge into `main`. Earlier versions: 2026-12-21 and 2026-12-17.
It holds what the other docs don't, plus a map to them. It is a snapshot: **if it disagrees with [CLAUDE.md](../CLAUDE.md) or the design docs, they win.**

## 1. In one minute

- **It plays:** a start screen with Play, pause with P, pieces fall, move, turn, soft drop, hard drop (Space), land and pile up. Full lines clear and the pieces over them fall. The picture is plain-looking but heavily animated (squash, hop, pop of the squares, entry of the next piece).
- **Not built:** landing grace, random piece order (features 9 and 10), speed levels, game over screens, sound, real Time and Best. Lines is real. See PLAN.md.
- **`main` is the base and holds everything** (head `ed0c0f7`, 2026-12-22). The designer said yes to merging `prototype-1` into it (175 commits). CLAUDE.md now says: short branches cut from `main`, merged only after the designer approves that piece. `prototype-1`, `refactor-motion` and `refactor-draw` are finished and inside `main`; kept for the history (designer, 2026-12-23). `step6-parked` was deleted. `prototype-1-look` is old.
- **Work in progress: nothing uncommitted.** One helper outside git: `tmp-shots.mjs` (see section 10) and its baselines on the Desktop.
- The repository is meant to be public (2026-12-23). **Never push unless the designer asks for it themself** (CLAUDE.md, "Git"). The game itself is not released (#18).

**Start the next session like this**
1. Read this file and [ISSUES.md](../ISSUES.md) (#34 waiting for the designer's "it feels the same", #39, #41).
2. Run `git status`, `git log --oneline -5` and `npm run check` (2,360 tests, about 6 s). `npm run test:browser` takes about 50 s (67 tests, installed Chrome). Start the preview with the `minis` config (port 5173): the normal game is `http://localhost:5173/`, the test boards are on `?test` (R = next setup, T = restart this one, Q = slow motion).
3. Tell the designer in a few lines where things are, then wait. Their open questions are in section 12.
4. **When the designer asks "what do we do next?", remind them of what they said at the end of this session (2026-12-22): they still want to check whether there are more refactor chances** (more to split or group, better folders), before moving on to features. Look first (file sizes, long functions, duplicated code), propose with a picture, and wait for their yes. Candidates already noted in section 7: `piece-motion.ts` (534 lines, #29), `emptyGame` and the loop in `main.ts`.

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
- **Small steps, a report after each, then wait for their "okay"** (2026-12-22): for the refactor they asked for one sub-step at a time, a report when it is built, then the first test, report, "okay", the next test, and so on. They ask "is it going to take much longer?" when a long run is silent: say a real time estimate, split long runs into parts so they can answer in between, and report the moment something finishes.
- **A parked idea is not brought back:** "Do not bring back. Just do it as it was the first time": step 6 was proposed again and rebuilt fresh, with nothing cherry-picked from `step6-parked` (since deleted).
- **Say which branch you mean:** "merge" was first read as into `main`; they meant the prototype branch. Later they chose to merge everything into `main` and build the prototype from there.
- **Show a thing in the side panel, not only a link:** open the game with `preview_start` and show the pane. Do not use the pane while they play (they once saw their board jump).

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
| Where the skills were copied from | `.claude/skills/SOURCES.md` (local only, not in the repository) |

## 4. The code today

| File | What it does |
|---|---|
| `src/core/` | The rules: `pieces.ts`, `game.ts` (`stepGame`; rules `lineWait`, `afterClear`, `spawnAbove`), `clear.ts`, `turning.ts`. |
| `src/config/` | One file per topic; every tunable value. |
| `src/input/keys.ts` | Arrows, Z, Space, Q (slow motion), P (pause), R and T (test boards only). |
| `src/app/main.ts` (274 lines) | The shell: fonts, the PixiJS app, the game loop (ticker), restart, `begin()`/`startOver()`/`startOverTest()`, the rules setup `emptyGame`. |
| `src/app/game-scene.ts` | **The board's picture** (`GameScene`): the views, what it last showed (`piled`, `previewed`, `layout`), `move(frame)`, `redraw(...)`, `drawReadouts`, `drawPile`, `drawPiece`. `Frame` is what one frame needs from outside. |
| `src/app/motion-set.ts` | The six picture-side objects (`piece`, `injection`, `slam`, `clearing`, `settling`, `release`): `reset(game)` and a tick in two parts (the test-board refill sits between them). |
| `src/app/debug-rows.ts` | The Debug panel's rows, one setter for every slider (`Tuning`). |
| `src/app/test-mode.ts`, `test-board.ts` | The test boards (`?test`, R, T), their "N / 17" label and the refill. Dev server only. |
| `src/app/start-again.ts`, `fixed-step.ts`, `flow.ts`, `screens.ts` | Restart after a loss; the fixed-step clock and `StartUp`; the start screen and pause. |
| `src/render/motion/` | `curves/` (ease, jelly, squish, reaction), `fall/` (fall, fall-pose, glide, run-stretch, slam), `piece/` (piece-motion, swing, sideways, entry, injection, release, clearance), `clear/` (line-clear, clear-pop, clear-common, settling). |
| `src/render/minimal/` | Board, pile, piece, readouts, fade masks (`BoardWindow`). |
| `tests/unit/motion-golden.test.ts` + `motion-scenes.ts` | **The refactor's safety net**: 51 scenes through the motion code, every drawn number pinned in `__snapshots__`. |

Both links (`/` and `/prototype`) still load the same `main.ts`.

## 5. What the designer has approved

- Approved and merged: features 1 to 4 and 7 earlier; then **everything on `prototype-1`, merged into `main` on 2026-12-22 with their yes** (features 5, 6, 8 hard drop, 11 line clears, the injection, the line-clear look, the piece entry rework, the whole refactor so far).
- Not yet said: that the refactor **feels the same** as before (#34 stays open until they do), and that the line-clear look is right (#31, #33).
- Decisions from earlier sessions (details in PLAN.md, feature 11): a new piece enters with only its bottom row on the board (`spawnAbove`); the first piece plays a whole intro after a 0.1 s wait; after a clear the next piece starts to come in as the landed piece inflates; the soft fade at the top is always on; a longer fall takes longer (square root of the rows); pieces still falling when the next piece hard-drops finish at hard-drop speed.

## 6. Lines in the docs that are ahead of the code

- **CLAUDE.md:** "shows up in the debug panel by itself", and "about 10 s" for the browser tests (they take about 50 s; #30). Ask before rewording.
- **TECH.md, "Tuning", "Tests", "Code layout", "Two games, always playable":** much of it is the destination, not built.

## 7. Known problems and loose ends

- **#39:** the restart after game over cuts the last animation short (seen on `?test=tall-stub` after several hard drops). A fix was tried on `step6-parked` (deleted 2026-12-23): `StartAgain` takes a `busy` flag, `LineClear.playing`, a unit test. Do it as its own small branch from `main`.
- **The screenshot check cannot see the settling wiring** (`settling.watch` and `settling.apply` in `GameScene.move`): removing either changed none of the 724 pictures. `Settling` itself is guarded by the golden tests.
- **Still long:** `piece-motion.ts` (534 lines, #29) and `main.ts` (274: `emptyGame`, the loop, restart). Optional.
- **The browser tests take about 50 s** because of browser × theme × pixel-ratio combinations (not duplicated tests). An optional trim to about 25 to 30 s (drop pixel ratios 1.25 and 1.75, Edge only in the graphics-reset test) was offered and not decided.
- **The Debug panel's layout at small windows** was left on purpose: it is a debug tool.
- A piece near the top of the board is a little faded, always (designer's choice for now). The full-board test setups do not refill by themselves; press T.
- Closed in this stretch: #35, #36, #37, #38 (a mistake in the test board, not the game), #40 (the outdated falling browser test was removed).
- **#23 to #26** as before (see ISSUES.md).

## 8. Possible next steps

1. Ask the designer whether the refactor feels the same (play the boards, 7, 9 and 10 especially); if yes, close #34.
2. **#39** as its own small branch from `main`.
3. Decide #41: keep the fixed-time screenshot check as a real browser test (or as a script in `tests/`), or drop it.
4. Optional tidy: `piece-motion.ts` by job, `emptyGame` and the loop out of `main.ts`.
5. Delete the finished branches, if they agree.
6. Then features 9 (landing grace), 10 (piece order), 12 (the picture catches up), 13 (replays). Run a check-in first (section 11).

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
- **The dev server can serve a stale or half-written module after big edits or file moves** (2026-12-22: it froze the game with "pressStrength is not defined"; the code on disk was right). After moving or splitting files: `preview_stop`, `preview_start` the `minis` config, reload the page. The browser tests and the screenshot script use their own servers, so they cannot see this.
- **The start screen covers the game:** browser tests and scripts press the Play button first (`pressPlay`). The test boards (`?test`, `?test=chain`, R, T) exist only on the dev server (`import.meta.hot`), not in builds.
- **Old against new, exactly:** a `git worktree add ../tetris-base HEAD`, a junction for `node_modules` (`cmd //c "mklink /J ..\\tetris-base\\node_modules node_modules"`), the same one-off test in both, `cmp` the JSON. Remove the junction with `rmdir` before `git worktree remove`.
- **Scripted moves and Biome's unsafe fix remove imports that are used later:** run `npx tsc --noEmit` after each, and look at the diff of any search-and-replace (one turned a comment "release.ts" into "set.release.ts").
- **The fixed-time screenshot check (2026-12-22, one-off, not in the repo):** `tmp-shots.mjs` (git-excluded, on the Desktop of the repo folder) starts its own Vite server, freezes the game's clock (as `holdGameTime`), plays boards and takes 724 screenshots in three sets: all (472), soft drop (180, `soft`), Space tapping (72, `tap`). Two runs on the same code are byte-identical. It was proven to catch a change (a piece made twice as tall changed 191 of 472). **It does not reach the settling wiring** and a single instant hard drop. Baselines were in `shots-a2`, `shots-soft-a`, `shots-tap-a` on the Desktop. See #41.
## 11. Checked, and never checked

- 2026-12-22: `npm run check` passes (2,360 tests), `npm run test:browser` passes (67), the fixed-time screenshots are identical after every step of 8.3, the game was played on boards 1, 7, 8 and 9 in the preview.
- **Not since the early merges:** the screenshot sweep (light and dark, small window and 1080p, both links), draw calls and fps, Edge by eye. All are due at the check-in before the next big piece of work.
- **Never:** a weak laptop, Firefox and Safari, a screen reader, long-session memory, sound, play by anyone but the designer.

## 12. Waiting on the designer, and loose ends

- #34: does it feel the same? Then close it.
- #39: go (own branch from `main`)?
- #41: keep the screenshot check?
- The finished branches `prototype-1`, `refactor-motion`, `refactor-draw` and `prototype-1-look` are kept, for the history (designer, 2026-12-23). `step6-parked` was deleted.
- #28 the hard-drop question is answered by play (it is built), #30 two CLAUDE.md lines.
- #5 rename the folder to `minis`, #6 the domain, #18 releasing the game (undecided; the source code is public).
- Design questions: GAME_DESIGN.md, "Open questions".
