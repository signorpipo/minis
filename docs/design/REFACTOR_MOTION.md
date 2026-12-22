# Plan: share the motion code (issue #34)

Status: **plan only, nothing started** (2026-12-21). Reviewed the same day by an independent reviewer; each finding was checked against the code and the plan below is the corrected one. It goes on its own branch, `refactor-motion`, cut from `prototype-1`, so it can be dropped.

## Why

The same motion is written again in several places, so a fix in one leaves the others. What was found by reading `src/render/motion` (about 3,100 lines):

| Motion | Written in | Notes |
|---|---|---|
| Cosine ease (slow start, slow end) | `squish.ts` (`swing`, no clamp), `line-clear.ts` (~l.128, clamped), `injection.ts` (~l.72, clamped), `piece-motion.ts` (~l.338) and `swing.ts` (~l.72), both the mirror `(1+cos)/2` | five copies; they differ in clamping, so the shared one must not add a clamp where there is none |
| Bell stretch, `sin(π·t)` or its square | `slam.ts` (stretch), `fall-pose.ts` (l.87, l.100), `line-clear.ts` (hop, fall stretch) | sin, sin² and sin of a warped time are different curves: `bell` is a primitive only. `swing.ts`'s parabola and `line-clear.ts`'s `1−x²` are not bells and stay out |
| Ease toward a target, `1 − e^(−t/τ)` | `piece-motion.ts` (`toward`, closed form), `line-clear.ts` (~l.96, a stepped loop: not bit-equal), `run-stretch.ts` (decay filters on state) | only the helper `towards(ms, tau)` fits; do not merge the loop in `line-clear.ts` |
| Fall that speeds up, `1 − t²` | `slam.ts` (travel), `line-clear.ts` (fall after a clear), `settling.ts` | three copies; only the clear's grows with the rows |
| Landing squash and its bounce | `squish.ts` is already shared by `slam.ts`, `fall-pose.ts` and `line-clear.ts`, with `pressStrength` for the pile. The hop (`hopAt`, a sine out and back) is a different curve | the closest to shared today: little to gain here, and the hop stays out |
| Sink and squash of a body under a hit (`Give`) | `reaction.ts`, `slam.ts`, `line-clear.ts` (`hopOfPart`, `carried`), `settling.ts`; `STILL` is defined twice | most sites are their own sums (means over parts), not the same list code: a spike first, and only share what two sites really do alike |
| Fade (top line, entry opacity) | decided once in `injection.ts` (`soft`, opacity); `main.ts` and the window mask only read it | not a duplication: dropped from the plan |
| Also found by the review: clamp to 0..1 written inline about eight times; the `tall` and `across` size-limit sum in `fall-pose.ts`, `slam.ts` and `squish.ts`; `MS_PER_TICK` declared in five files | | easy, safe wins for step 1 |
| Stages in time (wobble, pop, hop, fall, land) | `line-clear.ts` only: `ms -= settle`, `at -= pop`, `at -= hold`… by hand, in a ~950-line file | hard to change one stage |

## The blocks

1. **`ease.ts`: the curves.** `cosine(t)`, `bell(t, power)`, `quadIn(t)`, `towards(ms, tau)`, `clamp01`, plus the shared `MS_PER_TICK` and the `tall` and `across` size limit. Pure, no config. Keep each caller's clamping as it is. Float order can differ in the last digit, so "the same" means to the snapshot's rounding.
2. **`squash.ts`: one squash.** A `SquashSpec` (peak, bounce, bounce-at, depth) and one `squashAt(ms, length, spec, cells)` that returns width and height, never covering a neighbour. The landing, the hard drop's landing, the entry's rest and the pile's press use it, each with its own spec from `config/motion`. The clear's hop keeps its own curve. Specs are built every frame from the config, never cached, so the debug sliders stay live.
3. **`fall.ts`: one fall.** `fallAt(ms, rows, spec)` returns the sink and the stretch: speeds up all the way, time grows with the square root of the rows, stretched by its speed and back to shape on landing. Used by the hard drop, the fall after a clear and the pieces that settle.
4. ~~`fade.ts`~~ **Dropped.** The fade is decided in one place already (`injection.ts`).
5. **`give.ts`: only if a spike shows two sites doing the same thing.** One `STILL`, and `add` / `scale` for what is really shared (`settling.ts`'s overlay is one).
6. **`timeline.ts`: stages.** A list of `{ name, length }` stages with `where(ms)` giving the stage and how far in. `line-clear.ts` stops doing the time arithmetic by hand, which is where most edge cases live (the piece that waits, the one that falls in, the hard drop, a chain).

## Order (five steps; each is one commit, the tests green, the look the same)

| # | Step | Risk | Check |
|---|---|---|---|
| 0 | Golden tests (done, `3bad2dc`; the gate below done 2026-12-21: 28 scenes now, with keys, reduced motion, two sampling points and frame times, extreme settings, and the missing boards; a change in `swing.ts` and one in `run-stretch.ts` were each seen failing). The gate was: the scenes have no input at all today, so add scenes with a slide, a turn, soft drop and a rush (`piece-motion`, `swing`, `run-stretch`, `sideways`, `fall-pose` are unpinned); a reduced-motion run; a second pass with `part` 0 and 0.9, odd ticks and another frame time; one run with extreme config values (squish bounce 0, fall time 0, tau 0); and the scenes `at the wall`, `T into one hole`, `square, two lines`, a slid-off piece, a piece resting on entry | none | snapshots written, and one shared mutation per branch seen failing |
| 1 | `ease.ts`; replace each copy with a call | very low | golden unchanged (to the snapshot's rounding) |
| 2 | `squash.ts`; the landing, hard drop, entry and pile's press onto it (not the hop) | low | golden unchanged |
| 3 | `fall.ts` (needs step 1, not 2); the hard drop, the fall after a clear, `settling.ts` | medium: the hard drop's travel and the clear's fall have different curves today (`slamStretch`, `FALL_PEAK`). Each stays as it is through its spec, or the designer picks one | golden unchanged, or a named, approved change |
| 4 | `give.ts`, after a spike; may shrink to one `STILL` | low | golden unchanged |
| 5 | `timeline.ts` in `line-clear.ts` | highest: the largest file and the most edge cases; arithmetic order matters here | golden unchanged; a look at every test setup in the preview |

Stop after any step if it doesn't feel right: each commit stands alone.

## Rules for the work

- No change of feel hidden in a refactor. If two copies differ today (for example the two falls), keep both through parameters first. Merge them only if the designer asks, with the snapshot updated in that commit.
- Tunable values stay in `src/config`; a spec is built from them, never a new magic number.
- `npm run check` before each commit; a snapshot is never updated just to pass.
- At the end: `npm run test:browser`, screenshots in the preview, and the designer plays the test setups.

## What is not in it

New animation, new sliders, the render layer (`src/render/minimal`), and `core`.

## Decisions for the designer

1. The two falls differ today (the hard drop's travel and the clear's fall). **Keep both as parameters** (recommended), or make them one?
2. Branch name `refactor-motion`: ok?
3. Go through all five steps, or stop after 1 to 3 and see?

## Step 5 plan (revised 2026-12-22 after an independent review; each finding checked in the code)

Steps 1 to 4 are done on `refactor-motion` (golden scenes unchanged). Two bug fixes went in on the way and are not refactor (#35, #36, #37).

### What the review found, and what it changes

1. **The golden net is weaker than assumed.** Pinned numbers are rounded to 3 places (`n()` in `motion-scenes.ts`), so a one-bit float change or a boundary flip by an ulp passes. **Fix:** a one-off comparison at **full precision**: run the old and the new code on the same scenes, with random `part`, frame time and ticks, and compare the raw numbers exactly.
2. **Time since the step began is not one value.** The wobble uses `at` before `go` is taken off, `popped` gets `at / pop` after, and the hop stage re-adds the length (`pop + at`), which is not bit-equal to `at - go`. **Fix:** no "time since start" result; keep the sequential `at -= ...` exactly as written.
3. **The chain is not a list of stages.** Later steps overlap (`ms - first - (index-1)*each + later`, with `index` from a `floor`), the exit test uses `land`, and the last stage has no end. **Fix:** leave the chain arithmetic alone; at most give its lengths names.
4. **Branches the scenes do not reach** (every clear scene locks by hard drop): the soft-lock path (`ms += already`, the settle with `arriving`, `fell`), the waiting path (`touched`, `entered`), a hard drop onto a waiting line, `hold` = 0, and probably a chain of three. **Fix:** step 5.0 adds these scenes first.
5. **The three `settle` sums differ on purpose.** `latestInflateMs` is an upper bound (no `fell`), the waiting path has none, the slam branch of `inflatesAfterMs` is `slamTime + at`. The claim "the entry can no longer drift" was wrong and is dropped. Sum order stays as written.
6. **State quirks stay:** `fell` is stale after a direct lock, `already` is set on every lock. Not to be "fixed" in a refactor.
7. **List cache keys stay** (`pop N`, `fallen N`, `squash N n`, `lists.clear()` on lock), and nothing computes stages early.
8. **Edge values:** no `max(0, ...)`, no skipping of a zero-length stage, every `<` stays strict.
9. **A generic `stageAt` is the wrong tool:** about four subtractions in one place, not worth the risk.

### The plan now

- **5.0 Scenes first, and the full-precision check.** Measure which branches of `draw` the scenes reach (temporary counters). Add scenes for: a soft lock with a clear while `fell` is true, a line the piece rests on for a few ticks before it locks (the waiting path), a hard drop onto a waiting line, a chain of three, `hold` = 0, `slamTime` = 0. Add a **one-off script** (not kept in the tests) that plays every scene with random `part`, frame times and ticks on the old code and the new code and compares the raw numbers exactly.
- **5.1 `stageLengths`:** one helper that returns the named lengths (`go`, `pop`, `hold`, `fall`, `first`, `each`, `later`, `land`) from the config, instead of seven lines of local sums in `draw`. The sums keep their order.
- **5.2 `settleOf(fell, stepMs, motion)`** for the two places that are the same today (`draw`, `inflatesAfterMs`); `latestInflateMs` keeps its own bound, with a comment saying why.
- **5.3 Name the stages inside one step** with the same `at -= ...` and the same `<`, only with the stage names as comments and small functions where a stage's body is long (`popStage`, `hopStage`, `fallStage`), so `draw` reads as a list. No new arithmetic.
- **5.4 Stop and look.** If 5.1 to 5.3 read well, do not add a generic timeline.

Each step: its own commit, `npm run check`, no golden diff, and the full-precision comparison run again.

### Not in step 5

A generic `stageAt`, any change to the chain's overlap math, the waiting path's drawing, `latestInflateMs`' formula, the state quirks, and the list cache.

### At the end

`npm run test:browser`, and the designer tries `?test=bridge`, `?test=chain`, `?test=four-lines`, `?test=two-lines-apart`.


### Step 5 result (2026-12-22)

Done as 5.0 to 5.3 on `refactor-motion`: 23 new golden scenes for missed branches; `stageLengths`, `settleOf` and `fallGives` in `line-clear.ts`. After each sub-step the numbers of every scene, at random frame times, were identical to full precision before and after, and the old snapshots did not change. Not done on purpose: a generic stage walker and any change to the chain overlap.

### Step 6, parked (2026-12-22)

Tried and set aside by the designer; the work is kept on the branch `step6-parked` (cut from `refactor-motion` at `a46b840`) in case we want it again:
- 6.1: one `resetMotion()` in `main.ts` for the six picture-side objects (they were reset in two places).
- 6.2: `line-clear.ts` split, 986 to 434 lines (`clear-pop.ts`, `clear-common.ts`); every scene's numbers identical to full precision.
- Also on that branch: the fix for #39 (the restart after game over waits for the last line clear).
Not merged and not tested by the designer in the browser. Still open after it: splitting `main.ts` (debug panel and test boards).

## Step 6 result (2026-12-22)

Built fresh on `refactor-motion`; nothing taken from `step6-parked`.
- 6.1: `resetMotion()` in `main.ts` resets the six picture-side objects; `startOver` and the restart path both call it.
- 6.2: `line-clear.ts` (986 lines) split in three: `line-clear.ts` (440, the stages and the `LineClear` class), `clear-pop.ts` (538, how the squares pop) and `clear-common.ts` (45, shared constants, `swing`, `wobble`, `widening`). `line-clear.ts` still exports `ClearDrawn`, `Ghost`, `popped` and `pressedBy`.
- Checked: golden scenes unchanged, full-precision numbers of all scenes identical old vs new, `npm run check` (2,337 tests) and `npm run test:browser` (67) pass.
- #39 (game over cuts the last animation) is still open and not part of this step.

## Step 7 result (2026-12-22)

The 20 files of `src/render/motion/` moved into four folders with `git mv` (history kept), and only the imports changed:
- `curves/`: ease, jelly, squish, reaction
- `fall/`: fall, fall-pose, glide, run-stretch, slam
- `piece/`: piece-motion, swing, sideways, entry, injection, release, clearance
- `clear/`: line-clear, clear-pop, clear-common, settling
- Checked: `npm run check` (2,337 tests), golden scenes unchanged, full-precision numbers identical, 67 browser tests pass. Docs and ISSUES paths updated.

## Step 8 result (2026-12-22)

`main.ts` went from 523 to 398 lines (the biggest piece, the drawing, is left for later):
- 8.1 `app/debug-rows.ts`: the Debug panel's rows and one setter for all sliders (also the second half of #29).
- 8.2 `app/test-mode.ts`: the test boards (`?test`, R, T), their label and the refill of the rows.
- Checked: `npm run check` (2,345 tests, with new tests for both), 67 browser tests, and the preview (label 7/17 to 8/17 on R, title changes, board swaps).

## Step 8.3 result (2026-12-22)

The drawing left `main.ts`, in small commits on `refactor-draw`, merged into `main` with the designer's yes:
- 1a `app/motion-set.ts`: the six picture-side objects in one holder, `reset(game)`.
- 1b `MotionSet.tickInjection` and `MotionSet.tick`: two parts, because the test-board refill sits between them.
- 1c `begin()` and `startOverTest()` replace copies of reset, intro and `emptyFor = 0`.
- 2a, 2b `app/game-scene.ts`: `GameScene` holds `piled`, `previewed`, `layout` and the views; `movePiece` became `scene.move(frame)`, line for line, with a `Frame` (game, settings, theme, part, elapsedMs, lessMotion, waitedMs).
- 3a, 3b `scene.drawReadouts` and `scene.redraw`. `main.ts` keeps the page, the canvas, the test label, the Debug tab, the start screen and `app.render()`.
- `main.ts`: 523 lines at the start of step 8, 274 now; `game-scene.ts` 229.
- Safety net: a one-off fixed-time screenshot script (724 pictures, byte-identical after every step; see HANDOFF.md section 10 and #41), plus `npm run check` (2,360 tests) and the 67 browser tests at the end of 2b and 3b. It does not reach the settling wiring.
- Traps kept: `previewed` is never reset on a restart; the pile is compared by identity; the order inside `move` and `redraw` is fixed.

