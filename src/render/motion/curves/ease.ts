import { TICKS_PER_SECOND } from "../../../config/ticks";

/** How long one rule tick lasts, in milliseconds. */
export const MS_PER_TICK = 1000 / TICKS_PER_SECOND;

/** Holds a number between 0 and 1. */
export function clamp01(value: number): number {
	return Math.min(1, Math.max(0, value));
}

/** A slow start and a slow end: 0 to 1, no speed at either end. Does not clamp. */
export function cosine(done: number): number {
	return (1 - Math.cos(Math.PI * done)) / 2;
}

/** From one value to another along `cosine`. Does not clamp. */
export function between(from: number, to: number, done: number): number {
	return from + (to - from) * cosine(done);
}

/** The first quarter of a sine: 0 to 1, fast at the start, no speed at the end. */
export function sineIn(done: number): number {
	return Math.sin((Math.PI * done) / 2);
}

/** The mirror of `cosine`: 1 to 0, gentle at both ends. Does not clamp. */
export function cosineBack(done: number): number {
	return (1 + Math.cos(Math.PI * done)) / 2;
}

/** Up and back: 0 at both ends, 1 in the middle, to a power for a narrower bell. */
export function bell(done: number, power = 1): number {
	return Math.sin(Math.PI * done) ** power;
}

/** How much of the way a value goes in `ms`, easing toward where it should be. */
export function towards(ms: number, timeMs: number): number {
	return timeMs > 0 ? 1 - Math.exp(-ms / timeMs) : 1;
}
