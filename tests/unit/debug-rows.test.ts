import { describe, expect, it } from "vitest";
import { debugSections } from "../../src/app/debug-rows";
import { type Config, config } from "../../src/config";

/** The sections, wired to a fake game that records what was asked of it. */
function setup() {
	const state = { current: config as Config, redraws: 0, restarts: 0 };
	const sections = debugSections({
		current: () => state.current,
		replace: (next) => {
			state.current = next;
		},
		redraw: () => {
			state.redraws++;
		},
		startOver: () => {
			state.restarts++;
		},
	});
	const row = (title: string, name: string) => {
		const found = sections
			.find((s) => s.title === title)
			?.rows.find((r) => r.setting.label === name);
		if (!found) throw new Error(`no row ${title} / ${name}`);
		return found;
	};
	return { state, sections, row };
}

describe("the Debug panel's rows", () => {
	it("has the five sections", () => {
		expect(setup().sections.map((s) => s.title)).toEqual([
			"Pieces",
			"Line clear",
			"Next piece",
			"Board",
			"Slow motion (hold Q)",
		]);
	});

	it("a motion slider sets its own value and nothing else, without a restart", () => {
		const { state, sections } = setup();
		const clearTime = sections[1]?.rows[1];
		clearTime?.change(777);
		expect(state.current.motion.clearTime.value).toBe(777);
		expect(state.current.motion.clearHop.value).toBe(
			config.motion.clearHop.value,
		);
		expect(state.restarts).toBe(0);
		expect(state.redraws).toBe(0);
	});

	it("the piece gap redraws", () => {
		const { state, sections } = setup();
		sections[0]?.rows[0]?.change(3);
		expect(state.current.look.pieceGap.value).toBe(3);
		expect(state.redraws).toBe(1);
		expect(state.restarts).toBe(0);
	});

	it("the board size and the line wait start a new game, when released", () => {
		const { state, sections } = setup();
		const [columns, rows] = sections[3]?.rows ?? [];
		const wait = sections[0]?.rows[2];
		for (const r of [columns, rows, wait])
			expect(r && "onRelease" in r && r.onRelease).toBe(true);
		columns?.change(8);
		rows?.change(12);
		wait?.change(0.5);
		expect(state.current.board.columns.value).toBe(8);
		expect(state.current.board.rows.value).toBe(12);
		expect(state.current.speed.lineWait.value).toBe(0.5);
		expect(state.restarts).toBe(3);
	});

	it("slow motion sets its value without a restart", () => {
		const { state, sections } = setup();
		sections[4]?.rows[0]?.change(0.25);
		expect(state.current.speed.slowMotion.value).toBe(0.25);
		expect(state.restarts).toBe(0);
	});
});
