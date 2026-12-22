import { expect, test } from "vitest";
import { fallLeft, fallStretch } from "../../src/render/motion/fall/fall";

test("a fall speeds up all the way: all to go at the start, none at the end", () => {
	expect(fallLeft(0)).toBe(1);
	expect(fallLeft(1)).toBe(0);
	// The distance covered in each quarter grows.
	const steps = [0, 0.25, 0.5, 0.75, 1].map(fallLeft);
	const covered = steps.slice(1).map((left, i) => (steps[i] ?? 0) - left);
	for (let i = 1; i < covered.length; i++)
		expect(covered[i]).toBeGreaterThan(covered[i - 1] ?? 0);
});

test("the stretch is none at both ends, and a higher peak moves the most later", () => {
	expect(fallStretch(0, 0.5)).toBeCloseTo(0);
	expect(fallStretch(1, 0.5)).toBeCloseTo(0);
	expect(fallStretch(0.5, 0.5)).toBeCloseTo(0.5);
	// peak 1.6 is most at 0.65 of the way, so later than halfway.
	expect(fallStretch(0.65, 1, 1.6)).toBeGreaterThan(fallStretch(0.5, 1, 1.6));
});
