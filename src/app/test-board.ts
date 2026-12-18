import type { Game } from "../core/game";
import type { Cell } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with a
// bottom row that the first piece, dropped as it appears, completes.
// Delete this file, and its use in main.ts, when the designer is done with it.

const HOLE = 4; // as wide as the I, which comes first

export function withTestRow(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const bottom = rows - 1;
	/** A stretch of the row, with a cell standing on its outer end. */
	const side = (from: number, to: number, end: number): Cell[] =>
		from < to
			? [
					{ x: end, y: bottom - 1 },
					...Array.from({ length: to - from }, (_, i) => ({
						x: from + i,
						y: bottom,
					})),
				]
			: [];
	const bodies = [
		side(0, left, 0),
		side(left + HOLE, columns, columns - 1),
	].filter((body) => body.length > 0);
	return { ...game, bodies };
}
