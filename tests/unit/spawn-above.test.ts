import { describe, expect, test } from "vitest";
import { pieceOnBoard, startGame, stepGame } from "../../src/core/game";
import { PIECE_TYPES, type PieceType, TEST_TYPES } from "../../src/core/pieces";

// Designer, 2026-12-21: a piece enters with only its bottom row on the board,
// as in modern falling-block games, and comes in as it falls.
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 4,
	maxLifts: 15,
	spawnAbove: true,
};

const ys = (type: PieceType, rules = RULES) => {
	const piece = startGame(rules, [type]).piece;
	if (!piece) throw new Error("no piece");
	return pieceOnBoard(piece).map(({ y }) => y);
};

describe("a piece that starts above the board", () => {
	test.each([...PIECE_TYPES, ...TEST_TYPES])(
		"%s has only its bottom row on the board",
		(type) => {
			const rows = ys(type);
			expect(Math.max(...rows)).toBe(0);
			expect(rows.filter((y) => y === 0).length).toBeGreaterThan(0);
		},
	);

	test("a tall piece has the rest of it above the board", () => {
		expect(ys("Ivert").sort((a, b) => a - b)).toEqual([-3, -2, -1, 0]);
		expect(ys("T").sort((a, b) => a - b)).toEqual([-1, 0, 0, 0]);
	});

	test("it comes in a row at a time as it falls", () => {
		let game = startGame(RULES, ["Ivert", "O"]);
		const inside = () =>
			pieceOnBoard(game.piece ?? { type: "O", turn: 0, x: 0, y: 0 }).filter(
				({ y }) => y >= 0,
			).length;
		expect(inside()).toBe(1);
		for (let row = 2; row <= 4; row++) {
			for (let i = 0; i < RULES.ticksPerRow; i++) game = stepGame(game);
			expect(inside()).toBe(row);
		}
	});

	test("without it, a piece still starts in view as before", () => {
		const rows = ys("T", { ...RULES, spawnAbove: false });
		expect(rows.sort((a, b) => a - b)).toEqual([0, 1, 1, 1]);
	});

	test("with no hidden rows to hold a standing bar, the game is over", () => {
		expect(startGame({ ...RULES, hiddenRows: 2 }, ["Ivert"]).piece).toBeNull();
	});
});
