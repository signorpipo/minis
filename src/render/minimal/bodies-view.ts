import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import type { Theme } from "./board-view";
import { addBody, strokeSeams } from "./body-shape";
import type { Point } from "./grid";
import type { BoardLayout } from "./layout";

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

	/** Moves and squashes what's drawn, about `base`: the middle of its bottom edge. */
	pose(base: Point, lift: number, width: number, height: number): void {
		this.pivot.set(base.x, base.y);
		this.position.set(base.x, base.y - lift);
		this.scale.set(width, height);
	}

	redraw(
		bodies: readonly (readonly Cell[])[],
		{ cell, cells, scale }: BoardLayout,
		config: Config,
		theme: Theme,
	): void {
		this.shapes.clear();
		this.seamLines.clear();
		if (bodies.length === 0) return;
		for (const body of bodies) {
			addBody(this.shapes, this.seamLines, body, cells, cell, config, theme);
		}
		strokeSeams(this.seamLines, scale, config, theme);
	}
}
