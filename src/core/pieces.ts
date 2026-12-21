// The seven tetrominoes and their four rotations.

/** A cell on the board or in a piece's box. x grows to the right, y downward. */
export interface Cell {
	readonly x: number;
	readonly y: number;
}

export const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"] as const;
/** Pieces that are not in the game: only for dev test boards (a bar of three, a T turned backward). */
export const TEST_TYPES = ["I3", "Tdown", "Ivert"] as const;
export type PieceType =
	(typeof PIECE_TYPES)[number] | (typeof TEST_TYPES)[number];

/** How many times a piece was turned right since it appeared. */
export const TURNS = [0, 1, 2, 3] as const;
export type Turn = (typeof TURNS)[number];

// Each piece as it appears (T, J and L flat side down), in the square box it turns in.
// biome-ignore format: one shape per line, so it reads as pictures.
const APPEARS: Record<PieceType, readonly string[]> = {
	I: ["....", "XXXX", "....", "...."],
	O: ["XX", "XX"],
	T: [".X.", "XXX", "..."],
	S: [".XX", "XX.", "..."],
	Z: ["XX.", ".XX", "..."],
	J: ["X..", "XXX", "..."],
	L: ["..X", "XXX", "..."],
	I3: ["...", "XXX", "..."],
	// A T turned backward: its stem points down.
	Tdown: ["...", "XXX", ".X."],
	// A bar that starts standing up.
	Ivert: ["..X.", "..X.", "..X.", "..X."],
};

/** The middle of the square box a piece turns in, from the box's corner. */
export function turnMiddle(type: PieceType): number {
	return APPEARS[type].length / 2;
}

function rotations(box: readonly string[]): readonly (readonly Cell[])[] {
	let cells: readonly Cell[] = box.flatMap((row, y) =>
		[...row].flatMap((mark, x) => (mark === "X" ? [{ x, y }] : [])),
	);
	return TURNS.map(() => {
		const current = cells;
		cells = cells.map(({ x, y }) => ({ x: box.length - 1 - y, y: x }));
		return current;
	});
}

const ROTATIONS = Object.fromEntries(
	[...PIECE_TYPES, ...TEST_TYPES].map((type) => [
		type,
		rotations(APPEARS[type]),
	]),
) as Record<PieceType, readonly (readonly Cell[])[]>;

/** The piece's four cells, inside its box, after turning right `turn` times. */
export function pieceCells(type: PieceType, turn: Turn): readonly Cell[] {
	return ROTATIONS[type][turn] as readonly Cell[];
}
