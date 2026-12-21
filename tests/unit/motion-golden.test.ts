import { describe, expect, test } from "vitest";
import { play, SCENES } from "./motion-scenes";

// The motion code before it is refactored into shared blocks (squash, fall,
// fade, timeline): what each scene draws, frame by frame, in a snapshot. After a
// refactor these must not change. When a change of feel is wanted on purpose,
// update the snapshot in the same commit and say so (designer, 2026-12-21).
describe.each(SCENES)("$name", (scene) => {
	const frames = play(scene);

	test("draws the same, frame by frame", () => {
		expect(frames.map(({ text }) => text).join("\n")).toMatchSnapshot();
	});

	test("every number drawn is a real number", () => {
		for (const { numbers, tick } of frames)
			for (const value of numbers)
				expect(Number.isFinite(value), `tick ${tick}`).toBe(true);
	});

	test("at the end nothing is left squashed, stretched or sunk", () => {
		// The last picture of the pile: every body at rest, nothing pressing.
		const last = frames.at(-1)?.text ?? "";
		const gives = /gives ([^|]*)/.exec(last)?.[1]?.trim() ?? "";
		for (const give of gives.split(" ").filter(Boolean)) {
			const [sink, squash] = give.split(":").map(Number);
			expect(Math.abs(sink ?? 0), last).toBeLessThan(0.02);
			expect(Math.abs(squash ?? 0), last).toBeLessThan(0.02);
		}
	});
});
