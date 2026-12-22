import { expect, test } from "vitest";
import { Flow } from "../../src/app/flow";

test("starts on the start screen, not running", () => {
	const flow = new Flow();
	expect(flow.screen).toBe("start");
	expect(flow.running).toBe(false);
});

test("P does nothing on the start screen", () => {
	const flow = new Flow();
	flow.togglePause();
	expect(flow.screen).toBe("start");
});

test("play, pause, resume", () => {
	const flow = new Flow();
	flow.play();
	expect(flow.running).toBe(true);
	flow.togglePause();
	expect(flow.screen).toBe("paused");
	expect(flow.running).toBe(false);
	flow.togglePause();
	expect(flow.running).toBe(true);
});
