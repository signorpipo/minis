import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	type Cell,
	PIECE_TYPES,
	pieceCells,
	TURNS,
} from "../../src/core/pieces";
import { reaction } from "../../src/render/motion/curves/reaction";
import { stepSquish } from "../../src/render/motion/curves/squish";

// The values these tests rely on.
const values = (pile: number, gap = 12.5) => ({
	look: { ...config.look, pieceGap: { ...config.look.pieceGap, value: gap } },
	motion: {
		...config.motion,
		squish: { ...config.motion.squish, value: 12 },
		squishPeak: { ...config.motion.squishPeak, value: 30 },
		pileSquash: { ...config.motion.pileSquash, value: pile },
		pileFade: { ...config.motion.pileFade, value: 80 },
	},
});
const ROWS = 14;
const flat = (y: number, x = 3): Cell[] =>
	[0, 1, 2, 3].map((i) => ({ x: x + i, y }));

describe("the pieces below react", () => {
	test("all of them, less with each one down", () => {
		const { pile } = reaction(
			flat(10),
			[flat(13), flat(12), flat(11)],
			ROWS,
			values(10),
		);
		expect(pile[2]?.squash).toBeCloseTo(0.1);
		expect(pile[1]?.squash).toBeCloseTo(0.08);
		expect(pile[0]?.squash).toBeCloseTo(0.064);
	});

	test("what's on top sinks by what gave way under it", () => {
		const { pile, piece } = reaction(
			flat(11),
			[flat(13), flat(12)],
			ROWS,
			values(10),
		);
		expect(pile[0]?.sink).toBe(0); // the floor doesn't give
		expect(pile[1]?.sink).toBeCloseTo(0.08 * 0.875);
		expect(piece.sink).toBeCloseTo(0.18 * 0.875);
	});

	test("what isn't under it stays still", () => {
		const aside = flat(13, 0);
		const { pile } = reaction(
			flat(12, 6),
			[aside, flat(13, 6)],
			ROWS,
			values(10),
		);
		expect(pile[0]).toEqual({ sink: 0, squash: 0 });
	});

	test("on the floor, or at zero, nothing moves", () => {
		const still = { sink: 0, squash: 0 };
		expect(reaction(flat(13), [], ROWS, values(10)).piece).toEqual(still);
		const none = reaction(flat(12), [flat(13)], ROWS, values(0));
		expect(none).toEqual({ pile: [still], piece: still });
	});

	test.each([
		[8, 12.5],
		[20, 12.5],
		[20, 30],
		[8, 5],
	] as const)(
		"at %s percent with a gap of %s nothing covers another, on 300 random piles",
		(amount, gapPercent) => {
			let seed = 7;
			const next = (below: number): number => {
				seed = (seed * 16807) % 2147483647;
				return seed % below;
			};
			const set = values(amount, gapPercent);
			const gap = gapPercent / 100;
			let covered = "";
			for (let board = 0; board < 300 && !covered; board++) {
				const bodies: Cell[][] = [];
				for (let n = 0; n < 24 && !covered; n++) {
					const type = PIECE_TYPES[next(7)] ?? "T";
					const shape = pieceCells(type, TURNS[next(4)] ?? 0);
					const left = Math.min(...shape.map(({ x }) => x));
					const width = Math.max(...shape.map(({ x }) => x)) - left + 1;
					const x0 = next(11 - width) - left;
					const fits = (y0: number) =>
						shape.every(
							({ x, y }) =>
								y + y0 < ROWS &&
								!bodies.some((body) =>
									body.some((c) => c.x === x + x0 && c.y === y + y0),
								),
						);
					let y0 = -Math.min(...shape.map(({ y }) => y));
					if (!fits(y0)) break;
					while (fits(y0 + 1)) y0++;
					const piece = shape.map(({ x, y }) => ({ x: x + x0, y: y + y0 }));

					const { pile, piece: ride } = reaction(piece, bodies, ROWS, set);
					const own = stepSquish(54, 180, piece, set); // its own squish, at the peak
					// Every body as drawn, at the height of the hit: its cells inset all
					// round, joined to their neighbours, which leaves the inner corners cut.
					const drawn = [...bodies, piece].flatMap((body, i) => {
						const mine = i === bodies.length;
						const { sink, squash } = (mine ? ride : pile[i]) ?? ride;
						const xs = body.map(({ x }) => x);
						const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
						const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;
						const wide = mine ? own.width : 1 + Math.min(squash, gap / across);
						const high = mine ? own.height : 1 - squash;
						const base = Math.max(...body.map(({ y }) => y + 1)) - gap / 2;
						const has = (x: number, y: number) =>
							body.some((c) => c.x === x && c.y === y);
						const h = gap / 2;
						return body.flatMap(({ x, y }) => {
							const right = has(x + 1, y);
							const under = has(x, y + 1);
							const parts = [[x + h, y + h, x + 1 - h, y + 1 - h] as const];
							if (right) parts.push([x + h, y + h, x + 2 - h, y + 1 - h]);
							if (under) parts.push([x + h, y + h, x + 1 - h, y + 2 - h]);
							if (right && under && has(x + 1, y + 1))
								parts.push([x + h, y + h, x + 2 - h, y + 2 - h]);
							return parts.map(([x1, y1, x2, y2]) => ({
								i,
								left: middle + (x1 - middle) * wide,
								right: middle + (x2 - middle) * wide,
								top: base + sink + (y1 - base) * high,
								bottom: base + sink + (y2 - base) * high,
							}));
						});
					});
					for (const a of drawn) {
						for (const b of drawn) {
							if (a.i >= b.i) continue;
							const across =
								Math.min(a.right, b.right) - Math.max(a.left, b.left);
							const down =
								Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
							if (across > 1e-6 && down > 1e-6)
								covered = `board ${board}, piece ${n}: ${a.i} and ${b.i} by ${down}`;
						}
					}
					bodies.push(piece);
				}
			}
			expect(covered).toBe("");
		},
	);
});

// Designer, 2026-12-22: a piece hard dropped on one that floats made the floating
// piece dip down a long way and come back (its free room counted as sink).
describe("a piece with air under it", () => {
	test("does not sink into the air when something lands on it", () => {
		const floating = flat(8);
		const { pile, piece } = reaction(flat(7), [floating], ROWS, values(10));
		expect(pile[0]?.sink).toBe(0);
		expect(pile[0]?.squash).toBeCloseTo(0.1);
		// What lands on it sinks only by how much it squashes.
		expect(piece.sink).toBeLessThan(0.15);
	});

	test("a piece standing on one that gives still sinks with it", () => {
		const { pile } = reaction(flat(11), [flat(13), flat(12)], ROWS, values(10));
		expect(pile[1]?.sink).toBeGreaterThan(0);
	});

	test("a piece resting partly on air and partly on a body still sinks with the body", () => {
		const base = [
			{ x: 3, y: 13 },
			{ x: 4, y: 13 },
		];
		const overhang = [
			{ x: 3, y: 12 },
			{ x: 4, y: 12 },
			{ x: 5, y: 12 },
		];
		const { pile } = reaction(flat(11, 3), [base, overhang], ROWS, values(10));
		expect(pile[1]?.sink).toBeGreaterThan(0);
		expect(pile[1]?.sink).toBeLessThan(0.2);
	});
});

describe("the shared gives", () => {
	test("STILL is no give, and sunkBy only adds to the sink", async () => {
		const { STILL, sunkBy } = await import(
			"../../src/render/motion/curves/reaction"
		);
		expect(STILL).toEqual({ sink: 0, squash: 0 });
		expect(sunkBy({ sink: 0.5, squash: 0.06 }, 2)).toEqual({
			sink: 2.5,
			squash: 0.06,
		});
	});
});
