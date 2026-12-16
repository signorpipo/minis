import {
	type Cell,
	type PieceType,
	pieceCells,
	type Turn,
} from "../core/pieces";

// Standing shapes, only to judge the look (PLAN.md, feature 1).
// Delete this file when pieces really fall (feature 3).

interface Placed {
	readonly type: PieceType;
	readonly turn: Turn;
	/** Where the piece's box starts. */
	readonly x: number;
	readonly y: number;
}

/** All seven as they appear, apart from each other. */
// biome-ignore format: one piece per line.
export const SAMPLE_SHOWN: readonly Placed[] = [
	{ type: "I", turn: 0, x: 3, y: -1 }, // the I's top box row is empty
	{ type: "J", turn: 0, x: 0, y: 2 },
	{ type: "O", turn: 0, x: 4, y: 2 },
	{ type: "L", turn: 0, x: 7, y: 2 },
	{ type: "S", turn: 0, x: 0, y: 5 },
	{ type: "T", turn: 0, x: 3, y: 6 },
	{ type: "Z", turn: 0, x: 7, y: 5 },
];

/** All seven landed, turned different ways and touching, to judge the gaps. */
// biome-ignore format: one piece per line.
export const SAMPLE_PILE: readonly Placed[] = [
	{ type: "L", turn: 0, x: 5, y: 12 },
	{ type: "S", turn: 2, x: 3, y: 11 },
	{ type: "O", turn: 0, x: 1, y: 12 },
	{ type: "T", turn: 2, x: 2, y: 10 },
	{ type: "Z", turn: 1, x: 5, y: 10 },
	{ type: "I", turn: 3, x: 7, y: 10 },
	{ type: "J", turn: 2, x: 3, y: 9 },
];

export function sampleBodies(): Cell[][] {
	return [...SAMPLE_SHOWN, ...SAMPLE_PILE].map(({ type, turn, x, y }) =>
		pieceCells(type, turn).map((cell) => ({ x: x + cell.x, y: y + cell.y })),
	);
}
