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
import type { Seam, Vanishing } from "../minimal/vanish-view";
import type { Give } from "./reaction";
import { squishStrength, stepSquish } from "./squish";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;

type Body = readonly Cell[];

/** The pile while its full lines go and the rest comes down. */
export interface ClearDrawn {
	/** Those drawn as usual. */
	readonly bodies: readonly Body[];
	/** For each of them, at a press of 1: below zero sink, it's higher up. */
	readonly gives: readonly Give[];
	/** The full lines and what hangs on to them, squashing, then going. */
	readonly vanishing: readonly Vanishing[];
	readonly seams: readonly Seam[];
	/** The piece in play is in the picture already: it hasn't locked yet. */
	readonly hidesPiece: boolean;
}

const STILL: Give = { sink: 0, squash: 0 };

/** A board with full lines, sorted into what keeps its shape and what doesn't. */
interface Sorted {
	/** No cell in a full line: they only ride down. */
	readonly whole: readonly Body[];
	/** With cells in a full line, and the piece that has just landed. */
	readonly squashing: readonly Body[];
	readonly landed: Body;
	/** The rows that are full. */
	readonly full: readonly number[];
}

function sort(board: readonly Body[], step: Clear): Sorted {
	const landed = board.at(-1) ?? [];
	const full = step.rows;
	const squashes = (body: Body): boolean =>
		body === landed || body.some(({ y }) => full.includes(y));
	return {
		whole: board.filter((body) => !squashes(body)),
		squashing: board.filter(squashes),
		landed,
		full,
	};
}

/**
 * The full lines squashed down and widened, `strength` of the way. Only they
 * squash: what's above rides down on them. The landed piece also gets its usual
 * squash.
 */
function squashed(
	{ whole, squashing, landed, full }: Sorted,
	strength: number,
	{ look, motion }: Config,
): ClearDrawn {
	const inset = look.pieceGap.value / PERCENT / 2;
	const size = 1 - 2 * inset;
	const by = (motion.clearSquish.value / PERCENT) * strength;
	const usual = (motion.squish.value / PERCENT) * strength;
	const short = look.seamInset.value / PERCENT;
	/** How far down a cell in row `y` rides. */
	const rides = (y: number): number =>
		full.filter((row) => row > y).length * by * size;
	const boxes: Vanishing[] = [];
	const seams: Seam[] = [];

	for (const body of squashing) {
		const low = Math.max(...body.map(({ y }) => y));
		const has = new Set(body.map(({ x, y }) => `${x},${y}`));
		const at = ({ x, y }: Cell) => {
			const line = full.includes(y);
			let shift = rides(y);
			let lost = line ? by * size : 0;
			if (body === landed) {
				for (let row = low; row > y; row--)
					if (!full.includes(row)) shift += usual * size;
				if (!line) lost = usual * size;
			}
			const wide = line ? (by * size) / 2 : 0;
			const bottom = y + 1 - inset + shift;
			return {
				left: x + inset - (has.has(`${x - 1},${y}`) ? 0 : wide),
				right: x + 1 - inset + (has.has(`${x + 1},${y}`) ? 0 : wide),
				top: bottom - (size - lost),
				bottom,
			};
		};
		const box = (
			left: number,
			top: number,
			right: number,
			bottom: number,
			round = 0,
		): void => {
			boxes.push({
				left,
				top,
				width: right - left,
				height: bottom - top,
				round,
			});
		};
		for (const cell of body) {
			const { x, y } = cell;
			const own = at(cell);
			box(own.left, own.top, own.right, own.bottom, 1);
			const middle = {
				x: (own.left + own.right) / 2,
				y: (own.top + own.bottom) / 2,
			};
			const beside = has.has(`${x + 1},${y}`) ? at({ x: x + 1, y }) : null;
			const under = has.has(`${x},${y + 1}`) ? at({ x, y: y + 1 }) : null;
			if (beside) {
				box(middle.x, own.top, (beside.left + beside.right) / 2, own.bottom);
				const across = (own.right + beside.left) / 2;
				seams.push({
					from: { x: across, y: own.top + short },
					to: { x: across, y: own.bottom - short },
				});
			}
			if (under) {
				box(own.left, middle.y, own.right, (under.top + under.bottom) / 2);
				const down = (own.bottom + under.top) / 2;
				seams.push({
					from: { x: own.left + short, y: down },
					to: { x: own.right - short, y: down },
				});
			}
			// Four together have no hole in the middle.
			if (beside && under && has.has(`${x + 1},${y + 1}`)) {
				const far = at({ x: x + 1, y: y + 1 });
				box(
					middle.x,
					middle.y,
					(far.left + far.right) / 2,
					(far.top + far.bottom) / 2,
				);
			}
		}
	}
	return {
		bodies: whole,
		gives: whole.map((body) => ({
			sink: rides(Math.max(...body.map(({ y }) => y))),
			squash: 0,
		})),
		vanishing: boxes,
		seams,
		hidesPiece: false,
	};
}

/**
 * The squares of the full lines, all at once, `done` of the way: they swell a
 * little and are gone.
 */
function popped(
	step: Clear,
	done: number,
	{ look, motion }: Config,
): Vanishing[] {
	const size = 1 - look.pieceGap.value / PERCENT;
	const swell = motion.clearSwell.value / PERCENT;
	const at = 0.4; // of the way: as big as it gets
	const scale =
		done < at
			? 1 + swell * Math.sin((Math.PI * done) / (2 * at))
			: (1 + swell) * (1 - ((done - at) / (1 - at)) ** 2);
	const side = size * Math.max(0, scale);
	return step.strips.flat().map(({ x, y }) => ({
		left: x + 0.5 - side / 2,
		top: y + 0.5 - side / 2,
		width: side,
		height: side,
		round: 1 + Math.min(1, done / at),
	}));
}

/**
 * Line clears, picture only: the rules are done already. As the landed piece
 * squashes, the full lines squash with it, then go all at once, and what's left
 * falls, faster all the way, and squashes a little as it lands. A new lock cuts
 * it short.
 */
export class LineClear {
	private steps: readonly Clear[] = [];
	/** The board as the piece locked, before anything cleared. */
	private locked: readonly Body[] = [];
	private after: readonly Body[] = [];
	private slam = 0;
	private ticks = 0;
	/** Ticks a piece that will complete a line has been down, not locked yet. */
	private waited = 0;
	/** How long it had been squashing when it locked. */
	private already = 0;
	/** Kept between pictures, so a list is only redrawn as it changes. */
	private lists = new Map<string, Body[]>();

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.ticks++;
		if (game.bodies === before.bodies) {
			const down = game.piece && !canFall(game) && completesLine(game);
			this.waited = down ? this.waited + 1 : 0;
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
		const length = motion.landTime.value;
		const curve = (ms: number): number => squishStrength(ms, length, motion);
		if (this.steps.length === 0) {
			// Down on its line and not locked yet: they squash together already.
			if (this.waited === 0 || !game.piece) return null;
			const board = [...game.bodies, pieceOnBoard(game.piece)];
			const { columns, rows } = game.rules;
			const step = clearLines(board, columns, rows).steps[0];
			if (!step) return null;
			const ms = (this.waited + part) * MS_PER_TICK;
			const drawn = squashed(sort(board, step), curve(ms), config);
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
			const travel = motion.slamTime.value;
			if (ms < travel) {
				const left = this.slam * (1 - (ms / travel) ** 2);
				const gives = this.locked.map((_, i) => ({
					sink: i === this.locked.length - 1 ? -left : 0,
					squash: 0,
				}));
				return this.plain(this.locked, gives);
			}
			ms -= travel;
		} else {
			ms += this.already;
		}

		const pop = motion.clearTime.value;
		const fall = motion.clearFallTime.value;
		const land = motion.squishTime.value;
		const each = length + pop + fall;
		const last = this.steps.length - 1;
		const index = Math.min(last, Math.floor(ms / each));
		const step = this.steps[index];
		if (!step || ms >= this.steps.length * each + land) {
			this.steps = [];
			return null;
		}
		let at = ms - index * each;

		if (at < length) {
			// The board this step starts from: the last one's, fallen.
			const previous = this.steps[index - 1];
			const board = previous ? this.fallen(index - 1, previous) : this.locked;
			const drawn = squashed(sort(board, step), curve(at), config);
			return {
				...drawn,
				bodies: this.list(`squash ${index}`, () => [...drawn.bodies]),
			};
		}
		at -= length;
		if (at < pop) {
			const bodies = this.list(`pop ${index}`, () => [...step.parts]);
			return {
				...this.plain(
					bodies,
					bodies.map(() => STILL),
				),
				vanishing: popped(step, at / pop, config),
			};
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
		return { bodies, gives, vanishing: [], seams: [], hidesPiece: false };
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
