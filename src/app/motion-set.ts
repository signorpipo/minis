import type { Config } from "../config";
import type { Game } from "../core/game";
import { LineClear } from "../render/motion/clear/line-clear";
import { Settling } from "../render/motion/clear/settling";
import { Slam } from "../render/motion/fall/slam";
import { Injection } from "../render/motion/piece/injection";
import { PieceMotion } from "../render/motion/piece/piece-motion";
import { Release } from "../render/motion/piece/release";

/**
 * The six picture-side objects of a game. They all start fresh with a new
 * game, and only the picture reads them: the rules never do.
 */
export class MotionSet {
	piece: PieceMotion;
	injection: Injection;
	slam: Slam;
	clearing: LineClear;
	settling: Settling;
	release: Release;

	constructor(game: Game) {
		this.piece = new PieceMotion(game);
		this.injection = new Injection(game);
		this.slam = new Slam();
		this.clearing = new LineClear();
		this.settling = new Settling();
		this.release = new Release();
	}

	/** A new game: every object starts fresh. */
	reset(game: Game): void {
		this.piece = new PieceMotion(game);
		this.injection = new Injection(game);
		this.slam = new Slam();
		this.clearing = new LineClear();
		this.settling = new Settling();
		this.release = new Release();
	}

	/**
	 * First part of a tick: the next piece's way in. It sees the game as the
	 * rules left it, before the test boards may put their rows back.
	 */
	tickInjection(before: Game, game: Game): void {
		this.injection.tick(before, game);
	}

	/** Second part of a tick, with the game as it is now. The order matters. */
	tick(
		before: Game,
		game: Game,
		down: Parameters<PieceMotion["tick"]>[2],
		held: Parameters<PieceMotion["tick"]>[3],
		config: Config,
	): void {
		this.piece.tick(before, game, down, held, config);
		this.slam.tick(game);
		this.clearing.tick(before, game);
		this.settling.tick(before, game);
	}
}
