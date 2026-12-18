import { describe, expect, test } from "vitest";
import {
	nextAppears,
	pieceOnBoard,
	startGame,
	stepGame,
} from "../../src/core/game";

// Designer, 2026-12-18: "pretend you have another line", and it enters as a normal piece.
const rules = (columns: number, rows: number) => ({
	columns,
	rows,
	ticksPerRow: 8,
	softDrop: 8,
	hiddenRows: 2,
	maxLifts: 15,
});

describe("a piece with no room", () => {
	test("starts a line higher, with its lowest row inside", () => {
		// 6 rows: I, O and T take five, so the S has one line left.
		let game = startGame(rules(10, 6));
		while (game.bodies.length < 3) game = stepGame(game);
		if (!game.piece) throw new Error("it didn't appear");
		const ys = pieceOnBoard(game.piece).map(({ y }) => y);
		expect([Math.min(...ys), Math.max(...ys)]).toEqual([-1, 0]);
	});

	test("on every size: it's promised, it's partly inside, and the game ends", () => {
		for (let columns = 4; columns <= 14; columns++)
			for (let rows = 3; rows <= 20; rows++) {
				let game = startGame(rules(columns, rows));
				for (let tick = 0; game.piece && tick < 5000; tick++) {
					const promised = nextAppears(game);
					const before = game;
					game = stepGame(game);
					if (game.bodies !== before.bodies)
						expect(game.piece).toEqual(promised);
					if (game.piece)
						expect(pieceOnBoard(game.piece).some(({ y }) => y >= 0)).toBe(true);
				}
				expect(game.piece, `${columns} x ${rows}`).toBeNull();
			}
	});
});
