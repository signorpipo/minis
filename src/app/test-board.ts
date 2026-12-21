import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with
// a big square piece at each side (3 by 3), and only long bars to come, so
// Space alone clears one line each time, through pieces that reach into the rows above.
// Then they come back. Pieces longer than any real one are fine here.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I"];

const HOLE = 4; // as wide as the I
const ROOM = 3; // rows kept free above
/** A short board, so a piece is soon down. */
export const TEST_ROWS = 7;

/** Wide and high: each piece at the sides is a square of this many cells. */
const SIDE = 3;

/** A board wide enough for the hole and a square piece on each side. */
export const TEST_COLUMNS = HOLE + 2 * SIDE;

/** Squares stacked from `from` going `way`; a column left over is a long line. */
function stackedSquares(
	from: number,
	count: number,
	way: 1 | -1,
	rows: number,
): Cell[][] {
	const bodies: Cell[][] = [];
	const wide = Math.floor(count / SIDE);
	for (let one = 0; one < wide; one++) {
		const first = from + way * one * SIDE;
		const xs = Array.from({ length: SIDE }, (_, i) => first + way * i);
		for (let top = ROOM; top < rows; top += SIDE) {
			const height = Math.min(SIDE, rows - top);
			bodies.push(
				xs.flatMap((x) =>
					Array.from({ length: height }, (_, i) => ({ x, y: top + i })),
				),
			);
		}
	}
	for (let i = wide * SIDE; i < count; i++) {
		const x = from + way * i;
		bodies.push(
			Array.from({ length: rows - ROOM }, (_, j) => ({ x, y: ROOM + j })),
		);
	}
	return bodies;
}

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const right = columns - HOLE - left;
	const bodies = [
		...stackedSquares(0, left, 1, rows),
		...stackedSquares(columns - 1, right, -1, rows),
	];
	return { ...game, bodies };
}
