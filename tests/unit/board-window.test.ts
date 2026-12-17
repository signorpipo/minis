import {
	type BufferImageSource,
	Container,
	type Graphics,
	type Sprite,
} from "pixi.js";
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

	const soft = window.children[1] as Sprite;
	/** How much of a piece shows at that height, as the mask has it. */
	const strength = (y: number): number => {
		const { source } = soft.texture;
		const row = Math.floor((y - soft.y) / soft.scale.y);
		if (row < 0 || row >= source.pixelHeight) return 0;
		const pixels = (source as BufferImageSource).resource as Uint8Array;
		return (pixels[row * source.pixelWidth * 4] ?? 0) / 255;
	};

	// Designer, 2026-12-17: "right now the padding is a line".
	test("test 1 fades away toward a line above the board", () => {
		const line = cells.y - cell;
		window.show({ above: -1, fade: 0.5 });
		expect(window.mask).toBe(soft);
		expect(strength(line - cell)).toBe(1);
		expect(strength(line - cell / 4)).toBeGreaterThan(0.2);
		expect(strength(line - cell / 4)).toBeLessThan(0.8);
		for (const y of [line + 2, card.y - 1, cells.y + 2])
			expect(strength(y)).toBe(0);
	});

	test("and fades back in under the padding", () => {
		window.show({ below: 0.5 });
		expect(strength((card.y + cells.y) / 2)).toBe(0);
		expect(strength(cells.y + cell / 4)).toBeGreaterThan(0.2);
		expect(strength(cells.y + cell / 4)).toBeLessThan(0.8);
		expect(strength(cells.y + cell)).toBe(1);
		expect(strength(cells.y + 3 * cell)).toBe(1);
		window.show("board");
		expect(window.mask).toBe(edge);
		expect(soft.visible).toBe(false);
	});

	test("then it's nowhere", () => {
		window.show("nowhere");
		expect(window.children[2]?.visible).toBe(false);
		window.show("board");
		expect(window.children[2]?.visible).toBe(true);
	});

	test("test 2 goes over the padding", () => {
		window.show("over");
		expect(edge.containsPoint({ x, y: (card.y + cells.y) / 2 })).toBe(true);
	});
});
