// One piece falling, cell by cell, to the floor (PLAN.md, feature 3).

import { type Cell, type PieceType, pieceCells, type Turn } from "./pieces";

/** The values a game runs on, all whole numbers. */
export interface Rules {
	readonly columns: number;
	readonly rows: number;
	readonly ticksPerRow: number;
}

export interface Piece {
	readonly type: PieceType;
	readonly turn: Turn;
	/** Where the piece's box starts. */
	readonly x: number;
	readonly y: number;
}

export interface Game {
	readonly rules: Rules;
	readonly piece: Piece;
	/** Ticks until the piece drops a cell. */
	readonly untilFall: number;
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

export function startGame(rules: Rules, type: PieceType): Game {
	return {
		rules,
		piece: appear(type, rules.columns),
		untilFall: rules.ticksPerRow,
	};
}

/** Whether the piece has room to drop a cell. */
export function canFall({ piece, rules }: Game): boolean {
	return pieceOnBoard(piece).every(({ y }) => y + 1 < rules.rows);
}

/** The game one tick later. The same game, if nothing can change any more. */
export function stepGame(game: Game): Game {
	const { rules, piece, untilFall } = game;
	if (!canFall(game)) return game;
	if (untilFall > 1) return { ...game, untilFall: untilFall - 1 };
	return {
		rules,
		piece: { ...piece, y: piece.y + 1 },
		untilFall: rules.ticksPerRow,
	};
}
