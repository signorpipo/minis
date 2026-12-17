import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";

const PERCENT = 100;

/**
 * How many cells higher a new piece is first drawn, so that it falls in from
 * behind the board's top edge, `edge` cells above the first row. None if a
 * body is in the way: the picture never passes over one.
 */
export function entryLift(
	cells: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	edge: number,
	look: Config["look"],
): number {
	const blocked = bodies.some((body) =>
		body.some(({ x, y }) => cells.some((cell) => cell.x === x && y < cell.y)),
	);
	if (blocked) return 0;
	const halfGap = look.pieceGap.value / PERCENT / 2;
	return Math.max(...cells.map(({ y }) => y + 1)) - halfGap + edge;
}
