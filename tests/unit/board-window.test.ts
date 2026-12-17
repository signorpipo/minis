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
		view.show(open ? "behind" : "board");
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

describe("the tests to compare", () => {
	const layout = layoutBoard(800, 809, config);
	const { card, cells, cell } = layout;
	const x = card.x + card.width / 2;
	const window = new BoardWindow([new Container()]);
	window.redraw(layout, config, "light");
	const edge = window.children[0] as Graphics;

	test("test 1 vanishes at a line above the board", () => {
		const line = cells.y - cell;
		window.show({ above: -1 });
		expect(edge.containsPoint({ x, y: line - 2 })).toBe(true);
		for (const y of [line + 2, card.y - 1, cells.y + 2])
			expect(edge.containsPoint({ x, y })).toBe(false);
	});

	test("then it's nowhere", () => {
		window.show("nowhere");
		expect(window.children[1]?.visible).toBe(false);
		window.show("board");
		expect(window.children[1]?.visible).toBe(true);
	});

	test("test 2 goes over the padding", () => {
		window.show("over");
		expect(edge.containsPoint({ x, y: (card.y + cells.y) / 2 })).toBe(true);
	});
});
