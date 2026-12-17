import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout } from "./layout";

type Shows =
	"board" | "behind" | "over" | "nowhere" | { readonly above: number };

/**
 * Where pieces show: below the top padding, inside the card. While one is
 * injected it may also show above the board, up to a line, or not at all.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private readonly inside: Container[];
	private shows: Shows = "board";
	private key = "board";
	private last: [BoardLayout, Config, Theme] | null = null;

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.inside = inside;
		this.addChild(this.edge, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	show(shows: Shows): void {
		const key = typeof shows === "string" ? shows : String(shows.above);
		if (key === this.key) return;
		this.key = key;
		this.shows = shows;
		for (const part of this.inside) part.visible = shows !== "nowhere";
		if (this.last) this.redraw(...this.last);
	}

	redraw(layout: BoardLayout, config: Config, theme: Theme): void {
		this.last = [layout, config, theme];
		const { card, cells, header, cell, scale } = layout;
		const { look } = config;
		const fill = look.card[theme];
		const { shows } = this;
		// Room for the wind-up, which rises over the readouts.
		const top = header.y - 2 * header.height;
		this.edge.clear();
		if (typeof shows !== "string") {
			const line = cells.y + shows.above * cell;
			this.edge.rect(card.x, top, card.width, line - top).fill(fill);
			return;
		}
		const radius = look.cardCorner.value * scale;
		const right = card.x + card.width;
		const bottom = card.y + card.height;
		const from = shows === "over" ? top : cells.y;
		// One shape: overlapping parts of a mask would cut each other out.
		this.edge
			.roundShape(
				[
					{ x: card.x, y: from, radius: 0 },
					{ x: right, y: from, radius: 0 },
					{ x: right, y: bottom, radius },
					{ x: card.x, y: bottom, radius },
				],
				0,
			)
			.fill(fill);
		if (shows === "behind")
			this.edge.rect(card.x, top, card.width, card.y - top).fill(fill);
	}
}
