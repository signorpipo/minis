import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETUPS } from "../../src/app/test-board";
import { TestMode } from "../../src/app/test-mode";
import { config } from "../../src/config";

/** No browser here: a window, and a page whose label is a plain object. */
const label = { style: {} as Record<string, string>, textContent: "" };
const page = {
	title: "",
	createElement: () => label,
	body: { append: vi.fn() },
};

beforeEach(() => {
	label.style = {};
	vi.stubGlobal("window", { location: { search: "?test=chain" } });
	vi.stubGlobal("document", page);
});
afterEach(() => vi.unstubAllGlobals());

// In unit tests there is no dev server (`import.meta.hot`), so the mode is off:
// the game must then be the normal board, however the address asks.
describe("the test mode, when it is not on", () => {
	it("is off, and leaves the rules and the game alone", () => {
		const mode = new TestMode();
		expect(mode.on).toBe(false);
		expect(mode.withSetup(config)).toBe(config);
		const make = vi.fn(() => "game" as never);
		expect(mode.newGame(config, make)).toBe("game");
		expect(make).toHaveBeenCalledWith(config); // no setup's pieces
		expect(mode.emptied({ locks: 3, bodies: [] } as never)).toBe(false);
	});

	it("starts at the setup the address names, and goes round with next", () => {
		const mode = new TestMode();
		expect(mode.setup.name).toBe(SETUPS[8]?.name); // `chain`, board 9
		for (let i = 0; i < SETUPS.length - 8; i++) mode.next();
		expect(mode.setup.name).toBe(SETUPS[0]?.name);
		expect(page.title).toBe(`Minis: ${SETUPS[0]?.name}`);
	});

	it("puts its label where it is told", () => {
		new TestMode().placeLabel(10, 20, 14, "#999");
		expect(label.style).toMatchObject({
			left: "10px",
			fontSize: "14px",
			color: "#999",
			top: "20px",
		});
	});
});
