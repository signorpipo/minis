import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import type { Setting } from "../../src/config/define";

const settings = Object.entries(config).flatMap(([topic, values]) =>
	Object.entries<Setting>(values).map(
		([key, setting]) => [`${topic}.${key}`, setting] as const,
	),
);

describe("config", () => {
	test.each(settings)("%s is a valid setting", (_name, setting) => {
		expect(setting.label).not.toBe("");
		if (setting.kind === "colour") {
			expect(setting.light).toMatch(/^#[0-9a-f]{6}$/);
			expect(setting.dark).toMatch(/^#[0-9a-f]{6}$/);
			return;
		}
		const { value, min, max, step } = setting;
		expect(min).toBeLessThan(max);
		expect(value).toBeGreaterThanOrEqual(min);
		expect(value).toBeLessThanOrEqual(max);
		const steps = (value - min) / step;
		expect(steps).toBeCloseTo(Math.round(steps), 6);
	});

	test("the board starts at 10 columns and 14 rows", () => {
		expect(config.board.columns.value).toBe(10);
		expect(config.board.rows.value).toBe(14);
	});
});
