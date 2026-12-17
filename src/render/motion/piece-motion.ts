import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import {
	canFall,
	canShift,
	type Down,
	type Game,
	pieceOnBoard,
	type Shift,
} from "../../core/game";
import { type Cell, TURNS, turnMiddle } from "../../core/pieces";
import { isClear, type Placed, type Point } from "./clearance";
import { entryLift } from "./entry";
import { fallPose, stillAbove } from "./fall-pose";
import { glideLength, glideLift } from "./glide";
import { type Give, reaction } from "./reaction";
import { RunStretch } from "./run-stretch";
import { sideSquash } from "./sideways";
import { stepSquish } from "./squish";
import {
	chooseSwing,
	nearestClear,
	offEdges,
	type Room,
	type Swing,
	swingAt,
	swingLeft,
} from "./swing";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const NEVER = Number.POSITIVE_INFINITY;
const STILL: Placed = { aside: 0, lift: 0, width: 1, height: 1 };

/** A body that locked mid-turn, still finishing it on screen. */
export interface Finishing extends Placed {
	/** Which body it is. */
	readonly index: number;
	readonly angle: number;
	readonly about: Point;
}

/** The piece and the pile, as they are to be drawn now. */
export interface Drawn extends Placed {
	readonly angle: number;
	readonly about: Point;
	readonly gives: readonly Give[];
	/** How far into their give the bodies are, from 0 to 1. */
	readonly press: number;
	readonly finishing: Finishing | null;
}

interface View {
	readonly config: Config;
	/** The board's edge, in cells above the first row. */
	readonly edge: number;
	/** How far into the next tick, from 0 to 1. */
	readonly part: number;
	/** Since the last picture. */
	readonly elapsedMs: number;
	readonly lessMotion: boolean;
}

/** How much of the way a value goes in `ms`, easing toward where it should be. */
function toward(ms: number, timeMs: number): number {
	return timeMs > 0 ? 1 - Math.exp(-ms / timeMs) : 1;
}

/**
 * All of the piece's motion, as one. It watches each tick and never changes
 * the game.
 *
 * - A turn swings round, pushed and squashed off any edge, then squashes once (swing.ts).
 * - A held arrow stretches it out behind while it runs (run-stretch.ts).
 * - Quick moves are one movement: while it's on the move it neither squishes
 *   nor stretches, and it squashes once, where it stops or lands.
 * - Whatever it should look like, it eases there, so nothing pops.
 * - A picture that would cover a body isn't drawn: the nearest clear one is.
 */
export class PieceMotion {
	private sinceDrop = 0;
	private sinceRush = NEVER; // since down last dropped it
	private sinceSide = NEVER;
	private inPlay = 0;
	private entering = true; // until it first drops a cell
	private rushed = false; // down made the last drop
	private down: Down = null;
	private side = 0; // the last move's
	private glideFrom = 0;
	private series = false; // the last move followed another closely
	private sliding = false; // an arrow is held and it has room to go
	private heldSide: Shift = 0;
	private heldFor = 0; // ticks, for that side
	private running = false; // a held arrow is repeating
	private readonly runStretch = new RunStretch();
	private sinceTurn = NEVER;
	private swing: Swing | null = null;
	private angle = 0; // as last drawn
	/** The body that locked mid-turn, as it was drawn then. */
	private finish: {
		readonly from: Finishing;
		readonly room: Room;
		readonly lengthMs: number;
		ticks: number;
	} | null = null;
	private turnSeries = false; // the last turn followed another closely
	private turnSquashFor = NEVER;
	private turnSquashDue = false;
	private squashFor = NEVER; // ticks into the side squash
	private squashDue = false;
	private appearedAt: readonly Cell[] = [];
	private calm = 1; // how much it may squish and stretch while falling
	private shown: (Placed & { x: number; y: number }) | null = null;
	private press = 0;
	private pressed: readonly Cell[] = []; // where it last pressed on the pile
	private toPress = true; // each touchdown presses where it is (#22)

	constructor(game: Game) {
		this.restart(game);
	}

	private restart(game: Game): void {
		this.sinceDrop = 0;
		this.sinceRush = NEVER;
		this.sinceSide = NEVER;
		this.inPlay = 0;
		this.entering = true;
		this.rushed = false;
		this.down = null;
		this.side = 0;
		this.glideFrom = 0;
		this.series = false;
		this.squashFor = NEVER;
		this.squashDue = false;
		this.sinceTurn = NEVER;
		this.swing = null;
		this.angle = 0;
		this.turnSeries = false;
		this.turnSquashFor = NEVER;
		this.turnSquashDue = false;
		this.running = false;
		this.runStretch.reset();
		this.calm = 1;
		this.shown = null;
		this.press = 0;
		this.pressed = [];
		this.toPress = true;
		this.appearedAt = game.piece ? pieceOnBoard(game.piece) : [];
	}

	/** One tick of the game, with that tick's keys. */
	tick(
		before: Game,
		game: Game,
		down: Down,
		held: Shift,
		config: Config,
	): void {
		const { motion } = config;
		// A held arrow carries into the next piece, so count it first.
		this.heldFor = held !== 0 && held === this.heldSide ? this.heldFor + 1 : 0;
		this.heldSide = held;
		if (this.heldFor === 0) this.running = false;
		if (this.finish) this.finish.ticks++;
		if (game.bodies !== before.bodies) {
			this.lockedMidTurn(before, game, motion);
			this.restart(game);
			return;
		}
		const from = before.piece;
		const to = game.piece;
		if (!from || !to) return;
		this.down = down;
		this.inPlay++;
		this.sinceDrop++;
		this.sinceRush++;
		this.sinceSide++;
		this.squashFor++;
		this.sinceTurn++;
		this.turnSquashFor++;

		const turned = to.turn !== from.turn;
		if (turned) this.turn(before, game, config);
		if (to.x !== from.x && !turned) {
			const step = to.x - from.x;
			const ms = this.sinceSide * MS_PER_TICK;
			const left = this.glideFrom * glideLift(ms, motion.sideGlideTime.value);
			// It sets off from where it's drawn, also when it turns back.
			this.glideFrom = left - step;
			this.series = ms < motion.calmFor.value;
			this.side = step;
			// The press moves once. Any move after that is the repeat.
			if (step === held && this.heldFor > 0) this.running = true;
			this.sinceSide = 0;
			this.squashFor = NEVER;
			this.squashDue = true;
			this.appearedAt = this.appearedAt.map(({ x, y }) => ({ x: x + step, y }));
			if (to.y === from.y && canFall(before) && !canFall(game)) {
				// Onto ground: it lands here.
				this.sinceDrop = Math.ceil(motion.sideGlideTime.value / MS_PER_TICK);
				this.entering = false;
				this.toPress = true;
			}
		}
		// Lifted to turn is no drop.
		if (to.y > from.y) {
			this.sinceDrop = 0;
			this.toPress = true;
			this.entering = false;
			this.rushed = down !== null;
			if (this.rushed) this.sinceRush = 0;
		}

		const falls = canFall(game);
		// Going down, or landing, takes the place of a squash sideways.
		if (down || (!falls && this.squashLanding(motion))) this.squashDue = false;
		if (down || (!falls && this.squashLanding(motion)))
			this.turnSquashDue = false;
		const turnWait = this.turnSeries ? motion.seriesWait : motion.sideWait;
		if (this.turnSquashDue && this.sinceTurn * MS_PER_TICK >= turnWait.value) {
			this.turnSquashDue = false;
			this.turnSquashFor = 0;
		}
		this.sliding = held !== 0 && canShift(game, held);
		const wait = this.series ? motion.seriesWait : motion.sideWait;
		if (
			this.squashDue &&
			!this.sliding &&
			this.sinceSide * MS_PER_TICK >= wait.value
		) {
			this.squashDue = false;
			this.squashFor = 0;
		}
	}

	/** The piece turned: it swings, squeezes or flows there, and never pops. */
	private turn(before: Game, game: Game, { look, motion }: Config): void {
		const from = before.piece;
		const to = game.piece;
		if (!from || !to) return;
		const { rules, bodies } = game;
		const ms = this.sinceTurn * MS_PER_TICK;
		const spin =
			(to.turn - from.turn + TURNS.length) % TURNS.length === 1 ? 1 : -1;
		const shown = this.shown ?? { ...STILL, x: from.x, y: from.y };
		const drawn = {
			width: shown.width,
			height: shown.height,
			angle: this.swing ? swingAt(this.swing, swingLeft(ms, motion)).angle : 0,
			aside: shown.x + shown.aside - to.x,
			lift: shown.lift + to.y - shown.y,
		};
		const middle = turnMiddle(to.type);
		const swing = chooseSwing(
			// The old shape, seen from where the new one is.
			pieceOnBoard({ ...to, turn: from.turn }),
			pieceOnBoard(to),
			bodies,
			{ x: to.x + middle, y: to.y + middle },
			spin,
			drawn,
			look.pieceGap.value,
			rules,
			motion,
		);
		// Still coming in from above, that carries on by itself.
		this.swing = this.entering ? { ...swing, lift: 0 } : swing;
		// Easing goes on from the old shape, seen as the new one.
		this.shown = {
			x: to.x,
			y: to.y,
			aside: swing.aside,
			lift: swing.lift,
			width: swing.width,
			height: swing.height,
		};
		this.turnSeries = ms < motion.calmFor.value;
		this.sinceTurn = 0;
		this.turnSquashFor = NEVER;
		this.turnSquashDue = true;
		// The swing takes over from any glide, and from a squash sideways.
		this.glideFrom = 0;
		this.squashFor = NEVER;
		this.squashDue = false;
		this.appearedAt = this.appearedAt.map(({ x, y }) => ({
			x: x + to.x - from.x,
			y,
		}));
		const stepMs = rules.ticksPerRow * MS_PER_TICK;
		if (canFall(before) && !canFall(game)) {
			// Onto ground: it lands here, once it's round.
			const arrived = Math.max(
				motion.turnTime.value,
				glideLength(stepMs, motion),
			);
			this.sinceDrop = Math.ceil(arrived / MS_PER_TICK);
			this.entering = false;
			this.toPress = true;
		} else if (!this.entering) {
			this.sinceDrop = NEVER;
		}
	}

	/** The rules have locked it: the picture still finishes the turn. */
	private lockedMidTurn(
		before: Game,
		game: Game,
		motion: Config["motion"],
	): void {
		this.finish = null;
		const piece = before.piece;
		if (game.bodies.length !== before.bodies.length + 1) return;
		if (!piece || !this.shown || !this.swing) return;
		const left = motion.turnTime.value - this.sinceTurn * MS_PER_TICK;
		if (left <= 0) return;
		const middle = turnMiddle(piece.type);
		this.finish = {
			from: {
				index: game.bodies.length - 1,
				angle: this.angle,
				about: { x: piece.x + middle, y: piece.y + middle },
				aside: this.shown.x + this.shown.aside - piece.x,
				lift: this.shown.lift + piece.y - this.shown.y,
				width: this.shown.width,
				height: this.shown.height,
			},
			room: this.swing.room,
			lengthMs: Math.max(left, motion.turnFinish.value),
			ticks: 0,
		};
	}

	/** Where that body is drawn now. */
	private finished(
		game: Game,
		part: number,
		{ look, motion }: Config,
	): Finishing | null {
		if (!this.finish) return null;
		const { from, room, lengthMs, ticks } = this.finish;
		const body = game.bodies[from.index];
		const done = ((ticks + part) * MS_PER_TICK) / lengthMs;
		if (!body || done >= 1) {
			this.finish = null;
			return null;
		}
		const left = (1 + Math.cos(Math.PI * done)) / 2;
		const turning = {
			about: from.about,
			angle: from.angle * left,
			aside: from.aside * left,
			lift: from.lift * left,
			width: 1 + (from.width - 1) * left,
			height: 1 + (from.height - 1) * left,
		};
		const gap = look.pieceGap.value;
		const pushed = offEdges(body, turning, gap, room, motion);
		const others = game.bodies.filter((_, i) => i !== from.index);
		const found = nearestClear({ ...pushed, angle: turning.angle }, (it) =>
			isClear(body, others, { ...it, about: from.about }, gap, game.rules),
		);
		return { ...found, about: from.about, index: from.index };
	}

	private squashLanding(motion: Config["motion"]): boolean {
		return this.sinceDrop * MS_PER_TICK < motion.landTime.value;
	}

	/** What to draw now. */
	draw(game: Game, { config, edge, part, elapsedMs, lessMotion }: View): Drawn {
		const { piece, rules, bodies } = game;
		if (lessMotion) this.finish = null;
		const finishing = this.finished(game, part, config);
		if (!piece || lessMotion) {
			this.shown = null;
			this.swing = null;
			return {
				...STILL,
				angle: 0,
				about: { x: 0, y: 0 },
				gives: [],
				press: 0,
				finishing,
			};
		}
		const { look, motion } = config;
		const cells = pieceOnBoard(piece);
		const falls = canFall(game);
		const time = (ticks: number): number => (ticks + part) * MS_PER_TICK;
		const stepMs = rules.ticksPerRow * MS_PER_TICK;

		const sideways =
			this.sliding ||
			time(this.sinceSide) < motion.calmFor.value ||
			time(this.sinceTurn) < motion.calmFor.value;
		this.calm +=
			((sideways ? 0 : 1) - this.calm) *
			toward(elapsedMs, motion.calmEase.value);
		// On the move there's no squish or stretch on each step. Landing always squishes.
		const hurried = time(this.sinceRush) < motion.calmFor.value;
		const squish = !falls ? 1 : hurried ? 0 : this.calm;
		const values = {
			look,
			motion: {
				...motion,
				stretch: { ...motion.stretch, value: motion.stretch.value * this.calm },
				squish: { ...motion.squish, value: motion.squish.value * squish },
			},
		};

		const from = entryLift(this.appearedAt, bodies, edge, look);
		const rushing =
			this.down && !this.entering
				? Math.max(0, game.untilFall - rules.softDrop * part) /
					rules.ticksPerRow
				: undefined;
		const fall = fallPose(
			{
				sinceMs: time(this.sinceDrop),
				untilMs: (game.untilFall - part) * MS_PER_TICK,
				stepMs,
				canFall: falls,
				enterFrom: this.entering ? from : undefined,
				rushing,
				rushedMs: this.rushed ? stepMs / rules.softDrop : undefined,
			},
			cells,
			values,
		);
		const above = this.entering
			? 0
			: stillAbove(time(this.inPlay), stepMs, from, motion);
		const squash = sideSquash(time(this.squashFor), this.side, cells, values);
		const glide = glideLift(time(this.sinceSide), motion.sideGlideTime.value);
		// After a turn, the same small squash as a step.
		const settle = stepSquish(
			time(this.turnSquashFor),
			motion.squishTime.value,
			cells,
			config,
		);
		const left = this.swing ? swingLeft(time(this.sinceTurn), motion) : 0;
		const round = this.swing && left > 0 ? swingAt(this.swing, left) : null;
		const wanted: Placed = {
			aside: this.glideFrom * glide + squash.aside + (round?.aside ?? 0),
			lift: fall.lift + above + (round?.lift ?? 0),
			// Squashed sideways, it has that much less room to widen.
			width:
				(1 + (fall.width - 1) * (1 - squash.strength)) *
				squash.width *
				settle.width *
				(round?.width ?? 1),
			height:
				fall.height * squash.height * settle.height * (round?.height ?? 1),
		};

		// Eased in the board's cells, so a move or a drop is no jump.
		const last = this.shown
			? {
					...this.shown,
					aside: this.shown.x + this.shown.aside - piece.x,
					lift: this.shown.lift + piece.y - this.shown.y,
				}
			: wanted;
		const share = toward(elapsedMs, motion.smoothing.value);
		const ease = (a: number, b: number): number => a + (b - a) * share;
		const eased: Placed = {
			aside: ease(last.aside, wanted.aside),
			lift: ease(last.lift, wanted.lift),
			width: ease(last.width, wanted.width),
			height: ease(last.height, wanted.height),
		};
		// Cutting a corner could cover a body: then go round it.
		const choices: Placed[] = [
			eased,
			{ ...eased, width: 1, height: 1 },
			{ ...eased, aside: wanted.aside },
			{ ...eased, lift: wanted.lift },
			{ ...STILL, aside: eased.aside },
			{ ...STILL, lift: eased.lift },
			wanted,
		];
		const middle = turnMiddle(piece.type);
		const about = { x: piece.x + middle, y: piece.y + middle };
		const clear = (choice: Placed): boolean =>
			isClear(cells, bodies, choice, look.pieceGap.value, rules);
		let angle = 0;
		let settled: Placed | undefined;
		if (round) {
			const gap = look.pieceGap.value;
			const turning = { ...eased, angle: round.angle, about };
			const pushed = this.swing
				? offEdges(cells, turning, gap, this.swing.room, motion)
				: turning;
			const found = nearestClear({ ...pushed, angle: round.angle }, clear);
			angle = found.angle;
			settled = {
				aside: found.aside,
				lift: found.lift,
				width: found.width,
				height: found.height,
			};
		}
		settled ??= choices.find(clear) ?? STILL;
		this.angle = angle;
		this.shown = { ...settled, x: piece.x, y: piece.y };
		// Not while it presses on the pile: what's round it is moving then.
		const runs =
			this.running && this.sliding && angle === 0 && (fall.hit ?? 0) === 0;
		const placed = this.runStretch.apply(
			cells,
			bodies,
			angle === 0 ? settled : { ...settled, angle, about },
			runs ? this.side : 0,
			hurried,
			rules,
			elapsedMs,
			config,
		);

		// What's below gives where it landed, also if the piece then slides on.
		const hit = fall.hit ?? 0;
		// Until it hits again, what it hit before goes on easing back.
		if (hit > 0 && this.toPress) {
			this.pressed = cells;
			this.toPress = false;
		}
		const here =
			this.pressed[0]?.x === cells[0]?.x && this.pressed[0]?.y === cells[0]?.y;
		this.press = here
			? hit
			: this.press +
				(0 - this.press) * toward(elapsedMs, motion.calmEase.value);
		if (this.press === 0 || this.pressed.length === 0)
			return { ...placed, angle, about, gives: [], press: 0, finishing };
		const gives = reaction(this.pressed, bodies, rules.rows, config);
		// The piece goes down with what it stands on.
		const sink = here ? gives.piece.sink * this.press : 0;
		return {
			...placed,
			lift: placed.lift - sink,
			angle,
			about,
			gives: gives.pile,
			press: this.press,
			finishing,
		};
	}
}
