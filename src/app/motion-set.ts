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
}
