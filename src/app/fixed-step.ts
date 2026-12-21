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

const START_FRAMES = 30; // about half a second
const START_FRAME_MS = 20; // at most, per frame, while starting
const WAIT_FRAME_MS = 50; // at most, per frame, that counts as waiting

/**
 * Waits after the page loads (or a new setup starts) before the game runs at
 * all, so the first piece's intro can be seen. The first frames can be very slow
 * (shaders, fonts), and the game would play that time at once: each counts as no
 * more than a normal one, both in the wait and just after it.
 */
export class StartUp {
	private waited = 0;
	private waitMs = 0;
	private frames = 0;

	constructor(waitMs = 0) {
		this.begin(waitMs);
	}

	/** Starts waiting again, for `waitMs`. */
	begin(waitMs: number): void {
		this.waited = 0;
		this.waitMs = waitMs;
		this.frames = 0;
	}

	/** How long it has waited, if it is still waiting. */
	get waitedMs(): number | undefined {
		return this.waited < this.waitMs ? this.waited : undefined;
	}

	/** The time to play for a frame that took `elapsedMs`. */
	frame(elapsedMs: number): number {
		if (this.waited < this.waitMs) {
			this.waited += Math.min(elapsedMs, WAIT_FRAME_MS);
			return 0;
		}
		if (this.frames >= START_FRAMES) return elapsedMs;
		this.frames++;
		return Math.min(elapsedMs, START_FRAME_MS);
	}
}
