import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import { Application } from "pixi.js";
import { type Config, config } from "../config";
import { softDropUnits, toTicks } from "../config/ticks";
import { lastPiece, nextType, pieceOnBoard, startGame } from "../core/game";
import { type Cell, type PieceType, pieceCells } from "../core/pieces";
import { Keys } from "../input/keys";
import { BoardView, type Theme } from "../render/minimal/board-view";
import { BoardWindow } from "../render/minimal/board-window";
import { BodiesView, bottomMiddle } from "../render/minimal/bodies-view";
import { type BoardLayout, layoutBoard } from "../render/minimal/layout";
import { PileView } from "../render/minimal/pile-view";
import { ReadoutsView } from "../render/minimal/readouts-view";
import { Injection } from "../render/motion/injection";
import { lastEntry } from "../render/motion/last-entry";
import { PieceMotion } from "../render/motion/piece-motion";
import { FixedStep } from "./fixed-step";
import { SAMPLE_READOUTS } from "./sample-readouts";
import { StartAgain } from "./start-again";
import { startUiMotion } from "./ui-motion";
import "./style.css";

const MAX_PIXEL_RATIO = 2; // TECH.md, Performance
const FONT_WEIGHTS = [700, 800];

function pixelRatio(): number {
	return Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
}

/** Text drawn before its font arrives would be stuck in the fallback font. */
async function loadFonts(): Promise<void> {
	const size = config.ui.textSize.value;
	// allSettled: if a font fails, the game still starts, in the system font.
	await Promise.allSettled(
		FONT_WEIGHTS.map((weight) =>
			document.fonts.load(`${weight} ${size}px Nunito`),
		),
	);
}

async function start(): Promise<void> {
	const prefersDark = matchMedia("(prefers-color-scheme: dark)");
	const theme = (): Theme => (prefersDark.matches ? "dark" : "light");
	document.body.style.background = config.look.page[theme()];
	await loadFonts();
	startUiMotion(config);

	const app = new Application();
	await app.init({
		width: window.innerWidth,
		height: window.innerHeight,
		resolution: pixelRatio(),
		autoDensity: true,
		antialias: true,
		background: config.look.page[theme()],
	});
	document.body.append(app.canvas);

	const board = new BoardView(app.renderer);
	const pile = new PileView();
	const falling = new BodiesView(); // on its own, so only it moves and squishes
	const readouts = new ReadoutsView();
	const ticksPerRow = toTicks(config.speed.fallTime.value);
	const keys = new Keys(
		window,
		toTicks(config.controls.repeatWait.value),
		toTicks(config.controls.repeatEvery.value),
	);
	const newGame = ({ board }: Config) =>
		startGame({
			columns: board.columns.value,
			rows: board.rows.value,
			ticksPerRow,
			hiddenRows: board.hiddenRows.value,
			maxLifts: config.controls.maxLifts.value,
			softDrop: softDropUnits(
				ticksPerRow,
				config.speed.softDrop.value,
				config.speed.softDropMost.value,
			),
		});
	let game = newGame(config);
	const startAgain = new StartAgain(toTicks(config.speed.againAfter.value));
	const clock = new FixedStep(config.speed.catchUp.value);
	const inBoard = new BoardWindow([pile]);
	const pieceWindow = new BoardWindow([falling]);
	// The piece last: it comes out of the preview.
	app.stage.addChild(board, inBoard, readouts, pieceWindow);

	// Left out of release builds: players don't get the debug panel.
	let current: Config = config;
	const setPieceGap = (value: number): void => {
		const { look } = current;
		current = {
			...current,
			look: { ...look, pieceGap: { ...look.pieceGap, value } },
		};
		redraw();
	};
	/** A slider for the board's size: it starts a new game on the new board. */
	const sized = (key: "columns" | "rows") => ({
		setting: config.board[key],
		onRelease: true,
		change: (value: number): void => {
			const { board } = current;
			current = {
				...current,
				board: { ...board, [key]: { ...board[key], value } },
			};
			startOver();
		},
	});
	/** A slider for one of the motion's values. */
	const moving = (key: keyof Config["motion"]) => ({
		setting: config.motion[key],
		change: (value: number): void => {
			const { motion } = current;
			current = {
				...current,
				motion: { ...motion, [key]: { ...motion[key], value } },
			};
		},
	});
	const tab =
		import.meta.env.MODE === "production"
			? null
			: new (await import("../debug/tab")).DebugTab([
					{
						title: "Pieces",
						rows: [
							{ setting: config.look.pieceGap, change: setPieceGap },
							moving("squish"),
						],
					},
					{
						title: "Next piece",
						rows: [moving("enterTime"), moving("injectBounce")],
					},
					{ title: "Board", rows: [sized("columns"), sized("rows")] },
				]);

	const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let motion = new PieceMotion(game);
	let injection = new Injection(game);
	let previewed: PieceType | null = nextType(game); // the shape above the board
	let overMs = 0; // since it was game over
	let underPadding = false; // the last piece is seen only below the padding

	/** Where the piece in play shows: the whole card, or only below its padding. */
	const cutPiece = (below: boolean): void => {
		const { card, cells } = layout;
		const cut = {
			...card,
			y: cells.y,
			height: card.y + card.height - cells.y,
		};
		underPadding = below;
		pieceWindow.redraw(
			below ? { ...layout, card: cut } : layout,
			current,
			theme(),
		);
	};
	let layout: BoardLayout;
	const drawPile = (): void => {
		pile.redraw(game.bodies, layout, current, theme());
	};
	const drawPiece = (): void => {
		const shown = game.piece ?? lastPiece(game);
		const shapes = shown ? [pieceOnBoard(shown)] : [];
		falling.redraw(shapes, layout, current, theme());
	};

	// Only the picture moves between cells: the game is always on one.
	const movePiece = (elapsedMs: number): void => {
		const drawn = motion.draw(game, {
			config: current,
			part: clock.part,
			elapsedMs,
			lessMotion: lessMotion.matches,
			wayInMs: injection.wayInMs(game, current),
		});
		pile.pose(
			game.bodies,
			drawn.gives,
			drawn.press,
			layout,
			current,
			drawn.finishing,
		);
		const { cells, card, cell } = layout;
		const { waiting, flight, opacity, soft } = injection.draw(game, {
			config: current,
			drawn,
			top: (card.y - cells.y) / cell,
			part: clock.part,
			elapsedMs,
			lessMotion: lessMotion.matches,
		});
		if (waiting.type !== previewed) {
			previewed = waiting.type;
			readouts.showNext(previewCells(), layout, current, theme());
		}
		readouts.poseNext(layout, waiting);
		const last = lastPiece(game);
		if (last) {
			overMs += elapsedMs;
			const cells = pieceOnBoard(last);
			const bottom = Math.max(...cells.map(({ y }) => y + 1));
			const entry = lastEntry(
				lessMotion.matches ? Number.POSITIVE_INFINITY : overMs,
				bottom,
				current,
			);
			// Behind the pile: what it can't get past covers it.
			app.stage.addChildAt(pieceWindow, app.stage.getChildIndex(inBoard));
			if (!underPadding) cutPiece(true);
			pieceWindow.show(entry.opacity, entry.soft);
			falling.spin({ x: 0, y: 0 }, 0);
			falling.pose(
				bottomMiddle(cells, layout, current),
				entry.lift * layout.cell,
				entry.size,
				entry.size,
				0,
			);
			return;
		}
		overMs = 0;
		if (underPadding) cutPiece(false);
		app.stage.addChild(pieceWindow);
		pieceWindow.show(opacity, soft);
		if (!game.piece) return;
		const pose = flight ?? drawn;
		falling.spin(
			{
				x: layout.cells.x + drawn.about.x * layout.cell,
				y: layout.cells.y + drawn.about.y * layout.cell,
			},
			drawn.angle,
		);
		falling.pose(
			bottomMiddle(pieceOnBoard(game.piece), layout, current),
			pose.lift * layout.cell,
			pose.width,
			pose.height,
			pose.aside * layout.cell,
		);
	};

	// The piece above the board, as it will appear.
	const previewCells = (): readonly Cell[] =>
		previewed ? pieceCells(previewed, 0) : [];

	const redraw = (): void => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		const page = current.look.page[theme()];
		document.body.style.background = page;
		app.renderer.background.color = page;
		app.renderer.resize(width, height, pixelRatio());

		layout = layoutBoard(width, height, current);
		board.redraw(layout, current, theme());
		inBoard.redraw(layout, current, theme());
		cutPiece(false);
		drawPile();
		drawPiece();
		movePiece(0);
		const values = { ...SAMPLE_READOUTS, next: previewCells() };
		readouts.redraw(layout, current, theme(), values, pixelRatio());
		tab?.redraw(layout, current, theme());
		app.render();
	};

	const startOver = (): void => {
		game = newGame(current);
		motion = new PieceMotion(game);
		injection = new Injection(game);
		redraw();
	};

	window.addEventListener("resize", redraw);
	prefersDark.addEventListener("change", redraw);
	// A graphics reset empties every texture generated at run time, such as the shadow.
	// PixiJS restores its own state first: its listener was added during init.
	app.canvas.addEventListener("webglcontextrestored", redraw);
	redraw();

	app.ticker.add((ticker) => {
		const shown = game;
		// elapsedMS is the real time: deltaMS is already capped by PixiJS.
		const ticks = clock.advance(ticker.elapsedMS);
		for (let i = 0; i < ticks; i++) {
			const before = game;
			const down = keys.softDrop();
			game = startAgain.step(game, down, keys.shift(), keys.spin());
			if (game.bodies !== before.bodies) keys.newPressNeeded();
			injection.tick(before, game);
			motion.tick(before, game, down, keys.heldSide(), current);
		}
		// The app draws every frame, so only what changed needs new shapes.
		if (game.bodies !== shown.bodies) drawPile();
		if (game.piece !== shown.piece) drawPiece();
		movePiece(ticker.elapsedMS);
	});
}

await start();
