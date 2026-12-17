import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import { Application } from "pixi.js";
import { type Config, config } from "../config";
import { TICKS_PER_SECOND, toTicks } from "../config/ticks";
import { canFall, pieceOnBoard, startGame } from "../core/game";
import type { PieceType } from "../core/pieces";
import { BoardView, type Theme } from "../render/minimal/board-view";
import { BodiesView } from "../render/minimal/bodies-view";
import { type BoardLayout, layoutBoard } from "../render/minimal/layout";
import { ReadoutsView } from "../render/minimal/readouts-view";
import { fallPose, type Pose } from "../render/motion/fall-pose";
import { FallAgain } from "./fall-again";
import { FixedStep } from "./fixed-step";
import { SAMPLE_READOUTS } from "./sample-readouts";
import { startUiMotion } from "./ui-motion";
import "./style.css";

const MAX_PIXEL_RATIO = 2; // TECH.md, Performance
const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;
const STILL: Pose = { lift: 0, width: 1, height: 1 };
const FONT_WEIGHTS = [700, 800];
const ONLY_PIECE: PieceType = "T"; // until pieces follow each other (PLAN.md, feature 4)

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
	const bodies = new BodiesView();
	const readouts = new ReadoutsView();
	let game = startGame(
		{
			columns: config.board.columns.value,
			rows: config.board.rows.value,
			ticksPerRow: toTicks(config.speed.fallTime.value),
		},
		ONLY_PIECE,
	);
	const fallAgain = new FallAgain(toTicks(config.speed.againAfter.value));
	const clock = new FixedStep(config.speed.catchUp.value);
	app.stage.addChild(board, bodies, readouts);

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
	const setSquish = (value: number): void => {
		const { motion } = current;
		current = {
			...current,
			motion: { ...motion, squish: { ...motion.squish, value } },
		};
	};
	const setStretch = (value: number): void => {
		const { motion } = current;
		current = {
			...current,
			motion: { ...motion, stretch: { ...motion.stretch, value } },
		};
	};
	const tab =
		import.meta.env.MODE === "production"
			? null
			: new (await import("../debug/tab")).DebugTab([
					{ setting: config.look.pieceGap, change: setPieceGap },
					{ setting: config.motion.squish, change: setSquish },
					{ setting: config.motion.stretch, change: setStretch },
				]);

	const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let ticksSinceDrop = Number.POSITIVE_INFINITY; // none yet
	let layout: BoardLayout;
	const drawPieces = (): void => {
		bodies.redraw([pieceOnBoard(game.piece)], layout, current, theme());
	};

	// Only the picture moves between cells: the game is always on one.
	const movePieces = (): void => {
		const since = (ticksSinceDrop + clock.part) * MS_PER_TICK;
		const stepMs = game.rules.ticksPerRow * MS_PER_TICK;
		const cells = pieceOnBoard(game.piece);
		const { lift, width, height } = lessMotion.matches
			? STILL
			: fallPose(
					{
						sinceMs: since,
						untilMs: (game.untilFall - clock.part) * MS_PER_TICK,
						stepMs,
						canFall: canFall(game),
					},
					cells,
					current,
				);
		const xs = cells.map(({ x }) => x);
		const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
		const halfGap = current.look.pieceGap.value / PERCENT / 2;
		const bottom = Math.max(...cells.map(({ y }) => y + 1)) - halfGap;
		bodies.pose(
			{
				x: layout.cells.x + middle * layout.cell,
				y: layout.cells.y + bottom * layout.cell,
			},
			lift * layout.cell,
			width,
			height,
		);
	};

	const redraw = (): void => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		const page = current.look.page[theme()];
		document.body.style.background = page;
		app.renderer.background.color = page;
		app.renderer.resize(width, height, pixelRatio());

		layout = layoutBoard(width, height, current);
		board.redraw(layout, current, theme());
		drawPieces();
		movePieces();
		readouts.redraw(layout, current, theme(), SAMPLE_READOUTS);
		tab?.redraw(layout, current, theme());
		app.render();
	};

	window.addEventListener("resize", redraw);
	prefersDark.addEventListener("change", redraw);
	// A graphics reset empties every texture generated at run time, such as the shadow.
	// PixiJS restores its own state first: its listener was added during init.
	app.canvas.addEventListener("webglcontextrestored", redraw);
	redraw();

	app.ticker.add((ticker) => {
		const shown = game.piece;
		// elapsedMS is the real time: deltaMS is already capped by PixiJS.
		const ticks = clock.advance(ticker.elapsedMS);
		for (let i = 0; i < ticks; i++) {
			const before = game.piece;
			game = fallAgain.step(game);
			if (game.piece === before) ticksSinceDrop++;
			else if (game.piece.y > before.y) ticksSinceDrop = 0;
			// Back at the top it just appears: no glide in from above the board.
			else ticksSinceDrop = Number.POSITIVE_INFINITY;
		}
		// The app draws every frame, so only a move needs new shapes.
		if (game.piece !== shown) drawPieces();
		movePieces();
	});
}

await start();
