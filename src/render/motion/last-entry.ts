import type { Config } from "../../config";

const PERCENT = 100;

/**
 * The piece that had no room comes in from above and stops where it is, partly
 * outside the board: it fades in as it grows, like any injected piece.
 */
export function lastEntry(ms: number, { motion, ui }: Config) {
	const time = motion.enterTime.value;
	const done = time > 0 ? Math.min(1, Math.max(0, ms) / time) : 1;
	const eased = (1 - Math.cos(Math.PI * done)) / 2;
	const small = ui.nextSize.value / PERCENT;
	return {
		/** In cells above where it stops. */
		lift: (motion.injectRise.value / PERCENT) * (1 - eased),
		size: small + (1 - small) * eased,
		opacity: eased,
	};
}
