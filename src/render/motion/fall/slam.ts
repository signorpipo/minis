import type { Config } from "../../../config";
import type { Game } from "../../../core/game";
import type { Cell } from "../../../core/pieces";
import { MS_PER_TICK } from "../curves/ease";
import { type Give, reaction } from "../curves/reaction";
import { pressStrength, stepSquish } from "../curves/squish";
import { fallLeft, fallStretch } from "./fall";

const PERCENT = 100;

/** The pile while a slammed piece lands in it. The piece is a body already. */
export interface SlamDrawn {
	readonly gives: readonly Give[];
	readonly press: number;
	/** The slammed body, where it is drawn now. */
	readonly finishing: {
		readonly index: number;
		readonly angle: 0;
		readonly about: { readonly x: 0; readonly y: 0 };
		readonly aside: 0;
		readonly lift: number;
		readonly width: number;
		readonly height: number;
	};
}

/**
 * A hard drop, picture only: the rules have locked the piece already. It rushes
 * down its column, stretched, then lands like any piece: it squashes, and what
 * is under it gives.
 */
export class Slam {
	private body: readonly Cell[] | null = null;
	private rows = 0;
	private ticks = 0;

	/** One tick of the game. */
	tick(game: Game): void {
		this.ticks++;
		// With lines to clear, the drop is part of that (line-clear.ts).
		if (game.clears) this.body = null;
		if (game.slam === null || game.clears) return;
		this.body = game.bodies.at(-1) ?? null;
		this.rows = game.slam;
		this.ticks = 0;
	}

	/** None when nothing is landing from a hard drop. */
	draw(
		game: Game,
		{
			config,
			part,
			lessMotion,
		}: { config: Config; part: number; lessMotion: boolean },
	): SlamDrawn | null {
		const { motion, look } = config;
		const index = this.body ? game.bodies.indexOf(this.body) : -1;
		const ms = (this.ticks + part) * MS_PER_TICK;
		const travel = motion.slamTime.value;
		const land = motion.landTime.value;
		if (!this.body || index < 0 || lessMotion || ms >= travel + land) {
			this.body = null;
			return null;
		}
		const body = this.body;
		const gives = reaction(
			body,
			game.bodies.filter((_, i) => i !== index),
			game.rules.rows,
			config,
		);
		const pile = [...gives.pile];
		pile.splice(index, 0, gives.piece);
		const at = (lift: number, width: number, height: number) => ({
			index,
			angle: 0 as const,
			about: { x: 0, y: 0 } as const,
			aside: 0 as const,
			lift,
			width,
			height,
		});
		if (ms < travel) {
			const done = ms / travel;
			const lift = this.rows * fallLeft(done); // faster all the way
			const ys = body.map(({ y }) => y);
			const gap = look.pieceGap.value / PERCENT;
			const tall = Math.max(...ys) - Math.min(...ys) + 1 - gap;
			// It reaches back no further than where it set off.
			const stretch = Math.min(
				fallStretch(done, motion.slamStretch.value / PERCENT),
				(this.rows - lift) / tall,
			);
			return {
				gives: pile,
				press: 0,
				finishing: at(lift, 1, 1 + stretch),
			};
		}
		const press = pressStrength(ms - travel, land, motion);
		const squash = stepSquish(ms - travel, land, body, config);
		return {
			gives: pile,
			press,
			finishing: at(-gives.piece.sink * press, squash.width, squash.height),
		};
	}
}
