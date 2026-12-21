import { expect, test } from "vitest";
import { FixedStep, StartUp } from "../../src/app/fixed-step";

const LIMIT = 0.25;

test.each([24, 30, 50, 60, 75, 90, 120, 144, 165, 240])(
	"60 ticks a second on a %i Hz screen",
	(hz) => {
		const clock = new FixedStep(LIMIT);
		let ticks = 0;
		for (let frame = 1; frame <= hz * 10; frame++) {
			ticks += clock.advance(1000 / hz);
			expect(ticks).toBe(Math.floor((frame * 60) / hz + 1e-6));
		}
	},
);

test("uneven frames don't lose time", () => {
	const clock = new FixedStep(LIMIT);
	let ticks = 0;
	for (let i = 0; i < 100; i++) {
		for (const ms of [3, 41, 9, 27, 20]) ticks += clock.advance(ms);
	}
	expect(ticks).toBe(600); // 10 seconds
});

test("time away doesn't become a jump", () => {
	for (const ms of [250, 1000, 30_000, 3_600_000]) {
		expect(new FixedStep(LIMIT).advance(ms)).toBe(15);
	}
});

test("no time, no ticks", () => {
	expect(new FixedStep(LIMIT).advance(0)).toBe(0);
});

test("a slow first frame counts as a normal one, later ones as they were", () => {
	const startUp = new StartUp();
	expect(startUp.frame(400)).toBeLessThanOrEqual(20);
	expect(startUp.frame(8)).toBe(8);
	for (let i = 0; i < 40; i++) startUp.frame(8);
	expect(startUp.frame(200)).toBe(200);
});

test("nothing runs during the wait after the page loads, then the game starts", () => {
	const startUp = new StartUp(1000);
	let played = 0;
	for (let i = 0; i < 40; i++) played += startUp.frame(16);
	expect(played).toBe(0); // 640 ms so far
	for (let i = 0; i < 30; i++) startUp.frame(16);
	expect(startUp.frame(16)).toBeGreaterThan(0);
	// A very slow load doesn't use the whole wait up in one frame.
	const slow = new StartUp(1000);
	slow.frame(900);
	expect(slow.frame(16)).toBe(0);
});
