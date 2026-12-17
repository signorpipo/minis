import { TICKS_PER_SECOND } from "../config/ticks";

const MS_PER_SECOND = 1000;
const ROUNDING = 1e-6; // frame times add up to 0.999999 of a tick

/** Turns the screen's uneven frames into the game's whole ticks. */
export class FixedStep {
	private waiting = 0; // part of a tick
	private readonly mostMs: number;

	/** After a stall, at most `catchUp` seconds are played at once. */
	constructor(catchUp: number) {
		this.mostMs = catchUp * MS_PER_SECOND;
	}

	/** How far the screen is into the next tick, from 0 to 1. */
	get part(): number {
		return Math.max(0, this.waiting);
	}

	/** How many ticks to play for a frame that took `elapsedMs`. */
	advance(elapsedMs: number): number {
		this.waiting +=
			(Math.min(elapsedMs, this.mostMs) * TICKS_PER_SECOND) / MS_PER_SECOND;
		const ticks = Math.floor(this.waiting + ROUNDING);
		this.waiting -= ticks;
		return ticks;
	}
}
