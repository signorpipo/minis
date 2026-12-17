// Pieces fall cell by cell, land and pile up (PLAN.md, features 3 and 4).

import {
	type Cell,
	PIECE_TYPES,
	type PieceType,
	pieceCells,
	type Turn,
} from "./pieces";

/** The values a game runs on, all whole numbers. */
export interface Rules {
	readonly columns: number;
	readonly rows: number;
	readonly ticksPerRow: number;
	/** Soft drop: how many normal ticks go by in one. At most ticksPerRow. */
	readonly softDrop: number;
}

/** The soft drop command, for one tick. */
export type Down = "pressed" | "held" | null;

/** Left, none or right, for one tick. */
export type Shift = -1 | 0 | 1;

export interface Piece {
	readonly type: PieceType;
	readonly turn: Turn;
	/** Where the piece's box starts. */
	readonly x: number;
	readonly y: number;
}

export interface Game {
	readonly rules: Rules;
	/** The shapes take turns, until the order is random (PLAN.md, feature 10). */
	readonly order: readonly PieceType[];
	/** What has landed, oldest first. */
	readonly bodies: readonly (readonly Cell[])[];
	/** The piece in play. None once the board is full: game over. */
	readonly piece: Piece | null;
	/** Ticks until the piece drops a cell, or locks if it can't. */
	readonly untilFall: number;
	/** The lowest row the piece has started its wait to lock in. */
	readonly restedAt: number;
}

/** The piece's four cells, on the board. */
export function pieceOnBoard({ type, turn, x, y }: Piece): Cell[] {
	return pieceCells(type, turn).map((cell) => ({
		x: x + cell.x,
		y: y + cell.y,
	}));
}

/** Flat, centred (rounded to the left), on the top visible row. */
function appear(type: PieceType, columns: number): Piece {
	const cells = pieceCells(type, 0);
	const xs = cells.map((cell) => cell.x);
	const left = Math.min(...xs);
	const width = Math.max(...xs) - left + 1;
	return {
		type,
		turn: 0,
		x: Math.floor((columns - width) / 2) - left,
		y: 0 - Math.min(...cells.map((cell) => cell.y)),
	};
}

/** Whether cells are all on the board and clear of every body. */
function fits(
	cells: readonly Cell[],
	bodies: Game["bodies"],
	{ columns, rows }: Rules,
): boolean {
	return cells.every(
		({ x, y }) =>
			x >= 0 &&
			x < columns &&
			y < rows &&
			!bodies.some((body) => body.some((cell) => cell.x === x && cell.y === y)),
	);
}

export function startGame(
	rules: Rules,
	order: readonly PieceType[] = PIECE_TYPES,
): Game {
	return nextPiece({
		rules,
		order,
		bodies: [],
		piece: null,
		untilFall: rules.ticksPerRow,
		restedAt: -1,
	});
}

/** Brings in the next piece, or none if it has no room to appear. */
function nextPiece(game: Game): Game {
	const { rules, order, bodies } = game;
	const type = order[bodies.length % order.length] as PieceType;
	const piece = appear(type, rules.columns);
	const room = fits(pieceOnBoard(piece), bodies, rules);
	return {
		...game,
		piece: room ? piece : null,
		restedAt: -1,
		untilFall: rules.ticksPerRow,
	};
}

/** Whether the piece has room to drop a cell. */
export function canFall({ piece, bodies, rules }: Game): boolean {
	if (!piece) return false;
	return fits(pieceOnBoard({ ...piece, y: piece.y + 1 }), bodies, rules);
}

/** Whether the piece has room to move a cell to that side. */
export function canShift(
	{ piece, bodies, rules }: Game,
	shift: Shift,
): boolean {
	if (!piece) return false;
	return fits(pieceOnBoard({ ...piece, x: piece.x + shift }), bodies, rules);
}

/** The piece a cell to the side, if nothing is in the way. */
function moved(game: Game, shift: Shift): Game {
	const { rules, piece, restedAt } = game;
	if (!piece) return game;
	const aside = { ...piece, x: piece.x + shift };
	if (!canShift(game, shift)) return game;
	const next = { ...game, piece: aside };
	// Onto ground: a whole step to lock, but once a row, so it can't stall.
	if (piece.y > restedAt && canFall(game) && !canFall(next))
		return { ...next, restedAt: piece.y, untilFall: rules.ticksPerRow };
	// Off it: the same row can't give that step again.
	if (!canFall(game) && canFall(next)) return { ...next, restedAt: piece.y };
	return next;
}

/** The game one tick later. The same game, once it is over. */
export function stepGame(
	before: Game,
	down: Down = null,
	shift: Shift = 0,
): Game {
	if (!before.piece) return before;
	// In a tick the move comes first, then the fall.
	const game = shift ? moved(before, shift) : before;
	const { rules, piece, bodies, untilFall } = game;
	if (!piece) return game;
	const falls = canFall(game);
	// On the ground down does nothing, so there's time to land.
	const speed = falls && down ? rules.softDrop : 1;
	// A press drops a cell at once.
	const left = falls && down === "pressed" ? 0 : untilFall - speed;
	if (left > 0) return { ...game, untilFall: left };
	if (!falls) {
		// It locks: a body now, and ground for the next one, in the same tick.
		return nextPiece({ ...game, bodies: [...bodies, pieceOnBoard(piece)] });
	}
	const dropped = { ...game, piece: { ...piece, y: piece.y + 1 } };
	if (!canFall(dropped)) {
		// It landed: what's left over doesn't carry into the lock.
		return {
			...dropped,
			restedAt: dropped.piece.y,
			untilFall: rules.ticksPerRow,
		};
	}
	return {
		...dropped,
		// What's left over carries, so every speed is exact.
		untilFall: rules.ticksPerRow + left,
	};
}
