import type { Config } from "../../../config";
import type { Clear } from "../../../core/clear";
import type { Cell } from "../../../core/pieces";
import type { Ties, Vanishing } from "../../minimal/vanish-view";
import { bell, clamp01, sineIn } from "../curves/ease";
import { type Jelly, jelly } from "../curves/jelly";
import { type Give, reaction, STILL } from "../curves/reaction";
import { pressStrength } from "../curves/squish";
import type { SlamDrawn } from "../fall/slam";
import {
	type Body,
	DEGREES,
	HOP_UP,
	PERCENT,
	SHARP_FADE,
	swing,
	widening,
	wobble,
} from "./clear-common";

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
	/** Whole copies of the pieces being cut, shrinking toward their middles. */
	readonly ghosts?: readonly Ghost[];
}

/** A piece as it was, drawn under its cut parts, `scale` of its size. */
export interface Ghost {
	readonly body: Body;
	readonly scale: number;
	/** The piece that landed is copied as it is squashed, not as it was. */
	readonly shape?: Jelly;
}

/**
 * What a piece that has landed presses on: the bodies under it squash a little
 * and sink, as they do under any landing. `ms` is the time since it arrived.
 */
export function pressedBy(
	landed: Body,
	under: readonly Body[],
	rows: number,
	ms: number,
	config: Config,
): { gives: readonly Give[]; press: number } {
	return {
		gives: reaction(landed, under, rows, config).pile,
		press: pressStrength(ms, config.motion.landTime.value, config.motion),
	};
}

/** The seam lines a square draws, on its right, below and above it. */
export interface Seams {
	readonly right: boolean;
	readonly down: boolean;
	readonly up: boolean;
}

/** Cells a square spans past its own, on each side. */
export interface Reach {
	readonly left: number;
	readonly right: number;
}

/** How the squares of the full lines are drawn. */
interface Mood {
	/** How hard the landed piece's squares are pushed: 1 is fully stretched. */
	readonly strength: number;
	/** Their size, 1 as they come. */
	readonly scale: number;
	/** From 0, square, over 1, a piece's corners, to 2, round. */
	readonly round: number;
	/** How far it has turned, in radians. */
	readonly turn: number;
	/** How much it is still part of its piece, from 1 to 0. */
	readonly joined: number;
	/** How square its corners are where it was joined. */
	readonly sharp: number;
	/** Which of its sides were joined to its piece. */
	readonly ties: Ties;
	/** How many cells of its piece it spans on each side as it starts. */
	readonly reach: Reach;
	/** The seam lines it carries, which fade as it lets go. */
	readonly seams: Seams;
}

/** How many full rows lie one under the other from `row` on. */
function stack(rows: readonly number[], row: number): number {
	let count = 0;
	while (rows.includes(row + count)) count++;
	return count;
}

const isIn = (body: Body | undefined, x: number, y: number): boolean =>
	body?.some((cell) => cell.x === x && cell.y === y) ?? false;

/**
 * One square of a full line. Those of the piece that landed set off as wide and
 * flat as its wobble left them; the others are as they always were.
 */
function square(
	step: Clear,
	{ x, y }: Cell,
	landed: Body | undefined,
	{ look, motion }: Config,
	mood: Mood,
): Vanishing {
	const size = 1 - look.pieceGap.value / PERCENT;
	const squish = motion.clearSquish.value / PERCENT;
	const flatest = motion.clearFlat.value / PERCENT;
	const strength = isIn(landed, x, y) ? mood.strength : 0;
	const side = size * Math.max(0, mood.scale);
	const wide = side * (1 + squish * strength);
	const flat = flatest * strength;
	const height = side * (1 - flat);
	// The whole stack of lines flattens toward its bottom.
	const bottom = y + stack(step.rows, y);
	const middle = bottom - (bottom - y - 0.5) * (1 - flat);
	return {
		left: x + 0.5 - wide / 2,
		top: middle - height / 2,
		width: wide,
		height,
		round: mood.round,
		turn: mood.turn,
		joined: mood.joined,
		sharp: mood.sharp,
		ties: mood.ties,
		reach: mood.reach,
		seams: mood.seams,
		x,
		y,
	};
}

/** Whether a cut part is what is left of the piece that landed. */
const ownPart = (body: Body, landed: Body | undefined): boolean =>
	landed !== undefined && body.every(({ x, y }) => isIn(landed, x, y));

/** How far a part, resting on a full line, has hopped out of its square. */
function hopOfPart(
	body: Body,
	step: Clear,
	landed: Body | undefined,
	liftAt: (x: number) => { lift: number; squash: number },
): Give | null {
	const last = Math.max(...body.map(({ y }) => y));
	if (stack(step.rows, last + 1) === 0) {
		// A part right under a line that goes has been standing on it: it squashes
		// a little as the squares over it let go, then comes back.
		const below = body.filter(({ y }) => step.rows.includes(y - 1));
		if (below.length === 0) return STILL;
		const mean = below.reduce((sum, { x }) => sum + liftAt(x).lift, 0);
		return { sink: 0, squash: mean / below.length };
	}
	const under = body.filter(({ y }) => y === last);
	// Pushed down by the landed piece's squash: that part doesn't hop, unless it
	// is the landed piece's own rest: that hops like any other as it comes loose.
	if (
		!ownPart(body, landed) &&
		under.some(({ x, y }) => isIn(landed, x, y + 1))
	)
		return null;
	// The squares under it hop at different times: it follows their average, so it
	// never jumps from one square's hop to another's (that made it tremble).
	// It stretches going up, squashes coming down.
	const hops = under.map(({ x }) => liftAt(x));
	const mean = (pick: (hop: { lift: number; squash: number }) => number) =>
		hops.reduce((sum, hop) => sum + pick(hop), 0) / Math.max(1, hops.length);
	return { sink: -mean((hop) => hop.lift), squash: mean((hop) => hop.squash) };
}

/**
 * How far each part sinks as the landed piece's squares under it flatten. A
 * part standing on any other square doesn't sink: it stands still, and only
 * hops a little out of the square as it tears loose.
 */
function sinks(
	step: Clear,
	landed: Body | undefined,
	{ motion }: Config,
	strengthAt: (x: number) => number,
	liftAt: (x: number) => { lift: number; squash: number },
): Give[] {
	const flatest = motion.clearFlat.value / PERCENT;
	const base = step.parts.map((body) => {
		const hop = hopOfPart(body, step, landed, liftAt);
		const own = ownPart(body, landed);
		if (hop && !own) return hop;
		const last = Math.max(...body.map(({ y }) => y));
		const count = stack(step.rows, last + 1);
		const pushed = body.filter(
			({ x, y }) => y === last && isIn(landed, x, y + 1),
		);
		const strength = Math.max(0, ...pushed.map(({ x }) => strengthAt(x)));
		const sink = flatest * strength * count;
		// What is left of the landed piece goes down with its squash, then hops.
		return { sink: sink + (hop?.sink ?? 0), squash: hop?.squash ?? 0 };
	});
	return carried(step, base);
}

/**
 * A part that doesn't touch the line stands on others: it moves and squashes
 * with the average of what is right under it, all the way up the stack.
 */
function carried(step: Clear, gives: readonly Give[]): Give[] {
	const out = [...gives];
	const lastOf = (body: Body): number => Math.max(...body.map(({ y }) => y));
	const hanging = step.parts.map((body) =>
		body.some(({ y }) => step.rows.includes(y - 1)),
	);
	const resting = step.parts.map(
		(body, i) => stack(step.rows, lastOf(body) + 1) > 0 || hanging[i],
	);
	// What is under a part that squashes under a line squashes the same, all the
	// way down: the opposite of what is stacked over a hopping part.
	const mean = (list: readonly Give[], pick: (give: Give) => number) =>
		list.reduce((sum, give) => sum + pick(give), 0) / list.length;
	const low = new Set<number>();
	step.parts.forEach((_, i) => {
		if (hanging[i] && !(stack(step.rows, lastOf(step.parts[i] ?? [])) > 0))
			low.add(i);
	});
	for (let pass = 0; pass < step.parts.length; pass++) {
		step.parts.forEach((body, i) => {
			if (resting[i] || low.has(i)) return;
			const over = [...low].filter((j) =>
				step.parts[j]?.some(({ x, y }) => isIn(body, x, y + 1)),
			);
			if (over.length === 0) return;
			out[i] = {
				sink: 0,
				squash: mean(
					over.map((j) => out[j] ?? STILL),
					(g) => g.squash,
				),
			};
			low.add(i);
		});
	}
	for (let pass = 0; pass < step.parts.length; pass++) {
		step.parts.forEach((body, i) => {
			if (resting[i] || low.has(i)) return;
			const under = step.parts
				.map((other, j) => ({ other, j }))
				.filter(
					({ other, j }) =>
						j !== i && body.some(({ x, y }) => isIn(other, x, y + 1)),
				)
				.map(({ j }) => out[j] ?? STILL);
			if (under.length === 0) return;
			out[i] = {
				sink: mean(under, (g) => g.sink),
				squash: mean(under, (g) => g.squash),
			};
		});
	}
	return out;
}

/**
 * The piece that landed squashes alone: out as it hits, squeezed in, and out
 * again, still one piece. Everything else stays as it is.
 */
export function squashLanded(
	board: readonly Body[],
	step: Clear,
	landed: Body | undefined,
	done: number,
	config: Config,
	rows: number,
	/** Since the piece that landed arrived. */
	sinceMs: number,
): ClearDrawn {
	const squashing = landed?.some(({ y }) => step.rows.includes(y)) ?? false;
	const whole = board.filter((body) => body !== landed || !squashing);
	const pressed =
		landed && squashing
			? pressedBy(landed, whole, rows, sinceMs, config)
			: null;
	return {
		bodies: whole,
		gives: pressed?.gives ?? whole.map(() => STILL),
		press: pressed?.press,
		vanishing: [],
		jelly:
			landed && squashing
				? [
						jelly(
							landed,
							step.rows,
							wobble(done, config),
							config,
							undefined,
							true,
							widening(done),
						),
					]
				: [],
	};
}

/** The sides of a cell that touch the rest of its own piece. */
function tiesOf(before: readonly Body[], { x, y }: Cell): Ties {
	const body = before.find((one) => isIn(one, x, y));
	return {
		up: isIn(body, x, y - 1),
		right: isIn(body, x + 1, y),
		down: isIn(body, x, y + 1),
		left: isIn(body, x - 1, y),
	};
}

/** How far a square has hopped, `ms` after it let its piece go. */
function hopAt(config: Config, ms: number): { lift: number; squash: number } {
	const { motion } = config;
	const hop = motion.clearHop.value;
	if (ms <= 0 || ms >= hop) return { lift: 0, squash: 0 };
	const lift = motion.clearLift.value / PERCENT;
	const lifting = motion.clearLiftSquash.value / PERCENT;
	const up = hop * HOP_UP;
	if (ms < up)
		return {
			lift: lift * swing(0, 1, ms / up),
			squash: -lifting * bell(ms / up),
		};
	const back = (ms - up) / (hop - up);
	return {
		lift: lift * (1 - swing(0, 1, back)),
		squash: lifting * bell(back),
	};
}

/**
 * When each square's pop starts, as a share of the pop: nearest the landed
 * piece first.
 */
function startOf(
	step: Clear,
	landed: Body | undefined,
	columns: number,
	{ motion }: Config,
): (x: number) => number {
	const spread = motion.clearSpread.value / PERCENT;
	const centre = landed?.map(({ x }) => x) ?? [(columns - 1) / 2];
	const away = (x: number): number =>
		Math.min(...centre.map((c) => Math.abs(x - c)));
	const furthest = Math.max(1, ...step.strips.flat().map(({ x }) => away(x)));
	return (x) => (away(x) / furthest) * spread;
}

/**
 * The hops of the parts `ms` after the pop started, which can be after it is
 * over: a slow hop goes on while they fall, and settles after.
 */
export function hopsAt(
	step: Clear,
	landed: Body | undefined,
	columns: number,
	config: Config,
	ms: number,
): (Give | null)[] {
	const start = startOf(step, landed, columns, config);
	const pop = config.motion.clearTime.value;
	const liftAt = (x: number) => hopAt(config, ms - start(x) * pop);
	const base = step.parts.map(
		(body) => hopOfPart(body, step, landed, liftAt) ?? STILL,
	);
	return carried(step, base);
}

/** The same number between 0 and 1 for the same square, always. */
function chance(x: number, y: number, salt: number): number {
	const n = Math.sin(x * 12.9898 + y * 78.233 + salt * 37.719) * 43758.5453;
	return n - Math.floor(n);
}

/**
 * The squares of the full lines, `done` of the way. They go from the piece that
 * landed outward, nearest first, and each swells a little, turns its
 * own way as it shrinks, and is gone, where it stands.
 */
export function popped(
	step: Clear,
	done: number,
	landed: Body | undefined,
	columns: number,
	config: Config,
	held: number,
	before: readonly Body[],
): { vanishing: Vanishing[]; gives: Give[]; ghosts: Ghost[] } {
	const { motion } = config;
	const swell = motion.clearSwell.value / PERCENT;
	const spread = motion.clearSpread.value / PERCENT;
	const random = motion.clearRandom.value / PERCENT;
	const angle = (motion.clearTurn.value * Math.PI) / DEGREES;
	const tear = motion.clearTear.value / PERCENT;
	const at = 0.4; // of its own way: as big as it gets
	const cells = step.strips.flat();
	const startAt = startOf(step, landed, columns, config);
	const salt = step.rows[0] ?? 0;
	/** Where a square is in its own pop: always the nearest first. */
	const own = (x: number): number => {
		return clamp01((done - startAt(x)) / (1 - spread));
	};
	// The squash goes on while they go: `held` is how far it has got.
	const strengthAt = (x: number): number =>
		held * (1 - swing(0, 1, own(x) / at));
	const roundFor = motion.clearRound.value / PERCENT;
	const roundSpread = motion.clearRoundSpread.value / PERCENT;
	/**
	 * Where its corners are between square and round. A piece lets go when the
	 * first of its squares starts to turn, and its squares round off from its
	 * middle out.
	 */
	/** The squares of the same piece as `cell`. */
	const pieceOf = (cell: Cell): Cell[] =>
		cells.filter(({ x, y }) =>
			before.some((body) => isIn(body, x, y) && isIn(body, cell.x, cell.y)),
		);
	/** When the first square of its piece starts to go. */
	const firstOf = (cell: Cell): number =>
		Math.min(...pieceOf(cell).map(({ x }) => startAt(x)));
	const sharpOf = (cell: Cell): number => {
		const piece = pieceOf(cell);
		const first = firstOf(cell);
		const xs = piece.map(({ x }) => x);
		const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
		const reach = Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2);
		const delay = (Math.abs(cell.x - middle) / reach) * roundSpread;
		if (roundFor <= 0) return done > first ? 0 : 1;
		const run =
			(done - first) / (roundFor * (1 + roundSpread)) -
			delay / (1 + roundSpread);
		return 1 - swing(0, 1, clamp01(run));
	};
	/**
	 * The cells of its own piece it still spans as it starts: the run it is in,
	 * up to the ones that have already gone. It shrinks from there to its own
	 * cell, so two that go together squash from opposite ends.
	 */
	const reachOf = ({ x, y }: Cell): Reach => {
		const body = before.find((one) => isIn(one, x, y));
		const walk = (way: -1 | 1): number => {
			let count = 0;
			for (let next = x + way; ; next += way) {
				const there = cells.some((one) => one.x === next && one.y === y);
				if (!there || !isIn(body, next, y)) break;
				count++;
			}
			return count;
		};
		return { left: walk(-1), right: walk(1) };
	};
	/**
	 * Each seam between two cells of a piece is drawn once: by the one it is right
	 * of or above, and by the one below a piece that stays.
	 */
	const seamsOf = ({ x, y }: Cell): Seams => {
		const ties = tiesOf(before, { x, y });
		const strip = (cx: number, cy: number): boolean =>
			cells.some((one) => one.x === cx && one.y === cy);
		return {
			right: ties.right,
			down: ties.down,
			up: ties.up && !strip(x, y - 1),
		};
	};
	/** How much a piece still holds its squares: the whole piece lets go together. */
	const gripOf = (cell: Cell): number => {
		const apart = Math.min(
			1,
			Math.max(0, (done - firstOf(cell)) / (1 - spread)),
		);
		return tear > 0 ? 1 - swing(0, 1, apart / tear) : 0;
	};
	const vanishing = cells.map((cell) => {
		const d = own(cell.x);
		const joined = gripOf(cell);
		// It doesn't swell beyond its piece while it is still part of it.
		const bulge = swell * (1 - joined);
		const scale =
			d < at
				? 1 + bulge * sineIn(d / at)
				: (1 + bulge) * (1 - ((d - at) / (1 - at)) ** 2);
		// Each turns its own way, by its own amount.
		const way = chance(cell.x, cell.y, salt + 1) < 0.5 ? -1 : 1;
		const amount = 1 + (chance(cell.x, cell.y, salt + 2) - 0.5) * 2 * random;
		return square(step, cell, landed, config, {
			strength: strengthAt(cell.x),
			scale,
			round: 1, // stays a rounded square, never a circle
			turn: way * amount * angle * swing(0, 1, d),
			joined,
			// As soon as any square lets go, every one is rounded.
			sharp: Math.min(sharpOf(cell), joined ** SHARP_FADE),
			ties: tiesOf(before, cell),
			reach: reachOf(cell),
			seams: seamsOf(cell),
		});
	});
	// The hop has its own time: it is not tied to how long the squares take.
	const popMs = motion.clearTime.value;
	const liftAt = (x: number) => hopAt(config, (done - startAt(x)) * popMs);
	// Each piece being cut leaves a whole copy of itself, which shrinks toward its
	// middle as the piece lets go, so the shape it had never snaps.
	const ghosts = before
		.filter((body) => cells.some(({ x, y }) => isIn(body, x, y)))
		.map((body) => {
			const cell = cells.find(({ x, y }) => isIn(body, x, y));
			const scale = cell ? gripOf(cell) : 0;
			// The piece that landed is still as squashed as its squares are.
			const shape =
				body === landed
					? jelly(body, step.rows, held, config, undefined, true)
					: undefined;
			return { body, scale, shape };
		});
	return {
		vanishing,
		gives: sinks(step, landed, config, strengthAt, liftAt),
		ghosts,
	};
}
