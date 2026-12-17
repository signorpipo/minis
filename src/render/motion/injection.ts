import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import { canFall, type Game, nextType, pieceOnBoard } from "../../core/game";
import { pieceCells, turnMiddle } from "../../core/pieces";
import { isClear, type Placed, type Point } from "./clearance";
import { entryTime, hasWayIn, INJECTION } from "./entry";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;
const FASTEST_START = 2.5; // times the average: faster would overshoot

/** The preview above the board: scaled about its middle, then lifted. */
export interface Waiting {
	readonly width: number;
	readonly height: number;
	/** In cells of the board. */
	readonly lift: number;
}

const WAITING: Waiting = { width: 1, height: 1, lift: 0 };

/** Where the piece shows while it comes in. */
export type Shows =
	| "board" // only under the padding, as always
	| "behind" // also above the board, not in the padding
	| "over" // all the way, over the padding
	| "nowhere"
	/** Only above this line, fading out toward it. In cells. */
	| { readonly above: number; readonly fade: number }
	/** Only under the padding, fading in over this many cells. */
	| { readonly below: number };

export interface Injected {
	readonly shows: Shows;
	readonly waiting: Waiting;
	/** The piece on its way in. None once it's in. */
	readonly flight: (Placed & { readonly angle: number }) | null;
}

interface View {
	readonly config: Config;
	/** The piece as the rest of its motion draws it. */
	readonly drawn: Placed & { readonly angle: number; readonly about: Point };
	/** The middle of the preview, in the board's cells: y is above zero. */
	readonly slot: Point;
	/** The board's top edge, in cells: above zero. */
	readonly top: number;
	/** How far into the next tick, from 0 to 1. */
	readonly part: number;
	/** Since the last picture. */
	readonly elapsedMs: number;
	readonly lessMotion: boolean;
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
 * The next piece is injected: it winds up just before, then comes down into
 * the grid, growing. Three ways to compare for now (INJECTION). Only the
 * picture: the rules have it on the top row at once.
 */
export class Injection {
	private since = 0; // ticks since the piece in play appeared
	private flying = false;
	private squished = 0; // how squished the preview is, from 0 to 1
	private sunk = 0; // how far down it has wound, in cells: above zero is up
	private speed = 0; // of the sinking, in cells a ms
	/** The preview as it was when this piece set off. */
	private setOff = { squished: 0, sunk: 0, speed: 0 };
	/** Where the turning middle is, from the middle of the shape as it appears. */
	private offset: Point = { x: 0, y: 0 };

	constructor(game: Game) {
		this.launch(game);
	}

	private launch({ piece, bodies }: Game): void {
		this.since = 0;
		this.setOff = {
			squished: this.squished,
			sunk: this.sunk,
			speed: this.speed,
		};
		this.squished = 0;
		this.sunk = 0;
		this.speed = 0;
		this.flying = piece !== null && hasWayIn(pieceOnBoard(piece), bodies);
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
		if (game.bodies !== before.bodies) this.launch(game);
	}

	draw(
		game: Game,
		{ config, drawn, slot, top, part, elapsedMs, lessMotion }: View,
	): Injected {
		const { piece, rules, bodies } = game;
		if (!piece || lessMotion) {
			this.flying = false;
			this.squished = 0;
			this.sunk = 0;
			this.speed = 0;
			return { waiting: WAITING, flight: null, shows: "board" };
		}
		const { look, motion, ui } = config;
		const ms = (this.since + part) * MS_PER_TICK;
		const length = entryTime(rules.ticksPerRow * MS_PER_TICK, motion);
		if (ms >= length) this.flying = false;

		// The lock is known ahead, so the wind-up makes nobody wait.
		const untilLock = (game.untilFall - part) * MS_PER_TICK;
		const soon = !canFall(game) && nextType(game) !== null;
		const style = motion.injectStyle.value;
		// Rising higher takes a little longer.
		const windUp =
			style === INJECTION.upAndHide
				? motion.injectRiseTime.value
				: motion.injectWindUp.value;
		const wound = soon ? Math.min(1, Math.max(0, 1 - untilLock / windUp)) : 0;
		const hides = style === INJECTION.upAndHide;
		const over = style === INJECTION.over;
		const ease = motion.smoothing.value;
		const share = ease > 0 ? 1 - Math.exp(-elapsedMs / ease) : 1;
		const sunk = this.sunk;
		// Sinking only gathers speed. Rising slows to the top, to turn there.
		let target = (motion.injectSink.value / PERCENT) * wound * wound;
		if (hides) target = (-motion.injectRise.value / PERCENT) * round(wound);
		if (over) target = (-motion.injectUp.value / PERCENT) * round(wound);
		this.sunk += (target - this.sunk) * share;
		if (elapsedMs > 0) this.speed = (this.sunk - sunk) / elapsedMs;
		this.squished += (round(wound) - this.squished) * share;

		let taller = -motion.injectSquish.value / PERCENT;
		let wider = motion.injectWiden.value / PERCENT;
		if (hides) {
			taller = -motion.injectShrink.value / PERCENT; // just smaller
			wider = taller;
		} else if (over) {
			taller = -motion.injectUpSquish.value / PERCENT;
			wider = motion.injectUpWiden.value / PERCENT;
		}

		// The one after it grows in once this one has left.
		const left = (length * motion.injectRefillAt.value) / PERCENT;
		const grown = round((ms - left) / motion.injectRefill.value);
		const waiting = {
			width: grown * (1 + wider * this.squished),
			height: grown * (1 + taller * this.squished),
			lift: 0 - this.sunk,
		};
		if (!this.flying) return { waiting, flight: null, shows: "board" };

		const done = Math.max(0, ms) / length;
		const size = ui.nextSize.value / PERCENT;
		const startWide = size * (1 + wider * this.setOff.squished);
		const startTall = size * (1 + taller * this.setOff.squished);
		const arrive = motion.injectArrive.value / PERCENT;
		const cells = pieceOnBoard(piece);

		// Its turning middle goes from the preview to where it's drawn, also if
		// it's moved or turned on the way.
		const { about, aside, lift, width, height, angle } = drawn;
		const endX = about.x + aside;
		const endY = about.y - lift;
		let scaleX = startWide;
		let scaleY = startTall;
		let atX = endX;
		let atY = endY;
		let shows: Shows = over ? "over" : "behind";
		if (hides) {
			const ys = pieceCells(piece.type, 0).map(({ y }) => y);
			const span = Math.max(...ys) - Math.min(...ys) + 1;
			const half = (span * startTall) / 2;
			const set = slot.y + this.setOff.sunk;
			// The line it vanishes at, never above where it sets off.
			const line = Math.max(
				top - motion.injectHideAbove.value / PERCENT,
				set + half,
			);
			const going =
				(motion.enterTime.value * motion.injectGoIn.value) / PERCENT;
			const whole = motion.enterTime.value + motion.injectHidden.value;
			// When the steps are fast, all three parts shrink alike.
			const vanished = going / whole;
			const back = (going + motion.injectHidden.value) / whole;
			const fade = motion.injectFade.value / PERCENT;
			if (done < vanished) {
				const part = done / vanished;
				const middle = set + (line + half - set) * part * part;
				atX = slot.x + this.offset.x * scaleX;
				atY = middle + this.offset.y * scaleY;
				// The fade sets in as it goes, so nothing dims before it moves.
				const settingIn = part / (motion.injectFadeIn.value / PERCENT);
				shows = { above: line, fade: fade * round(settingIn) };
			} else if (done < back) {
				atY = this.offset.y * scaleY - half;
				shows = "nowhere";
			} else {
				// Out from under the padding, straight over its column.
				const part = (done - back) / (1 - back);
				const grown = round(part);
				scaleX += (1 - scaleX) * grown;
				scaleY += (1 - scaleY) * grown;
				const from = this.offset.y * startTall - half;
				const speed = motion.injectOutSpeed.value / PERCENT;
				atY = from + (endY - from) * carryOn(part, speed, arrive);
				// The fade is gone as it arrives, so its top is solid there.
				const toGo = (1 - part) / (motion.injectFadeGone.value / PERCENT);
				shows = { below: fade * round(toGo) };
			}
		} else {
			const grown = over ? done * done : round(done);
			scaleX += (1 - scaleX) * grown;
			scaleY += (1 - scaleY) * grown;
			const startX = slot.x + this.offset.x * scaleX;
			const startY = slot.y + this.setOff.sunk + this.offset.y * scaleY;
			// At the speed it was sinking, so it's all one movement.
			const average = Math.max(Number.EPSILON, endY - startY) / length;
			const speed = Math.max(0, this.setOff.speed) / average;
			const go = over
				? done * done
				: carryOn(done, Math.min(FASTEST_START, speed), arrive);
			atX = startX + (endX - startX) * go;
			atY = startY + (endY - startY) * go;
		}

		// All of it written as one squash about the piece's bottom middle.
		const xs = cells.map(({ x }) => x);
		const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
		const halfGap = look.pieceGap.value / PERCENT / 2;
		const base = Math.max(...cells.map(({ y }) => y + 1)) - halfGap;
		const flight = {
			angle,
			about,
			width: width * scaleX,
			height: height * scaleY,
			aside: atX + (middle - about.x) * scaleX - middle,
			lift: base - atY - (base - about.y) * scaleY,
		};
		// Where that would cover a body, it's in.
		const seen =
			typeof shows === "string" ? shows !== "nowhere" : "below" in shows;
		if (seen && !isClear(cells, bodies, flight, look.pieceGap.value)) {
			this.flying = false;
			return { waiting, flight: null, shows: "board" };
		}
		return { waiting, flight, shows };
	}
}
