import type { Config } from "../config";
import type { Game } from "../core/game";
import type { PieceType } from "../core/pieces";
import {
	SETUPS,
	setupIndex,
	TEST_HIDDEN_ROWS,
	TEST_ROWS,
	type TestSetup,
	withTestTetrominoes,
} from "./test-board";

/** Makes the game for a board's rules and, if given, the order of its first pieces. */
export type MakeGame = (values: Config, order?: readonly PieceType[]) => Game;

/**
 * The test boards (test-board.ts): only on the dev server, and only when asked
 * for with `?test` in the address. The game itself is the normal board. R swaps
 * to the next setup; `?test=bridge` opens that setup, plain `?test` the first.
 */
export class TestMode {
	/** Not `DEV`, which is also true in the builds the browser tests make. */
	readonly on =
		import.meta.hot !== undefined &&
		new URLSearchParams(window.location.search).has("test");
	private at = setupIndex(
		new URLSearchParams(window.location.search).get("test"),
	);
	/** A small label: which setup, on the row of Best, at the right (not in the game). */
	private readonly label = document.createElement("div");

	constructor() {
		this.label.style.cssText =
			"position:fixed;font-family:Nunito,ui-rounded,system-ui,sans-serif;font-weight:800;transform:translate(-100%,-50%);pointer-events:none;z-index:0";
		if (this.on) {
			this.showLabel();
			document.body.append(this.label);
		}
	}

	get setup(): TestSetup {
		return SETUPS[this.at] as TestSetup;
	}

	private showLabel(): void {
		this.label.textContent = `${this.at + 1} / ${SETUPS.length}`;
	}

	/** The next setup; the caller starts over. */
	next(): void {
		this.at = (this.at + 1) % SETUPS.length;
		document.title = `Minis: ${this.setup.name}`;
		this.showLabel();
	}

	/** The rules with the setup's board size. */
	withSetup(values: Config): Config {
		if (!this.on) return values;
		return {
			...values,
			board: {
				...values.board,
				columns: { ...values.board.columns, value: this.setup.columns },
				rows: { ...values.board.rows, value: TEST_ROWS },
				// Room over the board for a bar standing up.
				hiddenRows: { ...values.board.hiddenRows, value: TEST_HIDDEN_ROWS },
			},
		};
	}

	/** A new game: the setup's board, or an empty one when it is not on. */
	newGame(values: Config, make: MakeGame): Game {
		if (!this.on) return make(values);
		return withTestTetrominoes(
			make(values, this.setup.falling),
			this.setup.floor,
		);
	}

	/**
	 * Everything is cleared and seen to fall, so the test rows may come back,
	 * except on the full board: it came back while the next piece was entering,
	 * and went again at once (designer, 2026-12-21). R brings it back.
	 */
	emptied(game: Game): boolean {
		return (
			this.on &&
			game.locks > 0 &&
			game.bodies.length === 0 &&
			this.setup.floor !== "topgap" &&
			this.setup.floor !== "topgapT"
		);
	}

	/** The setup's rows, back on the board. */
	refill(game: Game): Game {
		return withTestTetrominoes(game, this.setup.floor);
	}

	placeLabel(left: number, top: number, fontSize: number, color: string): void {
		const { style } = this.label;
		style.left = `${left}px`;
		style.fontSize = `${fontSize}px`;
		style.color = color;
		style.top = `${top}px`;
	}
}
