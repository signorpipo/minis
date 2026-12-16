import type { Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import type { Theme } from "./board-view";
import type { Point } from "./grid";
import { insetLoop, isOuterCorner, seams, traceOutline } from "./outline";

const PERCENT = 100;

function isHole(loop: readonly Point[]): boolean {
	let twiceArea = 0;
	loop.forEach((a, i) => {
		const b = loop[(i + 1) % loop.length] as Point;
		twiceArea += a.x * b.y - b.x * a.y;
	});
	return twiceArea < 0;
}

/**
 * Adds one body as a fused shape, with the lines between its cells. The board
 * and the next piece both use it, so they always match. Call `strokeSeams`
 * once every body is added.
 */
export function addBody(
	shapes: Graphics,
	seamLines: Graphics,
	body: readonly Cell[],
	origin: Point,
	size: number,
	{ look }: Config,
	theme: Theme,
): void {
	// The gap between two bodies is shared: each gives half.
	const inset = look.pieceGap.value / PERCENT / 2;
	const outerRadius = (size * look.pieceCorner.value) / PERCENT;
	const innerRadius = (size * look.pieceInnerCorner.value) / PERCENT;
	const onScreen = ({ x, y }: Point): Point => ({
		x: origin.x + x * size,
		y: origin.y + y * size,
	});

	const loops = traceOutline(body).map((loop) => ({
		hole: isHole(loop),
		points: insetLoop(loop, inset).map((point, i) => ({
			...onScreen(point),
			radius: isOuterCorner(loop, i) ? outerRadius : innerRadius,
		})),
	}));
	for (const { points, hole } of loops) {
		if (!hole) shapes.roundShape(points, outerRadius).fill(look.piece[theme]);
	}
	for (const { points, hole } of loops) {
		if (hole) shapes.roundShape(points, outerRadius).cut();
	}

	for (const { from, to } of seams(body, look.seamInset.value / PERCENT)) {
		const start = onScreen(from);
		const end = onScreen(to);
		seamLines.moveTo(start.x, start.y).lineTo(end.x, end.y);
	}
}

export function strokeSeams(
	seamLines: Graphics,
	scale: number,
	{ look }: Config,
	theme: Theme,
): void {
	if (look.seamStrength.value === 0) return;
	seamLines.stroke({
		width: Math.max(1, look.seamWidth.value * scale),
		color: look.card[theme],
		alpha: look.seamStrength.value / PERCENT,
		cap: "round",
	});
}
