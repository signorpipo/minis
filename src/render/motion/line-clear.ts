import type { Config } from "../../config";
import { type Clear, clearLines } from "../../core/clear";
import {
	canFall,
	completesLine,
	type Game,
	pieceOnBoard,
} from "../../core/game";
import type { Cell } from "../../core/pieces";
import type { Ties, Vanishing } from "../minimal/vanish-view";
import { bell, between, clamp01, MS_PER_TICK, sineIn } from "./ease";
import { fallLeft, fallStretch } from "./fall";
import { fallPose } from "./fall-pose";
import { glideLength } from "./glide";
import { type Jelly, jelly } from "./jelly";
import { type Give, reaction, STILL } from "./reaction";
import { Slam, type SlamDrawn } from "./slam";
import { pressStrength, stepSquish } from "./squish";

const PERCENT = 100;
const DEGREES = 180;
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
	/** Whole copies of the pieces being cut, shrinking toward their middles. */
	readonly ghosts?: readonly Ghost[];
}

/** A piece as it was, drawn under its cut parts, `scale` of its size. */
export interface Ghost {
	readonly body: Body;
	readonly scale: number;
	/**
	 * What it shrinks toward: the middle of the cells that stay, so the cut part
	 * draws back into them. Its own middle when nothing stays.
	 */
	readonly middle: { readonly x: number; readonly y: number };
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

/** From one value to another, starting and ending slowly. */
function swing(from: number, to: number, done: number): number {
	return between(from, to, clamp01(done));
}

// When the wobble turns, as shares of its time.
const OUT = 0.2;
const IN = 0.5;
/** The square corners are gone well before a square has torn loose. */
const SHARP_FADE = 6;
const FALL_PEAK = 1.6; // the stretch of a fall peaks at 0.65 of the way down
const HOP_UP = 0.25; // of the hop it spends going up
const WIDE = 0.85; // then it holds there until it goes

/**
 * How much the piece that landed widens: not in the first hit, which is only a
 * landing's squash, then more and more, so it swells once, as it goes.
 */
function widening(done: number): number {
	return swing(0, 1, (done - OUT) / (IN - OUT));
}

/**
 * The wobble of the piece that landed: out as it hits, squeezed in, and out
 * again, as far as the line goes. 1 is the line fully stretched.
 */
function wobble(done: number, { motion }: Config): number {
	const hit = motion.clearHit.value / PERCENT;
	const squeeze = -motion.clearIn.value / PERCENT;
	if (done <= 0) return 0;
	// Fast into the hit, as a landing is.
	if (done < OUT) return hit * sineIn(done / OUT);
	if (done < IN) return swing(hit, squeeze, (done - OUT) / (IN - OUT));
	return swing(squeeze, 1, (done - IN) / (WIDE - IN));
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
function squashLanded(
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
function hopsAt(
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
			const staying = body.filter(
				({ x, y }) => !cells.some((one) => one.x === x && one.y === y),
			);
			const around = staying.length > 0 ? staying : body;
			const middle = {
				x: around.reduce((sum, { x }) => sum + x + 0.5, 0) / around.length,
				y: around.reduce((sum, { y }) => sum + y + 0.5, 0) / around.length,
			};
			return { body, scale, middle, shape };
		});
	return {
		vanishing,
		gives: sinks(step, landed, config, strengthAt, liftAt),
		ghosts,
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
