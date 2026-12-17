import { type Game, startGame, stepGame } from "../core/game";

// So the fall can be watched without reloading.
// Delete this file when pieces follow each other (PLAN.md, feature 4).

/** Steps the game, and starts the same piece again once it has rested `waitTicks`. */
export class FallAgain {
	private rested = 0;

	constructor(private readonly waitTicks: number) {}

	step(game: Game): Game {
		const next = stepGame(game);
		if (next !== game) {
			this.rested = 0;
			return next;
		}
		this.rested++;
		if (this.rested < this.waitTicks) return game;
		this.rested = 0;
		return startGame(game.rules, game.piece.type);
	}
}
