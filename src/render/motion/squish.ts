import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";

const PERCENT = 100;
const BACK = 1.70158; // the usual "back" curve: about 10% past, then settles

export interface Size {
	readonly width: number;
	readonly height: number;
}

const REST: Size = { width: 1, height: 1 };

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

	const peak = motion.squishPeak.value / PERCENT;
	const at = ms / lengthMs;
	let strength: number;
	if (at < peak) {
		strength = 1 - (1 - at / peak) ** 2;
	} else {
		const back = (at - peak) / (1 - peak) - 1;
		strength = -((BACK + 1) * back ** 3 + BACK * back ** 2);
	}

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
