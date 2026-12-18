import { expect, test } from "vitest";
import { TEST_ORDER, withTestRows } from "../../src/app/test-board";
import { startGame, stepGame } from "../../src/core/game";

test.each([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])(
	"%i wide: just dropping clears one line each time, eleven times",
	(columns) => {
		let game = withTestRows(
			startGame(
				{
					columns,
					rows: 14,
					ticksPerRow: 48,
					softDrop: 20,
					hiddenRows: 2,
					maxLifts: 15,
				},
				TEST_ORDER,
			),
		);
		for (let drop = 1; drop <= 11; drop++) {
			game = stepGame(game, null, 0, 0, true);
			expect(game.lines).toBe(drop);
		}
		expect(game.bodies).toEqual([]);
	},
);
