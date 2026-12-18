import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import type { Clear } from "../../core/clear";
import type { Game } from "../../core/game";
import type { Cell } from "../../core/pieces";
import type { Vanishing } from "../minimal/vanish-view";
import { type Give, reaction } from "./reaction";
import { pressStrength, stepSquish } from "./squish";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;

type Body = readonly Cell[];

/** The pile while its full lines go and the rest comes down. */
export interface ClearDrawn {
	readonly bodies: readonly Body[];
	/** For each of them, at a press of 1: below zero sink, it's higher up. */
	readonly gives: readonly Give[];
	/** The full lines, squashing, then popping. */
	readonly vanishing: readonly Vanishing[];
}

const STILL: Give = { sink: 0, squash: 0 };

/** The locked board as the landed piece squashes into it, `ms` after touching. */
function landing(
	locked: readonly Body[],
	ms: number,
	rows: number,
	config: Config,
): ClearDrawn {
	const piece = locked.at(-1) ?? [];
	const gives = reaction(piece, locked.slice(0, -1), rows, config);
	const length = config.motion.landTime.value;
	const press = pressStrength(ms, length, config.motion);
	return {
		bodies: locked,
		gives: [
			...gives.pile.map(({ sink, squash }) => ({
				sink: sink * press,
				squash: squash * press,
			})),
			{
				sink: gives.piece.sink * press,
				squash: 1 - stepSquish(ms, length, piece, config).height,
			},
		],
		vanishing: [],
	};
}

/**
 * The full lines squashing down and widening, `done` of the way. What hangs on
 * to them, above or below, stretches to stay attached.
 */
function squashedLines(
	step: Clear,
	before: readonly Body[],
	done: number,
	{ look, motion }: Config,
): Vanishing[] {
	const by = (motion.clearSquish.value / PERCENT) * done;
	const inset = look.pieceGap.value / PERCENT / 2;
	const size = 1 - 2 * inset;
	const line = new Set(step.strips.flat().map(({ x, y }) => `${x},${y}`));
	const boxes: Vanishing[] = step.strips.map((strip) => {
		const xs = strip.map(({ x }) => x).sort((a, b) => a - b);
		const first = xs[0] ?? 0;
		const y = strip[0]?.y ?? 0;
		return {
			left: first + inset - (size * by) / 2,
			top: y + inset + size * by,
			width: xs.length - 2 * inset + size * by,
			height: size * (1 - by),
			round: 1,
			seams: xs.slice(1),
		};
	});
	for (const body of before) {
		const has = new Set(body.map(({ x, y }) => `${x},${y}`));
		// A cell hanging on to one under it, where either is in a full line.
		const hangs = (x: number, y: number): boolean =>
			has.has(`${x},${y}`) &&
			has.has(`${x},${y + 1}`) &&
			(line.has(`${x},${y}`) || line.has(`${x},${y + 1}`));
		// From the middle of one to the middle of the other.
		const stretch = (left: number, y: number, width: number): void => {
			boxes.push({ left, top: y + 0.5, width, height: 1, round: 0 });
		};
		for (const { x, y } of body) {
			if (!hangs(x, y)) continue;
			stretch(x + inset, y, size);
			// Side by side they are one, with no hole between them.
			if (hangs(x + 1, y)) stretch(x + 0.5, y, 1);
		}
	}
	return boxes;
}

/**
 * One square of a full line, `done` of the way: from squashed it springs up,
 * swells, and pops.
 */
function popped(
	{ x, y }: Cell,
	done: number,
	{ look, motion }: Config,
): Vanishing {
	const t = Math.min(1, Math.max(0, done));
	const size = 1 - look.pieceGap.value / PERCENT;
	const by = motion.clearSquish.value / PERCENT;
	const big = 1 + motion.clearSwell.value / PERCENT;
	const at = motion.squishPeak.value / PERCENT;
	const up = t < at ? (1 - Math.cos((Math.PI * t) / at)) / 2 : 1;
	const gone = t < at ? 0 : ((t - at) / (1 - at)) ** 2;
	const width = size * (1 + by + (big - 1 - by) * up) * (1 - gone);
	const height = size * (1 - by + (big - 1 + by) * up) * (1 - gone);
	// Squashed it sits on its bottom edge, then it rises to the cell's middle.
	const middle = y + 0.5 + ((size * by) / 2) * (1 - up);
	return {
		left: x + 0.5 - width / 2,
		top: middle - height / 2,
		width,
		height,
		round: 1 + up,
	};
}

/**
 * Line clears, picture only: the rules are done already. The piece gets down and
 * squashes as it always does. Then what is in each full line squashes and widens,
 * its squares pop, one here, one there, and what's left falls, faster all the
 * way, and squashes a little as it lands. A new lock cuts it short.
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
	/** When each square of each step sets off, from 0 to 1. */
	private delays: number[][] = [];

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.ticks++;
		if (game.bodies === before.bodies) return;
		this.ticks = 0;
		this.lists = [];
		this.steps = game.clears?.steps ?? [];
		this.delays = this.steps.map(({ strips }) =>
			strips.flat().map(() => Math.random()),
		);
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
				return { bodies: this.locked, gives, vanishing: [] };
			}
			ms -= travel;
		}

		// A piece that fell there has been squashing since it touched down.
		const already =
			this.slam > 0 ? 0 : (game.rules.lineWait ?? 0) * MS_PER_TICK;
		const settle = Math.max(0, motion.landTime.value - already);
		if (ms < settle) {
			return landing(this.locked, already + ms, game.rules.rows, config);
		}
		ms -= settle;

		const squashing = motion.clearLineTime.value;
		const spread =
			(motion.clearTime.value * motion.clearSpread.value) / PERCENT;
		const popping = motion.clearTime.value + spread;
		const fall = motion.clearFallTime.value;
		const land = motion.squishTime.value;
		const each = squashing + popping + fall;
		const last = this.steps.length - 1;
		const index = Math.min(last, Math.floor(ms / each));
		const step = this.steps[index];
		if (!step || ms >= this.steps.length * each + land) {
			this.steps = [];
			return null;
		}
		let at = ms - index * each;

		if (at < squashing + popping) {
			const bodies = this.list(index * 2, () => [...step.parts]);
			const gives = bodies.map(() => STILL);
			if (at < squashing) {
				// The board this step starts from: the last one's, fallen.
				const previous = this.steps[index - 1];
				const before = previous
					? this.fallen(index - 1, previous)
					: this.locked;
				const done = Math.sin((Math.PI * at) / squashing / 2);
				return {
					bodies,
					gives,
					vanishing: squashedLines(step, before, done, config),
				};
			}
			at -= squashing;
			const delays = this.delays[index] ?? [];
			const vanishing = step.strips
				.flat()
				.map((cell, k) =>
					popped(
						cell,
						(at - (delays[k] ?? 0) * spread) / motion.clearTime.value,
						config,
					),
				);
			return { bodies, gives, vanishing };
		}
		at -= squashing + popping;
		const bodies = this.fallen(index, step);
		const gives = bodies.map((body, i) => {
			const rows = step.falls[i] ?? 0;
			if (at < fall) return { sink: -rows * (1 - (at / fall) ** 2), squash: 0 };
			if (rows === 0) return STILL;
			const size = stepSquish(at - fall, land, body, config);
			return { sink: 0, squash: 1 - size.height };
		});
		return { bodies, gives, vanishing: [] };
	}

	/** What's left of a step, where it has fallen to. */
	private fallen(index: number, step: Clear): Body[] {
		return this.list(index * 2 + 1, () =>
			step.parts.map((body, i) =>
				body.map(({ x, y }) => ({ x, y: y + (step.falls[i] ?? 0) })),
			),
		);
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
