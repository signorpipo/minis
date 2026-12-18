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
	test("on every size it has a place that covers nothing", () => {
		for (let columns = 4; columns <= 14; columns++)
			for (let rows = 3; rows <= 20; rows++) {
				const game = over(columns, rows);
				const last = lastPiece(game);
				if (!last) throw new Error("no last piece");
				const taken = new Set(game.bodies.flat().map((c) => `${c.x},${c.y}`));
				for (const { x, y } of pieceOnBoard(last))
					expect(taken.has(`${x},${y}`), `${columns} x ${rows}`).toBe(false);
				expect(last.y).toBeLessThan(0);
			}
	});

	test("it fades and grows in, and ends at rest", () => {
		expect(lastEntry(0, config).opacity).toBe(0);
		expect(lastEntry(10_000, config)).toEqual({
			lift: 0,
			size: 1,
			opacity: 1,
		});
	});
});
