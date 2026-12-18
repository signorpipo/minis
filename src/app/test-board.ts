import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with rows
// that each piece completes when dropped as it appears, so Space alone clears
// one line twice, then two at once three times. Then the rows come back.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I", "I", "O", "O", "O"];

/** How wide the hole in each row is, from the top. Narrower ones go below. */
const HOLES = [4, 4, 2, 2, 2, 2, 2, 2];

/** One row, on both sides of the hole the piece appears over. */
function row(y: number, hole: number, columns: number): Cell[][] {
	const left = Math.floor((columns - hole) / 2);
	const run = (from: number, to: number): Cell[] =>
		Array.from({ length: to - from }, (_, i) => ({ x: from + i, y }));
	return [run(0, left), run(left + hole, columns)].filter((b) => b.length > 0);
}

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const top = rows - HOLES.length;
	const bodies = HOLES.flatMap((hole, i) => row(top + i, hole, columns));
	return { ...game, bodies };
}
