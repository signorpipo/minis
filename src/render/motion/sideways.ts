import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import { glideLift } from "./glide";
import { squishStrength } from "./squish";

const PERCENT = 100;

export interface SidePose {
	/** In cells, to the right. */
	readonly aside: number;
	readonly width: number;
	readonly height: number;
	/** How squashed, from 0 to 1. It leaves less room to widen. */
	readonly strength: number;
}

const REST: SidePose = { aside: 0, width: 1, height: 1, strength: 0 };

/** How many cells behind it's drawn, `ms` after moving a cell toward `side`. */
export function sideGlide(
	ms: number,
	side: number,
	{ sideGlideTime }: Config["motion"],
): number {
	const behind = glideLift(ms, sideGlideTime.value);
	return behind === 0 ? 0 : -side * behind;
}

/**
 * How squashed it is sideways. It squashes when it gets there. The next move
 * lets go of what's left (`carried`) on its way, so a held arrow doesn't pop.
 */
export function sideStrength(
	ms: number,
	carried: number,
	motion: Config["motion"],
): number {
	const glide = motion.sideGlideTime.value;
	if (ms < glide) return carried * glideLift(ms, glide);
	return squishStrength(ms - glide, motion.sideSquishTime.value, motion);
}

/**
 * A move sideways: a short glide, then the squash of a step turned on its
 * side, against the edge it was heading for.
 */
export function sidePose(
	ms: number,
	side: number,
	carried: number,
	cells: readonly Cell[],
	{ look, motion }: Pick<Config, "look" | "motion">,
): SidePose {
	if (!side) return REST;
	const glide = sideGlide(ms, side, motion);
	const strength = sideStrength(ms, carried, motion);
	if (strength === 0) return { ...REST, aside: glide };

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
		aside: glide + (side * squash * (right - left - gap)) / 2,
		width: 1 - squash,
		// Taller by no more than its own half of the gap above.
		height: 1 + Math.min(most, gap / 2 / tall) * strength,
		strength: Math.min(1, Math.max(0, strength)),
	};
}
