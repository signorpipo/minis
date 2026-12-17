# Handoff: where the work stopped

Written 2026-12-17, at the end of the session that built features 3 to 7, their motion, the next-piece preview and the injection.
It holds what the other docs don't, plus a map to them. It is a snapshot: **if it disagrees with [CLAUDE.md](../CLAUDE.md) or the design docs, they win**, except for the out-of-date lines in section 6.

## 1. In one minute

- **It plays:** pieces fall, move, turn, soft drop, land and pile up. A full board starts again after a second. The next piece shows above the board and is injected into it.
- **Not built:** hard drop, landing grace, random order (the seven shapes take turns), line clears (full rows stay, not a bug), R to restart, levels, screens, sound. Lines, Best and Time are fake.
- **`main` is at `0685320`:** features 1 to 4 and 7. **Everything later is only on `prototype-1`** (25 commits up to `877de75`, plus this wrap-up). There is **no yes to merge it** (#27).
- The designer accepted the injection: *"mostly fine like this, so no need to work much on this for now, maybe later on."* Don't polish it unasked.
- **Known bugs, logged and not fixed:** #23 to #26 (section 7).
- No remote, nothing pushed, nothing published (#18).

**Start the next session like this**
1. Read this file, [ISSUES.md](../ISSUES.md) (the end of #4, then #23 to #30) and [PLAN.md](design/PLAN.md).
2. Run `git status`, `git log --oneline -5` and `npm run check`. Start the preview with the `minis` config (port 5173).
3. Tell the designer in a few lines where things are, then wait for what they ask. **No next feature was chosen.**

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
| `src/core/` | `pieces.ts`, `game.ts` (`stepGame`: move, turn, then fall), `turning.ts` (slide, then lift). |
| `src/config/` | One file per topic. All values are there, about 60 of them for motion. |
| `src/input/keys.ts` | Arrows, physical Z, hold and repeat, focus handling. |
| `src/app/main.ts` | Wires it all. `current` is the live copy of the config. One setter per slider (#29). |
| `src/app/start-again.ts` | Temporary. Delete when R restarts. |
| `src/app/sample-readouts.ts` | Fake values. Delete by feature 16. |
| `src/render/motion/piece-motion.ts` | All of the piece's motion as one system, pure (#29: too long). |
| `src/render/motion/injection.ts` | The injection: winds up before the lock, winds back if it's put off, comes out at the lock. |
| `src/render/motion/clearance.ts` | Each frame's nearest pose that covers no body. |
| `src/render/minimal/` | Board, pile, piece, readouts, preview, fade masks. |
| `src/debug/` | The panel, development and playtest builds only. Ten sliders, none saved. |
| `tests/unit/`, `tests/runs/`, `tests/browser/` | 2,014 logic tests (about 6 s) and 71 browser tests (about 36 s). |

Both links load the same `main.ts`. **Nothing yet tells the code which link it is on**, so there are no separate rule sets.

## 5. What is approved

| Work | Approved | In `main` |
|---|---|---|
| Features 1, 2, 3, 4, 7, glide, squish, stretch, pile reaction | yes | yes |
| Feature 5, side squash, smooth fast moves, held stretch | yes | no |
| Feature 6, smooth edge turns, slower turn (0.18 s) | yes | no |
| Half-size Debug panel with the big tab | yes | no |
| Even slider lines, sharp text, second-touchdown fix (#22) | fixes the designer asked for | no |
| Next-piece preview (part of feature 10), injection | accepted, "mostly fine", maybe more later | no |
| Feature 8, hard drop | **no:** card never answered, set aside (#28) | not built |

The turning rule is ours (slide, then lift), close to the modern standard and not the same. The designer said "It's okay where it's placed".

## 6. Lines in the docs that are ahead of the code

- **CLAUDE.md:** "shows up in the debug panel by itself", and "about 10 s" for the browser tests (#30). Ask before rewording.
- **TECH.md, "Tuning" and "Tests":** sections, saving, reset, Copy changes, test pages, the bot, "every value appears in the panel". That is the destination: add each part only when needed.
- **TECH.md, "Code layout" and "Two games, always playable":** rule sets, the look flip key and many folders are planned, not built.

## 7. Known problems

- **#23** the piece pops over most of a cell with fast keys (the repro is in the issue).
- **#24** the piece can overlap the pile while it gives. The safety tests skip those frames, so green tests don't cover it.
- **#25** about 1 piece in 40 starts unseen, in random-key runs at level 0. An earlier claim that only a game's first did was wrong.
- **#26** Injection time at 0 can give not-a-number for a frame.
- **#29** tidy-up only.

## 8. Possible next steps, none chosen

- **8, hard drop:** redo the card with the injection question in it (#28).
- **9, landing grace:** the shorter wait they may want. It squeezes the injection's 0.44 s wind-up.
- **10, piece order:** only the random order is left to build.
- **11, line clears.**
- The merge (#27), after their yes and a full check-in.

Load the skill for the work first (CLAUDE.md, "Skills"). Before feature 22, ask about updating the `audio-design` skill (suggested, never decided).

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

- 2026-12-17, the code of `877de75`: `npm run check` (2,014 tests), `npm run test:browser` (71, Chrome and Edge, though not every file runs in both), the docs checker (0 errors), and a release build (the panel's code and styles are absent, and present in a playtest build). All passed. The audit with random keys found #23 to #26.
- During the injection: filmed in Chrome (light, dark, narrow), 120 fps at 1080p and 800 px.
- **Not since the second merge (`0685320`):** a look in Edge by eye, the full screenshot sweep, draw calls. All are due at the check-in before #27.
- **Never:** a weak laptop, Firefox and Safari, a screen reader, long-session memory, sound, play by anyone but the designer.

## 12. Waiting on the designer, and loose ends

- #27 merge, #28 hard drop and the lock wait, #30 two CLAUDE.md lines.
- #5 rename the folder to `minis`, #6 the domain, #18 publishing ("decide later, publish nothing meanwhile").
- Design questions: GAME_DESIGN.md, "Open questions".
- The branch `prototype-1-look` (`d561c1d`) is old and merged. Nobody asked to delete it, so it stays.
