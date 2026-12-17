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
 * With `landedOn` it's the bigger squash of touching down, and an overhang
 * with nothing under it may sink further.
 */
export function stepSquish(
	ms: number,
	lengthMs: number,
	cells: readonly Cell[],
	{ look, motion }: Pick<Config, "look" | "motion">,
	landedOn?: readonly Cell[],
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
	let most = Number.POSITIVE_INFINITY;
	for (const { x, y } of cells) {
		const hang = bottom - (y + 1);
		if (hang === 0 || cells.some((cell) => cell.x === x && cell.y === y + 1))
			continue;
		// The empty cells under the overhang, down to the piece's bottom edge.
		let empty = 0;
		while (
			landedOn &&
			empty < hang &&
			!landedOn.some((cell) => cell.x === x && cell.y === y + 1 + empty)
		) {
			empty++;
		}
		most = Math.min(most, (gap + empty) / hang);
	}
	const xs = cells.map(({ x }) => x);
	const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;

	const setting = landedOn ? motion.landSquish : motion.squish;
	const wanted = setting.value / PERCENT;
	const down = Math.min(wanted, most);
	const out = Math.min(wanted, gap / across);
	return { width: 1 + out * strength, height: 1 - down * strength };
}
