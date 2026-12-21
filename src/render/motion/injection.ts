import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import {
	afterLock,
	canFall,
	completesLine,
	type Game,
	nextAppears,
	nextType,
	pieceOnBoard,
} from "../../core/game";
import { type PieceType, pieceCells, turnMiddle } from "../../core/pieces";
import { isClear, type Placed, type Point } from "./clearance";
import { entryTime, hasWayIn } from "./entry";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;

/** The preview above the board: scaled about its middle, then lifted. */
export interface Waiting {
	/** The shape in it. */
	readonly type: PieceType | null;
	readonly width: number;
	readonly height: number;
	/** In cells of the board. */
	readonly lift: number;
	/** From 0, lost in the fog, to 1. */
	readonly opacity: number;
}

export interface Injected {
	readonly waiting: Waiting;
	/** The piece coming out into the board. None once it's in. */
	readonly flight: (Placed & { readonly angle: number }) | null;
	/** Of the piece in play: from 0, unseen, to 1. */
	readonly opacity: number;
	/** Cells of soft top line it comes in through. None: the board's edge cuts. */
	readonly soft: number | null;
}

interface View {
	readonly config: Config;
	/** The piece as the rest of its motion draws it. */
	readonly drawn: Placed & { readonly angle: number; readonly about: Point };
	/** The board's top edge, in cells: above zero. */
	readonly top: number;
	/** How far into the next tick, from 0 to 1. */
	readonly part: number;
	/** Since the last picture. */
	readonly elapsedMs: number;
	readonly lessMotion: boolean;
	/**
	 * While the game waits for the first piece's intro: how long it has played.
	 * Not given once the game runs.
	 */
	readonly introMs?: number;
	/**
	 * After a line: how long after the lock the landed piece starts to inflate.
	 * The next piece starts to come in then, not at the lock.
	 */
	readonly holdMs?: number;
}

/** From 0 to 1, starting and ending at the given speeds: 1 is the average. */
function carryOn(done: number, atStart: number, atEnd: number): number {
	const t = Math.min(1, done);
	const start = t * (1 - t) ** 2 * atStart;
	const end = t * t * (t - 1) * atEnd;
	return start + t * t * (3 - 2 * t) + end;
}

/** A slow start and a slow end. */
function round(done: number): number {
	const clamped = Math.min(1, Math.max(0, done));
	return (1 - Math.cos(Math.PI * clamped)) / 2;
}

/**
 * How much too big it is, from 1 as it arrives to 0 at rest, `done` from 0 to 1:
 * back through its own size, a little under, and still.
 */
function bounce(done: number): number {
	return Math.cos(1.5 * Math.PI * done) * (1 - done);
}

/** The parts of getting out of sight, as they'd like to be. */
function parts({ injectRiseTime, injectGoIn, injectHidden }: Config["motion"]) {
	const rise = injectRiseTime.value;
	const vanish = injectGoIn.value;
	const whole = Math.max(1, rise + vanish + injectHidden.value);
	return { whole, risen: rise / whole, gone: (rise + vanish) / whole };
}

/** How long a piece's intro takes when it has the whole step to play in. */
export function introLength(stepMs: number, motion: Config["motion"]): number {
	return Math.min(
		parts(motion).whole,
		(stepMs * motion.injectLead.value) / PERCENT,
	);
}

/**
 * How long past one step a piece that comes after a line is still on its way
 * in, given when the landed piece inflates: it shouldn't fall before it is in.
 */
export function entryWaitMs(
	stepMs: number,
	motion: Config["motion"],
	inflatesMs: number,
): number {
	const room = stepMs - entryTime(stepMs, motion);
	const intro = Math.min(introLength(stepMs, motion), Math.max(0, room));
	return Math.max(0, inflatesMs + intro + entryTime(stepMs, motion) - stepMs);
}

/**
 * The next piece is injected. Once the piece in play has landed and settled,
 * the next one already starts: it rises while shrinking, then goes down and all
 * of it fades away, as into a fog. At the lock it fades back in through the
 * board's top line, growing a little too big, and settles back. The lock is known ahead, so nobody waits for it. If the lock is put
 * off, it winds back.
 *
 * Only the picture: the rules have it on the top row at the lock.
 */
export class Injection {
	private since = 0; // ticks since the piece in play appeared
	private flying = false;
	private resting = false; // it has ground under it as it appears
	private progress = 0; // of getting the next one out of sight, from 0 to 1
	private setOff = 0; // how far it had got when this piece appeared
	/** It came after a drop or a line: it flies in once the dropped one is down. */
	private popping = false;
	/** The first piece: its whole intro plays before the game starts. */
	private intro = false;
	/** The last shape that was next: it stays shown once the game is lost. */
	private lastNext: PieceType | null = null;
	/** Where the turning middle is, from the middle of the shape as it appears. */
	private offset: Point = { x: 0, y: 0 };

	constructor(game: Game) {
		this.launch(game);
		this.intro = this.flying;
	}

	private launch(game: Game): void {
		const { piece, bodies } = game;
		this.since = 0;
		this.setOff = this.progress;
		this.progress = 0;
		this.flying = piece !== null && hasWayIn(pieceOnBoard(piece), bodies);
		this.resting = !canFall(game);
		if (!piece) return;
		const cells = pieceCells(piece.type, 0);
		const xs = cells.map(({ x }) => x);
		const ys = cells.map(({ y }) => y);
		const middle = turnMiddle(piece.type);
		this.offset = {
			x: middle - (Math.min(...xs) + Math.max(...xs) + 1) / 2,
			y: middle - (Math.min(...ys) + Math.max(...ys) + 1) / 2,
		};
	}

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.since++;
		if (game.bodies === before.bodies) return;
		this.launch(game);
		this.intro = false;
		// After a drop or a line there was no warning: it flies in from the top
		// line once the dropped piece is down.
		this.popping =
			(game.slam !== null || game.clears !== null) &&
			game.piece !== null &&
			this.flying;
	}

	/** How long the first piece's intro takes, before the game starts. */
	introMs({ rules }: Game, { motion }: Config): number {
		if (!this.intro) return 0;
		const { whole } = parts(motion);
		const stepMs = rules.ticksPerRow * MS_PER_TICK;
		return Math.min(whole, (stepMs * motion.injectLead.value) / PERCENT);
	}

	/**
	 * What was still to do above the board when the piece appeared. Nothing,
	 * unless there was no warning, as for the first piece of a game.
	 */
	private leftAbove(stepMs: number, motion: Config["motion"]): number {
		const { whole, gone } = parts(motion);
		if (this.setOff >= gone) return 0;
		const entry = entryTime(stepMs, motion);
		// After a drop or a line it plays whole, like a normal one: it has the
		// whole step. Otherwise it is squeezed into the glide's share of it.
		const room = this.popping
			? stepMs - entry
			: (stepMs * motion.glideShare.value) / PERCENT - entry;
		const lead = Math.min(whole, (stepMs * motion.injectLead.value) / PERCENT);
		return (1 - this.setOff) * Math.min(lead, Math.max(0, room));
	}

	/** How long until the piece in play is all in, from when it appeared. */
	wayInMs({ rules }: Game, { motion }: Config, holdMs = 0): number {
		if (!this.flying) return 0;
		const stepMs = rules.ticksPerRow * MS_PER_TICK;
		return this.startAt(stepMs, motion, holdMs) + entryTime(stepMs, motion);
	}

	/** When the piece starts to come out, from when it appeared. */
	private startAt(
		stepMs: number,
		motion: Config["motion"],
		holdMs: number,
	): number {
		if (this.popping)
			return Math.max(
				motion.slamTime.value,
				holdMs + this.leftAbove(stepMs, motion),
			);
		return this.intro ? 0 : this.leftAbove(stepMs, motion);
	}

	draw(
		game: Game,
		{
			config,
			drawn,
			top,
			part,
			elapsedMs,
			lessMotion,
			introMs,
			holdMs = 0,
		}: View,
	): Injected {
		const { piece, rules, bodies } = game;
		// Once the game is lost there is no next piece in the rules, but the one that
		// found no room stays where it was (designer, 2026-12-21).
		const promised = nextType(game);
		if (promised) this.lastNext = promised;
		const next = promised ?? (piece ? null : this.lastNext);
		const still: Injected = {
			waiting: { type: next, width: 1, height: 1, lift: 0, opacity: 1 },
			flight: null,
			opacity: 1,
			soft: null,
		};
		if (!piece || lessMotion) {
			this.flying = false;
			this.popping = false;
			this.progress = 0;
			return still;
		}
		const { look, motion, ui } = config;
		const size = ui.nextSize.value / PERCENT;
		const small = 1 - motion.injectShrink.value / PERCENT;
		const { whole, risen, gone } = parts(motion);
		const stepMs = rules.ticksPerRow * MS_PER_TICK;
		const ms = (this.since + part) * MS_PER_TICK;

		// It starts as the landed piece settles, and is out of sight by the lock.
		const lead = Math.min(whole, (stepMs * motion.injectLead.value) / PERCENT);
		const untilLock = (game.untilFall - part) * MS_PER_TICK;
		let wanted = 0;
		// A line locks early, so the next one only starts then.
		if (!canFall(game) && untilLock < lead && !completesLine(game)) {
			const coming = nextAppears(game);
			const all = afterLock(bodies, pieceOnBoard(piece), rules).bodies;
			if (coming && hasWayIn(pieceOnBoard(coming), all))
				wanted = 1 - untilLock / lead;
		}
		// Put off or brought near, it hurries there, with no jump.
		const most = (elapsedMs * motion.injectCatchUp.value) / PERCENT / lead;
		this.progress += Math.min(most, Math.max(-most, wanted - this.progress));

		// The first piece plays its intro before the game starts; a piece that
		// came with no warning plays it as the game runs, squeezed into the room.
		const introLength = this.intro ? this.introMs(game, config) : 0;
		const introing =
			this.intro && introMs !== undefined && introMs < introLength;
		const leftAbove =
			this.flying && !this.intro ? this.leftAbove(stepMs, motion) : 0;
		// After a line, the piece waits in the box until the landed one inflates.
		const msIn = this.popping ? Math.max(0, ms - holdMs) : ms;
		const above = introing || msIn < leftAbove;
		const done = introing
			? (introMs ?? 0) / introLength
			: above
				? this.setOff + (1 - this.setOff) * (msIn / leftAbove)
				: this.progress;
		// The preview holds the piece in play until that one is out of sight.
		const type = above ? piece.type : next;
		let waiting: Waiting = { ...still.waiting, type };
		if (type && done > 0) {
			const up = round(done / risen);
			const going = Math.min(1, Math.max(0, (done - risen) / (gone - risen)));
			const scale = 1 - (1 - small) * up;
			// Solid on the way up: it fades only as it comes back down.
			waiting = {
				type,
				width: scale,
				height: scale,
				lift: (motion.injectRise.value / PERCENT) * (up - round(going)),
				opacity: 1 - round(going),
			};
		} else if (!above) {
			// The one after grows in once this one is on its way out.
			const refillAt = motion.injectRefillAt.value / PERCENT;
			const from =
				Math.max(leftAbove, this.startAt(stepMs, motion, holdMs)) +
				entryTime(stepMs, motion) * refillAt;
			const grown = round((ms - from) / motion.injectRefill.value);
			waiting = { ...waiting, width: grown, height: grown };
		}

		if (!this.flying) return { waiting, flight: null, opacity: 1, soft: null };
		// Unseen while the intro plays, or while the dropped piece is on its way down.
		const start = this.startAt(stepMs, motion, holdMs);
		if (introing || ms < Math.max(leftAbove, start))
			return { waiting, flight: null, opacity: 0, soft: null };
		const entry = entryTime(stepMs, motion);
		const settle = motion.injectBounceTime.value;
		// Resting, it has its landing squash: a bounce too would double it.
		const bulge = this.resting ? 0 : motion.injectBounce.value / PERCENT;
		const out = Math.min(1, (ms - start) / entry);
		const settled = bulge > 0 ? (ms - start - entry) / settle : out - 1;
		if (out >= 1 && settled >= 1) {
			this.flying = false;
			this.popping = false;
			return { waiting, flight: null, opacity: 1, soft: null };
		}

		// Out from the top line, straight over its column, also if it's moved or
		// turned on the way: its turning middle heads for where it's drawn.
		const { about, aside, lift, width, height, angle } = drawn;
		const ys = pieceCells(piece.type, 0).map(({ y }) => y);
		const span = Math.max(...ys) - Math.min(...ys) + 1;
		const setOut = size * small;
		const startY = top + (this.offset.y - span / 2) * setOut;
		const go = carryOn(
			out,
			motion.injectOutSpeed.value / PERCENT,
			motion.injectArrive.value / PERCENT,
		);
		const atX = about.x + aside;
		const atY = startY + (about.y - lift - startY) * go;

		// All of it written as one squash about the piece's bottom middle.
		const cells = pieceOnBoard(piece);
		const xs = cells.map(({ x }) => x);
		const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
		const halfGap = look.pieceGap.value / PERCENT / 2;
		const base = Math.max(...cells.map(({ y }) => y + 1)) - halfGap;
		const sized = (scale: number) => ({
			angle,
			about,
			width: width * scale,
			height: height * scale,
			aside: atX + (middle - about.x) * scale - middle,
			lift: base - atY - (base - about.y) * scale,
		});
		const clear = (placed: Placed): boolean =>
			isClear(cells, bodies, placed, look.pieceGap.value);
		const size1 =
			out < 1
				? setOut + (1 + bulge - setOut) * round(out)
				: 1 + bulge * bounce(Math.max(0, settled));
		// Beside a body it grows no bigger than itself.
		let flight = sized(size1);
		if (size1 > 1 && !clear(flight)) flight = sized(1);
		// Where that would cover a body, it's in.
		if (!clear(flight)) {
			this.flying = false;
			this.popping = false;
			return { waiting, flight: null, opacity: 1, soft: null };
		}
		if (out >= 1) return { waiting, flight, opacity: 1, soft: null };
		// The soft line is gone as it arrives, so its top is solid there.
		const toGo = (1 - out) / (motion.injectFadeGone.value / PERCENT);
		const soft = (motion.injectFade.value / PERCENT) * round(toGo);
		return { waiting, flight, opacity: round(out), soft };
	}
}
