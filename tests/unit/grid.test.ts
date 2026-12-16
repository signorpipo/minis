import { describe, expect, test } from "vitest";
import { gridDots } from "../../src/render/minimal/grid";

const cells = { x: 20, y: 30, width: 500, height: 700 };
const dots = gridDots(cells, 10, 14, 5);
const near = (value: number, target: number) => Math.abs(value - target) < 1e-6;

describe("cell lines", () => {
	test("there is a line between each pair of columns and each pair of rows", () => {
		for (let column = 1; column < 10; column++) {
			expect(dots.filter((dot) => near(dot.x, 20 + column * 50))).toHaveLength(
				69,
			);
		}
		for (let row = 1; row < 14; row++) {
			expect(dots.filter((dot) => near(dot.y, 30 + row * 50))).toHaveLength(49);
		}
	});

	test("every dot sits on a line between cells", () => {
		for (const { x, y } of dots) {
			const onColumn = near((x - 20) / 50, Math.round((x - 20) / 50));
			const onRow = near((y - 30) / 50, Math.round((y - 30) / 50));
			expect(onColumn || onRow).toBe(true);
		}
	});

	test("nothing is drawn on the outer edge", () => {
		for (const { x, y } of dots) {
			expect(x).toBeGreaterThan(20.001);
			expect(x).toBeLessThan(519.999);
			expect(y).toBeGreaterThan(30.001);
			expect(y).toBeLessThan(729.999);
		}
	});

	test("no dot is drawn twice", () => {
		const unique = new Set(
			dots.map(({ x, y }) => `${x.toFixed(3)},${y.toFixed(3)}`),
		);
		expect(unique.size).toBe(dots.length);
	});
});
