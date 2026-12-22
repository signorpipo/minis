import type { Game } from "../core/game";
import type { Cell, PieceType } from "../core/pieces";

// Test boards for the line-clear animation (designer, 2026-12-18 to 2026-12-21):
// open the dev server with `?test` in the address. R swaps to the next setup,
// T starts the one you are on again. Each setup is a board, and what falls on it.
// Delete this file, and its use in main.ts, when the designer is done with it.

/**
 * The T, Z and L board comes in three sizes, for what falls on it: a long bar in
 * a 4-wide floor hole, a Z in a 2-wide one (with a step), a T in a 3-wide one.
 */
export const BAR_COLUMNS = 10;
export const Z_COLUMNS = 9; // 3 + 1 step + 2 hole + 3
export const T_COLUMNS = 9; // 3 + 3 hole + 3
export const O_COLUMNS = 8; // 3 + 2 hole + 3

export const WALL_COLUMNS = 6; // a 3-wide hole at the wall + 3
export const BAR_UP_COLUMNS = 7; // 3 + 1 hole + 3, for a bar standing up

export type Floor =
	| "none"
	| "step"
	| "plugs"
	| "gap"
	| "hole"
	| "split"
	| "stub"
	| "shelf"
	| "wall"
	| "base"
	| "topgap"
	| "topgapT";

/** One thing to try: a board, what falls on it, and what else is on its floor. */
export interface TestSetup {
	readonly name: string;
	readonly columns: number;
	readonly falling: readonly PieceType[];
	readonly floor: Floor;
}

/**
 * The setups, one after the other: R on the dev server swaps to the next
 * (designer, 2026-12-21).
 */
export const SETUPS: readonly TestSetup[] = [
	// The floor and the third line go, the second stays between them.
	{
		name: "two lines apart",
		columns: BAR_UP_COLUMNS,
		falling: ["Ivert"],
		floor: "split",
	},
	// The same with a T standing on its bar, its stem into the notch.
	{
		name: "last cells at the top, T",
		columns: T_COLUMNS,
		falling: ["Tdown"],
		floor: "topgapT",
	},
	// Full to the top and in the middle but for three cells in the top row: a bar
	// of three completes it, another waits next (designer, 2026-12-21).
	{
		name: "last cells at the top",
		columns: T_COLUMNS,
		falling: ["I3"],
		floor: "topgap",
	},
	// A full board but for three cells in the middle of the floor line: a bar of
	// three fills it, and another bar of three waits next (designer, 2026-12-21).
	{ name: "bar of three", columns: Z_COLUMNS, falling: ["I3"], floor: "none" },
	// A bar stands in a one-cell hole of a low floor: one cell in the line, the
	// other three stick out above, with nothing beside them.
	{
		name: "tall stub",
		columns: BAR_UP_COLUMNS,
		falling: ["Ivert"],
		floor: "stub",
	},
	// The long bar lies on a short base in the middle and fills the second line:
	// the floor line has a hole under its end, so only one line goes.
	{
		name: "long bar on a base",
		columns: BAR_COLUMNS,
		falling: ["I"],
		floor: "base",
	},
	// The piece completes the top row of a shaft over a hanging shelf: the shelf
	// then falls two rows, and lands as a full floor line (a chain with a long fall).
	{ name: "bridge", columns: T_COLUMNS, falling: ["I3"], floor: "shelf" },
	// A T at the left wall (press Left once): the pop runs out from the edge.
	{ name: "at the wall", columns: WALL_COLUMNS, falling: ["T"], floor: "wall" },
	// One clear drops a cell into a gap and completes a second line.
	{ name: "chain", columns: O_COLUMNS, falling: ["O"], floor: "hole" },
	// A bar standing up clears four lines at once.
	{
		name: "four lines",
		columns: BAR_UP_COLUMNS,
		falling: ["Ivert"],
		floor: "none",
	},
	// A T turned backward: clears the second line, not the floor.
	{
		name: "T clears line 2",
		columns: Z_COLUMNS,
		falling: ["Tdown"],
		floor: "none",
	},
	// A square clears only the floor line, its top half stays.
	{
		name: "square, one line",
		columns: O_COLUMNS,
		falling: ["O"],
		floor: "gap",
	},
	{
		name: "square, two lines",
		columns: O_COLUMNS,
		falling: ["O"],
		floor: "none",
	},
	// A T turned backward into the one hole of a full floor.
	{
		name: "T into one hole",
		columns: Z_COLUMNS,
		falling: ["Tdown"],
		floor: "plugs",
	},
	{ name: "T", columns: T_COLUMNS, falling: ["T"], floor: "none" },
	{ name: "Z", columns: Z_COLUMNS, falling: ["Z"], floor: "step" },
	{ name: "long bar", columns: BAR_COLUMNS, falling: ["I"], floor: "none" },
];

/** A setup's name as it goes in an address: `?test=bridge`, `?test=two-lines-apart`. */
export function setupSlug(setup: TestSetup): string {
	return setup.name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Which setup an address asks for (`?test=bridge`); the first when it names none. */
export function setupIndex(slug: string | null): number {
	const at = SETUPS.findIndex((setup) => setupSlug(setup) === slug);
	return Math.max(0, at);
}

/** A short board, so a piece is soon down. */
export const TEST_ROWS = 7;
/** Rows over it, for a piece that starts above the board: a bar standing up is four tall. */
export const TEST_HIDDEN_ROWS = 4;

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

/** Cells split into pieces whose cells touch by a side. */
function apart(cells: readonly Cell[]): Cell[][] {
	const pieces: Cell[][] = [];
	const left = [...cells];
	while (left.length > 0) {
		const piece = [left.pop() as Cell];
		for (let i = 0; i < piece.length; i++) {
			const at = piece[i] as Cell;
			for (let j = left.length - 1; j >= 0; j--) {
				const next = left[j] as Cell;
				if (Math.abs(next.x - at.x) + Math.abs(next.y - at.y) === 1) {
					piece.push(next);
					left.splice(j, 1);
				}
			}
		}
		pieces.push(piece);
	}
	return pieces;
}

/**
 * T, Z and other pieces at both sides (designer, 2026-12-21), for a board
 * the setup's columns wide and at least four rows high.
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
		(extra === "gap" && cell.x === 2 && cell.y < floor) ||
		(extra === "hole" && cell.x === 2 && cell.y === floor - 1) ||
		(extra === "split" &&
			cell.x === 2 &&
			(cell.y === floor - 1 || cell.y === floor - 3));
	if (extra === "stub") {
		// Two bars of three along the floor, a one-cell hole between them.
		const bar = (from: number): Cell[] =>
			[0, 1, 2].map((i) => ({ x: from + i, y: floor }));
		return { ...game, bodies: [bar(0), bar(columns - 3)] };
	}
	if (extra === "topgap" || extra === "topgapT") {
		// Full to the top and in the middle but for three cells in the top row.
		const blocks: Cell[][] = [];
		const row = (y: number, xs: number[]): Cell[] => xs.map((x) => ({ x, y }));
		for (const from of [0, 6]) blocks.push(row(0, [from, from + 1, from + 2]));
		for (let top = 1; top < rows; top += 2) {
			const high = Math.min(2, rows - top);
			for (const from of [0, 3, 6]) {
				blocks.push(
					Array.from({ length: high }, (_, i) =>
						row(top + i, [from, from + 1, from + 2]),
					).flat(),
				);
			}
		}
		// For a T with its stem down: one more cell is missing under its middle.
		const stem = (c: Cell): boolean =>
			extra === "topgapT" && c.x === 4 && c.y === 1;
		const bodies = blocks
			.map((block) => block.filter((c) => !stem(c)))
			.filter((block) => block.length > 0);
		return { ...game, bodies };
	}
	const bodies = [
		...(extra === "wall"
			? []
			: LEFT.flatMap((tile) => {
					const kept = place(tile, false).filter((c) => !missing(c));
					// In the chain and two-lines-apart boards the cut L leaves a pair on the floor and one
					// cell high above: two pieces, not one that is not connected.
					return extra === "hole" || extra === "split" ? apart(kept) : [kept];
				})),
		...RIGHT.map((tile) => place(tile, true)),
		// For a Z: one cell on the floor beside the left block, so the Z's top-left
		// end hangs over it and its lower pair fills the two floor cells left.
		...(extra === "step" ? [[{ x: 3, y: floor }]] : []),
		// For the T turned backward: the floor is full but for one cell in the middle,
		// and the T's bar sits on the plugs as its stem goes into the hole.
		// For the bridge: a shelf of three hangs two rows over the floor, between the
		// blocks, so a piece on it fills the top row of the shaft.
		...(extra === "shelf" ? [[3, 4, 5].map((x) => ({ x, y: floor - 2 }))] : []),
		// For the long bar on a base: three cells on the floor in the hole's middle.
		...(extra === "base" ? [[3, 4, 5].map((x) => ({ x, y: floor }))] : []),
		...(extra === "plugs" ? [[{ x: 3, y: floor }], [{ x: 5, y: floor }]] : []),
	];
	return { ...game, bodies };
}
