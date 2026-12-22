import type { Config } from "../../../config";
import { type Clear, clearLines } from "../../../core/clear";
import {
	canFall,
	completesLine,
	type Game,
	pieceOnBoard,
} from "../../../core/game";
import { MS_PER_TICK } from "../curves/ease";
import { type Give, STILL } from "../curves/reaction";
import { stepSquish } from "../curves/squish";
import { fallLeft, fallStretch } from "../fall/fall";
import { fallPose } from "../fall/fall-pose";
import { glideLength } from "../fall/glide";
import { Slam } from "../fall/slam";
import {
	type Body,
	EASE_STEP,
	FALL_PEAK,
	IN,
	PERCENT,
	wobble,
} from "./clear-common";
import {
	type ClearDrawn,
	type Ghost,
	hopsAt,
	popped,
	pressedBy,
	squashLanded,
} from "./clear-pop";

/**
 * A piece still coming into its cell, `ms` after it set off: as it moves into
 * any other row, so the last step is no faster.
 */
function arriving(
	board: readonly Body[],
	ms: number,
	stepMs: number,
	config: Config,
	rows: number,
): ClearDrawn {
	const index = board.length - 1;
	const tau = config.motion.smoothing.value;
	const at = (sinceMs: number) =>
		fallPose(
			{ sinceMs, untilMs: stepMs, stepMs, canFall: false },
			board[index] ?? [],
			config,
		);
	const glide = glideLength(stepMs, config.motion);
	// Eased toward where it should be, as all of its motion is (piece-motion.ts).
	let { lift, width, height } = at(0);
	for (let t = 0; t < ms; t += EASE_STEP) {
		const wanted = at(Math.min(glide, t + EASE_STEP));
		const share = tau > 0 ? 1 - Math.exp(-EASE_STEP / tau) : 1;
		lift += (wanted.lift - lift) * share;
		width += (wanted.width - width) * share;
		height += (wanted.height - height) * share;
	}
	// What is under it gives once it has arrived, as under any landing.
	const landed = board[index] ?? [];
	const pressed = pressedBy(
		landed,
		board.slice(0, index),
		rows,
		ms - glide,
		config,
	);
	return {
		bodies: board,
		gives: [...pressed.gives, STILL],
		vanishing: [],
		jelly: [],
		press: pressed.press,
		finishing: {
			index,
			angle: 0,
			about: { x: 0, y: 0 },
			aside: 0,
			lift,
			width,
			height,
		},
	};
}

/**
 * How long a piece that came down on its own takes to settle into its cell
 * before the wobble starts: its glide, and a few smoothing times. A hard drop
 * and a piece that was already down have none.
 */
function settleOf(
	fell: boolean,
	stepMs: number,
	motion: Config["motion"],
): number {
	return fell ? glideLength(stepMs, motion) + 3 * motion.smoothing.value : 0;
}

/**
 * The last stage of a step: what is left falls, stretched by its speed, then
 * squashes as it lands. `at` is the time since the fall began.
 */
function fallGives(
	bodies: readonly Body[],
	step: Clear,
	at: number,
	land: number,
	config: Config,
): Give[] {
	const { motion } = config;
	return bodies.map((body, i) => {
		const rows = step.falls[i] ?? 0;
		const mine = fallTimeOf(rows, motion);
		if (at < mine) {
			// Stretched by its speed on the way down, most near the end, and back to
			// its shape as it lands.
			const run = at / mine;
			const stretch = fallStretch(
				run,
				motion.clearFallStretch.value / PERCENT,
				FALL_PEAK,
			);
			return {
				sink: -rows * fallLeft(run),
				squash: rows > 0 ? -stretch : 0,
			};
		}
		if (rows === 0) return STILL;
		const size = stepSquish(at - mine, land, body, config);
		return { sink: 0, squash: 1 - size.height };
	});
}

/** A longer fall takes longer, as a falling thing's does: the time grows with
 * the square root of the rows (designer, 2026-12-21: two rows went too fast). */
function fallTimeOf(rows: number, motion: Config["motion"]): number {
	return motion.clearFallTime.value * Math.sqrt(Math.max(1, rows));
}

/**
 * How long each stage of a line clear lasts, in ms, and where the stages of the
 * next line of a chain start. `length` is the landed piece's wobble; `fallRows`
 * the most rows any square falls.
 */
function stageLengths(
	motion: Config["motion"],
	length: number,
	fallRows: number,
) {
	// A later line of a chain has no landing: it starts as it stretches out.
	const later = length * IN;
	const pop = motion.clearTime.value;
	const fall = fallTimeOf(fallRows, motion);
	const land = motion.squishTime.value;
	// The squares start to go while the piece is still squashing.
	const go = (length * motion.clearGo.value) / PERCENT;
	// The fall waits until every piece has finished its hop.
	const spreadMs = (motion.clearSpread.value / PERCENT) * pop;
	const hold = Math.max(0, spreadMs + motion.clearHop.value - pop);
	const first = go + pop + hold + fall;
	return { go, pop, hold, fall, land, first, later, each: first - later };
}

/**
 * The latest the landed piece starts to inflate after the lock, for any line:
 * a hard drop's fall, or a glide down to its line, whichever is longer.
 */
export function latestInflateMs(config: Config, stepMs: number): number {
	const { motion } = config;
	const at = motion.clearWobble.value * IN;
	// The longest it can be, so for a piece that fell: settleOf(true, ...).
	const settle = settleOf(true, stepMs, motion);
	return at + Math.max(motion.slamTime.value, settle);
}

/**
 * Line clears, picture only: the rules are done already. As the piece lands it
 * wobbles out, in and out again, taking the whole line with it, and they go all
 * at once; what's left falls, faster all the way, and squashes a little as it
 * lands. A new lock cuts it short.
 */
export class LineClear {
	private steps: readonly Clear[] = [];
	/** The board as the piece locked, before anything cleared. */
	private locked: readonly Body[] = [];
	private after: readonly Body[] = [];
	private slam = 0;
	/** A hard drop comes down exactly as one that clears nothing. */
	private drop = new Slam();
	private ticks = 0;
	/** Ticks a piece that will complete a line has been down, not locked yet. */
	private waited = 0;
	/** How long it had been down when it locked. */
	private already = 0;
	/** It dropped onto its line, and didn't slide there. */
	private fell = false;
	/** How long the piece took to come in while it stood on its line already. */
	private entered = 0;
	/** Kept between pictures, so a list is only redrawn as it changes. */
	private lists = new Map<string, Body[]>();

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.ticks++;
		if (game.bodies === before.bodies) {
			const down = game.piece && !canFall(game) && completesLine(game);
			if (down && this.waited === 0)
				this.fell = (before.piece?.y ?? 0) < (game.piece?.y ?? 0);
			this.waited = down ? this.waited + 1 : 0;
			this.drop.tick({ ...game, slam: null, clears: null });
			return;
		}
		this.already = Math.max(0, this.waited * MS_PER_TICK - this.entered);
		this.waited = 0;
		this.ticks = 0;
		this.lists.clear();
		this.steps = game.clears?.steps ?? [];
		this.locked = game.clears?.locked ?? [];
		this.slam = game.slam ?? 0;
		this.after = game.bodies;
		this.drop = new Slam();
		if (this.slam > 0)
			this.drop.tick({ ...game, bodies: this.locked, clears: null });
	}

	/**
	 * How long after the lock the piece that landed starts to inflate, once the
	 * line has locked. None when nothing is clearing. The next piece comes in then.
	 */
	inflatesAfterMs({ rules }: Game, { motion }: Config): number | null {
		if (this.steps.length === 0) return null;
		const at = motion.clearWobble.value * IN;
		// A hard drop comes down first, then the wobble starts.
		if (this.slam > 0) return motion.slamTime.value + at;
		const stepMs = rules.ticksPerRow * MS_PER_TICK;
		const settle = settleOf(this.fell, stepMs, motion);
		// It has been down for `already` of that before it locked.
		return Math.max(0, at + settle - this.already);
	}

	/** None when nothing is clearing. */
	draw(
		game: Game,
		{
			config,
			part,
			lessMotion,
			wayInMs = 0,
		}: {
			config: Config;
			part: number;
			lessMotion: boolean;
			wayInMs?: number;
		},
	): ClearDrawn | null {
		if (game.bodies !== this.after) this.steps = [];
		if (lessMotion) {
			this.steps = [];
			return null;
		}
		const { motion } = config;
		const length = motion.clearWobble.value;
		// The wobble starts once the piece is in its cell.
		const stepMs = game.rules.ticksPerRow * MS_PER_TICK;
		const settle = settleOf(this.fell, stepMs, motion);

		if (this.steps.length === 0) {
			// Down on its line and not locked yet: it wobbles already.
			if (this.waited === 0 || !game.piece) return null;
			// A piece that comes in already on its line squashes once it is all in,
			// not while it is still on its way (designer, 2026-12-21).
			if (this.waited === 1) this.entered = 0;
			this.entered = Math.max(this.entered, wayInMs);
			const touched = (this.waited - 1 + part) * MS_PER_TICK - this.entered;
			if (touched < 0) return null;
			const piece = pieceOnBoard(game.piece);
			const board = [...game.bodies, piece];
			const { columns, rows } = game.rules;
			const step = clearLines(board, columns, rows).steps[0];
			if (!step) return null;
			const drawn =
				touched < settle
					? arriving(board, touched, stepMs, config, game.rules.rows)
					: squashLanded(
							board,
							step,
							piece,
							(touched - settle) / length,
							config,
							game.rules.rows,
							touched - glideLength(stepMs, motion),
						);
			return {
				...drawn,
				bodies: this.list(`waiting ${JSON.stringify(drawn.bodies)}`, () => [
					...drawn.bodies,
				]),
				hidesPiece: true,
			};
		}

		let ms = (this.ticks + part) * MS_PER_TICK;
		if (this.slam > 0) {
			if (ms < motion.slamTime.value) {
				const board = { ...game, bodies: this.locked };
				const drawn = this.drop.draw(board, { config, part, lessMotion });
				if (drawn) {
					return {
						...this.plain(this.locked, drawn.gives),
						press: drawn.press,
						finishing: drawn.finishing,
					};
				}
			}
			ms = Math.max(0, ms - motion.slamTime.value);
		} else {
			ms += this.already;
			if (ms < settle) {
				const drawn = arriving(
					this.locked,
					ms,
					stepMs,
					config,
					game.rules.rows,
				);
				return {
					...drawn,
					bodies: this.list("arriving", () => [...drawn.bodies]),
				};
			}
			ms -= settle;
		}
		const { go, pop, hold, land, first, later, each } = stageLengths(
			motion,
			length,
			Math.max(1, ...this.steps.flatMap(({ falls }) => falls)),
		);
		const count = this.steps.length;
		const index =
			ms < first ? 0 : Math.min(count - 1, 1 + Math.floor((ms - first) / each));
		const step = this.steps[index];
		if (!step || ms >= first + (count - 1) * each + land) {
			this.steps = [];
			return null;
		}
		// Where it is in this step's own time, as if it had a landing.
		let at = index === 0 ? ms : ms - first - (index - 1) * each + later;

		if (at < go) {
			// The board this step starts from: the last one's, fallen.
			const previous = this.steps[index - 1];
			const board = previous ? this.fallen(index - 1, previous) : this.locked;
			const landed = previous ? undefined : board.at(-1);
			// The landed piece arrived a few smoothing times before the wobble began.
			// A hard drop's own motion only comes down: it presses on the pile from here,
			// as any landing does (it was left out, so the pile stood still).
			const sinceMs =
				this.slam > 0
					? at
					: at + (this.fell ? settle - glideLength(stepMs, motion) : 0);
			const drawn = squashLanded(
				board,
				step,
				landed,
				at / length,
				config,
				game.rules.rows,
				sinceMs,
			);
			return {
				...drawn,
				bodies: this.list(`squash ${index} ${drawn.bodies.length}`, () => [
					...drawn.bodies,
				]),
			};
		}
		const squash = wobble(at / length, config);
		at -= go;
		if (at < pop) {
			const previous = this.steps[index - 1];
			const bodies = this.list(`pop ${index}`, () => [...step.parts]);
			const { vanishing, gives, ghosts } = popped(
				step,
				at / pop,
				index === 0 ? this.locked.at(-1) : undefined,
				game.rules.columns,
				config,
				index === 0 ? squash : 0,
				previous ? this.fallen(index - 1, previous) : this.locked,
			);
			return { ...this.plain(bodies, gives), vanishing, ghosts };
		}
		at -= pop;
		if (at < hold) {
			// The squares are gone; the pieces finish their hops where they are.
			const bodies = this.list(`pop ${index}`, () => [...step.parts]);
			const hops = hopsAt(
				step,
				index === 0 ? this.locked.at(-1) : undefined,
				game.rules.columns,
				config,
				pop + at,
			);
			return this.plain(
				bodies,
				bodies.map((_, i) => hops[i] ?? STILL),
			);
		}
		at -= hold;
		const bodies = this.fallen(index, step);
		return this.plain(bodies, fallGives(bodies, step, at, land, config));
	}

	private plain(bodies: readonly Body[], gives: readonly Give[]): ClearDrawn {
		return { bodies, gives, vanishing: [], jelly: [] };
	}

	/** What's left of a step, where it has fallen to. */
	private fallen(index: number, step: Clear): Body[] {
		return this.list(`fallen ${index}`, () =>
			step.parts.map((body, i) =>
				body.map(({ x, y }) => ({ x, y: y + (step.falls[i] ?? 0) })),
			),
		);
	}

	private list(key: string, make: () => Body[]): Body[] {
		let found = this.lists.get(key);
		if (!found) {
			found = make();
			this.lists.set(key, found);
		}
		return found;
	}
}

export { type ClearDrawn, type Ghost, popped, pressedBy };
