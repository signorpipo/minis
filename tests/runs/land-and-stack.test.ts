import { expect, test } from "vitest";
import {
	canFall,
	type Game,
	pieceOnBoard,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";

// Whole runs of PLAN.md feature 4, with no keys: they play until the board is full.

/** Each body shows as the letter of its shape. */
function picture({ bodies, rules, order }: Game): string[] {
	return Array.from({ length: rules.rows }, (_, y) =>
		Array.from({ length: rules.columns }, (_, x) => {
			const i = bodies.findIndex((body) =>
				body.some((cell) => cell.x === x && cell.y === y),
			);
			return i < 0 ? "." : order[i % order.length];
		}).join(""),
	);
}

const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};

test("the seven shapes take turns and make this tower", () => {
	let game = startGame(RULES);
	let ticks = 0;
	while (game.piece && ticks < 10_000) {
		game = stepGame(game);
		ticks++;
	}
	expect(picture(game)).toEqual([
		"...IIII...",
		".....L....",
		"...LLL....",
		"...J......",
		"...JJJ....",
		"...ZZ.....",
		"....ZZ....",
		"....SS....",
		"...SS.....",
		"....T.....",
		"...TTT....",
		"....OO....",
		"....OO....",
		"...IIII...",
	]);
	expect(ticks).toBe(57 * 48); // 49 drops and 8 locks
	expect(stepGame(game)).toBe(game); // full: nothing more happens
});

test("a piece locks when its next drop fails, not when it touches down", () => {
	let game = startGame(RULES); // the I has 13 rows to fall
	for (let tick = 0; tick < 13 * 48; tick++) game = stepGame(game);
	expect(canFall(game)).toBe(false);
	for (let tick = 1; tick < 48; tick++) game = stepGame(game);
	expect(game.bodies).toEqual([]);
	game = stepGame(game);
	expect(game.bodies).toHaveLength(1);
	expect(game.piece?.type).toBe("O");
});

// Every shape gets to go first, on every board size and speed.
test.each(
	PIECE_TYPES.flatMap((_, first) =>
		[6, 10, 14].flatMap((columns) =>
			[12, 14, 16].flatMap((rows) =>
				[1, 6, 48].map((speed) => [first, columns, rows, speed] as const),
			),
		),
	),
)(
	"from shape %i, %i x %i at %i ticks a row: the rules always hold",
	(first, columns, rows, ticksPerRow) => {
		const order = [...PIECE_TYPES.slice(first), ...PIECE_TYPES.slice(0, first)];
		let game = startGame(
			{ columns, rows, ticksPerRow, softDrop: 1, hiddenRows: 2, maxLifts: 15 },
			order,
		);
		let broken = "";
		let ticks = 0;
		while (game.piece && !broken && ticks < 20_000) {
			const before = game;
			game = stepGame(game);
			ticks++;
			if (!game.piece) break;
			const cells = [...game.bodies.flat(), ...pieceOnBoard(game.piece)];
			const used = new Set(cells.map(({ x, y }) => `${x},${y}`));
			if (used.size !== cells.length) broken = `overlap at tick ${ticks}`;
			for (const { x, y } of cells) {
				// Above the top line is allowed: a piece with no room starts there.
				if (x < 0 || x >= columns || y < -2 || y >= rows)
					broken = `outside at tick ${ticks}`;
			}
			const landed = game.bodies.at(-1);
			if (landed && game.bodies !== before.bodies) {
				const under = new Set(
					game.bodies
						.slice(0, -1)
						.flatMap((body) => body.map(({ x, y }) => `${x},${y}`)),
				);
				if (
					!landed.some(
						({ x, y }) => y + 1 === rows || under.has(`${x},${y + 1}`),
					)
				)
					broken = `floating at tick ${ticks}`;
			}
		}
		expect(broken).toBe("");
		expect(game.piece, "it never filled up").toBeNull();
	},
);
