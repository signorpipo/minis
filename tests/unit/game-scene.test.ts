import { describe, expect, test, vi } from "vitest";
import {
	type Frame,
	GameScene,
	type SceneViews,
} from "../../src/app/game-scene";
import { MotionSet } from "../../src/app/motion-set";
import { config } from "../../src/config";
import { nextType, startGame } from "../../src/core/game";
import { pieceCells } from "../../src/core/pieces";
import { type BoardLayout, layoutBoard } from "../../src/render/minimal/layout";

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
		scene: new GameScene(views as never as SceneViews, {} as never, layout, g),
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

describe("one frame of the picture", () => {
	const views = () => ({
		pile: { redraw: vi.fn(), pose: vi.fn() },
		falling: { redraw: vi.fn(), spin: vi.fn(), pose: vi.fn() },
		inBoard: { show: vi.fn() },
		vanishing: { show: vi.fn() },
		readouts: { showNext: vi.fn(), poseNext: vi.fn() },
		pieceWindow: { show: vi.fn() },
	});
	const frameOf = (g: ReturnType<typeof game>): Frame => ({
		game: g,
		config,
		theme: "light",
		part: 0,
		elapsedMs: 16,
		lessMotion: false,
		waitedMs: undefined,
	});
	const sceneOf = () => {
		const v = views();
		const g = game();
		const l = {
			cell: 10,
			cells: { x: 0, y: 0 },
			card: { y: 0 },
		} as BoardLayout;
		return {
			v,
			g,
			scene: new GameScene(v as never as SceneViews, new MotionSet(g), l, g),
		};
	};

	test("every part of the picture is posed once, and the pile is not redrawn when it is the same", () => {
		const { v, g, scene } = sceneOf();
		scene.piled = g.bodies; // already showing these
		scene.move(frameOf(g));
		expect(v.pile.redraw).not.toHaveBeenCalled();
		expect(v.pile.pose).toHaveBeenCalledTimes(1);
		expect(v.vanishing.show).toHaveBeenCalledTimes(1);
		expect(v.readouts.poseNext).toHaveBeenCalledTimes(1);
		expect(v.pieceWindow.show).toHaveBeenCalledTimes(1);
	});

	test("other bodies redraw the pile first, and the new next piece is shown once", () => {
		const { v, g, scene } = sceneOf();
		scene.move(frameOf(g)); // `piled` starts empty: different from the game's bodies
		expect(v.pile.redraw).toHaveBeenCalledTimes(1);
		expect(scene.piled).toBe(g.bodies);
		scene.previewed = null; // the picture shows another piece than the game's next
		scene.move(frameOf(g));
		const shown = v.readouts.showNext.mock.calls.length;
		scene.move(frameOf(g));
		expect(v.readouts.showNext.mock.calls.length).toBe(shown); // not again
	});

	test("with no piece, nothing is posed for it", () => {
		const { v, g, scene } = sceneOf();
		scene.move(frameOf({ ...g, piece: null }));
		expect(v.falling.pose).not.toHaveBeenCalled();
		expect(v.falling.spin).not.toHaveBeenCalled();
	});
});

describe("the readouts", () => {
	test("show the game's lines and the picture's next piece, on the layout", () => {
		const v = { readouts: { redraw: vi.fn() } };
		const g = { ...game(), lines: 7 };
		const scene = new GameScene(
			v as never as SceneViews,
			{} as never,
			layout,
			g,
		);
		scene.drawReadouts(g, config, "dark", 2);
		expect(v.readouts.redraw).toHaveBeenCalledTimes(1);
		const [lay, cfg, theme, values, ratio] = v.readouts.redraw.mock
			.calls[0] as never[];
		expect(lay).toBe(layout);
		expect(cfg).toBe(config);
		expect(theme).toBe("dark");
		expect(ratio).toBe(2);
		expect(values).toMatchObject({ lines: 7, next: scene.previewCells() });
	});

	test("show the next piece the picture has, not the game's", () => {
		const v = { readouts: { redraw: vi.fn() } };
		const g = game();
		const scene = new GameScene(
			v as never as SceneViews,
			{} as never,
			layout,
			g,
		);
		scene.previewed = null;
		scene.drawReadouts(g, config, "light", 1);
		expect(v.readouts.redraw.mock.calls[0]?.[3]).toMatchObject({ next: [] });
	});
});

describe("drawing everything again", () => {
	/** Fake views that note, in order, which part is drawn. */
	function logged() {
		const log: string[] = [];
		const part = (name: string, methods: string[]) =>
			Object.fromEntries(
				methods.map((m) => [
					m,
					vi.fn((..._: unknown[]) => void log.push(`${name}.${m}`)),
				]),
			);
		const views = {
			board: part("board", ["redraw"]),
			pile: part("pile", ["redraw", "pose"]),
			falling: part("falling", ["redraw", "spin", "pose"]),
			inBoard: part("inBoard", ["show", "redraw"]),
			vanishing: part("vanishing", ["show"]),
			readouts: part("readouts", ["redraw", "showNext", "poseNext"]),
			pieceWindow: part("pieceWindow", ["show", "redraw"]),
		};
		return { log, views };
	}
	const frameFor = (g: ReturnType<typeof game>): Frame => ({
		game: g,
		config,
		theme: "light",
		part: 0,
		elapsedMs: 0,
		lessMotion: false,
		waitedMs: undefined,
	});

	test("the layout is made first, for the new size, and every part draws on it", () => {
		const { views } = logged();
		const g = game();
		const scene = new GameScene(
			views as never as SceneViews,
			new MotionSet(g),
			layout,
			g,
		);
		scene.redraw(900, 700, frameFor(g), 2);
		expect(scene.layout).toEqual(layoutBoard(900, 700, config));
		expect(views.board.redraw).toHaveBeenCalledWith(
			scene.layout,
			config,
			"light",
		);
		expect(views.inBoard.redraw).toHaveBeenCalledWith(
			scene.layout,
			config,
			"light",
		);
		expect(views.pieceWindow.redraw).toHaveBeenCalledWith(
			scene.layout,
			config,
			"light",
		);
		const readouts = (
			views.readouts.redraw as unknown as { mock: { calls: unknown[][] } }
		).mock.calls[0];
		expect(readouts?.[0]).toBe(scene.layout);
		expect(readouts?.[4]).toBe(2);
	});

	test("the parts are drawn in this order: board, windows, pile, piece, the moving picture, readouts", () => {
		const { log, views } = logged();
		const g = game();
		new GameScene(
			views as never as SceneViews,
			new MotionSet(g),
			layout,
			g,
		).redraw(900, 700, frameFor(g), 1);
		const at = (entry: string) => log.indexOf(entry);
		const order = [
			"board.redraw",
			"inBoard.redraw",
			"pieceWindow.redraw",
			"pile.redraw",
			"falling.redraw",
			"vanishing.show",
			"readouts.redraw",
		].map(at);
		expect(order.every((i) => i >= 0)).toBe(true);
		expect(order).toEqual([...order].sort((a, b) => a - b));
	});
});
