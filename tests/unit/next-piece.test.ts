import { Graphics } from "pixi.js";
import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { PIECE_TYPES, pieceCells } from "../../src/core/pieces";
import { drawNextPiece } from "../../src/render/minimal/next-piece";

const BOX = { x: 100, y: 20, width: 300, height: 60 };
const SIZE = 20;

describe.each(PIECE_TYPES)("the next piece, %s", (type) => {
	const shape = new Graphics();
	const marks = new Graphics();
	const cells = pieceCells(type, 0);
	drawNextPiece(shape, marks, cells, BOX, SIZE, 1, config, "light");
	const left = Math.min(...cells.map((cell) => cell.x));
	const top = Math.min(...cells.map((cell) => cell.y));
	const columns = Math.max(...cells.map((cell) => cell.x)) - left + 1;
	const rows = Math.max(...cells.map((cell) => cell.y)) - top + 1;
	const x0 = BOX.x + (BOX.width - columns * SIZE) / 2;
	const y0 = BOX.y + (BOX.height - rows * SIZE) / 2;
	const filled = (x: number, y: number) =>
		shape.containsPoint({
			x: x0 + (x - left) * SIZE,
			y: y0 + (y - top) * SIZE,
		});

	test("is one fused shape, with no gap between its own cells", () => {
		for (const { x, y } of cells) {
			expect(filled(x + 0.5, y + 0.5)).toBe(true);
			if (cells.some((cell) => cell.x === x + 1 && cell.y === y)) {
				expect(filled(x + 1, y + 0.5)).toBe(true);
			}
			if (cells.some((cell) => cell.x === x && cell.y === y + 1)) {
				expect(filled(x + 0.5, y + 1)).toBe(true);
			}
		}
	});

	test("keeps the cell marks", () => {
		expect(marks.getLocalBounds().width).toBeGreaterThan(0);
	});
});
