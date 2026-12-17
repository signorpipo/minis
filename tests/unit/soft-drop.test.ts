import { describe, expect, test } from "vitest";
import { softDropUnits } from "../../src/config/ticks";
import {
	canFall,
	type Down,
	type Game,
	startGame,
	stepGame,
} from "../../src/core/game";

// The values these tests rely on: 20 times faster, up to 60 rows a second.
const start = (ticksPerRow: number, rows = 14): Game =>
	startGame(
		{
			columns: 10,
			rows,
			ticksPerRow,
			softDrop: softDropUnits(ticksPerRow, 20, 60),
			hiddenRows: 2,
			maxLifts: 15,
		},
		["T"],
	);

function play(game: Game, ticks: number, down: Down): Game {
	let next = game;
	for (let i = 0; i < ticks; i++) next = stepGame(next, down);
	return next;
}

describe("soft drop", () => {
	test("a press drops a cell at once", () => {
		expect(stepGame(start(48), "pressed").piece?.y).toBe(1);
	});

	// The ten levels of GAME_DESIGN.md.
	test.each([48, 38, 30, 24, 19, 15, 12, 10, 8, 6])(
		"held, it is exact at %i ticks a row",
		(ticksPerRow) => {
			const speed = Math.min(20, ticksPerRow); // at most a row a tick
			const game = play(start(ticksPerRow, 900), 600, "held");
			expect(game.piece?.y).toBe(Math.floor((600 * speed) / ticksPerRow));
		},
	);

	test("it stops on what it hits, and takes a whole step to lock there", () => {
		let game = start(48);
		while (canFall(game)) game = stepGame(game, "held");
		expect(game.piece?.y).toBe(12);
		game = play(game, 47, "held");
		expect(game.bodies).toHaveLength(0);
		game = stepGame(game, "held");
		expect(game.bodies).toHaveLength(1);
	});

	test("a press on the floor doesn't push it through", () => {
		let game = start(48);
		while (canFall(game)) game = stepGame(game, "held");
		expect(stepGame(game, "pressed").piece?.y).toBe(12);
	});

	test("let go, it goes back to the normal speed", () => {
		const game = stepGame(start(48), "pressed");
		expect(play(game, 47, null).piece?.y).toBe(1);
		expect(play(game, 48, null).piece?.y).toBe(2);
	});
});
