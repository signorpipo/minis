import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import { cosine } from "./ease";

const PERCENT = 100;

export interface Size {
	readonly width: number;
	readonly height: number;
}

const REST: Size = { width: 1, height: 1 };

/** Eases from one value to another, at no speed at both ends: no corner. */
function swing(from: number, to: number, done: number): number {
	return from + (to - from) * cosine(done);
}

/** Down into the squash, giving way as it goes: slowest at the deepest point. */
function sinkIn(done: number): number {
	return Math.sin((Math.PI * done) / 2);
}

/** How squashed it is `ms` in: 1 at the peak, a little under 0 as it springs back. */
export function squishStrength(
	ms: number,
	lengthMs: number,
	{ squishPeak, squishBounce, squishBounceAt }: Config["motion"],
): number {
	if (ms <= 0 || ms >= lengthMs) return 0;
	const peak = squishPeak.value / PERCENT;
	const at = ms / lengthMs;
	if (at < peak) return sinkIn(at / peak);
	const back = (at - peak) / (1 - peak);
	const past = -squishBounce.value / PERCENT;
	const turn = squishBounceAt.value / PERCENT;
	if (back < turn) return swing(1, past, back / turn);
	return swing(past, 0, (back - turn) / (1 - turn));
}

/** The same for what is pressed on: it comes back without going past. */
export function pressStrength(
	ms: number,
	lengthMs: number,
	{ squishPeak }: Config["motion"],
): number {
	if (ms <= 0 || ms >= lengthMs) return 0;
	const peak = squishPeak.value / PERCENT;
	const at = ms / lengthMs;
	if (at < peak) return sinkIn(at / peak);
	return swing(1, 0, (at - peak) / (1 - peak));
}

/**
 * A piece's size `ms` after it reached a cell: squashed on its bottom edge,
 * then back with a tiny overshoot, exactly at rest after `lengthMs`.
 */
export function stepSquish(
	ms: number,
	lengthMs: number,
	cells: readonly Cell[],
	{ look, motion }: Pick<Config, "look" | "motion">,
): Size {
	if (ms <= 0 || ms >= lengthMs) return REST;

	return squashed(squishStrength(ms, lengthMs, motion), cells, {
		look,
		motion,
	});
}

/** A piece's size at that strength of squash, 1 being the most. */
export function squashed(
	strength: number,
	cells: readonly Cell[],
	{ look, motion }: Pick<Config, "look" | "motion">,
): Size {
	// It never covers a neighbour (GAME_DESIGN.md). Squashing lowers an overhang,
	// so that may use the gap under it, and no more. Widening may use the piece's
	// own half of the gap on each side, and no more.
	const gap = look.pieceGap.value / PERCENT;
	const bottom = Math.max(...cells.map(({ y }) => y + 1));
	let hang = 0;
	for (const { x, y } of cells) {
		if (!cells.some((cell) => cell.x === x && cell.y === y + 1)) {
			hang = Math.max(hang, bottom - (y + 1));
		}
	}
	const xs = cells.map(({ x }) => x);
	const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;

	const wanted = motion.squish.value / PERCENT;
	const down = hang > 0 ? Math.min(wanted, gap / hang) : wanted;
	const out = Math.min(wanted, gap / across);
	return { width: 1 + out * strength, height: 1 - down * strength };
}
