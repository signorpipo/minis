import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import type { Theme } from "./board-view";
import type { Point } from "./grid";
import type { BoardLayout } from "./layout";
import { insetLoop, isOuterCorner, seams, traceOutline } from "./outline";

const PERCENT = 100;

/**
 * Pieces and bodies, each as one rounded shape in the single shade. Gaps tell
 * bodies apart and faint seams show their cells.
 */
export class BodiesView extends Container {
	private readonly shapes = new Graphics();
	private readonly seamLines = new Graphics();

	constructor() {
		super({ eventMode: "none" });
		this.addChild(this.shapes, this.seamLines);
	}

	redraw(
		bodies: readonly (readonly Cell[])[],
		{ cell, cells, scale }: BoardLayout,
		{ look }: Config,
		theme: Theme,
	): void {
		// The gap between two bodies is shared: each gives half.
		const inset = look.pieceGap.value / PERCENT / 2;
		const outerRadius = (cell * look.pieceCorner.value) / PERCENT;
		const innerRadius = (cell * look.pieceInnerCorner.value) / PERCENT;
		const onScreen = ({ x, y }: Point): Point => ({
			x: cells.x + x * cell,
			y: cells.y + y * cell,
		});

		this.shapes.clear();
		this.seamLines.clear();
		for (const body of bodies) {
			const loops = traceOutline(body).map((loop) => {
				const points = insetLoop(loop, inset).map((point, i) => ({
					...onScreen(point),
					radius: isOuterCorner(loop, i) ? outerRadius : innerRadius,
				}));
				return { points, hole: isHole(loop) };
			});
			for (const { points, hole } of loops) {
				if (!hole)
					this.shapes.roundShape(points, outerRadius).fill(look.piece[theme]);
			}
			for (const { points, hole } of loops) {
				if (hole) this.shapes.roundShape(points, outerRadius).cut();
			}

			for (const { from, to } of seams(body, look.seamInset.value / PERCENT)) {
				const start = onScreen(from);
				const end = onScreen(to);
				this.seamLines.moveTo(start.x, start.y).lineTo(end.x, end.y);
			}
		}
		if (bodies.length === 0 || look.seamStrength.value === 0) return;
		this.seamLines.stroke({
			width: Math.max(1, look.seamWidth.value * scale),
			color: look.card[theme],
			alpha: look.seamStrength.value / PERCENT,
			cap: "round",
		});
	}
}

function isHole(loop: readonly Point[]): boolean {
	let twiceArea = 0;
	loop.forEach((a, i) => {
		const b = loop[(i + 1) % loop.length] as Point;
		twiceArea += a.x * b.y - b.x * a.y;
	});
	return twiceArea < 0;
}
