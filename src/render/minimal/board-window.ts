import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout } from "./layout";

/**
 * What is inside the board: nothing shows past the card's edge. A piece being
 * injected is the exception: all of it fades in, with no line to cut it.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private readonly inside: Container[];

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.inside = inside;
		this.addChild(this.edge, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	/** `opacity` from 0 to 1. Coming in, the edge doesn't cut. */
	show(opacity: number, comingIn: boolean): void {
		for (const part of this.inside) {
			part.alpha = opacity;
			part.visible = opacity > 0;
		}
		// Not the mask, it would be drawn over the board.
		this.edge.visible = !comingIn;
		const mask = comingIn ? null : this.edge;
		if ((this.mask ?? null) !== mask) this.mask = mask;
	}

	redraw(layout: BoardLayout, { look }: Config, theme: Theme): void {
		const { x, y, width, height } = layout.card;
		this.edge
			.clear()
			.roundRect(x, y, width, height, look.cardCorner.value * layout.scale)
			.fill(look.card[theme]);
	}
}
