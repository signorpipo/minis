import { describe, expect, it } from "vitest";
import {
	bell,
	between,
	clamp01,
	cosine,
	cosineBack,
	sineIn,
	towards,
} from "../../src/render/motion/curves/ease";

describe("ease", () => {
	it("clamps to 0..1", () => {
		expect([clamp01(-2), clamp01(0.4), clamp01(3)]).toEqual([0, 0.4, 1]);
	});
	it("cosine runs 0 to 1, slow at both ends, and cosineBack is its mirror", () => {
		expect(cosine(0)).toBeCloseTo(0);
		expect(cosine(0.5)).toBeCloseTo(0.5);
		expect(cosine(1)).toBeCloseTo(1);
		expect(cosine(0.1)).toBeLessThan(0.1);
		for (const t of [0, 0.2, 0.7, 1])
			expect(cosineBack(t)).toBeCloseTo(1 - cosine(t));
	});
	it("bell is 0 at both ends and 1 in the middle, narrower with a power", () => {
		expect(bell(0)).toBeCloseTo(0);
		expect(bell(1)).toBeCloseTo(0);
		expect(bell(0.5)).toBeCloseTo(1);
		expect(bell(0.25, 2)).toBeCloseTo(bell(0.25) ** 2);
	});
	it("towards eases to 1, and is 1 at once with no time", () => {
		expect(towards(0, 100)).toBe(0);
		expect(towards(100, 100)).toBeCloseTo(1 - Math.exp(-1));
		expect(towards(5, 0)).toBe(1);
	});
});

describe("between and sineIn", () => {
	it("between goes from one value to another along cosine, without clamping", () => {
		expect(between(10, 20, 0)).toBeCloseTo(10);
		expect(between(10, 20, 0.5)).toBeCloseTo(15);
		expect(between(10, 20, 1)).toBeCloseTo(20);
		expect(between(10, 20, 2)).toBeCloseTo(10);
	});
	it("sineIn is fast at the start and still at the end", () => {
		expect(sineIn(0)).toBeCloseTo(0);
		expect(sineIn(1)).toBeCloseTo(1);
		expect(sineIn(0.1)).toBeGreaterThan(0.1);
	});
});
