import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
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
	/** Where the faint lines between its cells are, across. */
	readonly seams?: readonly number[];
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
	): void {
		if (boxes.length === 0 && this.empty) return;
		this.empty = boxes.length === 0;
		this.shapes.clear();
		this.seamLines.clear();
		const { look } = config;
		const corner = (cell * look.pieceCorner.value) / PERCENT;
		const inset = look.seamInset.value / PERCENT;
		let seams = false;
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
			for (const at of box.seams ?? []) {
				const across = cells.x + at * cell;
				this.seamLines
					.moveTo(across, y + inset * cell)
					.lineTo(across, y + height - inset * cell);
				seams = true;
			}
		}
		if (seams) strokeSeams(this.seamLines, scale, config, theme);
	}
}
