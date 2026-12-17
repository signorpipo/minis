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
	/** For a piece that just appeared: how many cells higher it falls in from. */
	readonly enterFrom?: number;
	/** With down held: how many cells the picture trails. */
	readonly rushing?: number;
	/** If down made the last drop: how long that step was. */
	readonly rushedMs?: number;
}

/** How much higher a new piece still is, `ms` after it appeared. */
export function stillAbove(
	ms: number,
	stepMs: number,
	from: number,
	{ enterTime, glideShare }: Config["motion"],
): number {
	const time = Math.min(enterTime.value, (stepMs * glideShare.value) / PERCENT);
	return ms >= time ? 0 : from * (1 - (ms / time) ** 2);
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
 * lets go and glides into the cell, squishes, then rests. A new piece falls
 * in from above instead of gliding.
 */
export function fallPose(
	{
		sinceMs,
		untilMs,
		stepMs,
		canFall,
		ground,
		enterFrom,
		rushing,
		rushedMs,
	}: FallTime,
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

	const entering = enterFrom !== undefined;
	// How long it took to get to this cell.
	let arrival = Math.min(glide, rushedMs ?? glide);
	if (entering) {
		const share = (stepMs * motion.glideShare.value) / PERCENT;
		arrival = enterFrom > 0 ? Math.min(motion.enterTime.value, share) : 0;
	}
	if (entering && sinceMs < arrival) {
		// Speeding up, like a fall, and long until it arrives.
		const done = Math.max(0, sinceMs) / arrival;
		return stretched(most * (1 - done), enterFrom * (1 - done ** 2));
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
	// Touched down: a bigger squash, so it stops on what it hit.
	const landing = Math.min(motion.landSquishTime.value, stepMs - arrival);
	return {
		lift: 0,
		...stepSquish(sinceMs - arrival, landing, cells, values, ground),
	};
}
