import { describe, expect, test, vi } from "vitest";
import { GameScene, type SceneViews } from "../../src/app/game-scene";
import { config } from "../../src/config";
import { nextType, startGame } from "../../src/core/game";
import { pieceCells } from "../../src/core/pieces";
import type { BoardLayout } from "../../src/render/minimal/layout";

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

const layout = { cell: 10 } as BoardLayout;

function scene() {
	const views = {
		pile: { redraw: vi.fn() },
		falling: { redraw: vi.fn() },
		inBoard: { show: vi.fn() },
	};
	const g = game();
	return {
		views,
		g,
		scene: new GameScene(views as never as SceneViews, layout, g),
	};
}

describe("the board's picture", () => {
	test("starts showing no pile and the game's next piece", () => {
		const { scene: s, g } = scene();
		expect(s.piled).toEqual([]);
		expect(s.previewed).toBe(nextType(g));
		expect(s.previewCells()).toEqual(pieceCells(nextType(g) as never, 0));
	});

	test("no piece above the board when there is no next piece", () => {
		const { scene: s } = scene();
		s.previewed = null;
		expect(s.previewCells()).toEqual([]);
	});

	test("the pile is remembered by identity and drawn on the layout", () => {
		const { scene: s, views } = scene();
		const bodies = [[{ x: 1, y: 2 }]];
		s.drawPile(bodies, config, "light");
		expect(s.piled).toBe(bodies); // the same object: the picture compares by identity
		expect(views.inBoard.show).toHaveBeenCalledWith(
			1,
			config.motion.injectFade.value / 100,
		);
		expect(views.pile.redraw).toHaveBeenCalledWith(
			bodies,
			layout,
			config,
			"light",
		);
	});

	test("the falling piece is drawn as its cells on the board, or as nothing", () => {
		const { scene: s, views, g } = scene();
		s.drawPiece({ ...g, piece: null }, config, "dark");
		expect(views.falling.redraw).toHaveBeenLastCalledWith(
			[],
			layout,
			config,
			"dark",
		);
		s.drawPiece(g, config, "dark");
		const shapes = views.falling.redraw.mock.calls.at(-1)?.[0] as unknown[];
		expect(shapes).toHaveLength(g.piece ? 1 : 0);
	});
});
