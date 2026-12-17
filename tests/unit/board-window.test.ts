import {
	type BufferImageSource,
	Container,
	type Graphics,
	type Sprite,
} from "pixi.js";
import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { BoardWindow } from "../../src/render/minimal/board-window";
import { FadeMask } from "../../src/render/minimal/fade-mask";
import { layoutBoard } from "../../src/render/minimal/layout";

/** How much of a piece shows at that height, as the mask has it. */
function strength(mask: Sprite, y: number): number {
	const { source } = mask.texture;
	const row = Math.floor((y - mask.y) / mask.scale.y);
	if (row < 0 || row >= source.pixelHeight) return 0;
	const pixels = (source as BufferImageSource).resource as Uint8Array;
	return (pixels[row * source.pixelWidth * 4] ?? 0) / 255;
}

describe.each([
	[1920, 1080],
	[800, 809],
	[375, 600],
])("what shows of a piece, %i x %i", (width, height) => {
	const layout = layoutBoard(width, height, config);
	const { card, cell, cells } = layout;
	const view = new BoardWindow([new Container()]);
	view.redraw(layout, config, "light");
	const edge = view.children[0] as Graphics;
	const soft = view.children[1] as Sprite;

	test("all of the board, up to its top line", () => {
		view.show("board");
		expect(view.mask).toBe(edge);
		expect(soft.visible).toBe(false);
		const x = card.x + card.width / 2;
		expect(edge.containsPoint({ x, y: card.y + 2 })).toBe(true);
		expect(edge.containsPoint({ x, y: card.y - 2 })).toBe(false);
	});

	// Designer, 2026-12-17: "the fading should start from the top line instead of having the padding".
	test("coming in it fades from the top line, right through the padding", () => {
		view.show({ fade: 0.5 });
		expect(view.mask).toBe(soft);
		expect(strength(soft, card.y - 2)).toBe(0);
		expect(strength(soft, (card.y + cells.y) / 2)).toBeGreaterThan(0.02);
		expect(strength(soft, card.y + cell / 4)).toBeGreaterThan(0.2);
		expect(strength(soft, card.y + cell / 4)).toBeLessThan(0.8);
		expect(strength(soft, card.y + cell)).toBe(1);
		expect(strength(soft, card.y + 3 * cell)).toBe(1);
	});

	test("out of sight it's nowhere", () => {
		view.show("nowhere");
		expect(view.children[2]?.visible).toBe(false);
		view.show("board");
		expect(view.children[2]?.visible).toBe(true);
	});

	test("the preview fades away toward a line above the board", () => {
		const line = card.y - cell;
		const mask = new FadeMask();
		mask.place("above", line, 0.5, layout);
		expect(strength(mask, line - cell)).toBe(1);
		expect(strength(mask, line - cell / 4)).toBeGreaterThan(0.2);
		expect(strength(mask, line - cell / 4)).toBeLessThan(0.8);
		expect(strength(mask, line + 2)).toBe(0);
	});
});
