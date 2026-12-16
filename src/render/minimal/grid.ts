import type { Rect } from "./layout";

export interface Point {
	readonly x: number;
	readonly y: number;
}

/**
 * The dotted lines between cells, like the dotted orbit in Breakout Orbit.
 * There are none on the outer edge, and crossings get one dot.
 */
export function gridDots(
	cells: Rect,
	columns: number,
	rows: number,
	dotsPerCell: number,
): Point[] {
	const across = columns * dotsPerCell;
	const down = rows * dotsPerCell;
	const stepX = cells.width / across;
	const stepY = cells.height / down;
	const dots: Point[] = [];

	for (let column = 1; column < columns; column++) {
		for (let j = 1; j < down; j++) {
			dots.push({
				x: cells.x + column * dotsPerCell * stepX,
				y: cells.y + j * stepY,
			});
		}
	}
	for (let row = 1; row < rows; row++) {
		for (let i = 1; i < across; i++) {
			if (i % dotsPerCell === 0) continue; // the crossing is already drawn
			dots.push({
				x: cells.x + i * stepX,
				y: cells.y + row * dotsPerCell * stepY,
			});
		}
	}
	return dots;
}
