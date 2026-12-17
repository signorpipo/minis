import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";

const PERCENT = 100;

/**
 * The injections to compare, on the panel's "Injection test" slider. Remove
 * the others once the designer has picked one.
 */
export const INJECTION = {
	/** Up while shrinking, out of sight from higher, then out inside. */
	upAndHide: 1,
	/** Up with a squish, then down over the edge. */
	over: 2,
	/** Sinks behind the padding. */
	sink: 3,
} as const;

/**
 * Whether a new piece can be injected: no body is in its way from the board's
 * top edge down to its cells.
 */
export function hasWayIn(
	cells: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
): boolean {
	return !bodies.some((body) =>
		body.some(({ x, y }) => cells.some((cell) => cell.x === x && y < cell.y)),
	);
}

/** How long the injection takes, when a step takes `stepMs`. */
export function entryTime(
	stepMs: number,
	{ enterTime, glideShare, injectHidden, injectStyle }: Config["motion"],
): number {
	const hidden =
		injectStyle.value === INJECTION.upAndHide ? injectHidden.value : 0;
	const share = (stepMs * glideShare.value) / PERCENT;
	return Math.min(enterTime.value + hidden, share);
}
