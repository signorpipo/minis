# Plan: share the motion code (issue #34)

Status: **plan only, nothing started** (2026-12-21). It goes on its own branch, `refactor-motion`, cut from `prototype-1`, so it can be dropped.

## Why

The same motion is written again in several places, so a fix in one leaves the others. What was found by reading `src/render/motion` (about 3,100 lines):

| Motion | Written in | Notes |
|---|---|---|
| Cosine ease (slow start, slow end) | `squish.ts` (`swing`), `line-clear.ts` (~l.128), `injection.ts` (~l.72), `piece-motion.ts` (~l.338), `swing.ts` (~l.72) | five copies of the same curve |
| Bell stretch, `sin(π·t)` or its square | `slam.ts` (stretch), `fall-pose.ts` (l.87, l.100), `line-clear.ts` (fall stretch, hop) | three or four spellings |
| Ease toward a target, `1 − e^(−t/τ)` | `piece-motion.ts` (`toward`), `line-clear.ts` (~l.96), `run-stretch.ts` | three copies |
| Fall that speeds up, `1 − t²` | `slam.ts` (travel), `line-clear.ts` (fall after a clear), `settling.ts` | three copies; only the clear's grows with the rows |
| Landing squash and its bounce | `squish.ts` is the one piece of shared code; `slam.ts`, `piece-motion.ts` and `line-clear.ts` call it, but `line-clear.ts` also has its own hop squash (`hopAt`) and the pile's give | the closest to shared today |
| Sink and squash of a body under a hit (`Give`) | `reaction.ts`, `slam.ts`, `line-clear.ts` (`hopOfPart`, `carried`), `settling.ts` | each builds its own list |
| Fade (top line, entry opacity) | `injection.ts` (`soft`, opacity), `main.ts` (`softTop`), the board window mask | three places decide it |
| Stages in time (wobble, pop, hop, fall, land) | `line-clear.ts` only: `ms -= settle`, `at -= pop`, `at -= hold`… by hand, in a ~950-line file | hard to change one stage |

## The blocks

1. **`ease.ts`: the curves.** `cosine(t)`, `bell(t, power)`, `quadIn(t)`, `towards(ms, tau)`, `clamp01`. Pure, no config. Everything above calls these. *Zero risk of changing the look*: the formulas are the same ones.
2. **`squash.ts`: one squash.** A `SquashSpec` (peak, bounce, bounce-at, depth) and one `squashAt(ms, length, spec, cells)` that returns width and height, never covering a neighbour. The landing, the hard drop's landing, the entry's rest, the pile's press and the clear's hop all use it, each with its own spec from `config/motion`. Fix the squash once, it is fixed for all; cases differ by parameter only.
3. **`fall.ts`: one fall.** `fallAt(ms, rows, spec)` returns the sink and the stretch: speeds up all the way, time grows with the square root of the rows, stretched by its speed and back to shape on landing. Used by the hard drop, the fall after a clear and the pieces that settle.
4. **`fade.ts`: one fade.** The top line band and the entry opacity come from one place, so "when is it faded" has one answer.
5. **`give.ts`: one way to hand out gives.** One `Give` list type with `add`, `scale` and `merge`, replacing the lists each file builds (and `settling.ts`'s overlay).
6. **`timeline.ts`: stages.** A list of `{ name, length }` stages with `where(ms)` giving the stage and how far in. `line-clear.ts` stops doing the time arithmetic by hand, which is where most edge cases live (the piece that waits, the one that falls in, the hard drop, a chain).

## Order (each step is one commit, the tests green, the look the same)

| # | Step | Risk | Check |
|---|---|---|---|
| 0 | Golden tests (done, `3bad2dc`). First add scenes for the gaps: `at the wall`, `T into one hole`, `square, two lines`, a slid-off piece, a reduced-motion run | none | snapshots written |
| 1 | `ease.ts`; replace each copy with a call | very low | golden unchanged, bit for bit |
| 2 | `squash.ts`; move the hop and the pile's press onto it | low | golden unchanged |
| 3 | `fall.ts`; the hard drop, the fall after a clear, `settling.ts` | medium: the hard drop's travel and the clear's fall have different curves today (`slamStretch`, `FALL_PEAK`). Each stays as it is through its spec, or the designer picks one | golden unchanged, or a named, approved change |
| 4 | `give.ts` | low | golden unchanged |
| 5 | `fade.ts` | low | golden unchanged, browser look |
| 6 | `timeline.ts` in `line-clear.ts` | highest: the largest file and the most edge cases | golden unchanged; a look at every test setup in the preview |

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
3. Go through all six steps, or stop after 1 to 3 and see?
