import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { glideLength, glideLift } from "../../src/render/motion/fall/glide";

// The values these tests rely on.
const motion = {
	...config.motion,
	glideTime: { ...config.motion.glideTime, value: 100 },
	glideShare: { ...config.motion.glideShare, value: 50 },
};

describe("the glide", () => {
	test("is 0.1 s, or half a step when steps are fast", () => {
		expect(glideLength(800, motion)).toBe(100);
		expect(glideLength(200, motion)).toBe(100);
		expect(glideLength(100, motion)).toBe(50);
	});

	test("starts a cell above and ends exactly on the cell", () => {
		expect(glideLift(0, 100)).toBe(1);
		expect(glideLift(50, 100)).toBe(0.5);
		for (const ms of [100, 101, 800, Infinity]) {
			expect(glideLift(ms, 100)).toBe(0);
		}
	});

	test("only moves down, never past the cell", () => {
		for (let ms = 1; ms < 120; ms++) {
			const lift = glideLift(ms, 100);
			expect(lift).toBeLessThanOrEqual(glideLift(ms - 1, 100));
			expect(lift).toBeGreaterThanOrEqual(0);
		}
	});

	test("no length, no glide", () => {
		expect(glideLift(0, 0)).toBe(0);
	});
});
