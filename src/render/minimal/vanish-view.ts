import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import { strokeSeams } from "./body-shape";
import type { BoardLayout } from "./layout";
import type { Edge } from "./outline";

const PERCENT = 100;

/** A rounded box of a line on its way out, in cells of the board. */
export interface Vanishing {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
	/** From 0, square, over 1, a piece's corners, to 2, round. */
	readonly round: number;
}

/** A faint line between two of its cells, in cells of the board. */
export type Seam = Edge;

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
		seams: readonly Seam[] = [],
	): void {
		if (boxes.length === 0 && this.empty) return;
		this.empty = boxes.length === 0;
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
				.roundRect(x, y, width, height, radius)
				.fill(look.piece[theme]);
		}
		if (seams.length === 0) return;
		for (const { from, to } of seams) {
			this.seamLines
				.moveTo(cells.x + from.x * cell, cells.y + from.y * cell)
				.lineTo(cells.x + to.x * cell, cells.y + to.y * cell);
		}
		strokeSeams(this.seamLines, scale, config, theme);
	}
}
