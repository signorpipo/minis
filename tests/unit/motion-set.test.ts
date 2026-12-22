import { describe, expect, test, vi } from "vitest";
import { MotionSet } from "../../src/app/motion-set";
import { config } from "../../src/config";
import { startGame } from "../../src/core/game";

const game = () =>
	startGame({
		columns: config.board.columns.value,
		rows: config.board.rows.value,
		ticksPerRow: 30,
		hiddenRows: config.board.hiddenRows.value,
		maxLifts: 0,
		lineWait: 0,
		spawnAbove: true,
		afterClear: 0,
		softDrop: 1,
	});

describe("the six picture-side objects", () => {
	test("a new game replaces every one of them", () => {
		const set = new MotionSet(game());
		const before = { ...set };
		set.reset(game());
		for (const key of Object.keys(before) as (keyof typeof before)[])
			expect(set[key], key).not.toBe(before[key]);
		expect(Object.keys(before)).toHaveLength(6);
	});
});

describe("a tick of the six objects", () => {
	/** Each object's tick, noted in the order they are called. */
	function watched() {
		const set = new MotionSet(game());
		const calls: string[] = [];
		const note = (name: string, object: object) =>
			vi
				.spyOn(object as { tick: () => void }, "tick")
				.mockImplementation(() => {
					calls.push(name);
				});
		note("injection", set.injection);
		note("piece", set.piece);
		note("slam", set.slam);
		note("clearing", set.clearing);
		note("settling", set.settling);
		return { set, calls };
	}

	test("the injection goes first, alone, so the test boards can come between", () => {
		const { set, calls } = watched();
		set.tickInjection(game(), game());
		expect(calls).toEqual(["injection"]);
	});

	test("then the piece, the slam, the clear and the settling, in that order", () => {
		const { set, calls } = watched();
		set.tick(game(), game(), 0 as never, 0 as never, config);
		expect(calls).toEqual(["piece", "slam", "clearing", "settling"]);
	});

	test("the second part passes the game and the settings on", () => {
		const { set } = watched();
		const [before, now] = [game(), game()];
		set.tick(before, now, 1 as never, -1 as never, config);
		expect(set.piece.tick).toHaveBeenCalledWith(before, now, 1, -1, config);
		expect(set.clearing.tick).toHaveBeenCalledWith(before, now);
	});
});
