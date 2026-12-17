import { expect, test } from "vitest";
import { Keys } from "../../src/input/keys";

function setup() {
	const source = new EventTarget();
	const send = (type: string, more: object = {}) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { code: "ArrowDown", repeat: false, ...more });
		source.dispatchEvent(event);
	};
	return { keys: new Keys(source), send };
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
