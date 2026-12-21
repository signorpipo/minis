import { expect, test } from "vitest";
import {
	TEST_COLUMNS,
	TEST_ORDER,
	TEST_ROWS,
	withTestRows,
	withTestTetrominoes,
} from "../../src/app/test-board";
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

test("the dev board has a 3 by 3 piece at each side of the hole", () => {
	const game = withTestRows(
		startGame(
			{
				columns: TEST_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			TEST_ORDER,
		),
	);
	const squares = game.bodies.filter((body) => body.length === 9);
	expect(squares).toHaveLength(2);
	const xs = squares.map((body) => [
		Math.min(...body.map(({ x }) => x)),
		Math.max(...body.map(({ x }) => x)),
	]);
	expect(xs).toContainEqual([0, 2]);
	expect(xs).toContainEqual([TEST_COLUMNS - 3, TEST_COLUMNS - 1]);
});

test("the dev board has each side is filled without gaps, and one bar clears the floor", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: TEST_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			TEST_ORDER,
		),
	);
	expect(game.bodies).toHaveLength(6);
	expect(game.bodies.every((body) => body.length === 4)).toBe(true);
	const cells = game.bodies.flat();
	const keys = new Set(cells.map(({ x, y }) => `${x},${y}`));
	expect(keys.size).toBe(24);
	// Both sides full: three wide and four high.
	for (let y = TEST_ROWS - 4; y < TEST_ROWS; y++) {
		for (const x of [
			0,
			1,
			2,
			TEST_COLUMNS - 3,
			TEST_COLUMNS - 2,
			TEST_COLUMNS - 1,
		])
			expect(keys.has(`${x},${y}`)).toBe(true);
	}
	// Four rows full: four bars clear four lines, and nothing is left.
	for (let drop = 1; drop <= 4; drop++) {
		game = stepGame(game, null, 0, 0, true);
		expect(game.lines).toBe(drop);
	}
	expect(game.bodies).toEqual([]);
});
