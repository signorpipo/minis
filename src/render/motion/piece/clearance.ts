import type { Cell } from "../../../core/pieces";

const PERCENT = 100;
const TOUCHING = 1e-4; // cells: meeting exactly isn't covering

/** Where and how big a piece is drawn, against its real cells. */
export interface Placed {
	/** In cells, to the right. */
	readonly aside: number;
	/** In cells, up. */
	readonly lift: number;
	readonly width: number;
	readonly height: number;
	/** Radians, clockwise about `about`, before the squash. */
	readonly angle?: number;
	readonly about?: Point;
}

export interface Point {
	readonly x: number;
	readonly y: number;
}

/** The board's walls and floor. */
export interface Edges {
	readonly columns: number;
	readonly rows: number;
}

export interface Box {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

/** A body's drawn shape as boxes: cells inset all round, joined to their own. */
function boxes(body: readonly Cell[], half: number): Box[] {
	const has = (x: number, y: number): boolean =>
		body.some((cell) => cell.x === x && cell.y === y);
	return body.flatMap(({ x, y }) => {
		const left = x + half;
		const top = y + half;
		const right = x + 1 - half;
		const bottom = y + 1 - half;
		const found: Box[] = [{ left, top, right, bottom }];
		const across = has(x + 1, y);
		const down = has(x, y + 1);
		if (across) found.push({ left, top, right: right + 1, bottom });
		if (down) found.push({ left, top, right, bottom: bottom + 1 });
		if (across && down && has(x + 1, y + 1))
			found.push({ left, top, right: right + 1, bottom: bottom + 1 });
		return found;
	});
}

/** A landed body never changes, so neither does its shape. */
const landed = new WeakMap<
	readonly Cell[],
	{ half: number; parts: Box[]; all: Box }
>();

function landedShape(body: readonly Cell[], half: number) {
	const known = landed.get(body);
	if (known?.half === half) return known;
	const parts = boxes(body, half);
	const found = { half, parts, all: around(parts) };
	landed.set(body, found);
	return found;
}

/** The box round several boxes. */
function around(parts: readonly Box[]): Box {
	let left = Number.POSITIVE_INFINITY;
	let top = Number.POSITIVE_INFINITY;
	let right = Number.NEGATIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;
	for (const part of parts) {
		left = Math.min(left, part.left);
		top = Math.min(top, part.top);
		right = Math.max(right, part.right);
		bottom = Math.max(bottom, part.bottom);
	}
	return { left, top, right, bottom };
}

function meet(a: Box, b: Box): boolean {
	return (
		Math.min(a.right, b.right) - Math.max(a.left, b.left) > TOUCHING &&
		Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > TOUCHING
	);
}

/** Turned shapes whose boxes meet may still be apart, along one of their sides. */
function apart(shape: readonly Point[], it: Box): boolean {
	const corners = [
		{ x: it.left, y: it.top },
		{ x: it.right, y: it.top },
		{ x: it.left, y: it.bottom },
		{ x: it.right, y: it.bottom },
	];
	for (let i = 0; i < 2; i++) {
		const a = shape[i] as Point;
		const b = shape[i + 1] as Point;
		const long = Math.hypot(b.x - a.x, b.y - a.y);
		const along = ({ x, y }: Point): number =>
			(x * (a.y - b.y) + y * (b.x - a.x)) / long;
		const ours = shape.map(along);
		const theirs = corners.map(along);
		const shared =
			Math.min(Math.max(...ours), Math.max(...theirs)) -
			Math.max(Math.min(...ours), Math.min(...theirs));
		if (shared <= TOUCHING) return true;
	}
	return false;
}

/** The piece's parts as drawn: their corners, and the box round each. */
function drawnShapes(
	piece: readonly Cell[],
	{ aside, lift, width, height, angle = 0, about }: Placed,
	half: number,
): { corners: Point[]; round: Box }[] {
	const xs = piece.map(({ x }) => x);
	const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
	const base = Math.max(...piece.map(({ y }) => y + 1)) - half;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const pivot = about ?? { x: middle, y: base };
	const drawn = (x: number, y: number): Point => {
		const turnedX = pivot.x + (x - pivot.x) * cos - (y - pivot.y) * sin;
		const turnedY = pivot.y + (x - pivot.x) * sin + (y - pivot.y) * cos;
		return {
			x: middle + (turnedX - middle) * width + aside,
			y: base + (turnedY - base) * height - lift,
		};
	};
	return boxes(piece, half).map((box) => {
		const a = drawn(box.left, box.top);
		const b = drawn(box.right, box.top);
		const c = drawn(box.right, box.bottom);
		const d = drawn(box.left, box.bottom);
		const round = {
			left: Math.min(a.x, b.x, c.x, d.x),
			top: Math.min(a.y, b.y, c.y, d.y),
			right: Math.max(a.x, b.x, c.x, d.x),
			bottom: Math.max(a.y, b.y, c.y, d.y),
		};
		return { corners: [a, b, c, d], round };
	});
}

/** The box round the piece as drawn. */
export function drawnBox(
	piece: readonly Cell[],
	placed: Placed,
	gapPercent: number,
): Box {
	const shapes = drawnShapes(piece, placed, gapPercent / PERCENT / 2);
	return around(shapes.map(({ round }) => round));
}

/**
 * Whether the piece, drawn like this, stays off every body, and inside the
 * walls and floor if `edges` are given.
 */
export function isClear(
	piece: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	placed: Placed,
	gapPercent: number,
	edges?: Edges,
): boolean {
	const { angle = 0 } = placed;
	const half = gapPercent / PERCENT / 2;
	const shapes = drawnShapes(piece, placed, half);
	const all = around(shapes.map(({ round }) => round));
	if (edges) {
		// A squash may use its half of the gap at an edge, and no more.
		const spare = half + TOUCHING;
		if (all.left < -spare || all.right > edges.columns + spare) return false;
		if (all.bottom > edges.rows + spare) return false;
	}
	for (const body of bodies) {
		const still = landedShape(body, half);
		if (!meet(all, still.all)) continue;
		for (const { corners, round } of shapes) {
			for (const part of still.parts) {
				if (!meet(round, part)) continue;
				if (angle === 0 || !apart(corners, part)) return false;
			}
		}
	}
	return true;
}
