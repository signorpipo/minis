import type { Cell } from "../../core/pieces";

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
}

interface Box {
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

/** Whether the piece, drawn like this, stays off every body. */
export function isClear(
	piece: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	{ aside, lift, width, height }: Placed,
	gapPercent: number,
): boolean {
	const half = gapPercent / PERCENT / 2;
	const xs = piece.map(({ x }) => x);
	const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
	const base = Math.max(...piece.map(({ y }) => y + 1)) - half;
	const drawn = boxes(piece, half).map((box) => ({
		left: middle + (box.left - middle) * width + aside,
		right: middle + (box.right - middle) * width + aside,
		top: base + (box.top - base) * height - lift,
		bottom: base + (box.bottom - base) * height - lift,
	}));
	return bodies.every((body) =>
		boxes(body, half).every((it) =>
			drawn.every(
				(box) =>
					Math.min(box.right, it.right) - Math.max(box.left, it.left) <=
						TOUCHING ||
					Math.min(box.bottom, it.bottom) - Math.max(box.top, it.top) <=
						TOUCHING,
			),
		),
	);
}
