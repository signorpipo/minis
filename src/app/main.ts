import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import { Application } from "pixi.js";
import { type Config, config } from "../config";
import { softDropUnits, TICKS_PER_SECOND, toTicks } from "../config/ticks";
import {
	canFall,
	type Down,
	type Game,
	pieceOnBoard,
	startGame,
} from "../core/game";
import type { Cell } from "../core/pieces";
import { Keys } from "../input/keys";
import { BoardView, type Theme } from "../render/minimal/board-view";
import { BoardWindow } from "../render/minimal/board-window";
import { BodiesView, bottomMiddle } from "../render/minimal/bodies-view";
import { type BoardLayout, layoutBoard } from "../render/minimal/layout";
import { PileView } from "../render/minimal/pile-view";
import { ReadoutsView } from "../render/minimal/readouts-view";
import { entryLift } from "../render/motion/entry";
import { fallPose, type Pose, stillAbove } from "../render/motion/fall-pose";
import { glideLength } from "../render/motion/glide";
import { reaction } from "../render/motion/reaction";
import { sideGlide, sidePose, sideStrength } from "../render/motion/sideways";
import { FixedStep } from "./fixed-step";
import { SAMPLE_READOUTS } from "./sample-readouts";
import { StartAgain } from "./start-again";
import { startUiMotion } from "./ui-motion";
import "./style.css";

const MAX_PIXEL_RATIO = 2; // TECH.md, Performance
const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const STILL: Pose = { lift: 0, width: 1, height: 1 };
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
	let game = startGame({
		columns: config.board.columns.value,
		rows: config.board.rows.value,
		ticksPerRow,
		softDrop: softDropUnits(
			ticksPerRow,
			config.speed.softDrop.value,
			config.speed.softDropMost.value,
		),
	});
	const startAgain = new StartAgain(toTicks(config.speed.againAfter.value));
	const clock = new FixedStep(config.speed.catchUp.value);
	const inBoard = new BoardWindow([pile, falling]);
	app.stage.addChild(board, inBoard, readouts);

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
	const setPileSquash = (value: number): void => {
		const { motion } = current;
		current = {
			...current,
			motion: { ...motion, pileSquash: { ...motion.pileSquash, value } },
		};
	};
	const setLandTime = (value: number): void => {
		const { motion } = current;
		current = {
			...current,
			motion: { ...motion, landTime: { ...motion.landTime, value } },
		};
	};
	const setSideSquish = (value: number): void => {
		const { motion } = current;
		current = {
			...current,
			motion: { ...motion, sideSquish: { ...motion.sideSquish, value } },
		};
	};
	const tab =
		import.meta.env.MODE === "production"
			? null
			: new (await import("../debug/tab")).DebugTab([
					{ setting: config.look.pieceGap, change: setPieceGap },
					{ setting: config.motion.squish, change: setSquish },
					{ setting: config.motion.stretch, change: setStretch },
					{ setting: config.motion.sideSquish, change: setSideSquish },
					{ setting: config.motion.pileSquash, change: setPileSquash },
					{ setting: config.motion.landTime, change: setLandTime },
				]);

	const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let ticksSinceDrop = 0;
	let ticksInPlay = 0; // since the piece appeared
	let appearedAt: readonly Cell[] = game.piece ? pieceOnBoard(game.piece) : [];
	let down: Down = null; // in the last tick
	let rushed = false; // down made the last drop
	let side = 0; // the last move's, since the piece appeared
	let ticksSinceSide = Number.POSITIVE_INFINITY;
	let carried = 0; // the side squash left over from the move before
	let movedSinceDrop = false;
	let entering = true; // until the piece first drops a cell
	let layout: BoardLayout;
	const drawPile = (): void => {
		pile.redraw(game.bodies, layout, current, theme());
	};
	const drawPiece = (): void => {
		const shapes = game.piece ? [pieceOnBoard(game.piece)] : [];
		falling.redraw(shapes, layout, current, theme());
	};

	// Only the picture moves between cells: the game is always on one.
	const movePiece = (): void => {
		if (!game.piece) {
			pile.pose(game.bodies, [], 0, layout, current);
			return;
		}
		const since = (ticksSinceDrop + clock.part) * MS_PER_TICK;
		const stepMs = game.rules.ticksPerRow * MS_PER_TICK;
		const cells = pieceOnBoard(game.piece);
		const edge = (layout.cells.y - layout.card.y) / layout.cell;
		const from = entryLift(appearedAt, game.bodies, edge, current.look);
		const speed = game.rules.softDrop;
		const rushing =
			down && !entering && !movedSinceDrop
				? Math.max(0, game.untilFall - speed * clock.part) /
					game.rules.ticksPerRow
				: undefined;
		const sinceSide = (ticksSinceSide + clock.part) * MS_PER_TICK;
		const behind = lessMotion.matches
			? 0
			: sideGlide(sinceSide, side, current.motion);
		const { lift, width, height, hit } = lessMotion.matches
			? STILL
			: fallPose(
					{
						sinceMs: since,
						// No stretch on the way across: below the old column may be a block.
						untilMs: behind
							? Number.POSITIVE_INFINITY
							: (game.untilFall - clock.part) * MS_PER_TICK,
						stepMs,
						canFall: canFall(game),
						enterFrom: entering ? from : undefined,
						rushing,
						rushedMs: rushed ? stepMs / speed : undefined,
					},
					cells,
					current,
				);
		// If down hurries a piece that's still coming in, that carries on too.
		const above =
			entering || lessMotion.matches
				? 0
				: stillAbove(
						(ticksInPlay + clock.part) * MS_PER_TICK,
						stepMs,
						from,
						current.motion,
					);
		// What's below gives, and the piece goes down with it.
		let sink = 0;
		if (hit && !movedSinceDrop) {
			const gives = reaction(cells, game.bodies, game.rules.rows, current);
			pile.pose(game.bodies, gives.pile, hit, layout, current);
			sink = gives.piece.sink * hit;
		} else pile.pose(game.bodies, [], 0, layout, current);
		const across = lessMotion.matches
			? { aside: 0, width: 1, height: 1, strength: 0 }
			: sidePose(sinceSide, side, carried, cells, current);
		// Squashed sideways, it has that much less room to widen.
		const wide = 1 + (width - 1) * (1 - across.strength);
		falling.pose(
			bottomMiddle(cells, layout, current),
			(lift + above - sink) * layout.cell,
			wide * across.width,
			height * across.height,
			across.aside * layout.cell,
		);
	};

	/** What the picture needs to know of this tick's move and drop. */
	const follow = (before: Game): void => {
		ticksSinceDrop++;
		const from = before.piece;
		const to = game.piece;
		if (!from || !to) return;
		const stepMs = game.rules.ticksPerRow * MS_PER_TICK;
		if (to.x !== from.x) {
			const toward = to.x - from.x;
			carried =
				toward === side
					? Math.max(
							0,
							sideStrength(
								ticksSinceSide * MS_PER_TICK,
								carried,
								current.motion,
							),
						)
					: 0;
			side = toward;
			ticksSinceSide = 0;
			movedSinceDrop = true;
			appearedAt = appearedAt.map(({ x, y }) => ({ x: x + side, y }));
			if (!entering) {
				// A fall glide ends at once. Sliding onto ground squishes there.
				const arrived = Math.ceil(
					glideLength(stepMs, current.motion) / MS_PER_TICK,
				);
				const landed = canFall(before) && !canFall(game);
				ticksSinceDrop = landed ? arrived : Math.max(ticksSinceDrop, arrived);
			}
		}
		if (to.y !== from.y) {
			// A drop ends a side glide at once: that corner may be a block.
			const across = current.motion.sideGlideTime.value / MS_PER_TICK;
			ticksSinceSide = Math.max(ticksSinceSide, Math.ceil(across));
			entering = false;
			rushed = down !== null;
			movedSinceDrop = false;
			ticksSinceDrop = 0;
		}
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
		inBoard.redraw(layout, current, theme());
		drawPile();
		drawPiece();
		movePiece();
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
		const shown = game;
		// elapsedMS is the real time: deltaMS is already capped by PixiJS.
		const ticks = clock.advance(ticker.elapsedMS);
		for (let i = 0; i < ticks; i++) {
			const before = game;
			down = keys.softDrop();
			game = startAgain.step(game, down, keys.shift());
			ticksInPlay++;
			ticksSinceSide++;
			if (game.bodies !== before.bodies) {
				entering = true;
				rushed = false;
				down = null;
				keys.newPressNeeded();
				ticksInPlay = 0;
				appearedAt = game.piece ? pieceOnBoard(game.piece) : [];
				ticksSinceDrop = 0;
				side = 0;
				carried = 0;
				ticksSinceSide = Number.POSITIVE_INFINITY;
				movedSinceDrop = false;
			} else follow(before);
		}
		// The app draws every frame, so only what changed needs new shapes.
		if (game.bodies !== shown.bodies) drawPile();
		if (game.piece !== shown.piece) drawPiece();
		movePiece();
	});
}

await start();
