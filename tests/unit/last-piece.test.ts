import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	type Game,
	lastPiece,
	pieceOnBoard,
	startGame,
	stepGame,
} from "../../src/core/game";
import { lastEntry } from "../../src/render/motion/last-entry";

// Designer, 2026-12-18: "I want them to enter in a way even partially, and then lose".
function over(columns: number, rows: number): Game {
	let game = startGame({
		columns,
		rows,
		ticksPerRow: 8,
		softDrop: 8,
		hiddenRows: 2,
		maxLifts: 15,
	});
	while (game.piece) {
		expect(lastPiece(game)).toBeNull();
		game = stepGame(game);
	}
	return game;
}

describe("the piece that ends the game", () => {
	test("on every size some of it is inside the board, and it's never over it all", () => {
		for (let columns = 4; columns <= 14; columns++)
			for (let rows = 3; rows <= 20; rows++) {
				const game = over(columns, rows);
				const last = lastPiece(game);
				if (!last) throw new Error("no last piece");
				const lowest = Math.max(...pieceOnBoard(last).map(({ y }) => y));
				expect(lowest, `${columns} x ${rows}`).toBeGreaterThanOrEqual(0);
			}
	});

	test("it fades and grows in, and ends at rest", () => {
		expect(lastEntry(0, 1.3, config).opacity).toBe(0);
		expect(lastEntry(0, 1.3, config).lift).toBeCloseTo(1.3);
		expect(lastEntry(10_000, 1.3, config)).toEqual({
			soft: null,
			lift: 0,
			size: 1,
			opacity: 1,
		});
	});
});
