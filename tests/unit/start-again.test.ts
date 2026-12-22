import { expect, test } from "vitest";
import { StartAgain } from "../../src/app/start-again";
import { config } from "../../src/config";
import { startGame } from "../../src/core/game";
import { Injection } from "../../src/render/motion/piece/injection";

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

// Designer, 2026-12-21: after losing, the first piece entered in a rush: a new
// game has to start like the first one, with its whole intro.
test("it says when a new game starts, and that one has a whole intro", () => {
	const again = new StartAgain(5);
	let game = startGame({
		columns: 10,
		rows: 14,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: 2,
		maxLifts: 15,
	});
	let restarts = 0;
	for (let tick = 0; tick < 3000 && restarts === 0; tick++) {
		game = again.step(game);
		if (again.restarted) restarts++;
		else expect(again.restarted).toBe(false);
	}
	expect(restarts).toBe(1);
	const intro = new Injection(game).introMs(game, config);
	const first = new Injection(startGame(game.rules, game.order)).introMs(
		game,
		config,
	);
	expect(intro).toBeGreaterThan(300);
	expect(intro).toBe(first);
});
