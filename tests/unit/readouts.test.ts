import { describe, expect, test } from "vitest";
import { formatTime, rowScale } from "../../src/render/minimal/readouts";

describe("readouts", () => {
	test.each([
		[0, "0:00"],
		[9, "0:09"],
		[59.9, "0:59"],
		[60, "1:00"],
		[102, "1:42"],
		[3600, "60:00"],
	])("%d seconds reads %s", (seconds, text) => {
		expect(formatTime(seconds)).toBe(text);
	});

	const row = { inset: 20, side: 60, space: 10, middle: 40 }; // 220 in all

	test("a row that fits keeps its size", () => {
		expect(rowScale(300, row)).toBe(1);
		expect(rowScale(220, row)).toBe(1);
	});

	// The designer wants the next piece at half a real one, so it never shrinks.
	test("a row that doesn't fit shrinks around the next piece", () => {
		const scale = rowScale(130, row);
		expect(scale).toBe(0.5);
		expect(2 * (20 + 60 + 10) * scale + 40).toBe(130);
	});

	test("the scale is never below zero", () => {
		expect(rowScale(-5, row)).toBe(0);
	});
});
