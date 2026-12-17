import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { toTicks } from "../../src/config/ticks";
import {
	type Game,
	pieceOnBoard,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";

// The values these tests rely on, so tuning a default doesn't break them.
const RULES = { columns: 10, rows: 14, ticksPerRow: 48 };

function play(game: Game, ticks: number): Game {
	let next = game;
	for (let i = 0; i < ticks; i++) next = stepGame(next);
	return next;
}

function picture({ piece, rules }: Game): string[] {
	const cells = pieceOnBoard(piece);
	return Array.from({ length: rules.rows }, (_, y) =>
		Array.from({ length: rules.columns }, (_, x) =>
			cells.some((cell) => cell.x === x && cell.y === y) ? "X" : ".",
		).join(""),
	);
}

describe("a piece falls", () => {
	// biome-ignore format: one piece per line, so it reads as pictures.
	test.each([
		["I", "...XXXX...", ".........."],
		["O", "....XX....", "....XX...."],
		["T", "....X.....", "...XXX...."],
		["S", "....XX....", "...XX....."],
		["Z", "...XX.....", "....XX...."],
		["J", "...X......", "...XXX...."],
		["L", ".....X....", "...XXX...."],
	] as const)("%s appears in view, centred to the left", (type, top, second) => {
		expect(picture(startGame(RULES, type)).slice(0, 2)).toEqual([top, second]);
	});

	test("a T waits a whole row's time, then drops exactly one cell", () => {
		const start = startGame(RULES, "T");
		expect(picture(play(start, 47))).toEqual(picture(start));
		expect(picture(play(start, 48)).slice(0, 4)).toEqual([
			"..........",
			"....X.....",
			"...XXX....",
			"..........",
		]);
	});

	test("every step of a whole fall lands on its exact tick", () => {
		let game = startGame(RULES, "T");
		for (let tick = 1; tick <= 700; tick++) {
			game = stepGame(game);
			expect(game.piece.y, `tick ${tick}`).toBe(
				Math.min(12, Math.floor(tick / 48)),
			);
		}
	});

	test("a T rests on the floor and stays", () => {
		const landed = play(startGame(RULES, "T"), 576);
		expect(picture(landed).slice(-2)).toEqual(["....X.....", "...XXX...."]);
		expect(stepGame(landed)).toBe(landed);
	});

	test.each(
		PIECE_TYPES.flatMap((type) =>
			[6, 10, 14].flatMap((columns) =>
				[12, 14, 16].flatMap((rows) =>
					[1, 6, 48].map((ticks) => [type, columns, rows, ticks] as const),
				),
			),
		),
	)(
		"%s on %i x %i at %i ticks a row stays inside, one cell at a time",
		(type, columns, rows, ticksPerRow) => {
			let game = startGame({ columns, rows, ticksPerRow }, type);
			for (let tick = 0; tick < rows * ticksPerRow + 2; tick++) {
				const before = game.piece;
				game = stepGame(game);
				expect(game.piece.x).toBe(before.x);
				expect([0, 1]).toContain(game.piece.y - before.y);
				for (const { x, y } of pieceOnBoard(game.piece)) {
					expect(x >= 0 && x < columns && y >= 0 && y < rows).toBe(true);
				}
			}
			const lowest = Math.max(...pieceOnBoard(game.piece).map(({ y }) => y));
			expect(lowest).toBe(rows - 1);
		},
	);

	test("seconds in config become whole ticks", () => {
		expect(toTicks(0.8)).toBe(48);
		expect(toTicks(0.17)).toBe(10);
		expect(toTicks(0.001)).toBe(1);
		expect(toTicks(config.speed.fallTime.value)).toBe(48); // GAME_DESIGN.md, level 0
	});
});
