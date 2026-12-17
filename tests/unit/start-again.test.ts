import { expect, test } from "vitest";
import { StartAgain } from "../../src/app/start-again";
import { startGame } from "../../src/core/game";

test("a full board waits exactly a second, then empties, every time", () => {
	const start = startGame({
		columns: 10,
		rows: 14,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: 2,
		maxLifts: 15,
	});
	const again = new StartAgain(60);
	let game = start;
	for (let round = 0; round < 3; round++) {
		while (game.piece) game = again.step(game);
		const full = game;
		for (let tick = 1; tick < 60; tick++) {
			game = again.step(game);
			expect(game, `${tick} ticks full`).toBe(full);
		}
		game = again.step(game);
		expect(game).toEqual(start);
	}
});
