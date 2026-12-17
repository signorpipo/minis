import { expect, test } from "vitest";
import { FallAgain } from "../../src/app/fall-again";
import { startGame } from "../../src/core/game";

test("rests exactly a second on the floor, then falls again, every time", () => {
	const start = startGame({ columns: 10, rows: 14, ticksPerRow: 48 }, "T");
	const loop = new FallAgain(60);
	let game = start;
	for (let round = 0; round < 3; round++) {
		for (let tick = 0; tick < 576; tick++) game = loop.step(game);
		expect(game.piece.y).toBe(12);
		for (let tick = 1; tick < 60; tick++) {
			game = loop.step(game);
			expect(game.piece.y, `${tick} ticks on the floor`).toBe(12);
		}
		game = loop.step(game);
		expect(game).toEqual(start);
	}
});
