import { expect, test } from "vitest";
import { TEST_ORDER, withTestRows } from "../../src/app/test-board";
import { startGame, stepGame } from "../../src/core/game";

test.each([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])(
	"%i wide: just dropping clears one, one, then two lines at a time",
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
		const lines = TEST_ORDER.map(() => {
			const before = game.lines;
			game = stepGame(game, null, 0, 0, true);
			return game.lines - before;
		});
		expect(lines).toEqual([1, 1, 2, 2, 2]);
		expect(game.bodies).toEqual([]);
	},
);
