import type { Config } from "../../config";

const PERCENT = 100;

/**
 * The piece that had no room comes in like any injected piece: out of the
 * board's top line, fading and growing, a little too big, then at rest.
 */
export function lastEntry(
	ms: number,
	/** How far its bottom edge ends up below the top line, in cells. */
	depth: number,
	{ motion, ui }: Config,
) {
	const entry = motion.enterTime.value;
	const done = entry > 0 ? Math.min(1, Math.max(0, ms) / entry) : 1;
	const eased = (1 - Math.cos(Math.PI * done)) / 2;
	const small =
		(ui.nextSize.value / PERCENT) * (1 - motion.injectShrink.value / PERCENT);
	const bulge = motion.injectBounce.value / PERCENT;
	const after = Math.min(
		1,
		Math.max(0, ms - entry) / motion.injectBounceTime.value,
	);
	const bounce = Math.cos(1.5 * Math.PI * after) * (1 - after);
	const toGo = Math.min(
		1,
		(1 - done) / (motion.injectFadeGone.value / PERCENT),
	);
	return {
		/** In cells above where it stops. */
		lift: depth * (1 - eased),
		size: done < 1 ? small + (1 + bulge - small) * eased : 1 + bulge * bounce,
		opacity: eased,
		/** Cells of soft top line. None once it's in. */
		soft:
			done < 1
				? ((motion.injectFade.value / PERCENT) *
						(1 - Math.cos(Math.PI * toGo))) /
					2
				: null,
	};
}
