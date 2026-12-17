import { Container, type Graphics } from "pixi.js";
import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { BoardWindow } from "../../src/render/minimal/board-window";
import { layoutBoard } from "../../src/render/minimal/layout";

// Designer, 2026-12-17: the piece "goes inside the padding and disappear below
// the padding and appeared below the padding inside the board".
describe.each([
	[1920, 1080],
	[800, 809],
	[375, 600],
])("what shows of a piece, %i x %i", (width, height) => {
	const layout = layoutBoard(width, height, config);
	const { card, cells, header } = layout;
	const x = card.x + card.width / 2;
	const shows = (open: boolean, y: number): boolean => {
		const view = new BoardWindow([new Container()]);
		view.setOpen(open);
		view.redraw(layout, config, "light");
		return (view.children[0] as Graphics).containsPoint({ x, y });
	};
	const padding = (card.y + cells.y) / 2;

	test("it disappears behind the padding", () => {
		for (const open of [false, true]) expect(shows(open, padding)).toBe(false);
	});

	test("it appears below it, inside the board", () => {
		for (const open of [false, true]) {
			expect(shows(open, cells.y + 1)).toBe(true);
			expect(shows(open, card.y + card.height - 2)).toBe(true);
		}
	});

	test("above the board only while one is injected", () => {
		expect(shows(true, header.y + header.height / 2)).toBe(true);
		expect(shows(true, card.y - 1)).toBe(true);
		expect(shows(false, header.y + header.height / 2)).toBe(false);
	});
});
