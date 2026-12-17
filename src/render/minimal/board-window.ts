import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout } from "./layout";

/** What is inside the board: nothing shows past the card's edge. */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.addChild(this.edge, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	/** Open while a piece is injected from outside the board. */
	setOpen(open: boolean): void {
		if (open !== (this.mask === null || this.mask === undefined)) {
			// Not a mask, it would be drawn over the board.
			this.edge.visible = !open;
			this.mask = open ? null : this.edge;
		}
	}

	redraw({ card, scale }: BoardLayout, { look }: Config, theme: Theme): void {
		const { x, y, width, height } = card;
		this.edge
			.clear()
			.roundRect(x, y, width, height, look.cardCorner.value * scale)
			.fill(look.card[theme]);
	}
}
