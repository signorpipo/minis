import { describe, expect, test } from "vitest";
import { type Config, config } from "../../src/config";
import {
	type Game,
	pieceOnBoard,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES, pieceCells } from "../../src/core/pieces";
import { drawnBox, isClear } from "../../src/render/motion/clearance";
import { Injection } from "../../src/render/motion/injection";
import { PieceMotion } from "../../src/render/motion/piece-motion";

// Designer, 2026-12-17: "it sort of like squish a little bit up, then go down and
// enlarge as it appears in the grid. So it feels like it's injected inside."
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
const TICK = 1000 / 60;
const SLOT = { x: 5, y: -1.1 }; // where the preview is, in cells
const GAP = config.look.pieceGap.value;
const TOP = -0.3; // the card's edge, in cells
const { motion: defaults } = config;
/** The config with one of the injections to compare. */
const way = (value: number): Config => ({
	...config,
	motion: { ...defaults, injectStyle: { ...defaults.injectStyle, value } },
});
const UP_AND_HIDE = way(1);
const SINK = way(3);

function play(
	start: Game,
	ticks: number,
	keys: (tick: number) => { shift?: Shift; spin?: Spin } = () => ({}),
	used: Config = SINK,
) {
	let game = start;
	const motion = new PieceMotion(game);
	const injection = new Injection(game);
	const frames = [];
	for (let tick = 0; tick < ticks; tick++) {
		for (const part of [0, 0.5]) {
			const view = {
				config: used,
				part,
				elapsedMs: TICK / 2,
				lessMotion: false,
			};
			const drawn = motion.draw(game, view);
			const injected = injection.draw(game, {
				...view,
				drawn,
				slot: SLOT,
				top: TOP,
			});
			frames.push({ ...injected, drawn, game, tick });
		}
		const { shift = 0, spin = 0 } = keys(tick);
		const before = game;
		game = stepGame(game, null, shift, spin);
		motion.tick(before, game, null, shift, used);
		injection.tick(before, game);
	}
	return frames;
}

function box(frame: ReturnType<typeof play>[number]) {
	const { flight, drawn, game } = frame;
	if (!game.piece) throw new Error("no piece in play");
	const placed = { ...(flight ?? drawn), about: drawn.about };
	return drawnBox(pieceOnBoard(game.piece), placed, GAP);
}

describe.each(PIECE_TYPES)("%s is injected", (type) => {
	const frames = play(startGame(RULES, [type]), 30);
	const cells = pieceCells(type, 0);
	const size = (key: "x" | "y") => {
		const all = cells.map((cell) => cell[key]);
		return Math.max(...all) - Math.min(...all) + 1 - GAP / 100;
	};

	test("it sets off from the preview, at half size", () => {
		const first = frames[0];
		if (!first?.flight) throw new Error("no flight");
		const { left, right, top, bottom } = box(first);
		expect(Math.abs((left + right) / 2 - SLOT.x)).toBeLessThan(0.15);
		expect(Math.abs((top + bottom) / 2 - SLOT.y)).toBeLessThan(0.15);
		expect((right - left) / size("x")).toBeCloseTo(0.5, 1);
		expect((bottom - top) / size("y")).toBeGreaterThan(0.45);
		expect((bottom - top) / size("y")).toBeLessThan(0.6);
	});

	test("it only goes down, growing, and gets there with no pop", () => {
		let last = box(frames[0] as (typeof frames)[number]);
		for (const frame of frames.filter(({ tick }) => tick <= 15)) {
			const now = box(frame);
			expect(now.bottom).toBeGreaterThanOrEqual(last.bottom - 0.02);
			for (const key of ["left", "right", "top", "bottom"] as const)
				expect(Math.abs(now[key] - last[key])).toBeLessThan(0.4);
			last = now;
		}
		expect(
			frames.filter(({ tick }) => tick >= 16).every((f) => !f.flight),
		).toBe(true);
	});
});

describe("around the injection", () => {
	// The first piece locks when its 14th drop fails.
	const lock = 14 * 48;
	const frames = play(startGame(RULES, ["I", "T"]), lock + 40);

	test("the preview sinks just before, and never rises", () => {
		for (const { waiting, tick } of frames.filter(({ tick }) => tick < lock)) {
			expect(waiting.lift).toBeLessThanOrEqual(0);
			if (tick > 30 && tick < lock - 10)
				expect(waiting.lift).toBeGreaterThan(-0.001);
		}
		const last = frames.filter(({ tick }) => tick < lock).at(-1)?.waiting;
		expect(last?.lift).toBeLessThan(-0.05);
	});

	// Designer, 2026-12-17: "a bit of not super smooth movement when it's injected".
	test.each(PIECE_TYPES)(
		"%s goes from preview to grid in one movement",
		(type) => {
			const all = play(startGame(RULES, ["I", type]), lock + 16);
			const ys = pieceCells(type, 0).map(({ y }) => y);
			const span = Math.max(...ys) - Math.min(...ys) + 1 - GAP / 100;
			const path = all
				.filter(({ tick }) => tick >= lock - 8)
				.map((frame) => {
					if (frame.tick >= lock) {
						const { top, bottom } = box(frame);
						return { y: (top + bottom) / 2, tall: bottom - top };
					}
					const { lift, height } = frame.waiting;
					return { y: SLOT.y - lift, tall: 0.5 * span * height };
				});
			const at = 2 * 8; // the frame it sets off
			for (let i = 1; i <= at + 14; i++) {
				const now = path[i];
				const last = path[i - 1];
				const before = path[i - 2];
				if (!now || !last) throw new Error("a frame is missing");
				expect(now.y - last.y, `frame ${i} goes back up`).toBeGreaterThan(
					-0.01,
				);
				expect(
					Math.abs(now.tall - last.tall),
					`frame ${i} changes size at once`,
				).toBeLessThan(0.07);
				if (!before) continue;
				const change = now.y - 2 * last.y + before.y;
				expect(
					Math.abs(change),
					`frame ${i} changes speed at once`,
				).toBeLessThan(0.05);
			}
			// It doesn't hang where it sets off.
			const set = (i: number) => path[i]?.y ?? 0;
			expect(set(at + 8) - set(at)).toBeGreaterThan(0.2);
		},
	);

	test("the piece leaves as squished as the preview was", () => {
		const after = frames.find(({ tick }) => tick === lock);
		if (!after?.flight) throw new Error("no flight");
		expect(after.flight.height).toBeLessThan(0.48);
		expect(after.flight.width).toBeGreaterThan(0.5);
	});

	test("the one after grows in once it has left", () => {
		const at = (tick: number) =>
			frames.find((frame) => frame.tick === tick)?.waiting.width;
		expect(at(lock)).toBe(0);
		expect(at(lock + 30)).toBeCloseTo(1);
	});

	test("moved and turned on the way in, it doesn't pop", () => {
		for (const type of PIECE_TYPES) {
			const moved = play(startGame(RULES, [type]), 30, (tick) => ({
				shift: tick === 3 || tick === 10 ? 1 : 0,
				spin: tick === 5 ? 1 : 0,
			}));
			for (let i = 1; i < moved.length; i++) {
				const now = box(moved[i] as (typeof moved)[number]);
				const last = box(moved[i - 1] as (typeof moved)[number]);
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
			const played = play(startGame(rules), 1100, () => ({
				shift: next(5) ? 0 : next(2) ? 1 : -1,
				spin: next(11) ? 0 : 1,
			}));
			for (const { flight, drawn, game, tick } of played) {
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

// Designer, 2026-12-17: "becoming smaller while going up, and then inserting behind an
// invisible padding [...] more higher, so the piece disappears for a little bit more".
describe.each(PIECE_TYPES)("test 1, %s", (type) => {
	const lock = 14 * 48;
	const frames = play(
		startGame(RULES, ["I", type]),
		lock + 30,
		undefined,
		UP_AND_HIDE,
	);
	const waits = frames.filter(({ tick }) => tick < lock);
	const flies = frames.filter(({ tick, flight }) => tick >= lock && flight);

	test("just before, it rises while getting smaller", () => {
		const last = waits.at(-1)?.waiting;
		expect(last?.lift).toBeGreaterThan(0.2);
		expect(last?.width).toBeLessThan(0.75);
		expect(last?.height).toBeLessThan(0.75);
	});

	test("it sets off where and as small as it was", () => {
		const first = flies[0];
		const last = waits.at(-1)?.waiting;
		if (!first || !last) throw new Error("no flight");
		const { top, bottom, left, right } = box(first);
		expect(Math.abs((top + bottom) / 2 - (SLOT.y - last.lift))).toBeLessThan(
			0.1,
		);
		const xs = pieceCells(type, 0).map(({ x }) => x);
		const span = Math.max(...xs) - Math.min(...xs) + 1 - GAP / 100;
		expect((right - left) / span).toBeLessThan(0.5 * 0.8);
	});

	test("it vanishes above the board, smoothly, with nothing cut off", () => {
		const above = flies.filter(
			({ shows }) => typeof shows !== "string" && "above" in shows,
		);
		const line = above[0]?.shows as { above: number };
		// Higher than before (designer, 2026-12-17: "a little bit higher").
		expect(line.above).toBeLessThan(TOP - 0.6);
		expect(line.above).toBeLessThan(TOP);
		const last = box(above.at(-1) as (typeof flies)[number]);
		// Nearly all past the line by the time it's nowhere.
		expect(line.above - last.top).toBeLessThan(0.3);
		for (let i = 1; i < above.length; i++) {
			const now = box(above[i] as (typeof flies)[number]).bottom;
			const before = box(above[i - 1] as (typeof flies)[number]).bottom;
			expect(now - before).toBeGreaterThan(-0.01);
			expect(now - before).toBeLessThan(0.3);
		}
	});

	test("out of sight for a little while, then out from under the padding", () => {
		const hidden = flies.filter(({ shows }) => shows === "nowhere");
		expect(hidden.length * (TICK / 2)).toBeGreaterThanOrEqual(140);
		const inside = flies.filter(
			({ shows }) => typeof shows !== "string" && "below" in shows,
		);
		expect(box(inside[0] as (typeof flies)[number]).bottom).toBeLessThan(0.3);
		for (let i = 1; i < inside.length; i++) {
			const now = box(inside[i] as (typeof flies)[number]);
			const before = box(inside[i - 1] as (typeof flies)[number]);
			expect(now.bottom - before.bottom).toBeGreaterThan(-0.02);
			expect(now.bottom - before.bottom).toBeLessThan(0.4);
		}
	});
});

test.each([1, 2])("test %i never shows the piece over a body", (style) => {
	let seed = 19;
	const next = (below: number): number => {
		seed = (seed * 16807) % 2147483647;
		return seed % below;
	};
	let covered = "";
	for (let run = 0; run < 60 && !covered; run++) {
		const rules = { ...RULES, ticksPerRow: 10, softDrop: 10 };
		const keys = () => ({
			shift: (next(5) ? 0 : next(2) ? 1 : -1) as Shift,
			spin: (next(11) ? 0 : 1) as Spin,
		});
		for (const frame of play(startGame(rules), 1100, keys, way(style))) {
			const { flight, shows, drawn, game, tick } = frame;
			if (!flight || !game.piece) continue;
			if (shows === "nowhere") continue;
			if (typeof shows !== "string" && "above" in shows) continue;
			const placed = { ...flight, about: drawn.about };
			if (!isClear(pieceOnBoard(game.piece), game.bodies, placed, GAP))
				covered = `run ${run}, tick ${tick}`;
		}
	}
	expect(covered).toBe("");
});

test.each(PIECE_TYPES)("%s fades into hiding and back, with no pop", (type) => {
	const lock = 14 * 48;
	const frames = play(
		startGame(RULES, ["I", type]),
		lock + 30,
		undefined,
		UP_AND_HIDE,
	)
		.filter(({ tick, flight }) => tick >= lock && flight)
		.map(({ shows }) => shows);
	const going: number[] = [];
	const coming: number[] = [];
	for (const shows of frames) {
		if (typeof shows === "string") continue;
		if ("above" in shows) going.push(shows.fade);
		else coming.push(shows.below);
	}
	// None as it sets off, soft where it vanishes and comes out, none as it's in.
	expect(going[0]).toBeLessThan(0.05);
	expect(Math.max(...going)).toBeGreaterThan(0.4);
	expect(coming[0]).toBeGreaterThan(0.4);
	expect(coming.at(-1)).toBeLessThan(0.06);
	for (const fades of [going, coming]) {
		for (let i = 1; i < fades.length; i++)
			expect(Math.abs((fades[i] ?? 0) - (fades[i - 1] ?? 0))).toBeLessThan(
				0.18,
			);
	}
});
