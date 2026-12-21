import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// For trying line clears (designer, 2026-12-18): the dev server starts with
// a big square piece at each side (3 by 3), and only long bars to come, so
// Space alone clears one line each time, through pieces that reach into the rows above.
// Then they come back. Pieces longer than any real one are fine here.
// Delete this file, and its use in main.ts, when the designer is done with it.

export const TEST_ORDER: readonly PieceType[] = ["I"];

/**
 * The T, Z and L board comes in three sizes, for what falls on it: a long bar in
 * a 4-wide floor hole, a Z in a 2-wide one (with a step), a T in a 3-wide one.
 */
export const BAR_COLUMNS = 10;
export const Z_COLUMNS = 9; // 3 + 1 step + 2 hole + 3
export const T_COLUMNS = 9; // 3 + 3 hole + 3
export const O_COLUMNS = 8; // 3 + 2 hole + 3

export type Floor = "none" | "step" | "plugs" | "gap";

type Setup = "bar" | "z" | "t" | "tri" | "tdown" | "o" | "o1" | "tmid";
/** Which one the dev server starts with (designer, 2026-12-21: a square now). */
const SETUP = "tmid" as Setup;
export const TEST_FALLING: readonly PieceType[] = {
	bar: ["I"],
	z: ["Z"],
	t: ["T"],
	tri: ["I3"], // a bar of three squares
	tdown: ["Tdown"], // a T turned backward, into a one-cell hole
	o: ["O"], // a square, into a 2-wide hole
	tmid: ["Tdown"], // a T turned backward: clears the second line, not the floor
	o1: ["O"], // the same square, but only the floor line completes
}[SETUP] as readonly PieceType[];
export const TETROMINO_COLUMNS =
	SETUP === "bar"
		? BAR_COLUMNS
		: SETUP === "o" || SETUP === "o1"
			? O_COLUMNS
			: Z_COLUMNS;
/** What else is on the floor: a step for the Z, two plugs around the T's hole. */
export const TEST_FLOOR: Floor =
	SETUP === "z"
		? "step"
		: SETUP === "tdown"
			? "plugs"
			: SETUP === "o1"
				? "gap"
				: "none";

const HOLE = 4; // as wide as the I
const ROOM = 3; // rows kept free above
/** A short board, so a piece is soon down. */
export const TEST_ROWS = 7;

/** Wide and high: each piece at the sides is a square of this many cells. */
const SIDE = 3;

/** A board wide enough for the hole and a square piece on each side. */
export const TEST_COLUMNS = HOLE + 2 * SIDE;

/** Squares stacked from `from` going `way`; a column left over is a long line. */
function stackedSquares(
	from: number,
	count: number,
	way: 1 | -1,
	rows: number,
): Cell[][] {
	const bodies: Cell[][] = [];
	const wide = Math.floor(count / SIDE);
	for (let one = 0; one < wide; one++) {
		const first = from + way * one * SIDE;
		const xs = Array.from({ length: SIDE }, (_, i) => first + way * i);
		for (let top = ROOM; top < rows; top += SIDE) {
			const height = Math.min(SIDE, rows - top);
			bodies.push(
				xs.flatMap((x) =>
					Array.from({ length: height }, (_, i) => ({ x, y: top + i })),
				),
			);
		}
	}
	for (let i = wide * SIDE; i < count; i++) {
		const x = from + way * i;
		bodies.push(
			Array.from({ length: rows - ROOM }, (_, j) => ({ x, y: ROOM + j })),
		);
	}
	return bodies;
}

export function withTestRows(game: Game): Game {
	const { columns, rows } = game.rules;
	const left = Math.floor((columns - HOLE) / 2);
	const right = columns - HOLE - left;
	const bodies = [
		...stackedSquares(0, left, 1, rows),
		...stackedSquares(columns - 1, right, -1, rows),
	];
	return { ...game, bodies };
}

/** Cells as [column from the side, rows up from the floor]. */
type Tile = readonly (readonly [number, number])[];

// Each side is 3 wide and 4 high, filled with no gaps, so the lines beside the
// first one can be filled too. The left one is two Ts and an L, the right one a
// flat Z (mirrored from an S), an L and a J.
const LEFT: readonly Tile[] = [
	[
		[0, 0],
		[0, 1],
		[0, 2],
		[1, 1],
	], // a T on its side
	[
		[1, 0],
		[2, 0],
		[2, 1],
		[2, 2],
	], // an L
	[
		[0, 3],
		[1, 3],
		[2, 3],
		[1, 2],
	], // a T upside down
];
const RIGHT: readonly Tile[] = [
	[
		[0, 1],
		[1, 1],
		[1, 2],
		[2, 2],
	], // a flat S, mirrored into a flat Z
	[
		[0, 0],
		[1, 0],
		[2, 0],
		[2, 1],
	], // an L
	[
		[0, 2],
		[0, 3],
		[1, 3],
		[2, 3],
	], // a J
];

/**
 * T, Z and other pieces at both sides (designer, 2026-12-21), for a board
 * `TETROMINO_COLUMNS` wide and at least four rows high.
 */
export function withTestTetrominoes(game: Game, extra: Floor = "none"): Game {
	const { columns, rows } = game.rules;
	const floor = rows - 1;
	const place = (tile: Tile, mirror: boolean): Cell[] =>
		tile.map(([column, up]) => ({
			x: mirror ? columns - 1 - column : column,
			y: floor - up,
		}));
	// For the one-line square: the left block has no cells above its floor cell in
	// its inner column, so no cell can fall into the gap and the
	// square clears the floor line only and its top half stays.
	const missing = (cell: Cell): boolean =>
		extra === "gap" && cell.x === 2 && cell.y < floor;
	const bodies = [
		...LEFT.map((tile) => place(tile, false).filter((c) => !missing(c))),
		...RIGHT.map((tile) => place(tile, true)),
		// For a Z: one cell on the floor beside the left block, so the Z's top-left
		// end hangs over it and its lower pair fills the two floor cells left.
		...(extra === "step" ? [[{ x: 3, y: floor }]] : []),
		// For the T turned backward: the floor is full but for one cell in the middle,
		// and the T's bar sits on the plugs as its stem goes into the hole.
		...(extra === "plugs" ? [[{ x: 3, y: floor }], [{ x: 5, y: floor }]] : []),
	];
	return { ...game, bodies };
}
