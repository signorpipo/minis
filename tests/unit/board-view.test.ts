import {
	BlurFilter,
	type Container,
	type Rectangle,
	type Renderer,
	Texture,
} from "pixi.js";
import { describe, expect, test, vi } from "vitest";
import { config } from "../../src/config";
import { BoardView } from "../../src/render/minimal/board-view";
import { layoutBoard } from "../../src/render/minimal/layout";

// The real filter needs a browser to build its shader. This stand-in pads the same way.
vi.mock("pixi.js", async (importOriginal) => ({
	...(await importOriginal<typeof import("pixi.js")>()),
	BlurFilter: class {
		readonly enabled = true;
		readonly strength: number;
		padding: number;
		constructor({ strength }: { strength: number }) {
			this.strength = strength;
			this.padding = 2 * strength;
		}
		destroy(): void {}
	},
}));

/** Draws the board with a stand-in renderer and reports how the shadow was built. */
function drawBoard(width: number, height: number) {
	const shadows: { padding: number; strength: number; spare: number }[] = [];
	const textures: Texture[] = [];
	const renderer = {
		generateTexture({
			target,
			frame,
		}: {
			target: Container;
			frame: Rectangle;
		}) {
			const shape = target.children[0] as Container;
			const blur = ([shape.filters ?? []].flat() as unknown[]).find(
				(filter) => filter instanceof BlurFilter,
			) as BlurFilter;
			const bounds = shape.getLocalBounds();
			shadows.push({
				padding: blur.padding,
				strength: blur.strength,
				spare: Math.min(
					bounds.minX - frame.x,
					frame.x + frame.width - bounds.maxX,
				),
			});
			const texture = new Texture();
			textures.push(texture);
			return texture;
		},
	};
	const view = new BoardView(renderer as unknown as Renderer);
	const layout = layoutBoard(width, height, config);
	view.redraw(layout, config, "light");
	return { view, layout, shadows, textures };
}

describe("board view", () => {
	// Regression: Pixi's own padding (2x the strength) cut the shadow off in a hard edge.
	test.each([
		[1920, 1080],
		[375, 600],
	])("the shadow has room to fade out at %i x %i", (width, height) => {
		const shadow = drawBoard(width, height).shadows[0];
		if (!shadow) throw new Error("no shadow was drawn");
		expect(shadow.padding).toBeGreaterThanOrEqual(4 * shadow.strength);
		expect(shadow.spare).toBeGreaterThanOrEqual(4 * shadow.strength - 1);
	});

	test("redrawing frees the previous shadow texture", () => {
		const { view, layout, textures } = drawBoard(1920, 1080);
		view.redraw(layout, config, "dark");
		expect(textures[0]?.destroyed).toBe(true);
		expect(textures[1]?.destroyed).toBe(false);
	});

	test("nothing on the board can be selected", () => {
		const { view } = drawBoard(1920, 1080);
		expect(view.eventMode).toBe("none");
	});
});
