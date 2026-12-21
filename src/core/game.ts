// Pieces fall cell by cell, land and pile up (PLAN.md, features 3 and 4).

import { type Cleared, clearLines } from "./clear";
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
	/** The shorter wait to lock of a piece that completes a line. */
	readonly lineWait?: number;
	/**
	 * Extra ticks before a piece that comes after a line clear first falls, so
	 * it is all in before it moves: the picture's entry takes that long.
	 */
	readonly afterClear?: number;
	/**
	 * A new piece starts above the board with only its bottom row inside, and
	 * comes in as it falls, as in modern falling-block games (designer, 2026-12-21).
	 * Needs enough hidden rows for the piece's height.
	 */
	readonly spawnAbove?: boolean;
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
	/** How many pieces have locked. */
	readonly locks: number;
	/** How many lines have cleared. */
	readonly lines: number;
	/** What the newest lock cleared, in this tick only. */
	readonly clears:
		| (Cleared & { readonly locked: readonly (readonly Cell[])[] })
		| null;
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
	/** The rows the newest body was hard dropped, in this tick only. */
	readonly slam: number | null;
}

/** The piece's four cells, on the board. */
export function pieceOnBoard({ type, turn, x, y }: Piece): Cell[] {
	return pieceCells(type, turn).map((cell) => ({
		x: x + cell.x,
		y: y + cell.y,
	}));
}

/**
 * Flat, centred (rounded to the left), on the top visible row: its top row there
 * or, `above`, its bottom row, so the rest of it is over the board.
 */
function appear(type: PieceType, columns: number, above = false): Piece {
	const cells = pieceCells(type, 0);
	const xs = cells.map((cell) => cell.x);
	const left = Math.min(...xs);
	const width = Math.max(...xs) - left + 1;
	return {
		type,
		turn: 0,
		x: Math.floor((columns - width) / 2) - left,
		y: 0 - (above ? Math.max : Math.min)(...cells.map((cell) => cell.y)),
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
		locks: 0,
		lines: 0,
		clears: null,
		bodies: [],
		piece: null,
		untilFall: rules.ticksPerRow,
		restedAt: NEVER_RESTED,
		lifts: 0,
		slam: null,
	});
}

/** The shape that comes `count` pieces into the game. */
function typeInTurn(order: readonly PieceType[], count: number): PieceType {
	return order[count % order.length] as PieceType;
}

/** The shape that comes after the piece in play. None once it's game over. */
export function nextType({ piece, order, locks }: Game): PieceType | null {
	return piece ? typeInTurn(order, locks + 1) : null;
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
	return spawn(type, rules, afterLock(bodies, body, rules).bodies);
}

/** The board once a piece has locked there, with what that clears. */
export function afterLock(
	bodies: Game["bodies"],
	body: readonly Cell[],
	{ columns, rows }: Rules,
): Cleared {
	return clearLines([...bodies, body], columns, rows);
}

/**
 * Where a new piece appears. With no room it starts higher, as if there were
 * another line above the board, as long as some of it is still inside. None if
 * not even that: game over.
 */
function spawn(
	type: PieceType,
	rules: Rules,
	bodies: Game["bodies"],
): Piece | null {
	let piece = appear(type, rules.columns, rules.spawnAbove);
	while (!fits(pieceOnBoard(piece), bodies, rules)) {
		piece = { ...piece, y: piece.y - 1 };
		if (!pieceOnBoard(piece).some(({ y }) => y >= 0)) return null;
	}
	return piece;
}

/** Brings in the next piece, or none if it has no room to appear. */
function nextPiece(game: Game, extraTicks = 0): Game {
	const { rules, order, bodies, locks } = game;
	const type = typeInTurn(order, locks);
	return {
		...game,
		piece: spawn(type, rules, bodies),
		restedAt: NEVER_RESTED,
		lifts: 0,
		untilFall: rules.ticksPerRow + extraTicks,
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

/** Whether the piece, locked where it is, would clear something. */
export function completesLine({ piece, bodies, rules }: Game): boolean {
	if (!piece) return false;
	return afterLock(bodies, pieceOnBoard(piece), rules).steps.length > 0;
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

/** The piece is a body now, and ground for the next one, in the same tick. */
function locked(game: Game, piece: Piece): Game {
	const body = pieceOnBoard(piece);
	const locks = game.locks + 1;
	// Wholly inside the hidden rows: game over.
	if (body.every(({ y }) => y < 0))
		return { ...game, locks, bodies: [...game.bodies, body], piece: null };
	const { bodies, steps } = afterLock(game.bodies, body, game.rules);
	const cleared = steps.reduce((sum, { rows }) => sum + rows.length, 0);
	return nextPiece(
		{
			...game,
			locks,
			bodies,
			lines: game.lines + cleared,
			clears:
				cleared > 0 ? { bodies, steps, locked: [...game.bodies, body] } : null,
		},
		cleared > 0 ? (game.rules.afterClear ?? 0) : 0,
	);
}

/** A hard drop: as far down as it goes, and locked there. */
function slammed(game: Game): Game {
	let next = game;
	let rows = 0;
	while (next.piece && canFall(next)) {
		next = { ...next, piece: { ...next.piece, y: next.piece.y + 1 } };
		rows++;
	}
	return next.piece ? { ...locked(next, next.piece), slam: rows } : next;
}

/** The game one tick later. The same game, once it is over. */
export function stepGame(
	before: Game,
	down: Down = null,
	shift: Shift = 0,
	spin: Spin = 0,
	slam = false,
): Game {
	if (!before.piece) return before;
	// In a tick the move comes first, then the turn, then the drop or the fall.
	const fresh =
		before.slam === null && before.clears === null
			? before
			: { ...before, slam: null, clears: null };
	const aside = shift ? moved(fresh, shift) : fresh;
	const game = spin ? turned(aside, spin) : aside;
	const { rules, piece, untilFall } = game;
	if (!piece) return game;
	if (slam) return slammed(game);
	const falls = canFall(game);
	// On the ground down does nothing, so there's time to land.
	const speed = falls && down ? rules.softDrop : 1;
	// A press drops a cell at once.
	const left = falls && down === "pressed" ? 0 : untilFall - speed;
	// A full line doesn't wait as long. Slid off it, the piece has its time again.
	const sooner =
		!falls &&
		left <= rules.ticksPerRow - (rules.lineWait ?? rules.ticksPerRow) &&
		completesLine(game);
	if (left > 0 && !sooner) return { ...game, untilFall: left };
	if (!falls) return locked(game, piece);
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
