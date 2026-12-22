import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";

const PERCENT = 100;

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

/** How long it takes to come out into the board, when a step takes `stepMs`. */
export function entryTime(
	stepMs: number,
	{ enterTime, glideShare }: Config["motion"],
): number {
	return Math.min(enterTime.value, (stepMs * glideShare.value) / PERCENT);
}
