import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import { cosineBack } from "../curves/ease";
import {
	drawnBox,
	type Edges,
	isClear,
	type Placed,
	type Point,
} from "./clearance";

const PERCENT = 100;
const QUARTER = Math.PI / 2;
const SAMPLES = 10; // along a way round, to see that all of it has room
const SEARCH = 8; // halvings, to under 1% of the way

/**
 * A turn on screen. It starts as the old shape, where and as squashed as that
 * was drawn, and `left` of it remains as it goes.
 */
export interface Swing {
	/** Radians, clockwise, against the new shape. None for a morph. */
	readonly angle: number;
	/** In cells, against the new place. */
	readonly aside: number;
	readonly lift: number;
	readonly width: number;
	readonly height: number;
	/** How much it squeezes halfway, to get through. */
	readonly squeeze: number;
	/** Above 1 it gets to its new place early, and finishes turning there. */
	readonly early: number;
	/** What it's pushed off: walls, floor and the pieces that stand like them. */
	readonly room: Room;
}

/** The lines a turn is pushed off. */
export interface Room {
	readonly left: number;
	readonly right: number;
	readonly floor: number;
}

/** The pieces beside and below a turn push it like walls and a floor. */
function roomRound(
	old: readonly Cell[],
	cells: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	edges: Edges,
): Room {
	const both = [...old, ...cells];
	const xs = both.map(({ x }) => x);
	const ys = both.map(({ y }) => y);
	const [first, last] = [Math.min(...xs), Math.max(...xs)];
	const [top, low] = [Math.min(...ys), Math.max(...ys)];
	let left = 0;
	let right = edges.columns;
	let floor = edges.rows;
	for (const { x, y } of bodies.flat()) {
		if (y >= top && y <= low) {
			if (x < first) left = Math.max(left, x + 1);
			if (x > last) right = Math.min(right, x);
		}
		if (y > low && x >= first && x <= last) floor = Math.min(floor, y);
	}
	return { left, right, floor };
}

/** How much of the swing is left, `ms` in: gentle at both ends, so it's round. */
export function swingLeft(ms: number, { turnTime }: Config["motion"]): number {
	const length = turnTime.value;
	if (ms >= length) return 0;
	return cosineBack(Math.max(0, ms) / length);
}

/** The swing with `left` of it to go. */
export function swingAt(
	swing: Swing,
	left: number,
): Placed & { angle: number } {
	const place = left ** swing.early;
	const narrow = 1 - swing.squeeze * 4 * left * (1 - left);
	return {
		angle: left > 0 ? swing.angle * left : 0,
		aside: swing.aside * place,
		lift: swing.lift * place,
		width: (1 + (swing.width - 1) * left) * narrow,
		height: (1 + (swing.height - 1) * left) * narrow,
	};
}

/**
 * Pushed in off the walls and the floor, squashed against them by how hard
 * it's pushed. Both follow smoothly from how far over it would be.
 */
export function offEdges(
	cells: readonly Cell[],
	placed: Placed,
	gapPercent: number,
	room: Room,
	{ turnEdgeSquash }: Config["motion"],
): Placed {
	// Moved on since the turn, it's never pushed off where it now is.
	const xs = cells.map(({ x }) => x);
	const leftmost = Math.min(room.left, ...xs);
	const rightmost = Math.max(room.right, ...xs.map((x) => x + 1));
	const lowest = Math.max(room.floor, ...cells.map(({ y }) => y + 1));
	const over = (it: Placed) => {
		const box = drawnBox(cells, it, gapPercent);
		return {
			left: Math.max(0, leftmost - box.left),
			right: Math.max(0, box.right - rightmost),
			floor: Math.max(0, box.bottom - lowest),
		};
	};
	const { left, right, floor } = over(placed);
	if (left === 0 && right === 0 && floor === 0) return placed;
	const most = turnEdgeSquash.value / PERCENT;
	// A cell over is the whole squash.
	const squashed = {
		...placed,
		width: placed.width * (1 - most * Math.min(1, left + right)),
		height: placed.height * (1 - most * Math.min(1, floor)),
	};
	const still = over(squashed);
	return {
		...squashed,
		aside: squashed.aside + still.left - still.right,
		lift: squashed.lift + still.floor,
	};
}

/**
 * The way round, the nicest that has room: a swing, pushed off any edge, then
 * one that gets out of the way early or squeezes through. With no room for
 * any, the old shape's outline flows into the new one.
 */
export function chooseSwing(
	old: readonly Cell[],
	cells: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	about: Point,
	spin: number,
	from: Placed & { angle: number },
	gapPercent: number,
	edges: Edges,
	motion: Config["motion"],
): Swing {
	const round = { ...from, angle: from.angle - spin * QUARTER };
	const most = motion.turnSqueeze.value / PERCENT;
	const room = roomRound(old, cells, bodies, edges);
	const ways: Swing[] = [];
	for (const squeeze of [0, most / 2, most]) {
		for (const early of [1, 3]) ways.push({ ...round, squeeze, early, room });
	}
	for (const way of ways) {
		let clear = true;
		for (let i = 0; i <= SAMPLES && clear; i++) {
			const at = { ...swingAt(way, i / SAMPLES), about };
			const placed = offEdges(cells, at, gapPercent, room, motion);
			clear = isClear(cells, bodies, placed, gapPercent, edges);
		}
		if (clear) return way;
	}

	const was = drawnBox(old, { ...from, angle: 0 }, gapPercent);
	const will = drawnBox(
		cells,
		{ aside: 0, lift: 0, width: 1, height: 1 },
		gapPercent,
	);
	return {
		angle: 0,
		aside: (was.left + was.right - will.left - will.right) / 2,
		lift: will.bottom - was.bottom,
		width: (was.right - was.left) / (will.right - will.left),
		height: (was.bottom - was.top) / (will.bottom - will.top),
		squeeze: 0,
		early: 1,
		room,
	};
}

/** As much of the way back toward the old shape as there's room for. */
export function nearestClear(
	placed: Placed & { angle: number },
	clear: (it: Placed & { angle: number }) => boolean,
): Placed & { angle: number } {
	const part = (share: number) => ({
		...placed,
		angle: placed.angle * share,
		aside: placed.aside * share,
		lift: placed.lift * share,
		width: 1 + (placed.width - 1) * share,
		height: 1 + (placed.height - 1) * share,
	});
	if (clear(placed)) return placed;
	let low = 0; // the new shape on its cells always has room
	let high = 1;
	for (let i = 0; i < SEARCH; i++) {
		const half = (low + high) / 2;
		if (clear(part(half))) low = half;
		else high = half;
	}
	return part(low);
}
