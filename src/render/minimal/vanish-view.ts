import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Jelly } from "../motion/jelly";
import type { Theme } from "./board-view";
import { strokeSeams } from "./body-shape";
import type { BoardLayout } from "./layout";

const PERCENT = 100;

/** A rounded box of a line on its way out, in cells of the board. */
export interface Vanishing {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
	/** From 0, square, over 1, a piece's corners, to 2, round. */
	readonly round: number;
	/** Turned about its middle by this many radians. */
	readonly turn: number;
}

/** The full lines while they squash, and their squares as they pop. */
export class VanishView extends Container {
	private readonly shapes = new Graphics();
	private readonly seamLines = new Graphics();
	private empty = true;

	constructor() {
		super({ eventMode: "none" });
		this.addChild(this.shapes, this.seamLines);
	}

	show(
		boxes: readonly Vanishing[],
		{ cell, cells, scale }: BoardLayout,
		config: Config,
		theme: Theme,
		jellies: readonly Jelly[] = [],
	): void {
		const nothing = boxes.length === 0 && jellies.length === 0;
		if (nothing && this.empty) return;
		this.empty = nothing;
		this.shapes.clear();
		this.seamLines.clear();
		const { look } = config;
		const corner = (cell * look.pieceCorner.value) / PERCENT;
		for (const box of boxes) {
			const width = box.width * cell;
			const height = box.height * cell;
			if (width <= 0 || height <= 0) continue;
			const x = cells.x + box.left * cell;
			const y = cells.y + box.top * cell;
			const half = Math.min(width, height) / 2;
			const usual = Math.min(corner, half);
			const radius =
				box.round <= 1
					? usual * box.round
					: usual + (half - usual) * (box.round - 1);
			this.shapes
				.save()
				.translateTransform(x + width / 2, y + height / 2)
				.rotateTransform(box.turn)
				.roundRect(-width / 2, -height / 2, width, height, radius)
				.fill(look.piece[theme])
				.restore();
		}
		if (jellies.length === 0) return;
		const flat = (points: readonly { x: number; y: number }[]): number[] =>
			points.flatMap(({ x, y }) => [cells.x + x * cell, cells.y + y * cell]);
		for (const { loops, seams } of jellies) {
			for (const { points, hole } of loops) {
				if (!hole) this.shapes.poly(flat(points)).fill(look.piece[theme]);
			}
			for (const { points, hole } of loops) {
				if (hole) this.shapes.poly(flat(points)).cut();
			}
			for (const [first, ...rest] of seams) {
				if (!first) continue;
				const [x, y] = flat([first]) as [number, number];
				this.seamLines.moveTo(x, y);
				for (const point of rest) {
					const [toX, toY] = flat([point]) as [number, number];
					this.seamLines.lineTo(toX, toY);
				}
			}
		}
		strokeSeams(this.seamLines, scale, config, theme);
	}
}
