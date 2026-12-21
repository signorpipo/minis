import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with
// cubes at both sides, and one long upright line, and only long bars to come, so
// Space alone clears one line each time, through pieces that reach into the rows above.
// Then they come back. Pieces longer than any real one are fine here.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I"];

const HOLE = 4; // as wide as the I
const ROOM = 3; // rows kept free above
/** A short board, so a piece is soon down. */
export const TEST_ROWS = 7;

/** A board wide enough for the hole, a cube on each side and one long line. */
export const TEST_COLUMNS = 9;

/** Cubes two cells wide, stacked, from `from` going `way`; the rest of the row is a line. */
function stackedCubes(
	from: number,
	count: number,
	way: 1 | -1,
	rows: number,
): Cell[][] {
	const bodies: Cell[][] = [];
	for (let pair = 0; pair < Math.floor(count / 2); pair++) {
		const x = from + way * pair * 2;
		const xs = way === 1 ? [x, x + 1] : [x - 1, x];
		for (let top = ROOM; top < rows; top += 2) {
			const height = Math.min(2, rows - top);
			bodies.push(
				xs.flatMap((cx) =>
					Array.from({ length: height }, (_, i) => ({ x: cx, y: top + i })),
				),
			);
		}
	}
	// A column left over has no cube to stand in: it is one long line.
	if (count % 2 === 1) {
		const x = from + way * (count - 1);
		bodies.push(
			Array.from({ length: rows - ROOM }, (_, i) => ({ x, y: ROOM + i })),
		);
	}
	return bodies;
}

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const right = columns - HOLE - left;
	const bodies = [
		// Cubes from the outer edge in, so a leftover long line stands by the hole.
		...stackedCubes(0, left, 1, rows),
		...stackedCubes(columns - 1, right, -1, rows),
	];
	return { ...game, bodies };
}
