import { describe, expect, test } from "vitest";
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
