import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import type { Point } from "../../minimal/grid";
import {
	insetLoop,
	isOuterCorner,
	seams,
	traceOutline,
} from "../../minimal/outline";

const PERCENT = 100;
const STEP = 0.1; // cells between the points of an edge, so it can bend
const CURVE = 8; // points of a rounded corner

/** A body with its part in a full line pulled out of shape, in cells. */
export interface Jelly {
	readonly loops: readonly {
		readonly points: Point[];
		readonly hole: boolean;
	}[];
	/** The faint lines between its cells. */
	readonly seams: readonly Point[][];
}

function between(a: Point, b: Point): Point[] {
	const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
	return Array.from({ length: count + 1 }, (_, i) => ({
		x: a.x + ((b.x - a.x) * i) / count,
		y: a.y + ((b.y - a.y) * i) / count,
	}));
}

/** A loop with its corners rounded, as many points. */
function rounded(loop: readonly Point[], radii: readonly number[]): Point[] {
	const n = loop.length;
	const at = (i: number): Point => loop[(i + n) % n] as Point;
	const corners = loop.map((c, i) => {
		// The way to the corner's neighbour, one cell long, and how round it is.
		const way = (p: Point): Point => {
			const length = Math.hypot(p.x - c.x, p.y - c.y);
			return { x: (p.x - c.x) / length, y: (p.y - c.y) / length };
		};
		const reach = (p: Point): number => Math.hypot(p.x - c.x, p.y - c.y) / 2;
		const r = Math.min(radii[i] ?? 0, reach(at(i - 1)), reach(at(i + 1)));
		const back = way(at(i - 1));
		const on = way(at(i + 1));
		// A quarter circle, as PixiJS rounds the resting shapes (`roundShape`).
		return Array.from({ length: CURVE + 1 }, (_, k) => {
			const turn = (Math.PI / 2) * (k / CURVE);
			const a = 1 - Math.sin(turn);
			const b = 1 - Math.cos(turn);
			return {
				x: c.x + (back.x * a + on.x * b) * r,
				y: c.y + (back.y * a + on.y * b) * r,
			};
		});
	});
	return corners.flatMap((curve, i) => {
		const to = curve.at(-1) as Point;
		const next = corners[(i + 1) % n]?.[0] as Point;
		return [...curve, ...between(to, next).slice(1, -1)];
	});
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const strongest = (a: number, b: number): number =>
	Math.abs(b) > Math.abs(a) ? b : a;

/** Where the push comes from in a row: from its left edge to its right one. */
export type Source = (row: number) => {
	readonly left: number;
	readonly right: number;
};

/** Which way a stretch of a line is pushed: -1, 1, or 0 for both its sides. */
export function pushed(
	left: number,
	right: number,
	from: { readonly left: number; readonly right: number },
): -1 | 0 | 1 {
	if (right <= from.left) return -1;
	return left >= from.right ? 1 : 0;
}

/**
 * Pulls the body's part in each full line out of shape, and flattens it a
 * little. The part the push comes from, or one with no source given, widens on
 * both sides; one beside it is shoved away, to that side only. The rest stays
 * where it is, and stretches to stay one piece.
 */
export function jelly(
	body: readonly Cell[],
	full: readonly number[],
	strength: number,
	{ look, motion }: Config,
	source?: Source,
	/** The whole body squashes, not only its part in the line. */
	whole = false,
	/** How much it widens, 0 to 1: at 0 it only flattens, as a landing does. */
	widen = 1,
): Jelly {
	const out = (motion.clearSquish.value / PERCENT) * strength * widen;
	const flat = (motion.clearFlat.value / PERCENT) * strength;
	const rows = body.map(({ y }) => y);
	const height = Math.max(...rows) - Math.min(...rows) + 1;
	const reach = whole ? height : motion.clearReach.value / PERCENT;
	const wide = body.map(({ x }) => x);
	// Each stretch of cells side by side in a full line.
	const runs = full.flatMap((row) => {
		// The whole body: its full width counts as the run, in each full row.
		if (whole) {
			return body.some(({ y }) => y === row)
				? [{ row, left: Math.min(...wide), right: Math.max(...wide) + 1 }]
				: [];
		}
		const xs = body
			.filter(({ y }) => y === row)
			.map(({ x }) => x)
			.sort((a, b) => a - b);
		const found: { row: number; left: number; right: number }[] = [];
		for (const x of xs) {
			const last = found.at(-1);
			if (last && last.right === x) last.right = x + 1;
			else found.push({ row, left: x, right: x + 1 });
		}
		return found;
	});
	const warp = ({ x, y }: Point): Point => {
		let dx = 0;
		let dy = 0;
		for (const { row, left, right } of runs) {
			if (x < left - 0.01 || x > right + 0.01) continue;
			// All of the line alike, fading out just above and below it.
			const away = Math.max(row - y, y - (row + 1), 0);
			if (away >= reach) continue;
			const weight = smooth(1 - away / reach);
			const half = (right - left) / 2;
			const way = source ? pushed(left, right, source(row)) : 0;
			const share = way || Math.max(-1, Math.min(1, (x - left - half) / half));
			// Where two full rows meet they push as one, not twice.
			dx = strongest(dx, share * out * weight);
			// Its bottom stays put.
			dy = strongest(dy, Math.max(0, Math.min(1, row + 1 - y)) * flat * weight);
		}
		return { x: x + dx, y: y + dy };
	};

	const inset = look.pieceGap.value / PERCENT / 2;
	const outer = look.pieceCorner.value / PERCENT;
	const inner = look.pieceInnerCorner.value / PERCENT;
	const loops = traceOutline(body).map((loop) => {
		let twice = 0;
		loop.forEach((a, i) => {
			const b = loop[(i + 1) % loop.length] as Point;
			twice += a.x * b.y - b.x * a.y;
		});
		const radii = loop.map((_, i) => (isOuterCorner(loop, i) ? outer : inner));
		return {
			hole: twice < 0,
			points: rounded(insetLoop(loop, inset), radii).map(warp),
		};
	});
	return {
		loops,
		seams: seams(body, look.seamInset.value / PERCENT).map(({ from, to }) =>
			between(from, to).map(warp),
		),
	};
}
