import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import { glideLength, glideLift } from "./glide";
import { stepSquish } from "./squish";

const PERCENT = 100;

/** Where the fall is, in time. */
export interface FallTime {
	/** Since the piece last dropped a cell. Infinity if it hasn't yet. */
	readonly sinceMs: number;
	/** Until it drops the next one. */
	readonly untilMs: number;
	readonly stepMs: number;
	readonly canFall: boolean;
	/** What it would land on: the cells of every body. */
	readonly ground: readonly Cell[];
}

/** How a piece is drawn: scaled about the middle of its bottom edge, then lifted. */
export interface Pose {
	/** In cells. Below zero, the bottom edge is further down. */
	readonly lift: number;
	readonly width: number;
	readonly height: number;
}

/**
 * One step of the fall, like a spring: it stretches down with its top held,
 * lets go and glides into the cell, squishes, then rests.
 */
export function fallPose(
	{ sinceMs, untilMs, stepMs, canFall, ground }: FallTime,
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

	if (sinceMs < glide) {
		// Let go: it sets off exactly as stretched as it was.
		const left = glideLift(sinceMs, glide);
		return stretched(most * left, (1 - most * tall) * left);
	}
	if (canFall && most > 0 && untilMs < time) {
		const pull = (1 - Math.max(0, untilMs) / time) ** 2; // ease in: a wind-up
		const amount = most * pull;
		return stretched(amount, -amount * tall);
	}
	if (canFall)
		return { lift: 0, ...stepSquish(sinceMs - glide, squish, cells, values) };
	// Touched down: a bigger squash, so it stops on what it hit.
	const landing = Math.min(motion.landSquishTime.value, stepMs - glide);
	return {
		lift: 0,
		...stepSquish(sinceMs - glide, landing, cells, values, ground),
	};
}
