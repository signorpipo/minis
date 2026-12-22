import { describe, expect, test } from "vitest";
import { type Config, config } from "../../src/config";
import { clearLines } from "../../src/core/clear";
import {
	canFall,
	type Game,
	nextAppears,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { type Cell, PIECE_TYPES } from "../../src/core/pieces";
import { type Jelly, jelly } from "../../src/render/motion/jelly";
import {
	LineClear,
	popped,
	pressedBy,
} from "../../src/render/motion/line-clear";
import { reaction } from "../../src/render/motion/reaction";

// PLAN.md, feature 11. Whole boards written as pictures: a letter for each body.
function board(...rows: string[]): Cell[][] {
	const bodies = new Map<string, Cell[]>();
	rows.forEach((row, y) => {
		[...row].forEach((mark, x) => {
			if (mark !== ".")
				bodies.set(mark, [...(bodies.get(mark) ?? []), { x, y }]);
		});
	});
	return [...bodies.values()];
}

function picture(bodies: readonly (readonly Cell[])[], rows: number): string[] {
	const width = 4;
	const marks = "ABCDEFGHIJ";
	return Array.from({ length: rows }, (_, y) =>
		Array.from({ length: width }, (_, x) => {
			const i = bodies.findIndex((body) =>
				body.some((cell) => cell.x === x && cell.y === y),
			);
			return i < 0 ? "." : marks[i];
		}).join(""),
	);
}

const resolve = (...rows: string[]) =>
	clearLines(board(...rows), 4, rows.length);

describe("line clears", () => {
	test("nothing full, nothing happens", () => {
		const bodies = board("A...", "AAA.");
		expect(clearLines(bodies, 4, 2)).toEqual({ bodies, steps: [] });
	});

	test("a full line goes and what's above drops", () => {
		const { bodies, steps } = resolve("A...", "A...", "BBBB");
		expect(picture(bodies, 3)).toEqual(["....", "A...", "A..."]);
		expect(steps.map(({ rows }) => rows)).toEqual([[2]]);
	});

	test("a cut body splits, and each part drops on its own", () => {
		const { bodies } = resolve("AAA.", "ABBB", "A.C.");
		// Row 1 is full: A's top and bottom come apart.
		expect(picture(bodies, 3)).toEqual(["....", "AAA.", "B.C."]);
	});

	test("whole bodies drop into holes, so one clear sets off another", () => {
		const { bodies, steps } = resolve("..A.", "..A.", "BBBB", "CC.D");
		expect(steps.map(({ rows }) => rows)).toEqual([[2], [3]]);
		expect(picture(bodies, 4)).toEqual(["....", "....", "....", "..A."]);
	});

	test("bodies hooked into each other fall together", () => {
		const { bodies } = resolve("AAB.", "ABB.", "CCCC", "....");
		expect(picture(bodies, 4)).toEqual(["....", "....", "AAB.", "ABB."]);
	});
});

describe("a piece that completes a line", () => {
	const RULES = {
		columns: 4,
		rows: 14,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: 2,
		maxLifts: 15,
		lineWait: 9,
	};
	/** Ticks from touching down to the lock. */
	function waits(game: Game): number {
		let now = game;
		while (canFall(now)) now = stepGame(now);
		let ticks = 0;
		for (const { locks } = now; now.locks === locks; ticks++)
			now = stepGame(now);
		return ticks;
	}

	test("locks after the short wait, others after a whole step", () => {
		expect(waits(startGame(RULES, ["I"]))).toBe(9);
		expect(waits(startGame(RULES, ["O"]))).toBe(48);
		expect(waits(startGame({ ...RULES, lineWait: 90 }, ["I"]))).toBe(48);
	});

	test("turned off the line in time, it has its whole time again", () => {
		let game = startGame(RULES, ["I"]);
		while (canFall(game)) game = stepGame(game);
		game = stepGame(game, null, 0, 1); // upright: no line now
		expect(game.locks).toBe(0);
		for (let i = 0; i < 20; i++) game = stepGame(game);
		expect(game.locks).toBe(0);
	});
});

describe("how a full line goes", () => {
	const RULES = {
		columns: 4,
		rows: 14,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: 2,
		maxLifts: 15,
		lineWait: 9,
	};
	const draw = (shown: LineClear, game: Game) =>
		shown.draw(game, { config, part: 0, lessMotion: false });
	const size = 1 - config.look.pieceGap.value / 100;
	/** Every picture of the clear after an I is dropped onto an empty board. */
	function frames() {
		const before = startGame(RULES, ["I"]);
		const game = stepGame(before, null, 0, 0, true);
		const shown = new LineClear();
		shown.tick(before, game);
		const seen = [];
		for (let tick = 0; tick < 600; tick++) {
			shown.tick(game, game);
			const drawn = draw(shown, game);
			if (!drawn) break;
			seen.push(drawn);
		}
		return seen;
	}
	/** From the leftmost point of the squashing bodies to the rightmost. */
	const widest = (bodies: readonly Jelly[]): number => {
		const xs = bodies.flatMap(({ loops }) =>
			loops.flatMap(({ points }) => points.map(({ x }) => x)),
		);
		return Math.max(...xs) - Math.min(...xs);
	};

	test("the line squashes and widens, then all its squares go at once", () => {
		const all = frames();
		const squashing = all.filter(({ jelly }) => jelly.length > 0);
		expect(
			Math.max(...squashing.map(({ jelly }) => widest(jelly))),
		).toBeGreaterThan(3 + size);
		const pops = all.filter(({ vanishing }) => vanishing.length > 0);
		expect(pops.length).toBeGreaterThan(8);
		for (const { vanishing } of pops) {
			expect(vanishing).toHaveLength(4);
			// Always a rounded square, never a circle.
			for (const box of vanishing) expect(box.round).toBe(1);
		}
		expect(pops.at(-1)?.vanishing[0]?.width).toBeLessThan(0.3);
	});

	test("the squares pop in place, each turning its own way", () => {
		const pops = frames().filter(({ vanishing }) => vanishing.length > 0);
		for (const { vanishing } of pops) {
			// In place: each stays centred in its own cell.
			for (const [x, { left, width }] of vanishing.entries())
				expect(left + width / 2).toBeCloseTo(x + 0.5);
			for (const box of vanishing) expect(box.round).toBe(1);
		}
		const turned = pops.at(-4)?.vanishing.map(({ turn }) => turn) ?? [];
		expect(new Set(turned).size).toBeGreaterThan(1);
		const signs = new Set(
			pops.flatMap(({ vanishing }) =>
				vanishing.map(({ turn }) => Math.sign(turn)),
			),
		);
		expect(signs.has(1) && signs.has(-1)).toBe(true);
		// The same game gives the same picture every time.
		expect(frames().at(-5)?.vanishing).toEqual(frames().at(-5)?.vanishing);
	});

	test("the squares go nearest the landed piece first, always in that order", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
			[
				{ x: 4, y: 0 },
				{ x: 5, y: 0 },
			],
		];
		const landed = bodies[1];
		const step = clearLines(bodies, 6, 1).steps[0];
		if (!step) throw new Error("no clear");
		const moving = (done: number): number[] =>
			step.strips
				.flat()
				.map(({ x }, i) => [
					x,
					popped(step, done, landed, 6, config, 1, bodies).vanishing[i],
				])
				.filter(([, box]) => Math.abs((box as { turn: number }).turn) > 0)
				.map(([x]) => x as number)
				.sort();
		expect(moving(0.05)).toEqual([2, 3]);
		expect(moving(0.3)).toEqual([1, 2, 3, 4]);
		expect(moving(0.6)).toEqual([0, 1, 2, 3, 4, 5]);
	});

	test("a square is part of its piece as it starts, and tears loose from it", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
				{ x: 1, y: -1 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
			[
				{ x: 4, y: 0 },
				{ x: 5, y: 0 },
			],
		];
		const step = clearLines(bodies, 6, 1).steps[0];
		if (!step) throw new Error("no clear");
		const at = (done: number) =>
			popped(step, done, bodies[1], 6, config, 1, bodies).vanishing;
		// x = 1 has part of its piece above it, and its neighbour at the left.
		const start = at(0)[1];
		expect(start?.joined).toBe(1);
		expect(start?.ties).toEqual({
			up: true,
			right: false,
			down: false,
			left: true,
		});
		expect(at(0.99)[1]?.joined).toBe(0);
		// Its corners are square while the piece is whole, then round off, never back.
		expect(start?.sharp).toBe(1);
		for (const square of at(0.99)) expect(square.sharp).toBe(0);
		let sharp = 1;
		for (let done = 0; done <= 1; done += 0.02) {
			const now = at(done)[1]?.sharp ?? 0;
			expect(now).toBeLessThanOrEqual(sharp + 1e-9);
			sharp = now;
		}
		// It tears loose bit by bit, never back.
		let last = 1;
		for (let done = 0; done <= 1; done += 0.05) {
			const now = at(done)[1]?.joined ?? 0;
			expect(now).toBeLessThanOrEqual(last + 1e-9);
			last = now;
		}
	});

	test("the squares of a piece start as wide as its run and shrink to their cells together", () => {
		const bodies = [
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 4, y: 0 },
				{ x: 5, y: 0 },
			],
		];
		const step = clearLines(bodies, 6, 1).steps[0];
		if (!step) throw new Error("no clear");
		const at = (done: number) =>
			popped(step, done, bodies[2], 6, config, 1, bodies).vanishing;
		const cellAt = (x: number) =>
			at(0).find((_, i) => step.strips.flat()[i]?.x === x);
		// x = 3 is nearer the landed piece, so it goes first and spans the pair.
		expect(cellAt(3)?.reach).toEqual({ left: 1, right: 0 });
		// x = 2 lets go at the same time, so it spans the pair too.
		expect(cellAt(2)?.reach).toEqual({ left: 0, right: 1 });
		// They separate together, though x = 2 turns later.
		const apart = (x: number) =>
			at(0.2).find((_, i) => step.strips.flat()[i]?.x === x)?.joined;
		expect(apart(2)).toBe(apart(3));
	});

	test("the seam between two squares of a piece is carried by one of them", () => {
		const bodies = [
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 4, y: 0 },
				{ x: 5, y: 0 },
			],
		];
		const step = clearLines(bodies, 6, 1).steps[0];
		if (!step) throw new Error("no clear");
		const squares = popped(step, 0, bodies[2], 6, config, 1, bodies).vanishing;
		const at = (x: number) => squares.find((one) => one.x === x);
		expect(at(2)?.seams.right).toBe(true);
		expect(at(3)?.seams.right).toBe(false);
		// It fades as the pair lets go.
		const later = popped(step, 0.5, bodies[2], 6, config, 1, bodies).vanishing;
		expect(later.find((one) => one.x === 2)?.joined).toBe(0);
	});

	test("each piece being cut leaves a whole copy that shrinks away as it lets go", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
				{ x: 1, y: -1 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
			[
				{ x: 4, y: -1 },
				{ x: 4, y: -2 },
			],
		];
		const step = clearLines(bodies, 4, 1).steps[0];
		if (!step) throw new Error("no clear");
		const ghostsAt = (done: number) =>
			popped(step, done, bodies[1], 4, config, 1, bodies).ghosts;
		// Only the two pieces in the line, whole, as they were.
		expect(ghostsAt(0)).toHaveLength(2);
		expect(
			ghostsAt(0)
				.map(({ body }) => body.length)
				.sort(),
		).toEqual([2, 3]);
		expect(ghostsAt(0).every(({ scale }) => scale === 1)).toBe(true);
		// The piece that landed is copied as squashed, the others as they were.
		const shaped = ghostsAt(0).filter(({ shape }) => shape !== undefined);
		expect(shaped).toHaveLength(1);
		expect(shaped[0]?.body).toBe(bodies[1]);
		// They shrink, never grow, and are gone when the squares are.
		let last = 1;
		for (let done = 0; done <= 1; done += 0.05) {
			const [first] = ghostsAt(done);
			expect(first?.scale ?? 0).toBeLessThanOrEqual(last + 1e-9);
			last = first?.scale ?? 0;
		}
		expect(ghostsAt(0.99).every(({ scale }) => scale === 0)).toBe(true);
	});

	test("a copy shrinks toward the cells that stay, so no bits hang in the gap", () => {
		// A piece with one cell above the line: the copy draws back into that cell.
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
				{ x: 1, y: -1 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
		];
		const step = clearLines(bodies, 4, 1).steps[0];
		if (!step) throw new Error("no clear");
		const ghosts = popped(step, 0.5, bodies[1], 4, config, 1, bodies).ghosts;
		const cut = ghosts.find(({ body }) => body === bodies[0]);
		// The one cell that stays is at x 1, y -1: its middle, not the piece's.
		expect(cut?.middle).toEqual({ x: 1.5, y: -0.5 });
		// A piece with nothing left shrinks toward its own middle.
		const gone = ghosts.find(({ body }) => body === bodies[1]);
		expect(gone?.middle).toEqual({ x: 3, y: 0.5 });
	});

	test("a landed piece squashes whole, even the part above the line", () => {
		// A flat Z: its top pair is a row above the full line.
		const z = [
			{ x: 3, y: -1 },
			{ x: 4, y: -1 },
			{ x: 4, y: 0 },
			{ x: 5, y: 0 },
		];
		const edges = (shape: Jelly) => {
			const points = shape.loops.flatMap((loop) => loop.points);
			return {
				left: Math.min(...points.map(({ x }) => x)),
				top: Math.min(...points.map(({ y }) => y)),
			};
		};
		const rest = edges(jelly(z, [0], 0, config));
		const whole = edges(jelly(z, [0], 1, config, undefined, true));
		// The top pair moves down with the squash and widens with it.
		expect(whole.top).toBeGreaterThan(rest.top + 0.01);
		expect(whole.left).toBeLessThan(rest.left - 0.005);
	});

	test("the first hit only flattens, like a landing; it swells later", () => {
		const bar = [
			{ x: 0, y: 0 },
			{ x: 1, y: 0 },
			{ x: 2, y: 0 },
		];
		const at = (shape: Jelly) => {
			const points = shape.loops.flatMap((loop) => loop.points);
			return {
				left: Math.min(...points.map(({ x }) => x)),
				top: Math.min(...points.map(({ y }) => y)),
			};
		};
		const rest = at(jelly(bar, [0], 0, config));
		const hit = at(jelly(bar, [0], 1, config, undefined, true, 0));
		const swollen = at(jelly(bar, [0], 1, config, undefined, true, 1));
		expect(hit.left).toBeCloseTo(rest.left);
		expect(hit.top).toBeGreaterThan(rest.top + 0.01);
		expect(swollen.left).toBeLessThan(rest.left - 0.01);
	});

	test("a lone square under the piece that landed gives, like any pile under a landing", () => {
		const lone = [{ x: 0, y: 13 }];
		const landed = [
			{ x: 0, y: 12 },
			{ x: 1, y: 12 },
			{ x: 1, y: 13 },
			{ x: 2, y: 13 },
		];
		const give = (ms: number) => {
			const { gives, press } = pressedBy(landed, [lone], 14, ms, config);
			return { squash: gives[0]?.squash ?? 0, press };
		};
		// Nothing before it lands, and nothing once the landing is over.
		expect(give(-5).press).toBe(0);
		expect(give(config.motion.landTime.value + 1).press).toBe(0);
		// In between it presses, and the square squashes.
		const mid = give(
			(config.motion.landTime.value * config.motion.squishPeak.value) / 100,
		);
		expect(mid.press).toBeGreaterThan(0.5);
		expect(mid.squash).toBeGreaterThan(0);
	});

	test("a piece stacked on one that hops hops and squashes with it", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 2, y: -1 },
			],
			[
				{ x: 2, y: -2 },
				{ x: 2, y: -3 },
			],
			[
				{ x: 3, y: 0 },
				{ x: 4, y: 0 },
			],
		];
		const step = clearLines(bodies, 5, 1).steps[0];
		if (!step) throw new Error("no clear");
		const at = (x: number, y: number) =>
			step.parts.findIndex((part) =>
				part.some((cell) => cell.x === x && cell.y === y),
			);
		let moved = false;
		for (let done = 0; done <= 1; done += 0.05) {
			const { gives } = popped(step, done, bodies[3], 5, config, 1, bodies);
			const low = gives[at(2, -1)];
			const high = gives[at(2, -3)];
			expect(high?.sink).toBeCloseTo(low?.sink ?? Number.NaN);
			expect(high?.squash).toBeCloseTo(low?.squash ?? Number.NaN);
			if (Math.abs(high?.squash ?? 0) > 0.01) moved = true;
		}
		expect(moved).toBe(true);
	});

	test("a piece under a line that goes squashes a little as it lets go, then is as it was", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 2, y: 1 },
			],
			[
				{ x: 3, y: 0 },
				{ x: 4, y: 0 },
			],
		];
		const step = clearLines(bodies, 5, 2).steps[0];
		if (!step) throw new Error("no clear");
		const below = step.parts.findIndex((part) =>
			part.some((cell) => cell.x === 2 && cell.y === 1),
		);
		let most = 0;
		for (let done = 0; done <= 1; done += 0.05) {
			const { gives } = popped(step, done, bodies[2], 5, config, 1, bodies);
			const give = gives[below];
			expect(give?.sink).toBe(0);
			most = Math.max(most, give?.squash ?? 0);
		}
		expect(most).toBeGreaterThan(0.01);
		const end = popped(step, 1, bodies[2], 5, config, 1, bodies).gives[below];
		expect(end?.squash).toBeCloseTo(0, 5);
	});

	test("what is under that piece squashes the same, all the way down", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 2, y: 1 },
			],
			[
				{ x: 2, y: 2 },
				{ x: 2, y: 3 },
			],
			[
				{ x: 3, y: 0 },
				{ x: 4, y: 0 },
			],
		];
		const step = clearLines(bodies, 5, 4).steps[0];
		if (!step) throw new Error("no clear");
		const at = (y: number) =>
			step.parts.findIndex((part) =>
				part.some((cell) => cell.x === 2 && cell.y === y),
			);
		let moved = false;
		for (let done = 0; done <= 1; done += 0.05) {
			const { gives } = popped(step, done, bodies[3], 5, config, 1, bodies);
			expect(gives[at(3)]?.squash).toBeCloseTo(
				gives[at(1)]?.squash ?? Number.NaN,
			);
			if ((gives[at(3)]?.squash ?? 0) > 0.01) moved = true;
		}
		expect(moved).toBe(true);
	});

	test("a piece standing still lifts a little out of its square, never sinks", () => {
		const bodies = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
				{ x: 1, y: -1 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
				{ x: 3, y: -1 },
			],
			[
				{ x: 4, y: 0 },
				{ x: 5, y: 0 },
			],
		];
		const step = clearLines(bodies, 6, 1).steps[0];
		if (!step) throw new Error("no clear");
		const sinkOf = (done: number, x: number): number => {
			const { gives } = popped(step, done, bodies[1], 6, config, 1, bodies);
			const i = step.parts.findIndex((part) =>
				part.some((cell) => cell.x === x && cell.y === -1),
			);
			return gives[i]?.sink ?? Number.NaN;
		};
		// Beside the landed piece's: it stands still and rises a little.
		const mid = Math.min(...[0.3, 0.4, 0.5].map((done) => sinkOf(done, 1)));
		expect(mid).toBeLessThan(-0.01);
		for (let done = 0; done <= 1; done += 0.05) {
			expect(sinkOf(done, 1)).toBeLessThanOrEqual(1e-9);
		}
		// What is left of the landed piece goes down with its squash, then hops out
		// like any other as it comes loose.
		const own = Array.from({ length: 41 }, (_, i) => sinkOf((i / 40) * 4, 3));
		expect(Math.max(...own)).toBeGreaterThan(0.005);
		expect(Math.min(...own)).toBeLessThan(-0.01);
		expect(own.at(-1)).toBeCloseTo(0);
		// The hop can go on after the pop; later it is over.
		expect(sinkOf(4, 1)).toBeCloseTo(0);
		// It stretches going up, squashes coming down, and ends at its own shape.
		const squashes = Array.from({ length: 41 }, (_, i) => {
			const { gives } = popped(
				step,
				(i / 40) * 4,
				bodies[1],
				6,
				config,
				1,
				bodies,
			);
			const at = step.parts.findIndex((part) =>
				part.some((cell) => cell.x === 1 && cell.y === -1),
			);
			return gives[at]?.squash ?? 0;
		});
		expect(Math.min(...squashes)).toBeLessThan(-0.02);
		expect(Math.max(...squashes)).toBeGreaterThan(0.02);
		expect(squashes.indexOf(Math.min(...squashes))).toBeLessThan(
			squashes.indexOf(Math.max(...squashes)),
		);
		expect(squashes[0]).toBeCloseTo(0);
		expect(squashes.at(-1)).toBeCloseTo(0);
	});

	test("the hop's time moves only the hop: the squares and the fall stay as they are", () => {
		const board = [
			[
				{ x: 0, y: 0 },
				{ x: 1, y: 0 },
				{ x: 1, y: -1 },
			],
			[
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
		];
		const step = clearLines(board, 4, 1).steps[0];
		if (!step) throw new Error("no clear");
		const hopped = (ms: number): Config => ({
			...config,
			motion: {
				...config.motion,
				clearHop: { ...config.motion.clearHop, value: ms },
			},
		});
		const squares = (ms: number) =>
			popped(step, 0.5, board[1], 4, hopped(ms), 1, board).vanishing;
		expect(squares(100)).toEqual(squares(2000));
		// The piece's own rise is slower with the longer hop.
		const sink = (ms: number) =>
			popped(step, 0.3, board[1], 4, hopped(ms), 1, board).gives.map(
				(g) => g.sink,
			);
		expect(sink(100)).not.toEqual(sink(2000));

		// Whole clears: a short hop changes nothing about how long it takes, a very
		// long one only adds time at the end.
		const length = (ms: number): number => {
			const before = startGame(RULES, ["I"]);
			const game = stepGame(before, null, 0, 0, true);
			const shown = new LineClear();
			shown.tick(before, game);
			let ticks = 0;
			for (; ticks < 2000; ticks++) {
				shown.tick(game, game);
				if (
					!shown.draw(game, { config: hopped(ms), part: 0, lessMotion: false })
				)
					break;
			}
			return ticks;
		};
		expect(length(100)).toBe(length(300));
		// The fall waits for the hop to end: a hop past the pop holds it back.
		expect(length(450)).toBeGreaterThan(length(300));
		expect(length(3000)).toBeGreaterThan(length(450));
	});

	test("the squares start to go while the squash is still on its way out", () => {
		const pops = frames().filter(({ vanishing }) => vanishing.length > 0);
		const full = size * (1 + config.motion.clearSquish.value / 100);
		// The first picture of them is not yet as wide as the squash gets.
		expect(pops[0]?.vanishing[0]?.width).toBeLessThan(full - 0.02);
		// And no wobble is left drawn once they are.
		for (const { jelly } of pops) expect(jelly).toHaveLength(0);
	});

	test("a piece that falls onto its line wobbles before the lock, and goes on", () => {
		let game = startGame(RULES, ["I"]);
		const shown = new LineClear();
		const widths: number[] = [];
		let hidden = 0;
		while (game.locks === 0 || widths.length < 20) {
			const before = game;
			game = stepGame(game);
			shown.tick(before, game);
			const drawn = draw(shown, game);
			if (drawn?.hidesPiece) hidden++;
			if (!drawn?.jelly.length) continue;
			widths.push(widest(drawn.jelly));
		}
		// Drawn by the clear from the moment it touches down.
		expect(hidden).toBeGreaterThan(5);
		// No jump as it locks.
		for (let i = 1; i < 20; i++)
			expect(Math.abs((widths[i] ?? 0) - (widths[i - 1] ?? 0))).toBeLessThan(
				0.1,
			);
	});

	test("a piece still coming in is not drawn squashed until it is all in", () => {
		const hiddenFrames = (wayInMs: number): number => {
			let game = startGame(RULES, ["I"]);
			const shown = new LineClear();
			let hidden = 0;
			while (game.locks === 0) {
				const before = game;
				game = stepGame(game);
				shown.tick(before, game);
				const drawn = shown.draw(game, {
					config,
					part: 0,
					lessMotion: false,
					wayInMs,
				});
				if (drawn?.hidesPiece) hidden++;
			}
			return hidden;
		};
		expect(hiddenFrames(0)).toBeGreaterThan(5);
		// A way in longer than the wait to lock keeps the squash back all that time.
		expect(hiddenFrames(5000)).toBe(0);
	});

	test("a piece beside the landed one is pushed away, to that side only", () => {
		const source = () => ({ left: 2, right: 6 });
		const across = (x: number): number[] => {
			const { loops } = jelly([{ x, y: 0 }], [0], 1, config, source);
			const xs = loops.flatMap(({ points }) => points.map((point) => point.x));
			return [Math.min(...xs) - x, Math.max(...xs) - (x + 1)];
		};
		const inset = (1 - size) / 2;
		const push = config.motion.clearSquish.value / 100;
		const [leftA, rightA] = across(0);
		expect(leftA).toBeCloseTo(inset - push);
		expect(rightA).toBeCloseTo(-inset - push);
		const [leftB, rightB] = across(7);
		expect(leftB).toBeCloseTo(inset + push);
		expect(rightB).toBeCloseTo(-inset + push);
	});
});

/** How good a board is for going on: few holes, low, and lines gone. */
function score(game: Game): number {
	const { columns, rows } = game.rules;
	const used = new Set(game.bodies.flat().map(({ x, y }) => `${x},${y}`));
	let cost = -100 * game.lines;
	for (let x = 0; x < columns; x++) {
		let covered = false;
		for (let y = 0; y < rows; y++) {
			if (used.has(`${x},${y}`)) {
				covered = true;
				cost += rows - y;
			} else if (covered) cost += 20;
		}
	}
	return game.piece ? cost : cost + 100_000;
}

/** The keys that put the piece in play in the best place. */
function aim(game: Game): { spins: number; shift: Shift; moves: number } {
	let best = { spins: 0, shift: 0 as Shift, moves: 0 };
	let least = Number.POSITIVE_INFINITY;
	for (let spins = 0; spins < 4; spins++) {
		for (let by = -game.rules.columns; by <= game.rules.columns; by++) {
			const keys = {
				spins,
				shift: Math.sign(by) as Shift,
				moves: Math.abs(by),
			};
			let tried = game;
			for (let i = 0; i < spins; i++) tried = stepGame(tried, null, 0, 1);
			for (let i = 0; i < keys.moves; i++)
				tried = stepGame(tried, null, keys.shift);
			const cost = score(stepGame(tried, null, 0, 0, true));
			if (cost < least) {
				least = cost;
				best = keys;
			}
		}
	}
	return best;
}

/** Whole games, aimed, dropping some pieces and letting others fall. */
function* plays(columns: number): Generator<[Game, Game]> {
	for (let run = 0; run < 3; run++) {
		const order = [...PIECE_TYPES.slice(run), ...PIECE_TYPES.slice(0, run)];
		let game = startGame(
			{
				columns,
				rows: 14,
				ticksPerRow: 6,
				softDrop: 6,
				hiddenRows: 2,
				maxLifts: 15,
			},
			order,
		);
		for (let piece = 0; piece < 40 && game.piece; piece++) {
			let { spins, shift, moves } = aim(game);
			const drop = piece % 3 > 0;
			const locks = game.locks;
			while (game.locks === locks && game.piece) {
				const before = game;
				const spin: Spin = spins > 0 ? 1 : 0;
				const side = spins === 0 && moves > 0 ? shift : 0;
				const done = spins === 0 && moves === 0;
				game = stepGame(game, null, side, spin, done && drop);
				if (spin) spins--;
				else if (side) moves--;
				yield [before, game];
			}
		}
	}
}

describe.each([4, 6, 8])("whole games, %i wide", (columns) => {
	test("no line stays full, nothing floats or overlaps, and the next piece keeps its promise", () => {
		let cleared = 0;
		for (const [before, game] of plays(columns)) {
			if (game.bodies === before.bodies) continue;
			cleared += game.clears ? 1 : 0;
			const cells = game.bodies.flat();
			const used = new Set(cells.map(({ x, y }) => `${x},${y}`));
			expect(used.size).toBe(cells.length);
			for (let y = 0; y < 14; y++)
				expect(cells.filter((cell) => cell.y === y).length).toBeLessThan(
					columns,
				);
			// Clearing again changes nothing: all has fallen.
			expect(clearLines(game.bodies, columns, 14).steps).toEqual([]);
			const promised = nextAppears(before);
			if (promised && game.piece && before.piece && !game.slam && game.clears)
				expect(game.piece).toEqual(promised);
		}
		expect(cleared).toBeGreaterThan(5);
	});

	test("the picture starts from the locked board and ends on the real one", () => {
		let shown = new LineClear();
		let seen = 0;
		let stretched = false;
		for (const [before, game] of plays(columns)) {
			if (!game.clears || game.bodies === before.bodies) continue;
			if (seen++ > 20) break;
			shown = new LineClear();
			shown.tick(before, game);
			const at = (part: number) =>
				shown.draw(game, { config, part, lessMotion: false });
			let last = at(0);
			expect(last).not.toBeNull();
			for (let tick = 0; tick < 600; tick++) {
				shown.tick(game, game);
				const drawn = at(0);
				if (!drawn) break;
				expect(drawn.gives).toHaveLength(drawn.bodies.length);
				if (drawn.gives.some(({ squash }) => squash < -0.01)) stretched = true;
				last = drawn;
			}
			expect(at(0)).toBeNull();
			const cells = (bodies: readonly (readonly Cell[])[]) =>
				bodies
					.map((body) => body.map(({ x, y }) => `${x},${y}`).join(" "))
					.sort();
			expect(cells(last?.bodies ?? [])).toEqual(cells(game.bodies));
		}
		expect(seen).toBeGreaterThan(5);
		// Pieces stretch with their speed as they fall.
		expect(stretched).toBe(true);
	});
});

// Designer, 2026-12-22: after a hard drop that clears a line, the pieces under
// the landed one stood still; after a normal drop they squash a little.
describe("a hard drop that clears a line", () => {
	test("presses on the pile under it, as a normal landing does", () => {
		let wanted = 0;
		for (const [before, game] of plays(4)) {
			if (!game.clears || !game.slam || game.bodies === before.bodies) continue;
			const { locked } = game.clears;
			const landed = locked.at(-1);
			if (!landed) continue;
			const gives = reaction(landed, locked.slice(0, -1), 14, config).pile;
			if (!gives.some(({ sink, squash }) => sink !== 0 || squash !== 0))
				continue;
			wanted++;
			const shown = new LineClear();
			shown.tick(before, game);
			let pressed = false;
			for (let tick = 0; tick < 600; tick++) {
				const drawn = shown.draw(game, { config, part: 0, lessMotion: false });
				if (!drawn) break;
				if (
					(drawn.press ?? 0) > 0.5 &&
					drawn.gives.some(({ sink, squash }) => sink !== 0 || squash !== 0)
				)
					pressed = true;
				shown.tick(game, game);
			}
			expect(pressed).toBe(true);
		}
		expect(wanted).toBeGreaterThan(0);
	});
});
