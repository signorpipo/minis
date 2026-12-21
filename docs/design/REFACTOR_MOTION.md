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
