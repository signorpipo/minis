// Pieces fall cell by cell, land and pile up (PLAN.md, features 3 and 4).

import {
	type Cell,
	PIECE_TYPES,
	type PieceType,
	pieceCells,
	type Turn,
} from "./pieces";
import { findTurn } from "./turning";

const NEVER_RESTED = Number.MIN_SAFE_INTEGER; // above every row

/** The values a game runs on, all whole numbers. */
export interface Rules {
	readonly columns: number;
	readonly rows: number;
	readonly ticksPerRow: number;
	/** Soft drop: how many normal ticks go by in one. At most ticksPerRow. */
	readonly softDrop: number;
	/** Rows above the board, where a piece may turn. */
	readonly hiddenRows: number;
	/** How many times turning may lift one piece, so it can't climb for ever. */
	readonly maxLifts: number;
}

/** The soft drop command, for one tick. */
export type Down = "pressed" | "held" | null;

/** Left, none or right, for one tick. */
export type Shift = -1 | 0 | 1;

/** A turn left, none or right, for one tick. */
export type Spin = -1 | 0 | 1;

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
	/** How many times turning has lifted the piece. */
	readonly lifts: number;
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
	{ columns, rows, hiddenRows }: Rules,
): boolean {
	return cells.every(
		({ x, y }) =>
			x >= 0 &&
			x < columns &&
			y < rows &&
			y >= -hiddenRows &&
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
		restedAt: NEVER_RESTED,
		lifts: 0,
	});
}

/** The shape that comes `count` pieces into the game. */
function typeInTurn(order: readonly PieceType[], count: number): PieceType {
	return order[count % order.length] as PieceType;
}

/** The shape that comes after the piece in play. None once it's game over. */
export function nextType({ piece, order, bodies }: Game): PieceType | null {
	return piece ? typeInTurn(order, bodies.length + 1) : null;
}

/**
 * The piece that will appear if the one in play locks where it is. None if it
 * would be game over.
 */
export function nextAppears(game: Game): Piece | null {
	const { piece, bodies, rules } = game;
	const type = nextType(game);
	if (!piece || !type) return null;
	const body = pieceOnBoard(piece);
	if (body.every(({ y }) => y < 0)) return null;
	const coming = appear(type, rules.columns);
	return fits(pieceOnBoard(coming), [...bodies, body], rules) ? coming : null;
}

/**
 * Once it's game over: the piece that had no room, so it can be shown coming in.
 * It's moved up out of the way, but never so far that nothing of it is inside
 * the board: its lowest row stays in the top row, behind what's there. None
 * while playing.
 */
export function lastPiece({ piece, order, bodies, rules }: Game): Piece | null {
	if (piece) return null;
	const covers = (it: Piece): boolean =>
		pieceOnBoard(it).some(({ x, y }) =>
			bodies.some((body) => body.some((c) => c.x === x && c.y === y)),
		);
	let last = appear(typeInTurn(order, bodies.length), rules.columns);
	const inside = (it: Piece): boolean =>
		pieceOnBoard(it).some(({ y }) => y > 0);
	while (covers(last) && inside(last)) last = { ...last, y: last.y - 1 };
	return last;
}

/** Brings in the next piece, or none if it has no room to appear. */
function nextPiece(game: Game): Game {
	const { rules, order, bodies } = game;
	const type = typeInTurn(order, bodies.length);
	const piece = appear(type, rules.columns);
	const room = fits(pieceOnBoard(piece), bodies, rules);
	return {
		...game,
		piece: room ? piece : null,
		restedAt: NEVER_RESTED,
		lifts: 0,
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

/** The piece turned, if there's room once it slides or lifts. */
function turned(game: Game, spin: -1 | 1): Game {
	const { rules, piece, bodies, restedAt, lifts } = game;
	if (!piece) return game;
	const found = findTurn(piece, spin, lifts < rules.maxLifts, {
		columns: rules.columns,
		fits: (cells) => fits(cells, bodies, rules),
		taken: ({ x, y }) =>
			bodies.some((body) => body.some((cell) => cell.x === x && cell.y === y)),
	});
	if (!found) return game;
	const { turn, x, y, lift } = found;
	const next = { ...game, piece: { ...piece, turn, x, y } };
	// Lifted: a whole step before it falls or locks. Lifts are limited, so it can't stall.
	if (lift > 0)
		return { ...next, lifts: lifts + 1, untilFall: rules.ticksPerRow };
	// The same as for a move.
	if (y > restedAt && canFall(game) && !canFall(next))
		return { ...next, restedAt: y, untilFall: rules.ticksPerRow };
	if (!canFall(game) && canFall(next)) return { ...next, restedAt: y };
	return next;
}

/** The game one tick later. The same game, once it is over. */
export function stepGame(
	before: Game,
	down: Down = null,
	shift: Shift = 0,
	spin: Spin = 0,
): Game {
	if (!before.piece) return before;
	// In a tick the move comes first, then the turn, then the fall.
	const aside = shift ? moved(before, shift) : before;
	const game = spin ? turned(aside, spin) : aside;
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
		const body = pieceOnBoard(piece);
		const landed = { ...game, bodies: [...bodies, body] };
		// Wholly inside the hidden rows: game over.
		if (body.every(({ y }) => y < 0)) return { ...landed, piece: null };
		return nextPiece(landed);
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
