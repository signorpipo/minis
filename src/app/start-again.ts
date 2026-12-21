import {
	type Down,
	type Game,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../core/game";

// So the pile can be watched without reloading.
// Delete this file when R restarts the run (PLAN.md, feature 4).

/** Steps the game, and empties the board once it has been full for `waitTicks`. */
export class StartAgain {
	private waited = 0;
	/** Whether the last step started a new game. */
	restarted = false;

	constructor(private readonly waitTicks: number) {}

	step(
		game: Game,
		down: Down = null,
		shift: Shift = 0,
		spin: Spin = 0,
		slam = false,
	): Game {
		this.restarted = false;
		if (game.piece) return stepGame(game, down, shift, spin, slam);
		this.waited++;
		if (this.waited < this.waitTicks) return game;
		this.waited = 0;
		this.restarted = true;
		return startGame(game.rules, game.order);
	}
}
