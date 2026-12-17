import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { layoutBoard } from "../../src/render/minimal/layout";

// These minimums guard the defaults on purpose (issue #19, from the game-ui-ux skill).
const TEXT_CONTRAST = 4.5;
const SHAPE_CONTRAST = 3;
const TEXT_PX_AT_1080P = 18;

/** Relative luminance, as WCAG defines it. */
function luminance(hex: string): number {
	const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
		const value = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [x, y] = [luminance(a), luminance(b)];
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `front` laid over `back`, at this strength. */
function mix(front: string, back: string, percent: number): string {
	const channel = (hex: string, i: number) =>
		Number.parseInt(hex.slice(i, i + 2), 16);
	const mixed = [1, 3, 5].map((i) => {
		const value =
			(channel(front, i) * percent + channel(back, i) * (100 - percent)) / 100;
		return Math.round(value).toString(16).padStart(2, "0");
	});
	return `#${mixed.join("")}`;
}

const { look, ui } = config;

describe.each(["light", "dark"] as const)("readable in %s", (theme) => {
	test.each([
		["readout labels", look.label, look.page, TEXT_CONTRAST],
		["readout numbers", look.ink, look.page, TEXT_CONTRAST],
		["Debug tab text", look.label, look.card, TEXT_CONTRAST],
		["pieces on the board", look.piece, look.card, SHAPE_CONTRAST],
		["the next piece", look.piece, look.page, SHAPE_CONTRAST],
	])("%s stand out enough", (_name, front, back, minimum) => {
		expect(contrast(front[theme], back[theme])).toBeGreaterThanOrEqual(minimum);
	});

	test("the Debug panel's text stands out, even over a piece", () => {
		const { panel, card, piece, ink, panelTint, panelSolidness } = look;
		const tinted = mix(panel[theme], card[theme], panelTint.value);
		const back = mix(tinted, piece[theme], panelSolidness.value);
		expect(contrast(ink[theme], back)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
	});

	test("the slider stands out on the panel", () => {
		const { panel, card, label, panelTint } = look;
		const back = mix(panel[theme], card[theme], panelTint.value);
		expect(contrast(label[theme], back)).toBeGreaterThanOrEqual(SHAPE_CONTRAST);
	});
});

describe("text size on a 1080p screen", () => {
	const { uiScale } = layoutBoard(1920, 1080, config);

	// The Debug panel is exempt: "it's only for debugging" (designer, 2026-12-17).
	test.each([
		["readouts", ui.textSize],
		["Debug tab", ui.tabTextSize],
	])("%s are at least 18 px", (_name, size) => {
		// The board snaps to whole-pixel cells, which can take a fraction of a px off.
		expect(Math.round(size.value * uiScale)).toBeGreaterThanOrEqual(
			TEXT_PX_AT_1080P,
		);
	});
});
