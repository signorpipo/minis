import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import { between, clamp01, sineIn } from "../curves/ease";

export const PERCENT = 100;
export const DEGREES = 180;
export const EASE_STEP = 4; // ms, fine enough to look smooth

export type Body = readonly Cell[];

/** From one value to another, starting and ending slowly. */
export function swing(from: number, to: number, done: number): number {
	return between(from, to, clamp01(done));
}

// When the wobble turns, as shares of its time.
export const OUT = 0.2;
export const IN = 0.5;
/** The square corners are gone well before a square has torn loose. */
export const SHARP_FADE = 6;
export const FALL_PEAK = 1.6; // the stretch of a fall peaks at 0.65 of the way down
export const HOP_UP = 0.25; // of the hop it spends going up
export const WIDE = 0.85; // then it holds there until it goes

/**
 * How much the piece that landed widens: not in the first hit, which is only a
 * landing's squash, then more and more, so it swells once, as it goes.
 */
export function widening(done: number): number {
	return swing(0, 1, (done - OUT) / (IN - OUT));
}

/**
 * The wobble of the piece that landed: out as it hits, squeezed in, and out
 * again, as far as the line goes. 1 is the line fully stretched.
 */
export function wobble(done: number, { motion }: Config): number {
	const hit = motion.clearHit.value / PERCENT;
	const squeeze = -motion.clearIn.value / PERCENT;
	if (done <= 0) return 0;
	// Fast into the hit, as a landing is.
	if (done < OUT) return hit * sineIn(done / OUT);
	if (done < IN) return swing(hit, squeeze, (done - OUT) / (IN - OUT));
	return swing(squeeze, 1, (done - IN) / (WIDE - IN));
}
