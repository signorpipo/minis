import { expect, test } from "vitest";
import { nextType, startGame, stepGame } from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";

// What the picture above the board promises is what comes (PLAN.md, feature 10, early).
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 6,
	softDrop: 6,
	hiddenRows: 2,
	maxLifts: 15,
};

test("it starts with the piece after the first", () => {
	expect(nextType(startGame(RULES))).toBe(PIECE_TYPES[1]);
});

test.each(PIECE_TYPES.map((_, first) => first))(
	"from shape %i, in whole games with moves and turns, it's always the one that comes",
	(first) => {
		const order = [...PIECE_TYPES.slice(first), ...PIECE_TYPES.slice(0, first)];
		for (let run = 0; run < 20; run++) {
			let game = startGame(RULES, order);
			let promised = nextType(game);
			for (let tick = 0; tick < 9000 && game.piece; tick++) {
				const before = game;
				const shift = tick % (run + 5) ? 0 : tick % 2 ? 1 : -1;
				game = stepGame(game, null, shift, tick % (run + 9) ? 0 : 1);
				if (game.bodies === before.bodies) {
					// Nothing the player does changes it.
					if (game.piece) expect(nextType(game)).toBe(promised);
					continue;
				}
				if (game.piece) expect(game.piece.type).toBe(promised);
				promised = nextType(game);
			}
			expect(game.piece, "it never filled up").toBeNull();
			expect(nextType(game), "a full board has no next piece").toBeNull();
		}
	},
);
