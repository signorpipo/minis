import type { Config } from "../../config";
import { TICKS_PER_SECOND } from "../../config/ticks";
import type { Game } from "../../core/game";
import type { Give } from "./reaction";

const MS_PER_TICK = 1000 / TICKS_PER_SECOND;

/**
 * Pieces still falling after a line clear when the next piece locks (picture
 * only). The rules have them in place already; instead of snapping there, they
 * go on down like a hard drop, faster all the way (designer, 2026-12-21).
 */
export class Settling {
	/** What the clear last showed: how far each body was still above its place. */
	private seen: readonly number[] | null = null;
	private left: readonly number[] = [];
	private ticks = 0;

	/** Call once a frame with the clear's gives, or null when none is playing. */
	watch(gives: readonly Give[] | null): void {
		if (gives) this.seen = gives.map(({ sink }) => sink);
		else if (this.left.length === 0) this.seen = null;
	}

	/** One tick of the game. */
	tick(before: Game, game: Game): void {
		this.ticks++;
		if (game.bodies === before.bodies) return;
		const was = this.seen;
		this.seen = null;
		this.left = [];
		// One piece more and no clear: the pile was falling under it.
		if (
			!was ||
			game.clears ||
			game.bodies.length !== before.bodies.length + 1 ||
			was.length !== before.bodies.length ||
			was.every((sink) => sink >= 0)
		)
			return;
		this.left = was.map((sink) => Math.min(0, sink));
		this.ticks = 0;
	}

	/** The gives with what is still to fall added; the same list when none is. */
	apply(
		gives: readonly Give[],
		{ motion }: Config,
		part: number,
	): readonly Give[] {
		if (this.left.length === 0) return gives;
		const done = ((this.ticks + part) * MS_PER_TICK) / motion.slamTime.value;
		if (!(done < 1)) {
			this.left = [];
			return gives;
		}
		const rest = 1 - done * done;
		return gives.map((give, i) =>
			(this.left[i] ?? 0) < 0
				? { ...give, sink: give.sink + (this.left[i] ?? 0) * rest }
				: give,
		);
	}
}
