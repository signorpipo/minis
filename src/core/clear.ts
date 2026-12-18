// Full lines clear, cut bodies split, and bodies fall as solid units
// (GAME_DESIGN.md, "Resolving a placement").

import type { Cell } from "./pieces";

type Body = readonly Cell[];

/** One round of clearing, for the picture to play back. */
export interface Clear {
	/** The full rows. */
	readonly rows: readonly number[];
	/** What was in them, each body's share on its own. */
	readonly strips: readonly Body[];
	/** The bodies that are left, split, where they were. */
	readonly parts: readonly Body[];
	/** How many rows each of them then falls. */
	readonly falls: readonly number[];
}

/** The board once nothing more clears, and how it got there. */
export interface Cleared {
	readonly bodies: readonly Body[];
	readonly steps: readonly Clear[];
}

const key = (x: number, y: number): string => `${x},${y}`;

/** A body's cells that still hang together, as one body each. */
function connected(body: Body): Body[] {
	const left = new Set(body);
	const parts: Body[] = [];
	for (const start of body) {
		if (!left.delete(start)) continue;
		const part = [start];
		for (const { x, y } of part) {
			for (const cell of left) {
				if (Math.abs(cell.x - x) + Math.abs(cell.y - y) !== 1) continue;
				left.delete(cell);
				part.push(cell);
			}
		}
		// In the body's own order, so it's drawn as before.
		parts.push(body.filter((cell) => part.includes(cell)));
	}
	return parts;
}

/** How far each body falls. Those that hold each other up fall together. */
function falls(bodies: readonly Body[], rows: number): number[] {
	const fallen = bodies.map(() => 0);
	for (;;) {
		const owner = new Map<string, number>();
		bodies.forEach((body, i) => {
			for (const { x, y } of body) owner.set(key(x, y + (fallen[i] ?? 0)), i);
		});
		const held = new Set<number>();
		let found = true;
		while (found) {
			found = false;
			bodies.forEach((body, i) => {
				if (held.has(i)) return;
				const rests = body.some(({ x, y }) => {
					const below = y + (fallen[i] ?? 0) + 1;
					const under = owner.get(key(x, below));
					return below === rows || (under !== undefined && held.has(under));
				});
				if (!rests) return;
				held.add(i);
				found = true;
			});
		}
		if (held.size === bodies.length) return fallen;
		for (let i = 0; i < bodies.length; i++)
			if (!held.has(i)) fallen[i] = (fallen[i] ?? 0) + 1;
	}
}

/** Clears until no line is full. */
export function clearLines(
	bodies: readonly Body[],
	columns: number,
	rows: number,
): Cleared {
	const steps: Clear[] = [];
	let now = bodies;
	for (;;) {
		const filled = new Map<number, number>();
		for (const body of now)
			for (const { y } of body) filled.set(y, (filled.get(y) ?? 0) + 1);
		const full = [...filled]
			.filter(([y, count]) => y >= 0 && count === columns)
			.map(([y]) => y)
			.sort((a, b) => a - b);
		if (full.length === 0) return { bodies: now, steps };

		const strips: Body[] = [];
		const parts: Body[] = [];
		for (const body of now) {
			const gone = body.filter(({ y }) => full.includes(y));
			if (gone.length === 0) {
				parts.push(body);
				continue;
			}
			strips.push(...connected(gone));
			parts.push(...connected(body.filter((cell) => !gone.includes(cell))));
		}
		const down = falls(parts, rows);
		steps.push({ rows: full, strips, parts, falls: down });
		now = parts.map((part, i) => {
			const by = down[i] ?? 0;
			return by === 0 ? part : part.map(({ x, y }) => ({ x, y: y + by }));
		});
	}
}
