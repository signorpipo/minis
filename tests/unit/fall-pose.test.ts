import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { PIECE_TYPES, pieceCells, TURNS } from "../../src/core/pieces";
import { entryLift } from "../../src/render/motion/entry";
import { fallPose } from "../../src/render/motion/fall-pose";

// The values these tests rely on.
const set = <T extends { value: number }>(setting: T, value: number): T => ({
	...setting,
	value,
});
const values = (stretch: number) => ({
	look: { ...config.look, pieceGap: set(config.look.pieceGap, 12.5) },
	motion: {
		...config.motion,
		glideTime: set(config.motion.glideTime, 100),
		glideShare: set(config.motion.glideShare, 50),
		squish: set(config.motion.squish, 12),
		squishTime: set(config.motion.squishTime, 180),
		enterTime: set(config.motion.enterTime, 250),
		stretch: set(config.motion.stretch, stretch),
		stretchTime: set(config.motion.stretchTime, 200),
		stretchReach: set(config.motion.stretchReach, 50),
		landSquish: set(config.motion.landSquish, 25),
		landSquishTime: set(config.motion.landSquishTime, 280),
	},
});
const T = pieceCells("T", 0);
const at = (sinceMs: number, stepMs = 800, canFall = true) => ({
	sinceMs,
	untilMs: stepMs - sinceMs,
	stepMs,
	canFall,
	ground: [],
});
const REST = { lift: 0, width: 1, height: 1 };

describe("the stretch before a drop", () => {
	test("rests, then stretches down with its top held", () => {
		expect(fallPose(at(600), T, values(12))).toEqual(REST);
		const pulled = fallPose(at(799.9), T, values(12));
		expect(pulled.height).toBeCloseTo(1.12, 2);
		expect(pulled.width).toBeLessThan(1);
		// The top moved by what the lift and the height add up to: nothing.
		expect(pulled.lift + (pulled.height - 1) * 1.875).toBeCloseTo(0);
	});

	test("on the floor there's none", () => {
		expect(fallPose(at(799, 800, false), T, values(30))).toEqual(REST);
	});

	test("at zero there's none", () => {
		expect(fallPose(at(799), T, values(0))).toEqual(REST);
	});

	test("the fastest steps have no time for it", () => {
		expect(fallPose(at(99.9, 100), T, values(30)).height).toBeCloseTo(1, 2);
	});

	test.each(
		PIECE_TYPES.flatMap((type) =>
			TURNS.flatMap((turn) =>
				[100, 250, 400, 800].map((step) => [type, turn, step] as const),
			),
		),
	)(
		"%s turned %i, a step every %i ms: no jump, never past the next cell",
		(type, turn, step) => {
			const cells = pieceCells(type, turn);
			const before = fallPose(at(step - 0.001, step), cells, values(30));
			const after = fallPose(at(0, step), cells, values(30));
			expect(after.height).toBeCloseTo(before.height, 3);
			expect(after.width).toBeCloseTo(before.width, 3);
			// The same place, seen from one cell further down.
			expect(after.lift - 1).toBeCloseTo(before.lift, 3);
			for (let ms = 0; ms < step; ms += 2) {
				const { lift } = fallPose(at(ms, step), cells, values(30));
				expect(lift).toBeGreaterThanOrEqual(-0.5 - 1e-9);
				expect(lift).toBeLessThanOrEqual(1);
			}
		},
	);
});

describe("touching down", () => {
	test("squashes more than a step, then ends exactly at rest", () => {
		const step = fallPose(at(100 + 0.3 * 180), T, values(12));
		const landing = fallPose(at(100 + 0.3 * 280, 800, false), T, values(12));
		expect(step.height).toBeCloseTo(0.88);
		expect(landing.height).toBeCloseTo(0.75);
		expect(fallPose(at(380, 800, false), T, values(12))).toEqual(REST);
	});

	test("an overhang sinks only where nothing is under it", () => {
		const S = pieceCells("S", 0); // its right cell hangs over x 2, y 1
		const peak = at(100 + 0.3 * 280, 800, false);
		expect(fallPose(peak, S, values(12)).height).toBeCloseTo(0.75);
		const held = { ...peak, ground: [{ x: 2, y: 1 }] };
		expect(fallPose(held, S, values(12)).height).toBeCloseTo(0.875);
	});
});

describe("a new piece falls in from above", () => {
	test("starts wholly behind the top edge", () => {
		const { look } = values(12);
		const edge = 0.3;
		for (const type of PIECE_TYPES) {
			const cells = pieceCells(type, 0);
			const from = entryLift(cells, [], edge, look);
			const bottom = Math.max(...cells.map(({ y }) => y + 1)) - 0.0625;
			expect(bottom - from).toBeLessThanOrEqual(-edge + 1e-9);
		}
	});

	test("doesn't pass over a body in its way", () => {
		const above = [[{ x: 0, y: 0 }]]; // the T's left cell comes in through it
		expect(entryLift(T, above, 0.3, values(12).look)).toBe(0);
	});

	test.each([100, 250, 400, 500, 800])(
		"only comes down, then joins the steps, at %i ms a step",
		(step) => {
			let last = Infinity;
			for (let ms = 0; ms <= step / 2 && ms <= 250; ms++) {
				const { lift } = fallPose(
					{ ...at(ms, step), enterFrom: 2 },
					T,
					values(12),
				);
				expect(lift).toBeLessThanOrEqual(last);
				last = lift;
			}
			expect(last).toBeLessThan(0.02);
			let before = fallPose({ ...at(0, step), enterFrom: 2 }, T, values(12));
			for (let ms = 1; ms < step; ms++) {
				const pose = fallPose({ ...at(ms, step), enterFrom: 2 }, T, values(12));
				// No pop between coming in, the squish and the first stretch.
				expect(Math.abs(pose.height - before.height)).toBeLessThan(0.05);
				before = pose;
			}
		},
	);
});
