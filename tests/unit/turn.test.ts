import { describe, expect, test } from "vitest";
import {
	canFall,
	type Game,
	pieceOnBoard,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES, type PieceType, TURNS } from "../../src/core/pieces";

// The values these tests rely on. The rule: GAME_DESIGN.md, "Turning with no room".
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
type At = readonly [x: number, y: number];

function inPlay({ piece }: Game) {
	if (!piece) throw new Error("no piece in play");
	return piece;
}

function place(
	type: PieceType,
	turn: number,
	x: number,
	y: number,
	full: readonly At[] = [],
): Game {
	const game = startGame(RULES, [type]);
	return {
		...game,
		bodies: full.map(([x, y]) => [{ x, y }]),
		piece: { ...inPlay(game), turn: TURNS[turn] ?? 0, x, y },
	};
}

const spun = (game: Game, spin: Spin): Game => stepGame(game, null, 0, spin);
const cells = (game: Game) =>
	pieceOnBoard(inPlay(game))
		.map(({ x, y }) => `${x},${y}`)
		.sort();

describe("turning", () => {
	test.each(PIECE_TYPES)(
		"%s: four turns, either way, and it's back",
		(type) => {
			for (const spin of [1, -1] as const) {
				let game = place(type, 0, 3, 5);
				const start = cells(game);
				for (let i = 0; i < 4; i++) game = spun(game, spin);
				expect(cells(game)).toEqual(start);
			}
		},
	);

	test("right is clockwise, Z is the other way", () => {
		const start = place("T", 0, 3, 5);
		expect(cells(spun(start, 1))).toEqual(["4,5", "4,6", "4,7", "5,6"]);
		expect(cells(spun(start, -1))).toEqual(["3,6", "4,5", "4,6", "4,7"]);
	});

	test("the square doesn't turn", () => {
		const start = place("O", 0, 4, 5);
		expect(inPlay(spun(start, 1)).turn).toBe(0);
	});

	test("off a wall it slides aside", () => {
		const game = spun(place("T", 1, -1, 5), 1);
		expect(inPlay(game)).toMatchObject({ turn: 2, x: 0, y: 5 });
	});

	test("the I slides two, off either wall", () => {
		expect(inPlay(spun(place("I", 1, -2, 5), 1)).x).toBe(0);
		expect(inPlay(spun(place("I", 3, 8, 5), 1)).x).toBe(6);
	});

	test("the smaller slide wins", () => {
		const game = spun(place("I", 1, 3, 5, [[3, 7]]), 1); // x 3 is blocked, 4 is free
		expect(inPlay(game).x).toBe(4);
	});

	test("then the one toward the centre", () => {
		const game = place("I", 0, 1, 5, [[3, 8]]); // its upright column is blocked
		expect(inPlay(spun(game, 1)).x).toBe(2);
		const other = place("I", 0, 5, 5, [[7, 8]]);
		expect(inPlay(spun(other, 1)).x).toBe(4);
	});

	test("a slide of two can't jump over a block", () => {
		// Flat at 3 to 6. Upright it's at 5: blocked, as are 4 and 6. 3 and 7 are past those blocks.
		const blocks: At[] = [
			[4, 8],
			[5, 8],
			[6, 8],
		];
		const game = spun(place("I", 0, 3, 5, blocks), 1);
		expect(inPlay(game)).toMatchObject({ turn: 1, x: 3, y: 4 }); // it lifts instead
		// With the way clear it slides.
		const open = spun(place("I", 0, 3, 5, [[5, 8]]), 1);
		expect(inPlay(open).y).toBe(5);
	});

	test("on the floor it lifts, just enough", () => {
		expect(inPlay(spun(place("T", 0, 3, 12), 1))).toMatchObject({
			x: 3,
			y: 11,
		});
		expect(inPlay(spun(place("I", 0, 3, 12), 1))).toMatchObject({
			x: 3,
			y: 10,
		});
	});

	test("with no room even then, it doesn't turn", () => {
		const walls: At[] = [];
		for (let y = 0; y < 14; y++) walls.push([3, y], [5, y]);
		const start = place("I", 1, 2, 9, walls); // in a shaft one cell wide
		expect(inPlay(spun(start, 1))).toMatchObject({ turn: 1, x: 2, y: 9 });
	});

	test("at the top it turns into the hidden rows, and no higher", () => {
		for (const type of PIECE_TYPES) {
			for (const spin of [1, -1] as const) {
				const start = startGame(RULES, [type]);
				const game = spun(start, spin);
				if (type !== "O") expect(inPlay(game).turn).not.toBe(0);
				for (const { y } of pieceOnBoard(inPlay(game)))
					expect(y).toBeGreaterThanOrEqual(-2);
			}
		}
	});

	test.each(
		PIECE_TYPES.flatMap((type) =>
			TURNS.flatMap((turn) =>
				([1, -1] as const).map((spin) => [type, turn, spin] as const),
			),
		),
	)(
		"%s turned %i toward %i works everywhere on an empty board",
		(type, turn, spin) => {
			for (let x = -3; x < 11; x++) {
				for (let y = -3; y < 14; y++) {
					const start = place(type, turn, x, y);
					const inside = pieceOnBoard(inPlay(start)).every(
						(cell) => cell.x >= 0 && cell.x < 10 && cell.y >= 0 && cell.y < 14,
					);
					if (!inside) continue;
					const game = spun(start, spin);
					if (type !== "O")
						expect(inPlay(game).turn, `${x},${y}`).not.toBe(turn);
				}
			}
		},
	);

	test("a lift gives a whole step before the fall or the lock", () => {
		const lifted = spun({ ...place("T", 0, 3, 12), untilFall: 1 }, 1);
		expect(inPlay(lifted).y).toBe(11);
		expect(lifted.bodies).toHaveLength(0);
	});

	test("after 15 lifts it can still slide to turn, but not climb", () => {
		const start = { ...place("T", 0, 3, 12), lifts: 15 };
		expect(inPlay(spun(start, 1)).y).toBe(12);
		expect(inPlay(spun({ ...place("T", 1, -1, 5), lifts: 15 }, 1)).x).toBe(0);
	});

	test("turning again and again can't keep a piece up for ever", () => {
		for (const type of PIECE_TYPES) {
			let game = startGame(RULES, [type]);
			let ticks = 0;
			while (game.bodies.length === 0 && ticks < 20_000) {
				game = stepGame(game, null, 0, ticks % 6 ? 0 : 1);
				ticks++;
			}
			expect(game.bodies, type).toHaveLength(1);
		}
	});

	test("locked wholly in the hidden rows, the game is over", () => {
		let game = place("I", 0, 3, -3, [[4, -1]]); // its cells are in row -2
		expect(canFall(game)).toBe(false);
		for (let tick = 0; tick < 48; tick++) game = stepGame(game);
		expect(game.piece).toBeNull();
		expect(game.bodies).toHaveLength(2);
	});

	test("200 games of random moves and turns keep the rules", () => {
		let seed = 7;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		let broken = "";
		for (let run = 0; run < 200 && !broken; run++) {
			let game = startGame({ ...RULES, ticksPerRow: 6, softDrop: 6 });
			for (let tick = 0; tick < 9000 && game.piece && !broken; tick++) {
				game = stepGame(
					game,
					null,
					([-1, 0, 0, 1] as const)[next(4)] ?? 0,
					([-1, 0, 0, 0, 1] as const)[next(5)] ?? 0,
				);
				const all = game.bodies.flat();
				if (game.piece) all.push(...pieceOnBoard(game.piece));
				if (new Set(all.map(({ x, y }) => `${x},${y}`)).size !== all.length)
					broken = `overlap: run ${run}, tick ${tick}`;
				for (const { x, y } of all) {
					if (x < 0 || x > 9 || y < -2 || y > 13)
						broken = `outside: run ${run}, tick ${tick}`;
				}
			}
			if (game.piece) broken ||= `run ${run} never filled up`;
		}
		expect(broken).toBe("");
	});
});
