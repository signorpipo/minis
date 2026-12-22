import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import type { Give } from "../../src/render/motion/curves/reaction";
import { Release } from "../../src/render/motion/piece/release";

// #37: a landing's squash was cut at once when the next piece landed.
const A = [{ x: 0, y: 1 }];
const B = [{ x: 0, y: 0 }];
const squashed = (squash: number): Give => ({ sink: 0, squash });
const frame = (_bodies: unknown[], gives: Give[], press: number) => ({
	gives,
	press,
	finishing: null,
});

describe("an old squash eases out", () => {
	test("with no new piece it changes nothing", () => {
		const release = new Release();
		const bodies = [A];
		for (const press of [0, 0.5, 1, 0.5]) {
			const out = release.apply(
				bodies,
				frame(bodies, [squashed(0.1)], press),
				16,
				config,
			);
			expect(out.gives).toEqual([squashed(0.1)]);
			expect(out.press).toBe(press);
		}
	});

	test("when a piece lands soon after, it is not cut: it fades over the time", () => {
		const release = new Release();
		const before = [A];
		release.apply(before, frame(before, [squashed(0.1)], 0.8), 16, config);
		const after = [A, B];
		// The new landing has only just begun: its own press is 0.
		const time = config.motion.pressRelease.value;
		let at = 0;
		const seen: number[] = [];
		while (at <= time + 32) {
			const out = release.apply(
				after,
				frame(after, [squashed(0.1), squashed(0)], 0),
				16,
				config,
			);
			seen.push((out.gives[0]?.squash ?? 0) * out.press);
			at += 16;
		}
		// It starts near where it was (0.08), not at 0, and falls without a jump.
		expect(seen[0]).toBeGreaterThan(0.06);
		for (let i = 1; i < seen.length; i++)
			expect((seen[i - 1] ?? 0) - (seen[i] ?? 0)).toBeLessThan(0.03);
		expect(seen.at(-1)).toBeCloseTo(0);
	});

	test("with the time at 0 it is cut as before", () => {
		const off = {
			motion: {
				...config.motion,
				pressRelease: { ...config.motion.pressRelease, value: 0 },
			},
		};
		const release = new Release();
		const before = [A];
		release.apply(before, frame(before, [squashed(0.1)], 0.8), 16, off);
		const after = [A, B];
		const out = release.apply(
			after,
			frame(after, [squashed(0.1), squashed(0)], 0),
			16,
			off,
		);
		expect(out.press).toBe(0);
	});

	test("when the pile changes in another way (a clear), nothing is carried", () => {
		const release = new Release();
		release.apply(
			[A, B],
			frame([A, B], [squashed(0.1), squashed(0)], 0.8),
			16,
			config,
		);
		const other = [[{ x: 3, y: 3 }]];
		const out = release.apply(
			other,
			frame(other, [squashed(0)], 0),
			16,
			config,
		);
		expect(out.gives).toEqual([squashed(0)]);
	});
});
