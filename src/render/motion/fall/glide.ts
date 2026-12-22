import type { Config } from "../../../config";

const PERCENT = 100;

/** How long the glide lasts, when a step takes `stepMs`. */
export function glideLength(
	stepMs: number,
	{ glideTime, glideShare }: Config["motion"],
): number {
	return Math.min(glideTime.value, (stepMs * glideShare.value) / PERCENT);
}

/**
 * How many cells above its real cell a piece is drawn, `ms` after it dropped
 * one. It only trails, so it never shows a cell the piece hasn't reached.
 */
export function glideLift(ms: number, lengthMs: number): number {
	return ms >= lengthMs ? 0 : 1 - Math.max(0, ms) / lengthMs;
}
