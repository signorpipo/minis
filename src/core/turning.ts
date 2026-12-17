// Turning with no room (GAME_DESIGN.md): slide aside, then lift just enough.

import {
	type Cell,
	type PieceType,
	pieceCells,
	TURNS,
	type Turn,
} from "./pieces";

const LONG_REACH = 2; // the I's slide and lift, in cells
const REACH = 1; // the others'

export interface Turned {
	readonly turn: Turn;
	readonly x: number;
	readonly y: number;
	/** How far it was lifted. */
	readonly lift: number;
}

interface Board {
	readonly columns: number;
	/** Whether cells are on the board and clear of every body. */
	fits(cells: readonly Cell[]): boolean;
	/** Whether a body is in that cell. */
	taken(cell: Cell): boolean;
}

/**
 * Where the piece ends up turned, or null if it has no room even so. The
 * smaller slide wins, then the one toward the centre, at each height in turn.
 */
export function findTurn(
	piece: {
		readonly type: PieceType;
		readonly turn: Turn;
		readonly x: number;
		readonly y: number;
	},
	spin: -1 | 1,
	canLift: boolean,
	{ columns, fits, taken }: Board,
): Turned | null {
	const { type, turn, x, y } = piece;
	if (type === "O") return null;
	const to = TURNS[(turn + spin + TURNS.length) % TURNS.length] as Turn;
	const reach = type === "I" ? LONG_REACH : REACH;

	const before = pieceCells(type, turn).map((cell) => x + cell.x);
	const first = Math.min(...before);
	const last = Math.max(...before);
	// In the very middle it goes left, as a new piece does.
	const centre = first + last + 1 < columns ? 1 : -1;
	const at = (dx: number, lift: number): Cell[] =>
		pieceCells(type, to).map((cell) => ({
			x: x + dx + cell.x,
			y: y - lift + cell.y,
		}));

	for (let lift = 0; lift <= (canLift ? reach : 0); lift++) {
		for (let far = 0; far <= reach; far++) {
			for (const way of far === 0 ? [0] : [centre, -centre]) {
				const dx = far * way;
				if (!fits(at(dx, lift))) continue;
				// A longer slide can't jump over a block that is ahead of the piece.
				let jumps = false;
				for (let passed = 1; passed < far; passed++) {
					jumps ||= at(passed * way, lift).some(
						(cell) => (2 * cell.x - first - last) * way > 0 && taken(cell),
					);
				}
				if (!jumps) return { turn: to, x: x + dx, y: y - lift, lift };
			}
		}
	}
	return null;
}
