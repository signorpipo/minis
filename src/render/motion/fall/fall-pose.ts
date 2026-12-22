import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import { bell, clamp01 } from "../curves/ease";
import { pressStrength, squashed, stepSquish } from "../curves/squish";
import { glideLength, glideLift } from "./glide";

const PERCENT = 100;

/** Where the fall is, in time. */
export interface FallTime {
	/** Since the piece last dropped a cell. Infinity if it hasn't yet. */
	readonly sinceMs: number;
	/** Until it drops the next one. */
	readonly untilMs: number;
	readonly stepMs: number;
	readonly canFall: boolean;
	/** For a piece that just appeared: how long it takes to be injected. */
	readonly enterMs?: number;
	/** With down held: how many cells the picture trails. */
	readonly rushing?: number;
	/** If down made the last drop: how long that step was. */
	readonly rushedMs?: number;
}

/** How a piece is drawn: scaled about the middle of its bottom edge, then lifted. */
export interface Pose {
	/** In cells. Below zero, the bottom edge is further down. */
	readonly lift: number;
	readonly width: number;
	readonly height: number;
	/** While it lands: how hard it presses on what is below, from 0 to 1. */
	readonly hit?: number;
}

/**
 * One step of the fall, like a spring: it stretches down with its top held,
 * lets go and glides into the cell, squishes, then rests. A new piece is
 * injected (injection.ts) instead of gliding, and squishes as it gets there.
 */
export function fallPose(
	{ sinceMs, untilMs, stepMs, canFall, enterMs, rushing, rushedMs }: FallTime,
	cells: readonly Cell[],
	values: Pick<Config, "look" | "motion">,
): Pose {
	const { look, motion } = values;
	const glide = glideLength(stepMs, motion);
	const squish = Math.min(motion.squishTime.value, stepMs - glide);

	// Fast steps leave less time to stretch, so they stretch less, down to none.
	const wanted = motion.stretchTime.value;
	const time = Math.max(0, Math.min(wanted, stepMs - glide - squish));
	const gap = look.pieceGap.value / PERCENT;
	const ys = cells.map(({ y }) => y);
	const tall = Math.max(...ys) - Math.min(...ys) + 1 - gap;
	const most =
		time > 0
			? Math.min(
					((motion.stretch.value / PERCENT) * time) / wanted,
					motion.stretchReach.value / PERCENT / tall,
				)
			: 0;

	const stretched = (amount: number, lift: number): Pose => {
		const xs = cells.map(({ x }) => x);
		const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;
		return {
			lift,
			width: 1 - Math.min(amount, gap / across), // as little as the squish widens
			height: 1 + amount,
		};
	};

	// With down, it stays stretched as it goes.
	const rush = Math.min(
		motion.stretch.value / PERCENT,
		motion.stretchReach.value / PERCENT / tall,
	);
	if (canFall && rushing !== undefined) return stretched(rush, rushing);
	const pulled = rushedMs === undefined ? most : rush;

	const entering = enterMs !== undefined;
	// Resting as it enters: the entry and the landing are one movement. One soft
	// squash, with no stretch first, that sets in before it has fully arrived.
	if (enterMs !== undefined && !canFall) {
		const from = (enterMs * motion.restSquashFrom.value) / PERCENT;
		const length = Math.min(motion.restSquashTime.value, stepMs - from);
		const done = clamp01((sinceMs - from) / length);
		const strength = done < 1 ? bell(done, 2) : 0;
		return {
			lift: 0,
			...squashed(strength, cells, values),
			hit: strength,
		};
	}
	// How long it took to get to this cell.
	const arrival = enterMs ?? Math.min(glide, rushedMs ?? glide);
	if (entering && sinceMs < arrival) {
		// Long like a shot, until it arrives.
		const done = Math.max(0, sinceMs) / arrival;
		// From no stretch to none: it sets off as the shape the preview had.
		return stretched(most * bell(done, 2), 0);
	}
	if (!entering && sinceMs < arrival) {
		// Let go: it sets off exactly as stretched as it was.
		const left = glideLift(sinceMs, arrival);
		return stretched(pulled * left, (1 - pulled * tall) * left);
	}
	if (canFall && most > 0 && untilMs < time) {
		const pull = (1 - Math.max(0, untilMs) / time) ** 2; // ease in: a wind-up
		const amount = most * pull;
		return stretched(amount, -amount * tall);
	}
	if (canFall) {
		// A first squish is over before the first stretch starts.
		const length = entering
			? Math.min(squish, stepMs - arrival - (most > 0 ? time : 0))
			: squish;
		return {
			lift: 0,
			...stepSquish(sinceMs - arrival, length, cells, values),
		};
	}
	// On the ground there's no stretch to leave time for.
	// So it has time to land softly.
	const length = Math.min(motion.landTime.value, stepMs - arrival);
	return {
		lift: 0,
		...stepSquish(sinceMs - arrival, length, cells, values),
		// The pile gives with the squish, but doesn't bounce past its place.
		hit: pressStrength(sinceMs - arrival, length, motion),
	};
}
