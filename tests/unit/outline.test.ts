import { describe, expect, test } from "vitest";
import {
	type Cell,
	PIECE_TYPES,
	pieceCells,
	TURNS,
} from "../../src/core/pieces";
import type { Point } from "../../src/render/minimal/grid";
import {
	insetLoop,
	seams,
	traceOutline,
} from "../../src/render/minimal/outline";

function area(loop: readonly Point[]): number {
	let twice = 0;
	loop.forEach((a, i) => {
		const b = loop[(i + 1) % loop.length] as Point;
		twice += a.x * b.y - b.x * a.y;
	});
	return twice / 2;
}

function inside(
	loops: readonly (readonly Point[])[],
	x: number,
	y: number,
): boolean {
	let crossings = 0;
	for (const loop of loops) {
		loop.forEach((a, i) => {
			const b = loop[(i + 1) % loop.length] as Point;
			if (a.y > y === b.y > y) return;
			if (x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) crossings++;
		});
	}
	return crossings % 2 === 1;
}

function cellsOf(...rows: string[]): Cell[] {
	return rows.flatMap((row, y) =>
		[...row].flatMap((c, x) => (c === "X" ? [{ x, y }] : [])),
	);
}

const rotations = PIECE_TYPES.flatMap((type) =>
	TURNS.map((turn) => ({ type, turn })),
);
const INSET = 0.0625;

describe.each(rotations)(
	"outline of $type turned $turn times",
	({ type, turn }) => {
		const cells = pieceCells(type, turn);
		const loops = traceOutline(cells);
		const drawn = loops.map((loop) => insetLoop(loop, INSET));

		test("is one loop around exactly its four cells", () => {
			expect(loops).toHaveLength(1);
			expect(area(loops[0] as Point[])).toBe(4);
			for (let y = -1; y < 5; y++) {
				for (let x = -1; x < 5; x++) {
					const filled = cells.some((cell) => cell.x === x && cell.y === y);
					expect(inside(loops, x + 0.5, y + 0.5)).toBe(filled);
				}
			}
		});

		test("leaves the gap on every outer edge, and none between its own cells", () => {
			for (const { x, y } of cells) {
				for (const [dx, dy] of [
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1],
				] as const) {
					const own = cells.some(
						(cell) => cell.x === x + dx && cell.y === y + dy,
					);
					const at = (distance: number) =>
						inside(drawn, x + 0.5 + dx * distance, y + 0.5 + dy * distance);
					expect(at(0.5 - INSET - 0.01)).toBe(true);
					expect(at(0.5 - INSET / 2)).toBe(own);
				}
			}
		});

		test("has a seam between each pair of its touching cells", () => {
			// A tetromino has three, except the square, which has four.
			expect(seams(cells, 0.2)).toHaveLength(type === "O" ? 4 : 3);
		});
	},
);

describe("outlines of bigger bodies, after merging", () => {
	test("a hole is a second loop, turning the other way", () => {
		const loops = traceOutline(cellsOf("XXX", "X.X", "XXX"));
		expect(loops.map(area).sort((a, b) => a - b)).toEqual([-1, 9]);
	});

	test("cells that only share a corner are never joined across it", () => {
		const loops = traceOutline(cellsOf("X.", ".X"));
		expect(loops.map(area)).toEqual([1, 1]);
	});
});
