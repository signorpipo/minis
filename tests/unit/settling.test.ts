import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import type { Game } from "../../src/core/game";
import { Settling } from "../../src/render/motion/clear/settling";

// Designer, 2026-12-21: when the next piece hard-drops while the pieces over a
// cleared line are still falling, they fall on like a hard drop, and don't snap.
const game = (count: number, clears: Game["clears"] = null): Game =>
	({ bodies: Array.from({ length: count }, () => []), clears }) as never;
const still = { sink: 0, squash: 0 };

describe("pieces still falling when the next piece locks", () => {
	test("they go on down in a hard drop's time, then are in place", () => {
		const settling = new Settling();
		const before = game(2);
		settling.watch([
			{ sink: -2, squash: 0 },
			{ sink: 0, squash: 0 },
		]);
		settling.tick(before, game(3));
		const slam = config.motion.slamTime.value;
		const at = (ms: number) =>
			settling.apply([still, still, still], config, ms / (1000 / 60));
		expect(at(0)[0]?.sink).toBeCloseTo(-2);
		expect(at(0)[1]?.sink).toBe(0);
		expect(at(slam / 2)[0]?.sink).toBeCloseTo(-1.5); // faster all the way
		expect(at(slam + 5)[0]?.sink).toBe(0);
	});

	test("nothing was falling: nothing is added", () => {
		const settling = new Settling();
		settling.watch([still, still]);
		settling.tick(game(2), game(3));
		const gives = [still, still, still];
		expect(settling.apply(gives, config, 0)).toBe(gives);
	});

	test("a lock that clears a line has its own animation", () => {
		const settling = new Settling();
		settling.watch([{ sink: -1, squash: 0 }]);
		settling.tick(game(1), game(2, { steps: [], locked: [] } as never));
		const gives = [still, still];
		expect(settling.apply(gives, config, 0)).toBe(gives);
	});
});
