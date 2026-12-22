import type { Config } from "../../../config";
import { clamp01, cosine } from "../curves/ease";
import { type Give, STILL } from "../curves/reaction";

/** The one body that finishes a turn or a landing on its own. */
type Finishing = {
	readonly index: number;
	readonly angle: number;
	readonly about: { readonly x: number; readonly y: number };
	readonly aside: number;
	readonly lift: number;
	readonly width: number;
	readonly height: number;
} | null;

/** What `PileView.pose` is given for one frame. */
export interface Posed {
	readonly gives: readonly Give[];
	readonly press: number;
	readonly finishing: Finishing;
}

const scaled = ({ sink, squash }: Give, by: number): Give => ({
	sink: sink * by,
	squash: squash * by,
});

/** Whichever is further from rest, for each of the two numbers. */
function strongest(a: Give, b: Give): Give {
	return {
		sink: Math.abs(a.sink) >= Math.abs(b.sink) ? a.sink : b.sink,
		squash: Math.abs(a.squash) >= Math.abs(b.squash) ? a.squash : b.squash,
	};
}

/**
 * When the next piece lands while the last landing's squash is still going, the
 * old squash eases out instead of being cut (picture only; #37). What each body
 * showed on the frame before is kept and faded over `pressRelease`.
 */
export class Release {
	private last: {
		bodies: readonly unknown[];
		shown: readonly Give[];
	} | null = null;
	private carried: { gives: readonly Give[]; ms: number } | null = null;

	/** Call once a frame. `elapsedMs` is the real time since the last one. */
	apply(
		bodies: readonly unknown[],
		{ gives, press, finishing }: Posed,
		elapsedMs: number,
		{ motion }: Pick<Config, "motion">,
	): Posed {
		// What each body shows by itself this frame, as a give.
		const own = bodies.map((_, i): Give => {
			if (finishing?.index === i)
				return { sink: -finishing.lift, squash: 1 - finishing.height };
			return scaled(gives[i] ?? STILL, press);
		});
		const time = motion.pressRelease.value;
		const { last } = this;
		if (last && bodies !== last.bodies) {
			// Only one more piece, with the others as they were: a landing.
			const next =
				bodies.length === last.bodies.length + 1 &&
				last.bodies.every((body, i) => body === bodies[i]);
			this.carried = next && time > 0 ? { gives: last.shown, ms: 0 } : null;
		}
		const carried = this.carried;
		if (carried) carried.ms += elapsedMs;
		const left =
			carried && time > 0 ? 1 - cosine(clamp01(carried.ms / time)) : 0;
		if (!carried || left <= 0) {
			this.carried = null;
			this.last = { bodies, shown: own };
			return { gives, press, finishing };
		}
		const shown = own.map((give, i) =>
			strongest(give, scaled(carried.gives[i] ?? STILL, left)),
		);
		this.last = { bodies, shown };
		// The new landing's own body keeps its pose; the rest show the blend.
		return { gives: shown, press: 1, finishing };
	}
}
