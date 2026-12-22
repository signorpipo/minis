import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { PIECE_TYPES, pieceCells, TURNS } from "../../src/core/pieces";
import { fallPose } from "../../src/render/motion/fall/fall-pose";
import { hasWayIn } from "../../src/render/motion/piece/entry";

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
		landTime: set(config.motion.landTime, 180),
		squishPeak: set(config.motion.squishPeak, 30),
		enterTime: set(config.motion.enterTime, 250),
		stretch: set(config.motion.stretch, stretch),
		stretchTime: set(config.motion.stretchTime, 200),
		stretchReach: set(config.motion.stretchReach, 50),
	},
});
const T = pieceCells("T", 0);
const at = (sinceMs: number, stepMs = 800, canFall = true) => ({
	sinceMs,
	untilMs: stepMs - sinceMs,
	stepMs,
	canFall,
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
		expect(fallPose(at(799, 800, false), T, values(30))).toMatchObject(REST);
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
	test("squishes as on any step: that is the landing squash", () => {
		const peak = 100 + 0.3 * 180;
		const step = fallPose(at(peak), T, values(12));
		const landing = fallPose(at(peak, 800, false), T, values(12));
		expect(landing).toMatchObject(step);
		expect(landing.hit).toBeCloseTo(1); // and it presses on what is below
	});
});

describe("a new piece is injected", () => {
	test("not where a body is in its way", () => {
		expect(hasWayIn(T, [])).toBe(true);
		expect(hasWayIn(T, [[{ x: 0, y: 0 }]])).toBe(false); // over the T's left cell
	});

	test.each([100, 250, 400, 500, 800])(
		"gets there, then joins the steps, at %i ms a step",
		(step) => {
			const enterMs = Math.min(250, step / 2);
			for (let ms = 0; ms < step / 4; ms++) {
				// The injection brings it down, so its own pose doesn't.
				const { lift } = fallPose({ ...at(ms, step), enterMs }, T, values(12));
				expect(lift).toBe(0);
			}
			let before = fallPose({ ...at(0, step), enterMs }, T, values(12));
			for (let ms = 1; ms < step; ms++) {
				const pose = fallPose({ ...at(ms, step), enterMs }, T, values(12));
				// No pop between coming in, the squish and the first stretch.
				expect(Math.abs(pose.height - before.height)).toBeLessThan(0.05);
				before = pose;
			}
		},
	);
});
