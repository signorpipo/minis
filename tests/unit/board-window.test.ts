import { Container, type Graphics } from "pixi.js";
import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { BoardWindow } from "../../src/render/minimal/board-window";
import { layoutBoard } from "../../src/render/minimal/layout";

describe.each([
	[1920, 1080],
	[800, 809],
	[375, 600],
])("what shows of a piece, %i x %i", (width, height) => {
	const layout = layoutBoard(width, height, config);
	const { card } = layout;
	const piece = new Container();
	const view = new BoardWindow([piece]);
	view.redraw(layout, config, "light");
	const edge = view.children[0] as Graphics;

	test("all of the board, up to its top line", () => {
		view.show(1, false);
		expect(view.mask).toBe(edge);
		const x = card.x + card.width / 2;
		expect(edge.containsPoint({ x, y: card.y + 2 })).toBe(true);
		expect(edge.containsPoint({ x, y: card.y - 2 })).toBe(false);
	});

	// Designer, 2026-12-18: "there is no line to fade, but the whole block fades".
	test("coming in, all of it fades and no line cuts it", () => {
		view.show(0.4, true);
		expect(view.mask ?? null).toBeNull();
		expect(edge.visible).toBe(false);
		expect(piece.alpha).toBeCloseTo(0.4);
		view.show(1, false);
		expect(view.mask).toBe(edge);
		expect(piece.alpha).toBe(1);
	});

	test("out of sight it's nowhere", () => {
		view.show(0, false);
		expect(piece.visible).toBe(false);
		view.show(1, false);
		expect(piece.visible).toBe(true);
	});
});
