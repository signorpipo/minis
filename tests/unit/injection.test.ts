import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	canFall,
	type Game,
	nextAppears,
	pieceOnBoard,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";
import { drawnBox, isClear } from "../../src/render/motion/clearance";
import { Injection } from "../../src/render/motion/injection";
import { PieceMotion } from "../../src/render/motion/piece-motion";

// Designer, 2026-12-17: smaller while going up, faded behind a higher line, then out
// inside. "There should be not much more waiting after the pieces have stabilized. So
// it should already start to animate", and "the fading should start from the top line".
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
const HALF_TICK = 1000 / 120;
const SLOT = { x: 5, y: -1.1 }; // where the preview is, in cells
const TOP = -0.3; // the card's edge, in cells
const GAP = config.look.pieceGap.value;
const LAND = 13 * 48; // the first piece, an I, touches down
const LOCK = 14 * 48;

function play(
	start: Game,
	ticks: number,
	keys: (tick: number) => { shift?: Shift; spin?: Spin } = () => ({}),
) {
	let game = start;
	const motion = new PieceMotion(game);
	const injection = new Injection(game);
	const frames = [];
	for (let tick = 0; tick < ticks; tick++) {
		for (const part of [0, 0.5]) {
			const view = { config, part, elapsedMs: HALF_TICK, lessMotion: false };
			const wayInMs = injection.wayInMs(game, config);
			const drawn = motion.draw(game, { ...view, wayInMs });
			const place = { drawn, slot: SLOT, top: TOP };
			const injected = injection.draw(game, { ...view, ...place });
			frames.push({ ...injected, drawn, game, tick, part });
		}
		const { shift = 0, spin = 0 } = keys(tick);
		const before = game;
		game = stepGame(game, null, shift, spin);
		motion.tick(before, game, null, shift, config);
		injection.tick(before, game);
	}
	return frames;
}
type Frame = ReturnType<typeof play>[number];

function box({ flight, drawn, game }: Frame) {
	if (!game.piece) throw new Error("no piece in play");
	const placed = { ...(flight ?? drawn), about: drawn.about };
	return drawnBox(pieceOnBoard(game.piece), placed, GAP);
}

describe.each(PIECE_TYPES)("%s is injected", (type) => {
	const frames = play(startGame(RULES, ["I", type]), LOCK + 40);
	const between = (from: number, to: number) =>
		frames.filter(({ tick }) => tick >= from && tick < to);

	test("it starts once the landed piece has settled, and not before", () => {
		for (const { waiting } of between(LAND - 60, LAND + 18))
			expect(waiting.lift).toBe(0);
		// Within half a second of touching down, it's on its way.
		const soon = between(LAND, LAND + 30).map(({ waiting }) => waiting.lift);
		expect(Math.max(...soon)).toBeGreaterThan(0.05);
	});

	test("it rises while shrinking", () => {
		const waits = between(LAND, LOCK).map(({ waiting }) => waiting);
		expect(Math.max(...waits.map(({ lift }) => lift))).toBeGreaterThan(0.6);
		expect(Math.min(...waits.map(({ width }) => width))).toBeLessThan(0.7);
	});

	test("it fades out of sight above the board, with no jump", () => {
		const waits = between(LAND, LOCK).map(({ waiting }) => waiting);
		const fades: number[] = [];
		for (const { shows } of waits) {
			if (typeof shows === "string") continue;
			expect(shows.line).toBeLessThan(TOP - 0.6);
			fades.push(shows.fade);
		}
		expect(fades[0]).toBeLessThan(0.1);
		expect(Math.max(...fades)).toBeGreaterThan(0.4);
		for (let i = 1; i < fades.length; i++) {
			const change = (fades[i] ?? 0) - (fades[i - 1] ?? 0);
			expect(Math.abs(change)).toBeLessThan(0.18);
		}
		for (let i = 1; i < waits.length; i++) {
			const now = waits[i];
			const last = waits[i - 1];
			if (!now || !last || now.shows === "nowhere") continue;
			expect(Math.abs(now.lift - last.lift)).toBeLessThan(0.3);
			expect(Math.abs(now.width - last.width)).toBeLessThan(0.05);
		}
	});

	test("it's out of sight a little while before the lock", () => {
		const hidden = between(LAND, LOCK).filter(
			({ waiting }) => waiting.shows === "nowhere",
		);
		expect(hidden.length * HALF_TICK).toBeGreaterThanOrEqual(130);
	});

	test("at the lock it's coming out at once: no more waiting", () => {
		for (const { shows } of between(LOCK, LOCK + 10))
			expect(shows).not.toBe("nowhere");
		const inBy = between(LOCK + 11, LOCK + 12)[0];
		expect(inBy?.flight).toBeNull();
		expect(inBy?.shows).toBe("board");
	});

	test("it comes out of the top line, fading in, with no pop", () => {
		const out = frames.filter(({ tick, flight }) => tick >= LOCK && flight);
		const first = out[0];
		if (!first) throw new Error("no flight");
		expect(Math.abs(box(first).bottom - TOP)).toBeLessThan(0.25);
		const fades = out.map(({ shows }) =>
			typeof shows === "string" ? 0 : shows.fade,
		);
		expect(fades[0]).toBeGreaterThan(0.4);
		expect(fades.at(-1)).toBeLessThan(0.1);
		for (let i = 1; i < out.length; i++) {
			const down =
				box(out[i] as Frame).bottom - box(out[i - 1] as Frame).bottom;
			expect(down).toBeGreaterThan(-0.02);
			expect(down).toBeLessThan(0.45);
		}
	});

	test("the one after grows in once it's on its way", () => {
		expect(between(LOCK, LOCK + 1)[0]?.waiting.width).toBe(0);
		expect(between(LOCK + 30, LOCK + 31)[0]?.waiting.width).toBeCloseTo(1);
	});
});

describe("around the injection", () => {
	test("the first piece of a game rises out of the preview too", () => {
		const frames = play(startGame(RULES, ["T", "I"]), 30);
		expect(frames[0]?.waiting.type).toBe("T");
		expect(frames[0]?.shows).toBe("nowhere");
		expect(frames.some(({ waiting }) => waiting.lift > 0.2)).toBe(true);
		expect(frames.at(-1)?.waiting.type).toBe("I");
		expect(frames.at(-1)?.shows).toBe("board");
	});

	test("slid off, it winds back with no jump", () => {
		// The O lands on a post. Slid off just before the lock, it falls on.
		const post = [10, 11, 12, 13].map((y) => ({ x: 5, y }));
		const start = { ...startGame(RULES, ["O", "T"]), bodies: [post] };
		const slide = 8 * 48 + 30;
		const frames = play(start, slide + 40, (tick) => ({
			shift: tick === slide ? -1 : 0,
		}));
		const before = frames.find(({ tick }) => tick === slide);
		const after = frames.find(({ tick }) => tick === slide + 1);
		if (!before || !after) throw new Error("no slide");
		expect(before.waiting.lift, "it hadn't started").toBeGreaterThan(0.1);
		expect(canFall(after.game), "it didn't slide off").toBe(true);
		const back = frames.filter(({ tick }) => tick >= slide);
		for (let i = 1; i < back.length; i++) {
			const now = back[i]?.waiting.lift ?? 0;
			expect(Math.abs(now - (back[i - 1]?.waiting.lift ?? 0))).toBeLessThan(
				0.2,
			);
		}
		expect(frames.at(-1)?.waiting.lift).toBe(0);
		expect(frames.at(-1)?.waiting.shows).toBe("all");
	});

	test("if the board will be full, nothing winds up", () => {
		const frames = play(startGame(RULES), 57 * 48);
		const ending = frames.filter(
			({ game }) => game.piece && !canFall(game) && !nextAppears(game),
		);
		expect(ending.length).toBeGreaterThan(0);
		for (const { waiting } of ending) expect(waiting.lift).toBeLessThan(0.05);
	});

	test("what's promised to appear is what appears", () => {
		let game = startGame(RULES);
		while (game.piece) {
			const promised = nextAppears(game);
			const before = game;
			game = stepGame(game);
			if (game.bodies !== before.bodies) expect(game.piece).toEqual(promised);
		}
	});

	test("moved and turned on the way in, it doesn't pop", () => {
		for (const type of PIECE_TYPES) {
			const frames = play(startGame(RULES, ["I", type]), LOCK + 30, (tick) => ({
				shift: tick === LOCK + 2 || tick === LOCK + 8 ? 1 : 0,
				spin: tick === LOCK + 4 ? 1 : 0,
			})).filter(({ tick }) => tick >= LOCK);
			for (let i = 1; i < frames.length; i++) {
				const now = box(frames[i] as Frame);
				const last = box(frames[i - 1] as Frame);
				for (const key of ["left", "right", "top", "bottom"] as const)
					expect(Math.abs(now[key] - last[key]), type).toBeLessThan(0.75);
			}
		}
	});

	test("in 100 random games it's never drawn over a body", () => {
		let seed = 17;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		let covered = "";
		let flights = 0;
		for (let run = 0; run < 100 && !covered; run++) {
			const rules = { ...RULES, ticksPerRow: 8, softDrop: 8 };
			const frames = play(startGame(rules), 1100, () => ({
				shift: next(5) ? 0 : next(2) ? 1 : -1,
				spin: next(11) ? 0 : 1,
			}));
			for (const { flight, drawn, game, tick } of frames) {
				if (!flight || !game.piece) continue;
				flights++;
				const placed = { ...flight, about: drawn.about };
				if (!isClear(pieceOnBoard(game.piece), game.bodies, placed, GAP))
					covered = `run ${run}, tick ${tick}`;
			}
		}
		expect(covered).toBe("");
		expect(flights).toBeGreaterThan(500);
	});
});
