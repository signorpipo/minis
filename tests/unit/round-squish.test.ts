import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	pressStrength,
	squishStrength,
} from "../../src/render/motion/curves/squish";

// Designer, 2026-12-17: the squash felt "too quick, too sudden, too spiky, not round".
const LENGTH = 360;
const motion = {
	...config.motion,
	squishPeak: { ...config.motion.squishPeak, value: 35 },
	squishBounce: { ...config.motion.squishBounce, value: 6 },
	squishBounceAt: { ...config.motion.squishBounceAt, value: 65 },
};
const PEAK = 0.35 * LENGTH;

describe.each([
	["the piece", squishStrength],
	["the pile", pressStrength],
] as const)("the squash is round: %s", (_name, strength) => {
	const at = (ms: number) => strength(ms, LENGTH, motion);

	test("it's deepest at its moment, and slow on both sides of it", () => {
		expect(at(PEAK)).toBeCloseTo(1);
		expect(1 - at(PEAK - 2)).toBeLessThan(0.002);
		expect(1 - at(PEAK + 2)).toBeLessThan(0.002);
	});

	test("it never changes speed sharply on the way", () => {
		for (let ms = 2; ms < LENGTH - 1; ms++) {
			const change = at(ms + 1) - 2 * at(ms) + at(ms - 1);
			expect(Math.abs(change), `at ${ms} ms`).toBeLessThan(0.002);
		}
	});

	test("it settles gently, exactly at rest", () => {
		expect(Math.abs(at(LENGTH - 2))).toBeLessThan(0.002);
		expect(at(LENGTH)).toBe(0);
	});
});
