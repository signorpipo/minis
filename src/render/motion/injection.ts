import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import { canFall, type Game, nextType, pieceOnBoard } from "../../core/game";
import { pieceCells, turnMiddle } from "../../core/pieces";
import { isClear, type Placed, type Point } from "./clearance";
import { entryTime, hasWayIn } from "./entry";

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

export interface Injected {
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
 * The next piece is injected: just before, it squishes and starts to sink,
 * then it carries on down, behind the padding and out into the grid, growing. Only the picture:
 * the rules have it on the top row at once.
 */
export class Injection {
	private since = 0; // ticks since the piece in play appeared
	private flying = false;
	private squished = 0; // how squished the preview is, from 0 to 1
	private sunk = 0; // how far it has sunk, in cells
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
		{ config, drawn, slot, part, elapsedMs, lessMotion }: View,
	): Injected {
		const { piece, rules, bodies } = game;
		if (!piece || lessMotion) {
			this.flying = false;
			this.squished = 0;
			this.sunk = 0;
			this.speed = 0;
			return { waiting: WAITING, flight: null };
		}
		const { look, motion, ui } = config;
		const ms = (this.since + part) * MS_PER_TICK;
		const length = entryTime(rules.ticksPerRow * MS_PER_TICK, motion);
		if (ms >= length) this.flying = false;

		// The lock is known ahead, so the wind-up makes nobody wait.
		const untilLock = (game.untilFall - part) * MS_PER_TICK;
		const soon = !canFall(game) && nextType(game) !== null;
		const wound = soon
			? Math.min(1, Math.max(0, 1 - untilLock / motion.injectWindUp.value))
			: 0;
		const sink = motion.injectSink.value / PERCENT;
		const ease = motion.smoothing.value;
		const share = ease > 0 ? 1 - Math.exp(-elapsedMs / ease) : 1;
		const sunk = this.sunk;
		// It only gathers speed, so there's no stop before it goes.
		this.sunk += (sink * wound * wound - this.sunk) * share;
		if (elapsedMs > 0) this.speed = (this.sunk - sunk) / elapsedMs;
		this.squished += (round(wound) - this.squished) * share;

		const squish = motion.injectSquish.value / PERCENT;
		const wide = motion.injectWiden.value / PERCENT;

		// The one after it grows in once this one has left.
		const left = (length * motion.injectRefillAt.value) / PERCENT;
		const grown = round((ms - left) / motion.injectRefill.value);
		const waiting = {
			width: grown * (1 + wide * this.squished),
			height: grown * (1 - squish * this.squished),
			lift: 0 - this.sunk,
		};
		if (!this.flying) return { waiting, flight: null };

		const done = Math.max(0, ms) / length;
		const size = ui.nextSize.value / PERCENT;
		// It grows round, from the size it had.
		const grow = (start: number): number => start + (1 - start) * round(done);
		const scaleX = grow(size * (1 + wide * this.setOff.squished));
		const scaleY = grow(size * (1 - squish * this.setOff.squished));

		// Its turning middle goes from the preview to where it's drawn, also if
		// it's moved or turned on the way.
		const { about, aside, lift, width, height, angle } = drawn;
		const startX = slot.x + this.offset.x * scaleX;
		const startY = slot.y + this.setOff.sunk + this.offset.y * scaleY;
		const endY = about.y - lift;
		// At the speed it was sinking, so it's all one movement.
		const average = Math.max(Number.EPSILON, endY - startY) / length;
		const speed = Math.max(0, this.setOff.speed) / average;
		const go = carryOn(
			done,
			Math.min(FASTEST_START, speed),
			motion.injectArrive.value / PERCENT,
		);
		const atX = startX + (about.x + aside - startX) * go;
		const atY = startY + (endY - startY) * go;

		// All of it written as one squash about the piece's bottom middle.
		const cells = pieceOnBoard(piece);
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
		if (!isClear(cells, bodies, flight, look.pieceGap.value)) {
			this.flying = false;
			return { waiting, flight: null };
		}
		return { waiting, flight };
	}
}
