import { describe, expect, test } from "vitest";
import { withTestTetrominoes } from "../../src/app/test-board";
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
import { entryWaitMs, Injection } from "../../src/render/motion/injection";
import { LineClear } from "../../src/render/motion/line-clear";
import { PieceMotion } from "../../src/render/motion/piece-motion";

// Designer, 2026-12-18: all of it fades as it shrinks, "like it's going back into a
// fog", and fades in as it grows: no line. 2026-12-17: "There should be not much more waiting after the pieces have stabilized. So
// it should already start to animate".
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
const HALF_TICK = 1000 / 120;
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
			const place = { drawn, top: TOP };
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

	test("solid on the way up, it fades only as it goes back down, with no jump", () => {
		const waits = between(LAND, LOCK).map(({ waiting }) => waiting);
		expect(waits[0]?.opacity).toBe(1);
		expect(waits.at(-1)?.opacity).toBe(0);
		const top = Math.max(...waits.map(({ lift }) => lift));
		const peak = waits.findIndex(({ lift }) => lift === top);
		expect(top).toBeGreaterThan(0.6);
		for (const { opacity } of waits.slice(0, peak))
			expect(opacity).toBeCloseTo(1, 1);
		for (let i = peak + 1; i < waits.length; i++)
			if ((waits[i]?.opacity ?? 0) > 0)
				expect(waits[i]?.lift).toBeLessThanOrEqual(waits[i - 1]?.lift ?? 0);
		for (let i = 1; i < waits.length; i++) {
			const now = waits[i];
			const last = waits[i - 1];
			if (!now || !last) continue;
			expect(now.opacity).toBeLessThanOrEqual(last.opacity);
			expect(last.opacity - now.opacity).toBeLessThan(0.1);
			if (now.opacity === 0) continue;
			expect(Math.abs(now.lift - last.lift)).toBeLessThan(0.3);
			expect(Math.abs(now.width - last.width)).toBeLessThan(0.05);
		}
	});

	test("it's out of sight a little while before the lock", () => {
		const hidden = between(LAND, LOCK).filter(
			({ waiting }) => waiting.opacity === 0,
		);
		expect(hidden.length * HALF_TICK).toBeGreaterThanOrEqual(130);
	});

	test("at the lock it's coming out at once: no more waiting", () => {
		for (const { opacity, tick, part } of between(LOCK, LOCK + 10))
			if (tick > LOCK || part > 0) expect(opacity).toBeGreaterThan(0);
		// The first whole tick after it has come in and bounced.
		const { enterTime, injectBounceTime } = config.motion;
		const whole = enterTime.value + injectBounceTime.value;
		const end = LOCK + Math.ceil((whole * 60) / 1000);
		const inBy = between(end, end + 1)[0];
		expect(inBy?.flight).toBeNull();
		expect(inBy?.opacity).toBe(1);
	});

	// Designer, 2026-12-21: only its bottom part comes in first, cut by the edge.
	test("it comes in from the top line, fading in as it grows, cut by the board's edge", () => {
		const out = frames.filter(({ tick, flight }) => tick >= LOCK && flight);
		const first = out[0];
		if (!first) throw new Error("no flight");
		expect(Math.abs(box(first).bottom - TOP)).toBeLessThan(0.25);
		// No soft line: the edge cuts it, so its bottom shows first.
		expect(out.every(({ soft }) => soft === null)).toBe(true);
		expect(box(first).top).toBeLessThan(0);
		expect(
			out.some((frame) => box(frame).top < 0 && box(frame).bottom > 0.2),
		).toBe(true);
		const seen = out.map(({ opacity }) => opacity);
		expect(seen[0]).toBeLessThan(0.1);
		expect(seen.at(-1)).toBeGreaterThan(0.9);
		for (let i = 1; i < seen.length; i++) {
			const change = (seen[i] ?? 0) - (seen[i - 1] ?? 0);
			expect(change).toBeGreaterThanOrEqual(0);
			expect(change).toBeLessThan(0.15);
		}
		// On the way in: after it, the bounce takes its bottom back up.
		for (let i = 1; i < out.length; i++) {
			const down =
				box(out[i] as Frame).bottom - box(out[i - 1] as Frame).bottom;
			expect(down).toBeGreaterThan(-0.02);
			expect(down).toBeLessThan(0.45);
		}
	});

	// Designer, 2026-12-18: "a little bit bigger and bounce back".
	test("it gets a little too big and settles back, with no jump", () => {
		const tall = frames.flatMap(({ tick, flight }) =>
			tick >= LOCK && flight ? [flight.height] : [],
		);
		const most = Math.max(...tall);
		expect(most).toBeGreaterThan(1.05);
		expect(Math.min(...tall.slice(tall.indexOf(most)))).toBeLessThan(0.99);
		expect(tall.at(-1)).toBeCloseTo(1, 1);
		for (let i = 1; i < tall.length; i++)
			expect(Math.abs((tall[i] ?? 0) - (tall[i - 1] ?? 0))).toBeLessThan(0.1);
	});

	test("the one after grows in once it's on its way", () => {
		expect(between(LOCK, LOCK + 1)[0]?.waiting.width).toBe(0);
		expect(between(LOCK + 30, LOCK + 31)[0]?.waiting.width).toBeCloseTo(1);
	});
});

describe("around the injection", () => {
	// Designer, 2026-12-21: the first piece's intro was squeezed to half the
	// time of a normal one: now it plays whole, and the game waits for it.
	test("the first piece plays its whole intro before the game starts, then comes out at once", () => {
		const game = startGame(RULES, ["T", "I"]);
		const injection = new Injection(game);
		const motion = new PieceMotion(game);
		const length = injection.introMs(game, config);
		const lead = Math.min(
			config.motion.injectRiseTime.value +
				config.motion.injectGoIn.value +
				config.motion.injectHidden.value,
			(RULES.ticksPerRow * (1000 / 60) * config.motion.injectLead.value) / 100,
		);
		expect(length).toBeCloseTo(lead);
		const view = { config, part: 0, elapsedMs: HALF_TICK, lessMotion: false };
		const seen = [];
		for (let ms = 0; ms < length; ms += 8) {
			const drawn = motion.draw(game, {
				...view,
				wayInMs: injection.wayInMs(game, config),
			});
			seen.push(
				injection.draw(game, { ...view, drawn, top: TOP, introMs: ms }),
			);
		}
		expect(seen.every((f) => f.opacity === 0 && f.flight === null)).toBe(true);
		expect(seen[0]?.waiting.type).toBe("T");
		expect(seen.some(({ waiting }) => waiting.lift > 0.2)).toBe(true);
		// Then the game runs, and it comes out from the top line with no more wait.
		const frames = play(game, 30);
		expect(frames[0]?.waiting.type).toBe("I");
		expect(frames.some(({ flight }) => flight)).toBe(true);
		expect(frames.at(-1)?.opacity).toBe(1);
	});

	// Designer, 2026-12-21: after a line the next piece starts to come in as the
	// landed piece starts to inflate, not as it reaches the bottom.
	test("after a line the next piece waits in the box for the hold, then plays its entry", () => {
		const HOLD = 400;
		let game = withTestTetrominoes(
			startGame(
				{
					columns: 10,
					rows: 7,
					ticksPerRow: 48,
					softDrop: 20,
					hiddenRows: 2,
					maxLifts: 15,
				},
				["I", "I", "I"],
			),
			"base",
		);
		const motion = new PieceMotion(game);
		const injection = new Injection(game);
		const clearing = new LineClear();
		const before = game;
		game = stepGame(game, null, 0, 0, true);
		motion.tick(before, game, null, 0, config);
		injection.tick(before, game);
		clearing.tick(before, game);
		expect(game.lines).toBe(1);
		const wobble = config.motion.clearWobble.value;
		expect(clearing.inflatesAfterMs(game, config)).toBeCloseTo(
			config.motion.slamTime.value + wobble / 2,
		);
		const seen = [];
		for (let tick = 0; tick < 70; tick++) {
			const view = {
				config,
				part: 0,
				elapsedMs: 1000 / 60,
				lessMotion: false,
				holdMs: HOLD,
			};
			const drawn = motion.draw(game, {
				...view,
				wayInMs: injection.wayInMs(game, config, HOLD),
			});
			seen.push({
				...injection.draw(game, { ...view, drawn, top: TOP }),
				ms: tick * (1000 / 60),
			});
			const b = game;
			game = stepGame(game, null, 0, 0);
			motion.tick(b, game, null, 0, config);
			injection.tick(b, game);
		}
		// Nothing moves in the box, and the piece is unseen, until the hold is over.
		const waiting = seen.filter(({ ms }) => ms < HOLD - 20);
		expect(waiting.every(({ waiting }) => waiting.lift === 0)).toBe(true);
		expect(waiting.every(({ opacity }) => opacity === 0)).toBe(true);
		expect(waiting[0]?.waiting.type).toBe("I");
		// Then it rises, and later flies in.
		expect(seen.some(({ waiting }) => waiting.lift > 0.2)).toBe(true);
		expect(seen.some(({ flight }) => flight)).toBe(true);
	});

	test("how long a piece after a line is still on its way in past one step", () => {
		const stepMs = 800;
		const { motion } = config;
		// It comes in at once: nothing is left over.
		expect(entryWaitMs(stepMs, motion, 0)).toBe(0);
		// The later the landed piece inflates, the longer, ms for ms.
		const a = entryWaitMs(stepMs, motion, 400);
		const b = entryWaitMs(stepMs, motion, 500);
		expect(b - a).toBeCloseTo(100);
		expect(a).toBeGreaterThan(0);
	});

	// Designer, 2026-12-21: when the game is lost the piece above the board
	// vanished before the board started again. It stays.
	test("once the game is lost the next piece stays shown", () => {
		const frames = play(startGame({ ...RULES, rows: 3 }, ["I", "O"]), 700);
		const lost = frames.filter(({ game }) => game.piece === null);
		expect(lost.length).toBeGreaterThan(10);
		const shown = lost.map(({ waiting }) => waiting.type);
		expect(shown.every((type) => type !== null)).toBe(true);
		expect(new Set(shown).size).toBe(1);
		expect(lost.every(({ waiting }) => waiting.opacity === 1)).toBe(true);
	});

	// Designer, 2026-12-18: at the top, the entry's bounce doubled the landing squash.
	test("resting as it enters, it squashes once, like any landing", () => {
		const start = startGame(RULES, ["O", "T"]);
		if (!start.piece) throw new Error("no piece");
		const under = pieceOnBoard(start.piece).map(({ x, y }) => ({
			x,
			y: y + 2,
		}));
		const frames = play({ ...start, bodies: [under] }, 40);
		expect(canFall({ ...start, bodies: [under] })).toBe(false);
		const flying = frames.filter(({ flight }) => flight);
		expect(flying.length).toBeGreaterThan(0);
		for (const { flight, drawn } of flying)
			expect((flight?.height ?? 0) / drawn.height).toBeLessThanOrEqual(1.001);
	});

	// Designer, 2026-12-18: on the last piece the entry and the landing "need to
	// properly combo together", not end in a sudden squash.
	test("resting as it enters, one soft squash flows out of the entry", () => {
		const start = startGame({ ...RULES, rows: 3 }, ["I", "O"]);
		const frames = play(start, 3 * 48 + 45).filter(
			({ game }) => game.bodies.length === 1,
		);
		const heights = frames.map(({ drawn }) => drawn.height);
		expect(Math.max(...heights), "it stretches first").toBeLessThan(1.02);
		expect(Math.min(...heights), "no squash").toBeLessThan(0.93);
		for (let i = 1; i < heights.length; i++)
			expect(Math.abs((heights[i] ?? 0) - (heights[i - 1] ?? 0))).toBeLessThan(
				0.012,
			);
		const first = frames.find(({ drawn }) => drawn.height < 0.99);
		expect(first?.flight, "it waits for the entry to end").not.toBeNull();
		expect(heights.at(-1)).toBeCloseTo(1);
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
		expect(frames.at(-1)?.waiting.opacity).toBe(1);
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
