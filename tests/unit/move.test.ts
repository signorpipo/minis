import { describe, expect, test } from "vitest";
import {
	canFall,
	type Game,
	pieceOnBoard,
	type Shift,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";

// The values these tests rely on.
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};

function shifted(game: Game, shift: Shift, times = 1): Game {
	let next = game;
	for (let i = 0; i < times; i++) next = stepGame(next, null, shift);
	return next;
}

function lefts(game: Game): number[] {
	return game.piece ? pieceOnBoard(game.piece).map(({ x }) => x) : [];
}

describe("left and right", () => {
	test.each([-1, 1] as const)("one cell at once, toward %i", (shift) => {
		const start = startGame(RULES, ["T"]);
		expect(lefts(shifted(start, shift))).toEqual(
			lefts(start).map((x) => x + shift),
		);
	});

	test.each(PIECE_TYPES)("%s stops at both walls", (type) => {
		const start = startGame(RULES, [type]);
		expect(Math.min(...lefts(shifted(start, -1, 12)))).toBe(0);
		expect(Math.max(...lefts(shifted(start, 1, 12)))).toBe(9);
	});

	test("a body stops it, and it never jumps over one", () => {
		const start = startGame(RULES, ["O"]); // at columns 4 and 5
		const walled = { ...start, bodies: [[{ x: 2, y: 0 }]] };
		expect(Math.min(...lefts(shifted(walled, -1, 8)))).toBe(3);
	});

	test("a move comes before that tick's fall", () => {
		let game = startGame(RULES, ["O"]);
		// Under the O there is ground, beside it there isn't.
		game = { ...game, untilFall: 1, bodies: [[{ x: 5, y: 2 }]] };
		game = stepGame(game, null, -1); // now at columns 3 and 4
		expect(game.piece?.y).toBe(1);
		expect(game.bodies).toHaveLength(1);
	});

	test("sliding off an edge, it keeps falling", () => {
		let game = startGame(RULES, ["O"]);
		game = { ...game, bodies: [[{ x: 5, y: 2 }]] };
		expect(canFall(game)).toBe(false);
		game = shifted(game, -1);
		for (let tick = 0; tick < 48; tick++) game = stepGame(game);
		expect(game.piece?.y).toBe(1);
	});

	test("sliding onto ground gives a whole step before the lock", () => {
		let game = startGame(RULES, ["O"]);
		game = { ...game, untilFall: 2, bodies: [[{ x: 3, y: 2 }]] };
		game = shifted(game, -1); // onto it
		for (let tick = 0; tick < 46; tick++) game = stepGame(game);
		expect(game.bodies).toHaveLength(1);
		for (let tick = 0; tick < 2; tick++) game = stepGame(game);
		expect(game.bodies).toHaveLength(2);
	});

	test("on and off an edge can't stall it", () => {
		let game = startGame(RULES, ["O"]);
		game = { ...game, bodies: [[{ x: 3, y: 2 }]] };
		let ticks = 0;
		// On and off, every few ticks, for as long as it's in the same row.
		while (game.piece?.y === 0 && game.bodies.length === 1 && ticks < 1000) {
			game = stepGame(game, null, ticks % 4 ? 0 : ticks % 8 ? 1 : -1);
			ticks++;
		}
		expect(ticks).toBeLessThanOrEqual(2 * 48);
	});

	test("random moves never break the rules", () => {
		let seed = 7;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		let broken = "";
		for (let run = 0; run < 200 && !broken; run++) {
			let game = startGame({ ...RULES, ticksPerRow: 6, softDrop: 6 });
			let side: Shift = 0;
			for (let tick = 0; tick < 6000 && game.piece && !broken; tick++) {
				if (tick % 9 === 0) side = ([-1, 0, 1] as const)[next(3)] ?? 0;
				game = stepGame(game, null, next(3) ? 0 : side);
				const cells = game.bodies.flat();
				if (game.piece) cells.push(...pieceOnBoard(game.piece));
				const used = new Set(cells.map(({ x, y }) => `${x},${y}`));
				if (used.size !== cells.length) broken = `overlap: ${run}, ${tick}`;
				for (const { x, y } of cells) {
					// Above the top line is allowed: a piece with no room starts there.
					if (x < 0 || x > 9 || y < -2 || y > 13)
						broken = `outside: run ${run}, tick ${tick}`;
				}
			}
			if (game.piece) broken ||= `run ${run} never filled up`;
		}
		expect(broken).toBe("");
	});
});
