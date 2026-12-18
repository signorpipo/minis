import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with
// tall upright pieces at both sides and only long bars to come, so Space alone
// clears one line each time, through pieces that reach into the rows above.
// Then they come back. Pieces longer than any real one are fine here.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I"];

const HOLE = 4; // as wide as the I
const ROOM = 3; // rows kept free above
/** A short board, so a piece is soon down. */
export const TEST_ROWS = 7;

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const bodies: Cell[][] = [];
	for (let x = 0; x < columns; x++) {
		if (x >= left && x < left + HOLE) continue;
		bodies.push(
			Array.from({ length: rows - ROOM }, (_, i) => ({ x, y: ROOM + i })),
		);
	}
	return { ...game, bodies };
}
