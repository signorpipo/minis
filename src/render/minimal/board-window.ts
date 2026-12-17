import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout } from "./layout";

/**
 * Where pieces show: below the top padding, inside the card. While one is
 * injected also above the board, so it goes in behind the padding and comes
 * out under it.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private open = false;
	private last: [BoardLayout, Config, Theme] | null = null;

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.addChild(this.edge, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	/** Open while a piece is injected from outside the board. */
	setOpen(open: boolean): void {
		if (open === this.open) return;
		this.open = open;
		if (this.last) this.redraw(...this.last);
	}

	redraw(layout: BoardLayout, config: Config, theme: Theme): void {
		this.last = [layout, config, theme];
		const { card, cells, header, scale } = layout;
		const { look } = config;
		const radius = look.cardCorner.value * scale;
		const right = card.x + card.width;
		const bottom = card.y + card.height;
		const fill = look.card[theme];
		// One shape: overlapping parts of a mask would cut each other out.
		this.edge
			.clear()
			.roundShape(
				[
					{ x: card.x, y: cells.y, radius: 0 },
					{ x: right, y: cells.y, radius: 0 },
					{ x: right, y: bottom, radius },
					{ x: card.x, y: bottom, radius },
				],
				0,
			)
			.fill(fill);
		if (!this.open) return;
		const top = header.y - header.height;
		this.edge.rect(card.x, top, card.width, card.y - top).fill(fill);
	}
}
