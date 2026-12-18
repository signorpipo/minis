import type { Cell } from "../../core/pieces";
import type { Point } from "./grid";

// A body is drawn as one fused shape, traced from its cells.

export interface Edge {
	readonly from: Point;
	readonly to: Point;
}

const key = ({ x, y }: Point): string => `${x},${y}`;

function cross(a: Edge, b: Edge): number {
	return (
		(a.to.x - a.from.x) * (b.to.y - b.from.y) -
		(a.to.y - a.from.y) * (b.to.x - b.from.x)
	);
}

/**
 * The loops around some cells, as their corners in cell units. Outer loops go
 * clockwise on screen and holes the other way.
 */
export function traceOutline(cells: readonly Cell[]): Point[][] {
	const filled = new Set(cells.map(key));
	const edges: Edge[] = [];
	for (const { x, y } of cells) {
		const empty = (dx: number, dy: number) =>
			!filled.has(key({ x: x + dx, y: y + dy }));
		const [right, bottom] = [x + 1, y + 1];
		if (empty(0, -1)) edges.push({ from: { x, y }, to: { x: right, y } });
		if (empty(1, 0))
			edges.push({ from: { x: right, y }, to: { x: right, y: bottom } });
		if (empty(0, 1))
			edges.push({ from: { x: right, y: bottom }, to: { x, y: bottom } });
		if (empty(-1, 0)) edges.push({ from: { x, y: bottom }, to: { x, y } });
	}

	const leaving = new Map<string, Edge[]>();
	for (const edge of edges) {
		const start = key(edge.from);
		leaving.set(start, [...(leaving.get(start) ?? []), edge]);
	}
	// Where two cells share only a corner, the tightest right turn keeps them apart.
	const following = (edge: Edge): Edge | undefined =>
		leaving
			.get(key(edge.to))
			?.reduce((best, next) =>
				cross(edge, next) > cross(edge, best) ? next : best,
			);

	const seen = new Set<Edge>();
	const loops: Point[][] = [];
	for (const start of edges) {
		const loop: Edge[] = [];
		let edge: Edge | undefined = start;
		while (edge && !seen.has(edge)) {
			seen.add(edge);
			loop.push(edge);
			edge = following(edge);
		}
		if (loop.length === 0) continue;
		// Keep only the corners, where the direction changes.
		loops.push(
			loop
				.filter((side, i) => cross(loop.at(i - 1) as Edge, side) !== 0)
				.map((side) => side.from),
		);
	}
	return loops;
}

/** Whether the corner at `index` points outward. The others are inner corners. */
export function isOuterCorner(loop: readonly Point[], index: number): boolean {
	const from = loop.at(index - 1) as Point;
	const corner = loop[index] as Point;
	const to = loop[(index + 1) % loop.length] as Point;
	return cross({ from, to: corner }, { from: corner, to }) > 0;
}

/** Pulls a loop into its body by `distance`, on every side. */
export function insetLoop(loop: readonly Point[], distance: number): Point[] {
	return loop.map((corner, i) => {
		const from = loop.at(i - 1) as Point;
		const to = loop[(i + 1) % loop.length] as Point;
		const inX = Math.sign(corner.x - from.x);
		const inY = Math.sign(corner.y - from.y);
		const outX = Math.sign(to.x - corner.x);
		const outY = Math.sign(to.y - corner.y);
		return {
			x: corner.x - distance * (inY + outY),
			y: corner.y + distance * (inX + outX),
		};
	});
}

/** Short lines between a body's own cells, so they can be counted. */
export function seams(cells: readonly Cell[], shorten: number): Edge[] {
	const filled = new Set(cells.map(key));
	return cells.flatMap(({ x, y }) => {
		const lines: Edge[] = [];
		if (filled.has(key({ x: x + 1, y }))) {
			lines.push({
				from: { x: x + 1, y: y + shorten },
				to: { x: x + 1, y: y + 1 - shorten },
			});
		}
		if (filled.has(key({ x, y: y + 1 }))) {
			lines.push({
				from: { x: x + shorten, y: y + 1 },
				to: { x: x + 1 - shorten, y: y + 1 },
			});
		}
		return lines;
	});
}
