import { expect, test } from "vitest";
import {
	BAR_COLUMNS,
	BAR_UP_COLUMNS,
	O_COLUMNS,
	SETUPS,
	T_COLUMNS,
	TEST_COLUMNS,
	TEST_ORDER,
	TEST_ROWS,
	WALL_COLUMNS,
	withTestRows,
	withTestTetrominoes,
	Z_COLUMNS,
} from "../../src/app/test-board";
import { startGame, stepGame } from "../../src/core/game";
import type { PieceType } from "../../src/core/pieces";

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

test("the T, Z and L board: sides full, and one Z fills the floor line", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: Z_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["Z"],
		),
		"step",
	);
	expect(game.bodies).toHaveLength(7);
	const keys = new Set(game.bodies.flat().map(({ x, y }) => `${x},${y}`));
	expect(keys.size).toBe(25);
	// Both sides full: three wide and four high.
	for (let y = TEST_ROWS - 4; y < TEST_ROWS; y++) {
		for (const x of [0, 1, 2, Z_COLUMNS - 3, Z_COLUMNS - 2, Z_COLUMNS - 1])
			expect(keys.has(`${x},${y}`)).toBe(true);
	}
	// The falling Z comes down in line with the hole and completes the floor.
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
});

test("the T, Z and L board with a 4-wide hole: one bar fills the floor line", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: BAR_COLUMNS,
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
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
});

test("the T, Z and L board with a 3-wide hole: one T fills the floor line", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: T_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["T"],
		),
	);
	expect(game.bodies).toHaveLength(6);
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
});

test("the T, Z and L board with a 3-wide hole: a bar of three fills the floor line", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: T_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["I3"],
		),
	);
	expect(game.piece?.type).toBe("I3");
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
});

test("the T turned backward drops its stem into the one hole of a full floor", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: T_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["Tdown"],
		),
		"plugs",
	);
	// The floor is full but for the middle cell.
	const floor = TEST_ROWS - 1;
	const filled = new Set(
		game.bodies
			.flat()
			.filter(({ y }) => y === floor)
			.map(({ x }) => x),
	);
	expect([...Array(T_COLUMNS).keys()].filter((x) => !filled.has(x))).toEqual([
		4,
	]);
	// Its stem fills the floor line, and its bar the line above: two at once.
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(2);
});

test("the T, Z and L board with a 2-wide hole: a square fills two lines", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: O_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["O"],
		),
	);
	expect(game.piece?.type).toBe("O");
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(2);
});

test("a square into the 2-wide hole with a gap in the second row clears one line", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: O_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["O"],
		),
		"gap",
	);
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
});

test("a T turned backward in a 3-wide hole clears the second line, not the floor", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: Z_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["Tdown"],
		),
	);
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(1);
	const floor = TEST_ROWS - 1;
	const cells = game.bodies.flat();
	expect(cells.filter((c) => c.y === floor).length).toBeLessThan(Z_COLUMNS);
});

const dropped = (
	columns: number,
	type: PieceType,
	floor: Parameters<typeof withTestTetrominoes>[1],
	shift: -1 | 0 = 0,
) =>
	stepGame(
		withTestTetrominoes(
			startGame(
				{
					columns,
					rows: TEST_ROWS,
					ticksPerRow: 48,
					softDrop: 20,
					hiddenRows: 2,
					maxLifts: 15,
				},
				[type],
			),
			floor,
		),
		null,
		shift,
		0,
		true,
	);

test("chain: a cell falls into the gap and completes a second line", () => {
	expect(dropped(O_COLUMNS, "O", "hole").lines).toBe(2);
});

test("a bar standing up clears four lines", () => {
	expect(dropped(BAR_UP_COLUMNS, "Ivert", "none").lines).toBe(4);
});

test("a bar standing up clears the floor and the third line, not the second", () => {
	const game = dropped(BAR_UP_COLUMNS, "Ivert", "split");
	expect(game.lines).toBe(2);
	expect(game.bodies.flat().length).toBeGreaterThan(0);
});

test("every setup starts with the piece it names, and has a name", () => {
	for (const setup of SETUPS) {
		const game = withTestTetrominoes(
			startGame(
				{
					columns: setup.columns,
					rows: TEST_ROWS,
					ticksPerRow: 48,
					softDrop: 20,
					hiddenRows: 2,
					maxLifts: 15,
				},
				setup.falling,
			),
			setup.floor,
		);
		expect(setup.name.length).toBeGreaterThan(0);
		expect(game.piece?.type).toBe(setup.falling[0]);
	}
});

test("a bar standing in a one-cell hole of a low floor clears one line", () => {
	const game = dropped(BAR_UP_COLUMNS, "Ivert", "stub");
	expect(game.lines).toBe(1);
	// Only the three cells that stuck out above are left.
	expect(game.bodies.flat()).toHaveLength(3);
});

test("bridge: the piece clears the top row, the shelf falls and completes the floor", () => {
	expect(dropped(T_COLUMNS, "I3", "shelf").lines).toBe(2);
});

test("at the wall: a T moved to the left wall clears one line", () => {
	expect(dropped(WALL_COLUMNS, "T", "wall", -1).lines).toBe(1);
});

test("the long bar lies on a base and clears the second line, not the floor", () => {
	const game = dropped(BAR_COLUMNS, "I", "base");
	expect(game.lines).toBe(1);
	const floor = TEST_ROWS - 1;
	const onFloor = game.bodies.flat().filter((c) => c.y === floor);
	expect(onFloor.length).toBeLessThan(BAR_COLUMNS);
});

// Designer, 2026-12-21: after a second line the piece came in on the second row:
// it had fallen while it was still on its way in. It waits to fall until it is in.
test("a piece that comes after a line first falls later, one that comes after none doesn't", () => {
	const rules = {
		columns: BAR_COLUMNS,
		rows: TEST_ROWS,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: 2,
		maxLifts: 15,
		afterClear: 17,
	};
	const after = (floor: Parameters<typeof withTestTetrominoes>[1]) =>
		stepGame(
			withTestTetrominoes(startGame(rules, ["I", "I"]), floor),
			null,
			0,
			0,
			true,
		);
	expect(after("base").lines).toBe(1);
	expect(after("base").untilFall).toBe(48 + 17);
	// A drop that clears nothing: the usual wait.
	const none = stepGame(startGame(rules, ["I", "I"]), null, 0, 0, true);
	expect(none.lines).toBe(0);
	expect(none.untilFall).toBe(48);
});

test("the topgap board is full but for three cells in the top row, and a bar of three fills them", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: T_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["I3"],
		),
		"topgap",
	);
	const cells = game.bodies.flat();
	expect(cells).toHaveLength(T_COLUMNS * TEST_ROWS - 3);
	expect(
		cells
			.filter(({ y }) => y === 0)
			.map(({ x }) => x)
			.sort(),
	).toEqual([0, 1, 2, 6, 7, 8]);
	game = stepGame(game, null, 0, 0, true);
	// Every other line was full already, so the whole board goes.
	expect(game.lines).toBe(TEST_ROWS);
});

test("the topgapT board has a notch for a T's stem, and a T with its stem down clears the whole board", () => {
	let game = withTestTetrominoes(
		startGame(
			{
				columns: T_COLUMNS,
				rows: TEST_ROWS,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			},
			["Tdown"],
		),
		"topgapT",
	);
	expect(game.bodies.flat()).toHaveLength(T_COLUMNS * TEST_ROWS - 4);
	game = stepGame(game, null, 0, 0, true);
	expect(game.lines).toBe(TEST_ROWS);
});
