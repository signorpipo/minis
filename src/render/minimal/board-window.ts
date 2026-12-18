import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import { FadeMask } from "./fade-mask";
import type { BoardLayout } from "./layout";

/**
 * What is inside the board: nothing shows past the card's edge. A piece being
 * injected comes in through a soft top line, fading in as a whole too.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private readonly soft = new FadeMask();
	private readonly inside: Container[];
	private fade: number | null = null; // cells of soft top line
	private open = false;
	private layout: BoardLayout | null = null;

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.inside = inside;
		this.addChild(this.edge, this.soft, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	/**
	 * `opacity` from 0 to 1. `fade`, for a piece coming in, is in cells.
	 * `open`: nothing is cut, for the piece that ends the game.
	 */
	show(opacity: number, fade: number | null, open = false): void {
		this.open = open;
		this.fade = fade;
		for (const part of this.inside) {
			part.alpha = opacity;
			part.visible = opacity > 0;
		}
		this.update();
	}

	private update(): void {
		const { fade, layout } = this;
		const soft = fade !== null;
		// The one that isn't the mask would be drawn over the board.
		this.edge.visible = !soft && !this.open;
		this.soft.visible = soft;
		if (soft && layout) this.soft.place(layout.card.y, fade, layout);
		const mask = soft ? this.soft : this.open ? null : this.edge;
		if ((this.mask ?? null) !== mask) this.mask = mask;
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
