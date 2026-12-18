import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import type { Clear } from "../../core/clear";
import type { Game } from "../../core/game";
import type { Cell } from "../../core/pieces";
import type { Give } from "./reaction";
import { stepSquish } from "./squish";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;

type Body = readonly Cell[];

/** The pile while its full lines go and the rest comes down. */
export interface ClearDrawn {
	readonly bodies: readonly Body[];
	/** For each of them, at a press of 1: below zero sink, it's higher up. */
	readonly gives: readonly Give[];
}

/**
 * Line clears, picture only: the rules are done already. A dropped piece gets
 * down first. Then each full line flattens away, and what's left falls, faster
 * all the way, and squashes a little as it lands. A new lock cuts it short.
 */
export class LineClear {
	private steps: readonly Clear[] = [];
	/** The board as the piece locked, before anything cleared. */
	private locked: readonly Body[] = [];
	private after: readonly Body[] = [];
	private slam = 0;
	private ticks = 0;
	/** One list for each part of it, so it's only redrawn as it changes. */
	private lists: Body[][] = [];

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.ticks++;
		if (game.bodies === before.bodies) return;
		this.ticks = 0;
		this.lists = [];
		this.steps = game.clears?.steps ?? [];
		this.locked = game.clears?.locked ?? [];
		this.slam = game.slam ?? 0;
		this.after = game.bodies;
	}

	/** None when nothing is clearing. */
	draw(
		game: Game,
		{
			config,
			part,
			lessMotion,
		}: { config: Config; part: number; lessMotion: boolean },
	): ClearDrawn | null {
		if (this.steps.length === 0 || game.bodies !== this.after || lessMotion) {
			this.steps = [];
			return null;
		}
		const { motion } = config;
		let ms = (this.ticks + part) * MS_PER_TICK;

		if (this.slam > 0) {
			const travel = motion.slamTime.value;
			if (ms < travel) {
				const left = this.slam * (1 - (ms / travel) ** 2);
				const gives = this.locked.map((_, i) => ({
					sink: i === this.locked.length - 1 ? -left : 0,
					squash: 0,
				}));
				return { bodies: this.locked, gives };
			}
			ms -= travel;
		}

		const clear = motion.clearTime.value;
		const fall = motion.clearFallTime.value;
		const land = motion.squishTime.value;
		const each = clear + fall;
		const last = this.steps.length - 1;
		const index = Math.min(last, Math.floor(ms / each));
		const step = this.steps[index];
		if (!step || ms >= this.steps.length * each + land) {
			this.steps = [];
			return null;
		}
		const at = ms - index * each;

		if (at < clear) {
			// Flattened away, while the rest waits.
			const gone = (at / clear) ** 2;
			return {
				bodies: this.list(index * 2, () => [...step.parts, ...step.strips]),
				gives: [
					...step.parts.map(() => ({ sink: 0, squash: 0 })),
					...step.strips.map(() => ({ sink: 0, squash: gone })),
				],
			};
		}
		const bodies = this.list(index * 2 + 1, () =>
			step.parts.map((body, i) =>
				body.map(({ x, y }) => ({ x, y: y + (step.falls[i] ?? 0) })),
			),
		);
		const fallen = (at - clear) / fall;
		const gives = bodies.map((body, i) => {
			const rows = step.falls[i] ?? 0;
			if (fallen < 1) return { sink: -rows * (1 - fallen ** 2), squash: 0 };
			if (rows === 0) return { sink: 0, squash: 0 };
			const size = stepSquish(at - each, land, body, config);
			return { sink: 0, squash: 1 - size.height };
		});
		return { bodies, gives };
	}

	private list(at: number, make: () => Body[]): Body[] {
		let found = this.lists[at];
		if (!found) {
			found = make();
			this.lists[at] = found;
		}
		return found;
	}
}
