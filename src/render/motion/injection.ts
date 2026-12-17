import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import { canFall, type Game, nextType, pieceOnBoard } from "../../core/game";
import { pieceCells, turnMiddle } from "../../core/pieces";
import { isClear, type Placed, type Point } from "./clearance";
import { entryTime, hasWayIn } from "./entry";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;
const PERCENT = 100;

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

/** A slow start and a slow end. */
function round(done: number): number {
	const clamped = Math.min(1, Math.max(0, done));
	return (1 - Math.cos(Math.PI * clamped)) / 2;
}

/**
 * The next piece is injected: just before, it squishes up in its place above
 * the board, then it shoots down and grows into the grid. Only the picture:
 * the rules have it on the top row at once.
 */
export class Injection {
	private since = 0; // ticks since the piece in play appeared
	private flying = false;
	private wound = 0; // how squished up the preview is, from 0 to 1
	private setOff = 0; // how squished up it was when it set off
	/** Where the turning middle is, from the middle of the shape as it appears. */
	private offset: Point = { x: 0, y: 0 };

	constructor(game: Game) {
		this.launch(game);
	}

	private launch({ piece, bodies }: Game): void {
		this.since = 0;
		this.setOff = this.wound;
		this.wound = 0;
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
			this.wound = 0;
			return { waiting: WAITING, flight: null };
		}
		const { look, motion, ui } = config;
		const ms = (this.since + part) * MS_PER_TICK;
		const length = entryTime(rules.ticksPerRow * MS_PER_TICK, motion);
		if (ms >= length) this.flying = false;

		// The lock is known ahead, so the wind-up makes nobody wait.
		const untilLock = (game.untilFall - part) * MS_PER_TICK;
		const soon = !canFall(game) && nextType(game) !== null;
		const wanted = soon ? round(1 - untilLock / motion.injectWindUp.value) : 0;
		const ease = motion.smoothing.value;
		const share = ease > 0 ? 1 - Math.exp(-elapsedMs / ease) : 1;
		this.wound += (wanted - this.wound) * share;

		const up = motion.injectUp.value / PERCENT;
		const squish = motion.injectSquish.value / PERCENT;
		const wide = motion.injectWiden.value / PERCENT;

		// The one after it grows in once this one has left.
		const left = (length * motion.injectRefillAt.value) / PERCENT;
		const grown = round((ms - left) / motion.injectRefill.value);
		const waiting = {
			width: grown * (1 + wide * this.wound),
			height: grown * (1 - squish * this.wound),
			lift: up * this.wound,
		};
		if (!this.flying) return { waiting, flight: null };

		const done = Math.max(0, ms) / length;
		const go = done * done; // speeding up, like a shot
		const size = ui.nextSize.value / PERCENT;
		const from = (start: number, end: number): number =>
			start + (end - start) * go;
		const scaleX = from(size * (1 + wide * this.setOff), 1);
		const scaleY = from(size * (1 - squish * this.setOff), 1);

		// Its turning middle goes from the preview to where it's drawn, also if
		// it's moved or turned on the way.
		const { about, aside, lift, width, height, angle } = drawn;
		const startX = slot.x + this.offset.x * scaleX;
		const startY = slot.y - up * this.setOff + this.offset.y * scaleY;
		const atX = from(startX, about.x + aside);
		const atY = from(startY, about.y - lift);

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
