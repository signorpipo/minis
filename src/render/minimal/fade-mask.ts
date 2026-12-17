import { BufferImageSource, Sprite, Texture } from "pixi.js";
import type { BoardLayout } from "./layout";

// A few pixels of slope, then solid for long enough that a piece is never past
// its end. It's white, so the slope is all there is.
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

/** A soft edge to mask with: nothing past a line, solid `fade` cells from it. */
export class FadeMask extends Sprite {
	constructor() {
		super();
		this.visible = false;
	}

	/** Solid above the line or below it. `line` is in px, `fade` in cells. */
	place(
		solid: "above" | "below",
		line: number,
		fade: number,
		{ card, cell }: BoardLayout,
	): void {
		textures ??= { fadesOut: fadeTexture(true), fadesIn: fadeTexture(false) };
		const slope = Math.max(THINNEST, fade * cell);
		// Solid for as far as a piece on its way in reaches, whatever the fade.
		const tall = Math.max((slope * LONG) / SLOPE, ROOM * cell);
		const width = (card.width * WIDE) / (WIDE - 1);
		const above = solid === "above";
		this.texture = above ? textures.fadesOut : textures.fadesIn;
		this.scale.set(width / WIDE, tall / LONG);
		this.position.set(
			card.x - (width - card.width) / 2,
			above ? line - tall : line,
		);
	}
}
