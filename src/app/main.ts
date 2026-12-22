import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import { Application } from "pixi.js";
import { type Config, config } from "../config";
import { softDropUnits, TICKS_PER_SECOND, toTicks } from "../config/ticks";
import { nextType, pieceOnBoard, startGame } from "../core/game";
import { type Cell, type PieceType, pieceCells } from "../core/pieces";
import { Keys } from "../input/keys";
import { BoardView, type Theme } from "../render/minimal/board-view";
import { BoardWindow } from "../render/minimal/board-window";
import { BodiesView, bottomMiddle } from "../render/minimal/bodies-view";
import { type BoardLayout, layoutBoard } from "../render/minimal/layout";
import { PileView } from "../render/minimal/pile-view";
import { ReadoutsView } from "../render/minimal/readouts-view";
import { VanishView } from "../render/minimal/vanish-view";
import { entryWaitMs, Injection } from "../render/motion/injection";
import { LineClear, latestInflateMs } from "../render/motion/line-clear";
import { PieceMotion } from "../render/motion/piece-motion";
import { Release } from "../render/motion/release";
import { Settling } from "../render/motion/settling";
import { Slam } from "../render/motion/slam";
import { FixedStep, StartUp } from "./fixed-step";
import { Flow } from "./flow";
import { SAMPLE_READOUTS } from "./sample-readouts";
import { Screens } from "./screens";
import { StartAgain } from "./start-again";
import {
	SETUPS,
	setupIndex,
	TEST_HIDDEN_ROWS,
	TEST_ROWS,
	type TestSetup,
	withTestTetrominoes,
} from "./test-board";
import { startUiMotion } from "./ui-motion";
import "./style.css";

const MAX_PIXEL_RATIO = 2; // TECH.md, Performance
const FONT_WEIGHTS = [700, 800];
const MS_PER_SECOND = 1000;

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
	const vanishing = new VanishView();
	const ticksPerRow = toTicks(config.speed.fallTime.value);
	const keys = new Keys(
		window,
		toTicks(config.controls.repeatWait.value),
		toTicks(config.controls.repeatEvery.value),
	);
	const emptyGame = (values: Config, order?: readonly PieceType[]) => {
		const { board, speed } = values;
		const stepMs = (ticksPerRow * MS_PER_SECOND) / TICKS_PER_SECOND;
		return startGame(
			{
				columns: board.columns.value,
				rows: board.rows.value,
				ticksPerRow,
				hiddenRows: board.hiddenRows.value,
				maxLifts: config.controls.maxLifts.value,
				lineWait: toTicks(speed.lineWait.value),
				spawnAbove: true,
				// A piece after a line is all in before it first falls.
				afterClear: toTicks(
					entryWaitMs(stepMs, values.motion, latestInflateMs(values, stepMs)) /
						MS_PER_SECOND,
				),
				softDrop: softDropUnits(
					ticksPerRow,
					config.speed.softDrop.value,
					config.speed.softDropMost.value,
				),
			},
			order,
		);
	};
	// The test boards (test-board.ts) only on the dev server, and only when asked
	// for with `?test` in the address: the game itself is the normal board. Not
	// `DEV`, which is also true in the builds the browser tests make.
	const testRows =
		import.meta.hot !== undefined &&
		new URLSearchParams(window.location.search).has("test");
	// R swaps to the next setup (test-board.ts).
	// `?test=bridge` opens that setup; plain `?test` the first.
	let setupAt = setupIndex(
		new URLSearchParams(window.location.search).get("test"),
	);
	const setup = (): TestSetup => SETUPS[setupAt] as TestSetup;
	// A small label on the test boards: which setup, on the row of Best, at the
	// right (not in the game).
	const testLabel = document.createElement("div");
	testLabel.style.cssText =
		"position:fixed;font-family:Nunito,ui-rounded,system-ui,sans-serif;font-weight:800;transform:translate(-100%,-50%);pointer-events:none;z-index:0";
	const labelSetup = (): void => {
		testLabel.textContent = `${setupAt + 1} / ${SETUPS.length}`;
	};
	if (testRows) {
		labelSetup();
		document.body.append(testLabel);
	}
	const newGame = (values: Config) =>
		testRows
			? withTestTetrominoes(emptyGame(values, setup().falling), setup().floor)
			: emptyGame(values);
	const withSetup = (values: Config): Config =>
		testRows
			? {
					...values,
					board: {
						...values.board,
						columns: { ...values.board.columns, value: setup().columns },
						rows: { ...values.board.rows, value: TEST_ROWS },
						// Room over the board for a bar standing up.
						hiddenRows: { ...values.board.hiddenRows, value: TEST_HIDDEN_ROWS },
					},
				}
			: values;
	let current: Config = withSetup(config);
	let game = newGame(current);
	let emptyFor = 0; // ticks, for the test rows to come back
	const startAgain = new StartAgain(toTicks(config.speed.againAfter.value));
	const clock = new FixedStep(config.speed.catchUp.value);
	const startUp = new StartUp();
	const inBoard = new BoardWindow([vanishing, pile]);
	const pieceWindow = new BoardWindow([falling]);
	// The piece last: it comes out of the preview.
	app.stage.addChild(board, inBoard, readouts, pieceWindow);

	// Left out of release builds: players don't get the debug panel.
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
		setting: current.board[key],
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
	/** Also a rule of the game, so it starts a new one. */
	const lineWait = {
		setting: config.speed.lineWait,
		onRelease: true,
		change: (value: number): void => {
			const { speed } = current;
			current = {
				...current,
				speed: { ...speed, lineWait: { ...speed.lineWait, value } },
			};
			startOver();
		},
	};
	/** How slow the game runs while Q is held. */
	const slowing = {
		setting: config.speed.slowMotion,
		change: (value: number): void => {
			const { speed } = current;
			current = {
				...current,
				speed: { ...speed, slowMotion: { ...speed.slowMotion, value } },
			};
		},
	};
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
							lineWait,
						],
					},
					{
						title: "Line clear",
						rows: [
							moving("clearWobble"),
							moving("clearTime"),
							moving("clearHop"),
							moving("clearLift"),
							moving("clearFallStretch"),
							moving("clearTurn"),
						],
					},
					{
						title: "Next piece",
						rows: [moving("enterTime"), moving("injectBounce")],
					},
					{ title: "Board", rows: [sized("columns"), sized("rows")] },
					{ title: "Slow motion (hold Q)", rows: [slowing] },
				]);

	// The game waits on the start screen, and while P holds it.
	const flow = new Flow();
	const screens = new Screens(flow, () => keys.releaseAll());
	const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let motion = new PieceMotion(game);
	let injection = new Injection(game);
	// A new game waits a moment, then the first piece's whole intro plays.
	const beginIntro = (): void => {
		const wait = current.speed.startWait.value * 1000;
		startUp.begin(
			wait + (lessMotion.matches ? 0 : injection.introMs(game, current)),
		);
	};
	beginIntro();
	let slam = new Slam();
	let clearing = new LineClear();
	let settling = new Settling();
	let release = new Release();
	let piled: readonly (readonly Cell[])[] = []; // what the pile shows
	let previewed: PieceType | null = nextType(game); // the shape above the board
	let layout: BoardLayout;
	const drawPile = (bodies: readonly (readonly Cell[])[]): void => {
		piled = bodies;
		inBoard.show(1, softTop());
		pile.redraw(bodies, layout, current, theme());
	};
	const softTop = (): number => current.motion.injectFade.value / 100;
	const drawPiece = (): void => {
		const shapes = game.piece ? [pieceOnBoard(game.piece)] : [];
		falling.redraw(shapes, layout, current, theme());
	};

	// Only the picture moves between cells: the game is always on one.
	const movePiece = (elapsedMs: number): void => {
		// After a line, the next piece starts to come in as the landed one inflates.
		const holdMs = clearing.inflatesAfterMs(game, current) ?? 0;
		const drawn = motion.draw(game, {
			config: current,
			part: clock.part,
			elapsedMs,
			lessMotion: lessMotion.matches,
			wayInMs: injection.wayInMs(game, current, holdMs),
		});
		// A hard drop lands in the pile, where the next piece's motion doesn't reach.
		const slamming = slam.draw(game, {
			config: current,
			part: clock.part,
			lessMotion: lessMotion.matches,
		});
		const clear = clearing.draw(game, {
			config: current,
			part: clock.part,
			lessMotion: lessMotion.matches,
			wayInMs: injection.wayInMs(game, current, holdMs),
		});
		const bodies = clear?.bodies ?? game.bodies;
		if (bodies !== piled) drawPile(bodies);
		vanishing.show(
			clear?.vanishing ?? [],
			layout,
			current,
			theme(),
			clear?.jelly,
			clear?.ghosts,
		);
		const { gives, press, finishing } = clear
			? {
					gives: clear.gives,
					press: clear.press ?? 1,
					finishing: clear.finishing ?? null,
				}
			: (slamming ?? drawn);
		settling.watch(clear?.gives ?? null);
		// A landing's squash that the next landing would cut eases out (release.ts).
		const posed = release.apply(
			bodies,
			{
				gives: settling.apply(gives, current, clock.part),
				press,
				finishing,
			},
			lessMotion.matches ? 0 : elapsedMs,
			current,
		);
		pile.pose(
			bodies,
			posed.gives,
			posed.press,
			layout,
			current,
			posed.finishing,
		);
		const { cells, card, cell } = layout;
		const { waiting, flight, opacity } = injection.draw(game, {
			config: current,
			drawn,
			top: (card.y - cells.y) / cell,
			part: clock.part,
			elapsedMs,
			lessMotion: lessMotion.matches,
			holdMs,
			introMs:
				startUp.waitedMs === undefined
					? undefined
					: Math.max(
							0,
							startUp.waitedMs - current.speed.startWait.value * 1000,
						),
		});
		if (waiting.type !== previewed) {
			previewed = waiting.type;
			readouts.showNext(previewCells(), layout, current, theme());
		}
		readouts.poseNext(layout, waiting);
		// The soft fade at the top is part of the board and always on (designer,
		// 2026-12-21): a piece near the top is a little faded. To refine later.
		pieceWindow.show(clear?.hidesPiece ? 0 : opacity, softTop());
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

	const drawReadouts = (): void => {
		const values = {
			...SAMPLE_READOUTS,
			lines: game.lines,
			next: previewCells(),
		};
		readouts.redraw(layout, current, theme(), values, pixelRatio());
		const { footer } = layout;
		testLabel.style.left = `${footer.x + footer.width - current.ui.readoutInset.value * layout.uiScale}px`;
		testLabel.style.fontSize = `${current.ui.textSize.value * layout.uiScale}px`;
		testLabel.style.color = current.look.label[theme()];
		testLabel.style.top = `${footer.y + footer.height / 2}px`;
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
		pieceWindow.redraw(layout, current, theme());
		drawPile(game.bodies);
		drawPiece();
		movePiece(0);
		drawReadouts();
		tab?.redraw(layout, current, theme());
		screens.paint(current, theme());
		app.render();
	};

	const startOver = (): void => {
		game = newGame(current);
		motion = new PieceMotion(game);
		injection = new Injection(game);
		slam = new Slam();
		clearing = new LineClear();
		settling = new Settling();
		release = new Release();
		beginIntro();
		redraw();
	};

	const nextSetup = (): void => {
		setupAt = (setupAt + 1) % SETUPS.length;
		current = withSetup(current);
		document.title = `Minis: ${setup().name}`;
		labelSetup();
		emptyFor = 0;
		startOver();
	};

	window.addEventListener("resize", redraw);
	prefersDark.addEventListener("change", redraw);
	// A graphics reset empties every texture generated at run time, such as the shadow.
	// PixiJS restores its own state first: its listener was added during init.
	app.canvas.addEventListener("webglcontextrestored", redraw);
	redraw();

	app.ticker.add((ticker) => {
		if (keys.pause()) {
			flow.togglePause();
			keys.releaseAll(); // a held key would be stuck on after the pause
			screens.update();
		}
		if (!flow.running) return; // frozen: the picture and the clock
		if (testRows && keys.nextSetup()) nextSetup();
		if (testRows && keys.restartSetup()) {
			emptyFor = 0;
			startOver();
		}
		const shown = game;
		// elapsedMS is the real time: deltaMS is already capped by PixiJS.
		// Hold Q in a build with the Debug panel: everything runs slower.
		const slow = tab && keys.slowMotion() ? current.speed.slowMotion.value : 1;
		const elapsed = startUp.frame(ticker.elapsedMS / slow);
		const ticks = clock.advance(elapsed);
		for (let i = 0; i < ticks; i++) {
			const before = game;
			const down = keys.softDrop();
			game = startAgain.step(
				game,
				down,
				keys.shift(),
				keys.spin(),
				keys.slam(),
			);
			if (startAgain.restarted) {
				// A new game starts like any other: wait, then the first piece's intro.
				// On the dev server it is the setup's board, not an empty one.
				if (testRows) game = newGame(current);
				emptyFor = 0;
				motion = new PieceMotion(game);
				injection = new Injection(game);
				slam = new Slam();
				clearing = new LineClear();
				settling = new Settling();
				release = new Release();
				beginIntro();
				keys.newPressNeeded();
				redraw();
				break;
			}
			if (game.bodies !== before.bodies) keys.newPressNeeded();
			injection.tick(before, game);
			// Once all are cleared and seen to fall, the test rows come back, except on
			// the full board: it came back while the next piece was entering, and went
			// again at once (designer, 2026-12-21). R brings it back.
			const cleared =
				game.locks > 0 &&
				game.bodies.length === 0 &&
				setup().floor !== "topgap" &&
				setup().floor !== "topgapT";
			emptyFor = testRows && cleared ? emptyFor + 1 : 0;
			if (emptyFor === TICKS_PER_SECOND)
				game = withTestTetrominoes(game, setup().floor);
			motion.tick(before, game, down, keys.heldSide(), current);
			slam.tick(game);
			clearing.tick(before, game);
			settling.tick(before, game);
		}
		// The app draws every frame, so only what changed needs new shapes.
		if (game.lines !== shown.lines) drawReadouts();
		if (game.piece !== shown.piece) drawPiece();
		movePiece(elapsed);
	});
}

await start();
