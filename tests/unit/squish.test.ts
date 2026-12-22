import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { PIECE_TYPES, pieceCells, TURNS } from "../../src/core/pieces";
import { stepSquish } from "../../src/render/motion/curves/squish";

// The values these tests rely on.
const values = (squish: number, gap = 12.5) => ({
	look: {
		...config.look,
		pieceGap: { ...config.look.pieceGap, value: gap },
	},
	motion: {
		...config.motion,
		squish: { ...config.motion.squish, value: squish },
		squishPeak: { ...config.motion.squishPeak, value: 30 },
	},
});
const T = pieceCells("T", 0);

describe("the squish on each step", () => {
	test("squashes by the slider's amount, widening only a little", () => {
		const { width, height } = stepSquish(54, 180, T, values(12));
		expect(height).toBeCloseTo(0.88);
		expect(width).toBeGreaterThan(1);
		expect(width).toBeLessThan(1.05);
	});

	test("springs a little past, then ends exactly at rest", () => {
		expect(stepSquish(130, 180, T, values(12)).height).toBeGreaterThan(1);
		for (const ms of [-5, 0, 180, 800, Infinity]) {
			expect(stepSquish(ms, 180, T, values(12))).toEqual({
				width: 1,
				height: 1,
			});
		}
	});

	test("at zero there's none", () => {
		expect(stepSquish(54, 180, T, values(0))).toEqual({ width: 1, height: 1 });
	});

	test.each(
		PIECE_TYPES.flatMap((type) =>
			TURNS.flatMap((turn) =>
				[0, 12.5, 30].map((gap) => [type, turn, gap] as const),
			),
		),
	)("%s turned %i never covers a neighbour, gap %f", (type, turn, gap) => {
		const cells = pieceCells(type, turn);
		const g = gap / 100;
		const bottom = Math.max(...cells.map(({ y }) => y + 1)) - g / 2;
		const xs = cells.map(({ x }) => x);
		const across = Math.max(...xs) - Math.min(...xs) + 1 - g;
		for (let ms = 0; ms <= 180; ms += 3) {
			const { width, height } = stepSquish(ms, 180, cells, values(30, gap));
			expect(((width - 1) * across) / 2).toBeLessThanOrEqual(g / 2 + 1e-9);
			for (const { x, y } of cells) {
				if (cells.some((cell) => cell.x === x && cell.y === y + 1)) continue;
				// The neighbour below starts half a gap into the next cell.
				const under = bottom - (bottom - (y + 1 - g / 2)) * height;
				expect(under).toBeLessThanOrEqual(y + 1 + g / 2 + 1e-9);
			}
		}
	});
});
