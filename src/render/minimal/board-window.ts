import {
	BufferImageSource,
	Container,
	Graphics,
	Sprite,
	Texture,
} from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout } from "./layout";

type Shows =
	| "board"
	| "behind"
	| "over"
	| "nowhere"
	/** Only above a line, fading out toward it over `fade` cells. */
	| { readonly above: number; readonly fade: number }
	/** Only under the padding, fading in over `fade` cells. */
	| { readonly below: number };

// A fade's mask: a few pixels of slope, then solid for long enough that a
// piece is never past its end. It's white, so the slope is all there is.
const SOLID = 1008;
const SLOPE = 16;
const LONG = SOLID + SLOPE;
const WIDE = 8; // PixiJS clips a mask half a pixel inside its picture
const OPAQUE = 255;
const THINNEST = 1; // px: no fade at all is a line one pixel soft
const ROOM = 8; // cells of solid mask: more than a piece on its way in needs

/** Opaque, then fading to nothing, or the other way up. */
function fadeTexture(fadesOut: boolean): Texture {
	const pixels = new Uint8Array(WIDE * LONG * 4);
	for (let y = 0; y < LONG; y++) {
		const fromEnd = fadesOut ? LONG - 1 - y : y;
		const along = Math.min(1, fromEnd / (SLOPE - 1));
		const value = Math.round(OPAQUE * along * along * (3 - 2 * along));
		for (let x = 0; x < WIDE; x++) {
			// The mask reads red. Alpha stays full, or it would count twice.
			const at = (y * WIDE + x) * 4;
			pixels.set([value, value, value, OPAQUE], at);
		}
	}
	// Kept in memory, so a graphics reset gets it back (#20).
	const source = new BufferImageSource({
		resource: pixels,
		width: WIDE,
		height: LONG,
		format: "rgba8unorm",
		scaleMode: "linear",
	});
	return new Texture({ source });
}

let textures: { fadesOut: Texture; fadesIn: Texture } | null = null;

/**
 * Where pieces show: below the top padding, inside the card. While one is
 * injected it may also show above the board, fading behind a line and back in
 * under the padding, or not at all.
 */
export class BoardWindow extends Container {
	private readonly edge = new Graphics();
	private readonly soft = new Sprite();
	private readonly inside: Container[];
	private shows: Shows = "board";
	private key = "board";
	private last: [BoardLayout, Config, Theme] | null = null;

	constructor(inside: Container[]) {
		super({ eventMode: "none" });
		this.inside = inside;
		this.soft.visible = false;
		this.addChild(this.edge, this.soft, ...inside);
		this.mask = this.edge; // a Graphics mask is never drawn itself
	}

	show(shows: Shows): void {
		const key = typeof shows === "string" ? shows : JSON.stringify(shows);
		if (key === this.key) return;
		this.key = key;
		const before = this.shows;
		this.shows = shows;
		for (const part of this.inside) part.visible = shows !== "nowhere";
		if (!this.last) return;
		// A fade only moves its sprite: cheap enough for every frame.
		if (typeof shows === "string" || typeof before === "string")
			this.redraw(...this.last);
		else this.placeFade(this.last[0]);
	}

	redraw(layout: BoardLayout, config: Config, theme: Theme): void {
		this.last = [layout, config, theme];
		const { shows } = this;
		const soft = typeof shows !== "string";
		// The one that isn't the mask would be drawn over the board.
		this.edge.visible = !soft;
		this.soft.visible = soft;
		if (soft) this.placeFade(layout);
		const mask = soft ? this.soft : this.edge;
		if (this.mask !== mask) this.mask = mask;
		if (soft) return;

		const { card, cells, header, scale } = layout;
		const { look } = config;
		const fill = look.card[theme];
		// Room for the wind-up, which rises over the readouts.
		const top = header.y - 2 * header.height;
		const radius = look.cardCorner.value * scale;
		const right = card.x + card.width;
		const bottom = card.y + card.height;
		const from = shows === "over" ? top : cells.y;
		this.edge.clear();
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

	private placeFade({ card, cells, cell }: BoardLayout): void {
		const { shows } = this;
		if (typeof shows === "string") return;
		textures ??= { fadesOut: fadeTexture(true), fadesIn: fadeTexture(false) };
		const above = "above" in shows;
		const fade = Math.max(THINNEST, (above ? shows.fade : shows.below) * cell);
		// Solid for as far as a piece on its way in reaches, whatever the fade.
		const tall = Math.max((fade * LONG) / SLOPE, ROOM * cell);
		const width = (card.width * WIDE) / (WIDE - 1);
		this.soft.texture = above ? textures.fadesOut : textures.fadesIn;
		this.soft.scale.set(width / WIDE, tall / LONG);
		this.soft.position.set(
			card.x - (width - card.width) / 2,
			above ? cells.y + shows.above * cell - tall : cells.y,
		);
	}
}
