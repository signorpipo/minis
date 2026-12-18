import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with
// squares stacked at both sides and only long bars to come, so Space alone
// clears one line each time. Then the squares come back.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I"];

const HOLE = 4; // as wide as the I
const ROOM = 4; // rows kept free above

/** A block of cells, from its top left corner. */
function block(x: number, y: number, width: number): Cell[] {
	return Array.from({ length: width * 2 }, (_, i) => ({
		x: x + (i % width),
		y: y + Math.floor(i / width),
	}));
}

/** Two rows of one side: squares, and an upright pair for an odd column. */
function side(from: number, to: number, y: number): Cell[][] {
	const blocks: Cell[][] = [];
	for (let x = from; x < to; x += 2)
		blocks.push(block(x, y, Math.min(2, to - x)));
	return blocks;
}

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const bodies: Cell[][] = [];
	for (let y = rows - 2; y >= ROOM; y -= 2)
		bodies.push(...side(0, left, y), ...side(left + HOLE, columns, y));
	return { ...game, bodies };
}
