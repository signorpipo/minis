import { describe, expect, test } from "vitest";
import {
	SAMPLE_PILE,
	SAMPLE_SHOWN,
	sampleBodies,
} from "../../src/app/sample-shapes";
import { PIECE_TYPES } from "../../src/core/pieces";

// The standing shapes are only an example, but they must still obey the game's rules.
const COLUMNS = 10;
const ROWS = 14;
const all = sampleBodies();
const pile = all.slice(SAMPLE_SHOWN.length);
const key = (x: number, y: number) => `${x},${y}`;

describe("the standing shapes", () => {
	test("all seven are shown as they appear", () => {
		expect(SAMPLE_SHOWN.map((piece) => piece.type).sort()).toEqual(
			[...PIECE_TYPES].sort(),
		);
		for (const piece of SAMPLE_SHOWN) expect(piece.turn).toBe(0);
	});

	test("the pile has all seven, turned in different ways", () => {
		expect(new Set(SAMPLE_PILE.map((piece) => piece.type)).size).toBe(7);
		expect(
			new Set(SAMPLE_PILE.map((piece) => piece.turn)).size,
		).toBeGreaterThan(2);
	});

	test("nothing overlaps or leaves the board", () => {
		const used = new Set(all.flat().map(({ x, y }) => key(x, y)));
		expect(used.size).toBe(all.length * 4);
		for (const { x, y } of all.flat()) {
			expect(x >= 0 && x < COLUMNS && y >= 0 && y < ROWS).toBe(true);
		}
	});

	test("nothing in the pile floats", () => {
		const cells = pile.flat();
		for (const body of pile) {
			const held = body.some(
				({ x, y }) =>
					y + 1 === ROWS ||
					(cells.some((cell) => cell.x === x && cell.y === y + 1) &&
						!body.some((cell) => cell.x === x && cell.y === y + 1)),
			);
			expect(held).toBe(true);
		}
	});

	test("no row is full: it would have cleared", () => {
		for (let y = 0; y < ROWS; y++) {
			expect(all.flat().filter((cell) => cell.y === y).length).toBeLessThan(
				COLUMNS,
			);
		}
	});
});
