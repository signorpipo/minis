import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import { type Clear, clearLines } from "../../core/clear";
import {
	canFall,
	completesLine,
	type Game,
	pieceOnBoard,
} from "../../core/game";
import type { Cell } from "../../core/pieces";
import type { Vanishing } from "../minimal/vanish-view";
import { fallPose } from "./fall-pose";
import { glideLength } from "./glide";
import { type Jelly, jelly, pushed, type Source } from "./jelly";
import type { Give } from "./reaction";
import { Slam, type SlamDrawn } from "./slam";
import { stepSquish } from "./squish";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;
const EASE_STEP = 4; // ms, fine enough to look smooth

type Body = readonly Cell[];

/** The pile while its full lines go and the rest comes down. */
export interface ClearDrawn {
	/** Those drawn as usual. */
	readonly bodies: readonly Body[];
	/** For each of them, at a press of 1: below zero sink, it's higher up. */
	readonly gives: readonly Give[];
	/** The squares of the full lines, going. */
	readonly vanishing: readonly Vanishing[];
	/** The bodies in a full line, stretched. */
	readonly jelly: readonly Jelly[];
	/** The piece in play is in this picture already: it hasn't locked yet. */
	readonly hidesPiece?: boolean;
	/** While a dropped piece rushes down: how it is drawn. */
	readonly press?: number;
	readonly finishing?: SlamDrawn["finishing"] | null;
}

const STILL: Give = { sink: 0, squash: 0 };

/**
 * A piece still coming into its cell, `ms` after it set off: as it moves into
 * any other row, so the last step is no faster.
 */
function arriving(
	board: readonly Body[],
	ms: number,
	stepMs: number,
	config: Config,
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
	return {
		bodies: board,
		gives: board.map(() => STILL),
		vanishing: [],
		jelly: [],
		press: 0,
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

/** From one value to another, starting and ending slowly. */
function swing(from: number, to: number, done: number): number {
	const t = Math.min(1, Math.max(0, done));
	return from + ((to - from) * (1 - Math.cos(Math.PI * t))) / 2;
}

// When the wobble turns, as shares of its time.
const OUT = 0.2;
const IN = 0.5;
const WIDE = 0.85; // then it holds there until it goes
const TEAR = 0.25; // how far the others are pushed before they are loose

/**
 * The wobble of the piece that landed: out as it hits, squeezed in, and out
 * again, as far as the line goes. 1 is the line fully stretched.
 */
function wobble(done: number, { motion }: Config): number {
	const hit = motion.clearHit.value / PERCENT;
	const squeeze = -motion.clearIn.value / PERCENT;
	if (done <= 0) return 0;
	// Fast into the hit, as a landing is.
	if (done < OUT) return hit * Math.sin((Math.PI * done) / (2 * OUT));
	if (done < IN) return swing(hit, squeeze, (done - OUT) / (IN - OUT));
	return swing(squeeze, 1, (done - IN) / (WIDE - IN));
}

/** The landed piece pushes from where it is; with none, the board's middle. */
function pushFrom(landed: Body | undefined, columns: number): Source {
	return (row) => {
		const xs = landed?.filter(({ y }) => y === row).map(({ x }) => x) ?? [];
		if (xs.length === 0) return { left: columns / 2, right: columns / 2 };
		return { left: Math.min(...xs), right: Math.max(...xs) + 1 };
	};
}

/** How the squares of the full lines are drawn. */
interface Mood {
	/** How hard they are pushed: 1 is the line fully stretched. */
	readonly strength: number;
	/** Their size, 1 as they come. */
	readonly scale: number;
	/** From 0, square, over 1, a piece's corners, to 2, round. */
	readonly round: number;
	/** How far they have torn loose from their piece, from 0 to 1. */
	readonly torn: number;
	/** Extra room around each, as a share of a cell: the tear gives a little. */
	readonly open: number;
}

/** How many full rows lie one under the other from `row` on. */
function stack(rows: readonly number[], row: number): number {
	let count = 0;
	while (rows.includes(row + count)) count++;
	return count;
}

const isIn = (body: Body | undefined, { x, y }: Cell): boolean =>
	body?.some((cell) => cell.x === x && cell.y === y) ?? false;

/**
 * The squares of the full lines, each on its own. The line flattens toward its
 * bottom, and the squares are shoved away from the piece that landed.
 */
function squares(
	cells: readonly Cell[],
	rows: readonly number[],
	landed: Body | undefined,
	columns: number,
	{ look, motion }: Config,
	mood: Mood,
): Vanishing[] {
	const source = pushFrom(landed, columns);
	const gap = (look.pieceGap.value / PERCENT) * mood.torn + mood.open;
	const size = 1 - gap;
	const squish = motion.clearSquish.value / PERCENT;
	const flatest = motion.clearFlat.value / PERCENT;
	const shove = squish * mood.strength;
	const flat = flatest * mood.strength;
	return cells.map(({ x, y }) => {
		const way = landed ? pushed(x, x + 1, source(y)) : x < columns / 2 ? -1 : 1;
		const side = size * Math.max(0, mood.scale);
		const wide = way ? side : side * (1 + shove);
		const height = side * (1 - flat);
		// The whole stack of lines flattens toward its bottom.
		const bottom = y + stack(rows, y);
		const middle = bottom - (bottom - y - 0.5) * (1 - flat);
		return {
			left: x + 0.5 + way * shove - wide / 2,
			top: middle - height / 2,
			width: wide,
			height,
			round: mood.round,
		};
	});
}

/** How far each part sinks as the squares under it flatten. */
function sinks(
	parts: readonly Body[],
	rows: readonly number[],
	{ motion }: Config,
	strength: number,
): Give[] {
	const flat = (motion.clearFlat.value / PERCENT) * strength;
	return parts.map((body) => {
		const last = Math.max(...body.map(({ y }) => y));
		const count = stack(rows, last + 1);
		return count === 0 ? STILL : { sink: flat * count, squash: 0 };
	});
}

/**
 * The bodies in a full line, pulled out sideways. The one that has just landed
 * wobbles first, out, squeezed in and out again, and stays one piece. As it
 * goes out again the others are shoved, and the force tears their squares in
 * the line loose from what is above: the gap opens as they go, and settles.
 */
function squashed(
	board: readonly Body[],
	step: Clear,
	landed: Body | undefined,
	done: number,
	columns: number,
	config: Config,
): ClearDrawn {
	const inLine = (body: Body): boolean =>
		body.some(({ y }) => step.rows.includes(y));
	const its = wobble(done, config);
	const others = done < IN ? 0 : Math.max(0, its);
	const own =
		landed && inLine(landed) ? [jelly(landed, step.rows, its, config)] : [];
	if (others === 0) {
		// Until it's pushed, a neighbour is drawn as ever.
		const whole = board.filter((body) => body !== landed);
		return {
			bodies: whole,
			gives: whole.map(() => STILL),
			vanishing: [],
			jelly: own,
		};
	}
	// Each of the others, cut where its squares tear off. The landed piece's
	// own parts are not among them: it stays whole.
	const parts = step.parts.filter(
		(part) => !part.some((cell) => isIn(landed, cell)),
	);
	const torn = Math.min(1, others / TEAR);
	const open =
		(config.motion.clearSplit.value / PERCENT) * Math.sin(Math.PI * others);
	const loose = step.strips.flat().filter((cell) => !isIn(landed, cell));
	return {
		bodies: parts,
		gives: sinks(parts, step.rows, config, others),
		vanishing: squares(loose, step.rows, landed, columns, config, {
			strength: others,
			scale: 1,
			round: 1,
			torn,
			open,
		}),
		jelly: own,
	};
}

/**
 * The squares of the full lines, all at once, `done` of the way: they swell a
 * little and are gone.
 */
function popped(
	step: Clear,
	done: number,
	landed: Body | undefined,
	columns: number,
	config: Config,
): { vanishing: Vanishing[]; gives: Give[] } {
	const { motion } = config;
	const swell = motion.clearSwell.value / PERCENT;
	const at = 0.4; // of the way: as big as it gets
	const scale =
		done < at
			? 1 + swell * Math.sin((Math.PI * done) / (2 * at))
			: (1 + swell) * (1 - ((done - at) / (1 - at)) ** 2);
	// It sets off as wide and flat as the wobble left it.
	const eased = swing(0, 1, done / at);
	const strength = 1 - eased;
	return {
		vanishing: squares(step.strips.flat(), step.rows, landed, columns, config, {
			strength,
			scale,
			round: 1 + eased,
			torn: 1,
			open: 0,
		}),
		gives: sinks(step.parts, step.rows, config, strength),
	};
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
		this.already = this.waited * MS_PER_TICK;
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

	/** None when nothing is clearing. */
	draw(
		game: Game,
		{
			config,
			part,
			lessMotion,
		}: { config: Config; part: number; lessMotion: boolean },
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
		const settle = this.fell
			? glideLength(stepMs, motion) + 3 * motion.smoothing.value
			: 0;

		if (this.steps.length === 0) {
			// Down on its line and not locked yet: it wobbles already.
			if (this.waited === 0 || !game.piece) return null;
			const touched = (this.waited - 1 + part) * MS_PER_TICK;
			const piece = pieceOnBoard(game.piece);
			const board = [...game.bodies, piece];
			const { columns, rows } = game.rules;
			const step = clearLines(board, columns, rows).steps[0];
			if (!step) return null;
			const drawn =
				touched < settle
					? arriving(board, touched, stepMs, config)
					: squashed(
							board,
							step,
							piece,
							(touched - settle) / length,
							columns,
							config,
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
				const drawn = arriving(this.locked, ms, stepMs, config);
				return {
					...drawn,
					bodies: this.list("arriving", () => [...drawn.bodies]),
				};
			}
			ms -= settle;
		}
		// A later line of a chain has no landing: it starts as it stretches out.
		const later = length * IN;

		const pop = motion.clearTime.value;
		const fall = motion.clearFallTime.value;
		const land = motion.squishTime.value;
		const first = length + pop + fall;
		const each = first - later;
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

		if (at < length) {
			// The board this step starts from: the last one's, fallen.
			const previous = this.steps[index - 1];
			const board = previous ? this.fallen(index - 1, previous) : this.locked;
			const landed = previous ? undefined : board.at(-1);
			const drawn = squashed(
				board,
				step,
				landed,
				at / length,
				game.rules.columns,
				config,
			);
			return {
				...drawn,
				bodies: this.list(`squash ${index} ${drawn.bodies.length}`, () => [
					...drawn.bodies,
				]),
			};
		}
		at -= length;
		if (at < pop) {
			const bodies = this.list(`pop ${index}`, () => [...step.parts]);
			const { vanishing, gives } = popped(
				step,
				at / pop,
				index === 0 ? this.locked.at(-1) : undefined,
				game.rules.columns,
				config,
			);
			return { ...this.plain(bodies, gives), vanishing };
		}
		at -= pop;
		const bodies = this.fallen(index, step);
		const gives = bodies.map((body, i) => {
			const rows = step.falls[i] ?? 0;
			if (at < fall) return { sink: -rows * (1 - (at / fall) ** 2), squash: 0 };
			if (rows === 0) return STILL;
			const size = stepSquish(at - fall, land, body, config);
			return { sink: 0, squash: 1 - size.height };
		});
		return this.plain(bodies, gives);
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
