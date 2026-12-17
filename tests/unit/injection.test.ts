import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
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
			const view = { config, part, elapsedMs: TICK / 2, lessMotion: false };
			const drawn = motion.draw(game, view);
			const injected = injection.draw(game, { ...view, drawn, slot: SLOT });
			frames.push({ ...injected, drawn, game, tick });
		}
		const { shift = 0, spin = 0 } = keys(tick);
		const before = game;
		game = stepGame(game, null, shift, spin);
		motion.tick(before, game, null, shift, config);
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
