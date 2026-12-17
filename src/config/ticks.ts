/** The game's fixed step (TECH.md, "Game loop"). Not a setting. */
export const TICKS_PER_SECOND = 60;

/** A time from config as whole ticks, the only time `core` knows. */
export function toTicks(seconds: number): number {
	return Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
}
