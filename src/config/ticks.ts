/** The game's fixed step (TECH.md, "Game loop"). Not a setting. */
export const TICKS_PER_SECOND = 60;

/** A time from config as whole ticks, the only time `core` knows. */
export function toTicks(seconds: number): number {
	return Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
}

/**
 * How far soft drop gets in a tick, in normal ticks: `times` faster, up to
 * `most` rows a second and never more than a row a tick.
 */
export function softDropUnits(
	ticksPerRow: number,
	times: number,
	most: number,
): number {
	const limit = Math.floor((ticksPerRow * most) / TICKS_PER_SECOND);
	return Math.max(1, Math.min(times, limit, ticksPerRow));
}
