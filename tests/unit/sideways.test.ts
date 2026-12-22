import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { PIECE_TYPES, pieceCells, TURNS } from "../../src/core/pieces";
import { sideSquash } from "../../src/render/motion/piece/sideways";

// The values these tests rely on.
const values = (squish: number, gap = 12.5) => ({
	look: { ...config.look, pieceGap: { ...config.look.pieceGap, value: gap } },
	motion: {
		...config.motion,
		sideGlideTime: { ...config.motion.sideGlideTime, value: 50 },
		sideSquish: { ...config.motion.sideSquish, value: squish },
		sideSquishTime: { ...config.motion.sideSquishTime, value: 200 },
		squishPeak: { ...config.motion.squishPeak, value: 35 },
	},
});
const T = pieceCells("T", 0);
const DEEPEST = 70;

describe("moving sideways", () => {
	test("squashes, then ends exactly at rest", () => {
		expect(sideSquash(DEEPEST, 1, T, values(10)).width).toBeCloseTo(0.9);
		for (const ms of [200, 400, Infinity]) {
			expect(sideSquash(ms, 1, T, values(10))).toEqual({
				aside: 0,
				width: 1,
				height: 1,
				strength: 0,
			});
		}
	});

	test("at zero there's none", () => {
		const pose = sideSquash(DEEPEST, 1, T, values(0));
		expect(pose.width).toBe(1);
		expect(pose.aside).toBe(0);
	});

	test.each(
		PIECE_TYPES.flatMap((type) =>
			TURNS.flatMap((turn) =>
				([-1, 1] as const).flatMap((side) =>
					[5, 12.5, 30].map((gap) => [type, turn, side, gap] as const),
				),
			),
		),
	)(
		"%s turned %s toward %s, gap %s: it covers nothing",
		(type, turn, side, gapPercent) => {
			const cells = pieceCells(type, turn);
			const gap = gapPercent / 100;
			const left = Math.min(...cells.map(({ x }) => x));
			const right = Math.max(...cells.map(({ x }) => x)) + 1;
			const ys = cells.map(({ y }) => y);
			const tall = Math.max(...ys) - Math.min(...ys) + 1 - gap;
			const { aside, width, height } = sideSquash(
				DEEPEST,
				side,
				cells,
				values(30, gapPercent),
			);
			const middle = (left + right) / 2;
			const drawn = (at: number) => middle + (at - middle) * width + aside;
			// The edge it heads for stays put.
			const lead = side > 0 ? right - gap / 2 : left + gap / 2;
			expect(drawn(lead)).toBeCloseTo(lead);
			for (const { x, y } of cells) {
				if (cells.some((cell) => cell.x === x + side && cell.y === y)) continue;
				const edge = side > 0 ? x + 1 - gap / 2 : x + gap / 2;
				expect((drawn(edge) - edge) * side).toBeLessThanOrEqual(gap + 1e-9);
			}
			expect((height - 1) * tall).toBeLessThanOrEqual(gap / 2 + 1e-9);
		},
	);
});
