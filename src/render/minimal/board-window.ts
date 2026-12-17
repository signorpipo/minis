import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import { FadeMask } from "./fade-mask";
import type { BoardLayout } from "./layout";

/** All of it, none of it, or fading in from the top line over `fade` cells. */
type Shows = "board" | "nowhere" | { readonly fade: number };

/**
 * What is inside the board: nothing shows past the card's edge. A piece being
 * injected fades in from the card's top line.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private readonly soft = new FadeMask();
	private readonly inside: Container[];
	private shows: Shows = "board";
	private layout: BoardLayout | null = null;

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.inside = inside;
		this.addChild(this.edge, this.soft, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	show(shows: Shows): void {
		this.shows = shows;
		for (const part of this.inside) part.visible = shows !== "nowhere";
		this.update();
	}

	private update(): void {
		const { shows, layout } = this;
		const fading = typeof shows !== "string";
		// The one that isn't the mask would be drawn over the board.
		this.edge.visible = !fading;
		this.soft.visible = fading;
		if (fading && layout)
			this.soft.place("below", layout.card.y, shows.fade, layout);
		const mask = fading ? this.soft : this.edge;
		if (this.mask !== mask) this.mask = mask;
	}

	redraw(layout: BoardLayout, { look }: Config, theme: Theme): void {
		this.layout = layout;
		const { x, y, width, height } = layout.card;
		this.edge
			.clear()
			.roundRect(x, y, width, height, look.cardCorner.value * layout.scale)
			.fill(look.card[theme]);
		this.update();
	}
}
