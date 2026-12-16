import { Application } from "pixi.js";
import { config } from "../config";
import { BoardView, type Theme } from "../render/minimal/board-view";
import { layoutBoard } from "../render/minimal/layout";
import "./style.css";

const MAX_PIXEL_RATIO = 2; // TECH.md, Performance

function pixelRatio(): number {
	return Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
}

async function start(): Promise<void> {
	const prefersDark = matchMedia("(prefers-color-scheme: dark)");
	const theme = (): Theme => (prefersDark.matches ? "dark" : "light");
	document.body.style.background = config.look.page[theme()];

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
	app.stage.addChild(board);

	const redraw = (): void => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		const page = config.look.page[theme()];
		document.body.style.background = page;
		app.renderer.background.color = page;
		app.renderer.resize(width, height, pixelRatio());
		board.redraw(layoutBoard(width, height, config), config, theme());
		app.render();
	};

	window.addEventListener("resize", redraw);
	prefersDark.addEventListener("change", redraw);
	redraw();
}

await start();
