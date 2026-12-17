# Handoff: where the work stopped

Written 2026-12-16, at the end of the session that planned prototype 1 and built features 1 and 2.
It holds what the other docs don't, plus a map to them. It is a snapshot: **if it disagrees with [CLAUDE.md](../CLAUDE.md) or the design docs, they win**, except for the out-of-date lines listed in section 6.

## 1. In one minute

- **Features 1 (seven shapes) and 2 (small Debug panel) are approved, ticked and merged** into `main` at `bfb6f7d`, with the fused next piece and the UI motion.
- **Update 2026-12-17: the smallest feature 3 is built (one T falls) and waits for the designer to try it.** The rest of this file describes 2026-12-16, so ISSUES.md #4 and PLAN.md are newer.
- Work is on branch `prototype-1`. This handoff and issue #21 were committed there after the merge, so they are **not in `main`** until the designer approves a merge.
- No remote, nothing pushed. The game isn't published (#18).
- On screen today: the board, standing example shapes, fake readouts, and a Debug tab that opens a panel with one slider. Nothing falls and there are no game keys.

**Start the next session like this**
1. Read this file, [ISSUES.md](../ISSUES.md) (#4, #21) and [PLAN.md](design/PLAN.md).
2. Run `git status`, `git log --oneline -5` and `npm run check`. Start the preview with the `minis` config (port 5173).
3. Tell the designer in a few lines where things are, then wait for what they ask.

The last question to the designer was: *"Shall I show you the smallest version of feature 3, a piece falls, before building it?"* They closed the session without answering, so it is still open.

## 2. How the designer wants to work (learned the hard way)

The rules are in CLAUDE.md, "Working together". These are the moments behind them.

- **Build the smallest thing.** "Yes, do both" to the Debug panel was taken as a yes to every line under that feature in PLAN.md: sections, every value, saving, rule sets, reset, copy, counters. The designer stopped it: *"i think you are overenginriing it for now"*, *"I just want the panel to show, to be there, and we can start adding stuff as we go and as we need it."* All of it was removed before any commit.
- **So a feature's "With it" list in PLAN.md is not a shopping list.** Before building, say what the smallest visible version is, and what is left out.
- **Confirm the direction before building.** They asked for *"the classic question to be sure that I agree with the direction of this task"*.
- **Ask in the chat as visual cards** (the visualize widget's form), never with the pop-up question tool. Few questions, each explained with a picture and what normal games do.
- **They judge by looking and playing**, often in the preview pane while work is going on. A half-saved rework shows there as a broken page, so write related files together.
- **Their preview pane is often about 800 px wide**, where the panel opens over the board. Always look at that size, as well as 640, 375, 1024 and 1080p.
- **"Like Breakout Orbit" means look it up:** read that game's CSS and code, render both side by side, copy the values, and say where and why ours differs.
- **Their words can be loose.** "The padding from the game panel is double" meant the gap between the board's edge and the panel, not the padding inside it.
- **Each merge gets its own yes.** "That's fine" was once wrongly taken as one.
- They use they/them here: their pronouns haven't been stated.

## 3. Where everything is written

| What | Where |
|---|---|
| How to work, code rules, which skill for which work | [CLAUDE.md](../CLAUDE.md) |
| Gameplay rules, starting values, the prototype 1 brief, open questions | [GAME_DESIGN.md](design/GAME_DESIGN.md) |
| The 26 features in build order | [PLAN.md](design/PLAN.md) |
| The same as animated cards, which the designer loved (card 2 still shows the old, big panel: PLAN.md wins) | [plan-cards](art/plan-cards/index.html) |
| Stack, architecture, tests, the prototype's look, UI motion | [TECH.md](design/TECH.md), mainly "First step" |
| The real game's look (not the prototype's) | [VISUAL_STYLE.md](design/VISUAL_STYLE.md) |
| History and decisions by date | [ISSUES.md](../ISSUES.md), #4 |
| Where the skills were copied from | [SOURCES.md](../.claude/skills/SOURCES.md) |

## 4. The code today

| File | What it does |
|---|---|
| `src/app/main.ts` | Starts PixiJS and redraws on resize, theme change and graphics reset. Holds `current`, a copy of the config in which **only `look.pieceGap` can change live**. |
| `src/app/ui-motion.ts`, `ui-motion.css` | The motion for all the UI. Every `<button>` gets it by itself. A panel or page adds `ui-pop`, plus `is-closed` while closed, and sets its `transform-origin` to the button that opens it. |
| `src/app/sample-shapes.ts` | The standing example shapes, laid out for 10×14. Delete at feature 3. |
| `src/app/sample-readouts.ts` | Fake readout values. Delete by feature 16. |
| `src/config/` | `board`, `look`, `ui` and `motion`, all described with `slider()` and `colour()`. |
| `src/core/pieces.ts` | The seven shapes and their rotations. It is all of `core` so far. |
| `src/render/minimal/` | Layout, board and shadow, bodies, readouts. `body-shape.ts` draws both the board's pieces and the next piece. |
| `src/debug/tab.ts`, `tab.css` | The tab and the one-slider panel. Development and playtest builds only. |
| `tests/unit/`, `tests/browser/` | 552 unit tests (`npm run check`) and 14 browser tests (`npm run test:browser`, about 10 s: graphics reset in installed Chrome and Edge, the panel in Chrome only). |

Both links load the same `main.ts`. **Nothing yet tells the code which link it is on**, so there are no separate rule sets.

## 5. The Debug panel and UI style as approved

- **One gap everywhere:** board to tab, tab to panel, and the board's inside edge to the panel. It is taken from the layout (`tabGap`, 8 px at 1080p), so don't add a second value.
- **Beside the board, inside it only when there's no room** (the designer's pick). It may narrow to 250 px, wrapping the name, before it moves inside.
- **From Breakout Orbit:** the 22% olive tint, 8 px blur, 18 px corners, menu rows (name left, number right, slider under both), thin slider with a round knob, and all the motion. Hover, press, open and close were sampled against that game and were identical in Chrome and Edge.
- **Different from Breakout Orbit, each told to the designer before they merged:**
  - 80% solid, because its transparency drops our dark-theme text to 1.8:1 over pieces;
  - bigger text and slider, for the 18 px minimum (#19);
  - darker greys in light and lighter in dark, for contrast;
  - no hover growth with reduced motion;
  - no hover or click sounds yet (sound is features 22 to 24).
- **Reference file:** `Breakout Orbit.html` on the designer's Desktop. Read only, never edit it (SHA-256 starts `cd16a1ac9a0abbde`). Its panel CSS is the `.dbg` rules and its motion is `sq`, `.dbg .body` and `button:hover`.

## 6. Lines in the docs that are ahead of the code

- **CLAUDE.md, code rules:** "Each value is described once and **shows up in the debug panel by itself**". Not true, and no longer wanted for now: the panel gets a control only when one is needed (PLAN.md feature 2). CLAUDE.md was left as it is. Ask the designer before rewording it.
- **TECH.md, "Tuning", and the Stack row "Debug panel":** built from config, sections, saving, reset, Copy changes, counters. That is the destination. The first line of "Tuning" says to add each part only when needed.
- **TECH.md, "Tests":** "every value appears in the panel" is not tested and doesn't apply yet.
- **TECH.md, "Code layout", and "Two games, always playable":** many folders, the `/tests` pages, rule sets and the look flip key are planned, not built.
- **PLAN.md features 3, 13 and 14** mention panel controls (slow motion, seed, start level). Add only those, when those features come.

## 7. Known problems

**[#21](../ISSUES.md): the Debug panel can steal keys.** Reproduced in Chrome and Edge on 2026-12-16:
- after clicking the Debug tab it keeps focus, so **Space closes the panel** (Space will be hard drop);
- after clicking the slider's name the slider has focus, so **the arrow keys move it**.

It doesn't matter until there are game keys, and must be fixed by feature 5 (the first one). Dragging the slider already gives the keys back.

Smaller, no action needed yet:
- Every slider change redraws everything, the blurred shadow and all text included. That takes 2.5 to 2.9 ms (median) here, which is fine for one slider. Cache them before tuning during play.
- The panel's value isn't saved. A reload brings back 12.5, on purpose for now.
- Changing the board size in config doesn't re-fit the example shapes.

## 8. Before feature 3

PLAN.md lists: the 60-tick loop, seeds and recorded commands, lint for `core`, pause on focus loss, clipping the hidden rows, the `/tests` index and first page, slow motion, step one tick, deleting the example shapes. That is too much for one step by the standard the designer just set.

**A suggestion only, never shown to the designer:** first one piece falling cell by cell on a fixed 60-tick step in `core`, with its exact-timing test and the example shapes gone. Then offer the rest one at a time, each when it is needed. Show this as cards and get a yes first.

Skills to load: `procedural-gen` (if seeds are in), `input-systems` (if any key is in), `pixijs-rendering`, `web-game-playtest`, and `game-ui-ux` for anything on screen.

To settle then: the order of several inputs in the same tick (PLAN.md).

## 9. Recipes that were proven, and lived only in a temporary folder

**Lint that keeps `core` pure (feature 3).** In `biome.json`, in the override for `src/core/**`:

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

## 10. Traps on this PC and stack

- **Git Bash:** start commands with `cd /c/Users/.../tetris`, because a `cd` sticks. A very long command is refused, so write long scripts to a file.
- **CRLF:** some files have Windows line endings, and `sed` or string replacements then fail silently. Normalise, and check that every replacement matched once.
- **Vite can cache a half-written CSS file as empty** and serve it while the file and the build are fine (seen on `tab.css`). Compare with `curl` and `touch` the file.
- **PixiJS `BlurFilter`** needs `padding` at 4x its strength, and can't be constructed in Node (the tests mock it).
- **Generated textures are empty after a graphics reset** (#20): rebuild on `webglcontextrestored`.
- **A PixiJS `Container` already has `label`:** don't use that field name.
- **Measuring an animated element:** `offsetWidth` ignores transforms, `getBoundingClientRect` doesn't. In tests wait for `document.getAnimations()` to finish.
- **The release test is a text match** on how `main.ts` imports `../debug/tab`. Update it if that changes.
- **The preview pane can report about 31 fps falsely.** Show it and measure again, or use Playwright.
- **Only stop processes you started, by id.** A test run that is interrupted leaves Vitest and headless Chrome running.

## 11. Checked, and never checked

Last checked 2026-12-16 on `bfb6f7d`: all tests, the release build (no panel code), both links, and 120 fps with 6 draw calls in Chrome and Edge at 800×809 and 1080p, panel open and closed.

Never checked: a weak laptop, Firefox and Safari, a screen reader, real keys against a running game, sound, and play by anyone but the designer (who so far has only seen standing shapes).

## 12. Waiting on the designer, and loose ends

- Feature 3's scope (section 1).
- Merging this handoff into `main`.
- #5 rename the folder to `minis`, #6 the domain, #18 publishing ("decide later, publish nothing meanwhile").
- Suggested and never decided: update the `audio-design` skill before feature 22.
- Design questions: GAME_DESIGN.md, "Open questions".
- The old branch `prototype-1-look` is fully merged and was left in place. Nobody asked to delete it.
- One private artifact was published, the early look mockup linked in TECH.md, "First step". It predates the current look.
