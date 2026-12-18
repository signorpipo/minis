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

/** Nothing, then fading in to opaque. */
function fadeTexture(): Texture {
	const pixels = new Uint8Array(WIDE * LONG * 4);
	for (let y = 0; y < LONG; y++) {
		const along = Math.min(1, y / (SLOPE - 1));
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

let texture: Texture | null = null;

/** A soft edge to mask with: nothing past a line, solid `fade` cells from it. */
export class FadeMask extends Sprite {
	constructor() {
		super();
		this.visible = false;
	}

	/** Solid below the line. `line` is in px, `fade` in cells. */
	place(line: number, fade: number, { card, cell }: BoardLayout): void {
		texture ??= fadeTexture();
		const slope = Math.max(THINNEST, fade * cell);
		// Solid for as far as a piece on its way in reaches, whatever the fade.
		const tall = Math.max((slope * LONG) / SLOPE, ROOM * cell);
		const width = (card.width * WIDE) / (WIDE - 1);
		this.texture = texture;
		this.scale.set(width / WIDE, tall / LONG);
		this.position.set(card.x - (width - card.width) / 2, line);
	}
}
