import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import { type Edges, isClear, type Point } from "./clearance";

const QUARTER = Math.PI / 2;
const SAMPLES = 8; // along the swing, to see that all of it has room

/** A turn on screen: it starts as the old shape, where that was drawn. */
export interface Swing {
	/** Radians, clockwise, against the new shape. */
	readonly angle: number;
	/** In cells, against the new place. */
	readonly aside: number;
	readonly lift: number;
}

/** How much of the swing is left, `ms` in: quick at first, gentle at the end. */
export function swingLeft(ms: number, { turnTime }: Config["motion"]): number {
	const length = turnTime.value;
	return ms >= length ? 0 : (1 - Math.max(0, ms) / length) ** 2;
}

/** The angle to start from, so that a turn begins as the shape it was. */
export function swingStart(spin: number, angleNow: number): number {
	return angleNow - spin * QUARTER;
}

/** Whether the whole swing has room. If not, the shape changes at once. */
export function swingHasRoom(
	cells: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	about: Point,
	from: Swing,
	gapPercent: number,
	edges: Edges,
): boolean {
	for (let i = 0; i <= SAMPLES; i++) {
		const left = i / SAMPLES;
		const placed = {
			aside: from.aside * left,
			lift: from.lift * left,
			width: 1,
			height: 1,
			angle: from.angle * left,
			about,
		};
		if (!isClear(cells, bodies, placed, gapPercent, edges)) return false;
	}
	return true;
}
