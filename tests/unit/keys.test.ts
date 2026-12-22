import { expect, test } from "vitest";
import { Keys } from "../../src/input/keys";

function setup() {
	const source = new EventTarget();
	const send = (type: string, more: object = {}) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code: "ArrowDown", repeat: false, ...more });
		source.dispatchEvent(event);
	};
	return { keys: new Keys(source, 10, 3), send };
}

test("one press, then held, until it's let go", () => {
	const { keys, send } = setup();
	expect(keys.softDrop()).toBeNull();
	send("keydown");
	expect(keys.softDrop()).toBe("pressed");
	send("keydown", { repeat: true }); // the system's repeat
	expect(keys.softDrop()).toBe("held");
	send("keyup");
	expect(keys.softDrop()).toBeNull();
});

test("a tap shorter than a tick isn't lost", () => {
	const { keys, send } = setup();
	send("keydown");
	send("keyup");
	expect(keys.softDrop()).toBe("pressed");
	expect(keys.softDrop()).toBeNull();
});

test("a new piece, or leaving the window, needs a new press", () => {
	for (const end of ["piece", "blur"]) {
		const { keys, send } = setup();
		send("keydown");
		if (end === "piece") keys.newPressNeeded();
		else send("blur");
		send("keydown", { repeat: true });
		expect(keys.softDrop(), end).toBeNull();
		send("keydown");
		expect(keys.softDrop(), end).toBe("pressed");
	}
});

test("other keys and shortcuts do nothing", () => {
	const { keys, send } = setup();
	send("keydown", { code: "KeyS" });
	send("keydown", { ctrlKey: true });
	expect(keys.softDrop()).toBeNull();
});

/** The ticks, of the first `ticks`, on which it moves. */
function moves(keys: Keys, ticks: number): [number, number][] {
	const found: [number, number][] = [];
	for (let tick = 0; tick < ticks; tick++) {
		const shift = keys.shift();
		if (shift) found.push([tick, shift]);
	}
	return found;
}

test("held: once, a wait of 10 ticks, then every 3", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowRight" });
	expect(moves(keys, 18)).toEqual([
		[0, 1],
		[10, 1],
		[13, 1],
		[16, 1],
	]);
});

test("a tap moves one cell, also if it's shorter than a tick", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowLeft" });
	send("keyup", { code: "ArrowLeft" });
	expect(moves(keys, 30)).toEqual([[0, -1]]);
});

test("quick taps aren't lost", () => {
	const { keys, send } = setup();
	for (let i = 0; i < 3; i++) {
		send("keydown", { code: "ArrowLeft" });
		send("keyup", { code: "ArrowLeft" });
	}
	expect(moves(keys, 5)).toHaveLength(3);
});

test("with both held the last one pressed wins", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowLeft" });
	moves(keys, 5);
	send("keydown", { code: "ArrowRight" });
	expect(moves(keys, 12)).toEqual([
		[0, 1],
		[10, 1],
	]);
	send("keyup", { code: "ArrowRight" });
	// The one still held waits again, then repeats.
	expect(moves(keys, 11)).toEqual([[9, -1]]);
});

test("a side carries into the next piece, but not past leaving the window", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowLeft" });
	keys.newPressNeeded();
	expect(moves(keys, 1)).toEqual([[0, -1]]);
	send("blur");
	expect(moves(keys, 30)).toEqual([]);
});

test("up and Z: one turn a press, no repeat, none lost", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowUp" });
	send("keydown", { code: "ArrowUp", repeat: true });
	send("keydown", { code: "KeyZ" });
	expect([keys.spin(), keys.spin(), keys.spin()]).toEqual([1, -1, 0]);
	send("keydown", { code: "ArrowUp" });
	send("blur");
	expect(keys.spin()).toBe(0);
});

test("Q is slow motion for as long as it is held, and no game key", () => {
	const { keys, send } = setup();
	expect(keys.slowMotion()).toBe(false);
	send("keydown", { code: "KeyQ" });
	expect(keys.slowMotion()).toBe(true);
	expect(keys.softDrop()).toBeNull();
	expect(keys.spin()).toBe(0);
	send("keyup", { code: "KeyQ" });
	expect(keys.slowMotion()).toBe(false);
	// Leaving the window lets it go too.
	send("keydown", { code: "KeyQ" });
	send("blur");
	expect(keys.slowMotion()).toBe(false);
});

test("P is read once, and key repeat is ignored", () => {
	const { keys, send } = setup();
	expect(keys.pause()).toBe(false);
	send("keydown", { code: "KeyP" });
	send("keydown", { code: "KeyP", repeat: true });
	expect(keys.pause()).toBe(true);
	expect(keys.pause()).toBe(false);
});

test("releaseAll lets go of held keys", () => {
	const { keys, send } = setup();
	send("keydown", { code: "ArrowLeft" });
	keys.releaseAll();
	expect(keys.heldSide()).toBe(0);
});
