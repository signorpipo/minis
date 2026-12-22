import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import { clamp01 } from "../curves/ease";
import { squishStrength } from "../curves/squish";

const PERCENT = 100;

export interface SideSquash {
	/** In cells, to the right. */
	readonly aside: number;
	readonly width: number;
	readonly height: number;
	/** How squashed, from 0 to 1. It leaves less room to widen. */
	readonly strength: number;
}

const REST: SideSquash = { aside: 0, width: 1, height: 1, strength: 0 };

/** The squash of a step turned on its side, against the edge it was heading for. */
export function sideSquash(
	ms: number,
	side: number,
	cells: readonly Cell[],
	{ look, motion }: Pick<Config, "look" | "motion">,
): SideSquash {
	if (!side) return REST;
	const strength = squishStrength(ms, motion.sideSquishTime.value, motion);
	if (strength === 0) return REST;

	const gap = look.pieceGap.value / PERCENT;
	const xs = cells.map(({ x }) => x);
	const left = Math.min(...xs);
	const right = Math.max(...xs) + 1;
	// An edge inside the shape that faces that way may use the gap, and no more.
	let most = motion.sideSquish.value / PERCENT;
	for (const { x, y } of cells) {
		if (cells.some((cell) => cell.x === x + side && cell.y === y)) continue;
		const inward = side > 0 ? right - (x + 1) : x - left;
		if (inward > 0) most = Math.min(most, gap / inward);
	}
	const ys = cells.map(({ y }) => y);
	const tall = Math.max(...ys) - Math.min(...ys) + 1 - gap;
	const squash = most * strength;
	return {
		// The leading edge stays where it is.
		aside: (side * squash * (right - left - gap)) / 2,
		width: 1 - squash,
		// Taller by no more than its own half of the gap above.
		height: 1 + Math.min(most, gap / 2 / tall) * strength,
		strength: clamp01(strength),
	};
}
