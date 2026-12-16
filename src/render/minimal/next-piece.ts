import type { Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import type { Theme } from "./board-view";
import { addBody, strokeSeams } from "./body-shape";
import type { Rect } from "./layout";

/** Draws the next piece in the middle of a box, like the pieces on the board. */
export function drawNextPiece(
	shape: Graphics,
	marks: Graphics,
	cells: readonly Cell[],
	box: Rect,
	size: number,
	scale: number,
	config: Config,
	theme: Theme,
): void {
	shape.clear();
	marks.clear();
	if (cells.length === 0) return;

	const xs = cells.map((cell) => cell.x);
	const ys = cells.map((cell) => cell.y);
	const left = Math.min(...xs);
	const top = Math.min(...ys);
	const width = (Math.max(...xs) - left + 1) * size;
	const height = (Math.max(...ys) - top + 1) * size;
	const origin = {
		x: box.x + (box.width - width) / 2 - left * size,
		y: box.y + (box.height - height) / 2 - top * size,
	};
	addBody(shape, marks, cells, origin, size, config, theme);
	strokeSeams(marks, scale, config, theme);
}
