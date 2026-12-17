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

	redraw({ card, scale }: BoardLayout, { look }: Config, theme: Theme): void {
		const { x, y, width, height } = card;
		this.edge
			.clear()
			.roundRect(x, y, width, height, look.cardCorner.value * scale)
			.fill(look.card[theme]);
	}
}
