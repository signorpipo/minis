import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	canFall,
	type Game,
	pieceOnBoard,
	type Shift,
	startGame,
	stepGame,
} from "../../src/core/game";
import { PIECE_TYPES } from "../../src/core/pieces";
import { Keys } from "../../src/input/keys";
import { Slam } from "../../src/render/motion/fall/slam";
import { drawnBox, isClear } from "../../src/render/motion/piece/clearance";
import { Injection } from "../../src/render/motion/piece/injection";
import { PieceMotion } from "../../src/render/motion/piece/piece-motion";

// PLAN.md, feature 8. Designer, 2026-12-18: "go with a hard drop".
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
const GAP = config.look.pieceGap.value;
const slam = (game: Game, shift: Shift = 0): Game =>
	stepGame(game, null, shift, 0, true);

describe("hard drop", () => {
	test("in the same tick the piece is where falling would end, and locked", () => {
		let game = startGame(RULES);
		let moves = 0;
		while (game.piece) {
			// Off to a side or two first, so the pile gets uneven.
			const shift = ((moves * 7) % 3) - 1;
			for (let i = 0; i < (moves * 5) % 6; i++)
				game = stepGame(game, null, shift as Shift);
			if (!game.piece) break;
			let down = game.piece;
			while (canFall({ ...game, piece: down }))
				down = { ...down, y: down.y + 1 };
			const rows = down.y - game.piece.y;
			const after = slam(game);
			expect(after.bodies.at(-1)).toEqual(pieceOnBoard(down));
			expect(after.bodies).toHaveLength(game.bodies.length + 1);
			expect(after.slam).toBe(rows);
			game = after;
			moves++;
		}
		expect(moves).toBeGreaterThan(5);
	});

	test("it says so for one tick only", () => {
		const after = slam(startGame(RULES));
		expect(after.slam).toBeGreaterThan(0);
		expect(stepGame(after).slam).toBeNull();
	});

	test("a move in the same tick comes first", () => {
		const game = startGame(RULES, ["O"]);
		const after = slam(game, -1);
		expect(after.bodies[0]?.[0]?.x).toBe(
			(pieceOnBoard(game.piece as NonNullable<Game["piece"]>)[0]?.x ?? 0) - 1,
		);
	});
});

describe("Space", () => {
	const press = (source: EventTarget, type: string, more = {}) =>
		source.dispatchEvent(
			Object.assign(new Event(type, { cancelable: true }), {
				code: "Space",
				repeat: false,
				...more,
			}),
		);

	test("drops once, however long it is held", () => {
		const source = new EventTarget();
		const keys = new Keys(source, 10, 3);
		press(source, "keydown");
		press(source, "keydown", { repeat: true });
		expect(keys.slam()).toBe(true);
		press(source, "keydown", { repeat: true });
		expect(keys.slam()).toBe(false);
	});

	test("two quick presses are two drops, and leaving the window forgets", () => {
		const source = new EventTarget();
		const keys = new Keys(source, 10, 3);
		press(source, "keydown");
		press(source, "keyup");
		press(source, "keydown");
		expect([keys.slam(), keys.slam(), keys.slam()]).toEqual([
			true,
			true,
			false,
		]);
		press(source, "keydown");
		source.dispatchEvent(new Event("blur"));
		expect(keys.slam()).toBe(false);
	});
});

/** Plays on, slamming at the given ticks, and collects what is drawn. */
function play(start: Game, ticks: number, at: readonly number[]) {
	let game = start;
	const motion = new PieceMotion(game);
	const injection = new Injection(game);
	const slams = new Slam();
	const frames = [];
	for (let tick = 0; tick < ticks; tick++) {
		for (const part of [0, 0.5]) {
			const view = { config, part, elapsedMs: 1000 / 120, lessMotion: false };
			const wayInMs = injection.wayInMs(game, config);
			const drawn = motion.draw(game, { ...view, wayInMs });
			const injected = injection.draw(game, { ...view, drawn, top: -0.3 });
			const landing = slams.draw(game, view);
			frames.push({ ...injected, drawn, landing, game, tick });
		}
		const before = game;
		game = stepGame(game, null, 0, 0, at.includes(tick));
		motion.tick(before, game, null, 0, config);
		injection.tick(before, game);
		slams.tick(game);
	}
	return frames;
}

describe.each(PIECE_TYPES)("%s, hard dropped", (type) => {
	// The second one lands on the first.
	const frames = play(startGame(RULES, ["O", type, "I"]), 200, [60, 120]);
	const after = frames.filter(({ tick }) => tick > 120);
	const landing = after.flatMap((frame) =>
		frame.landing ? [{ ...frame, landing: frame.landing }] : [],
	);

	test("it travels down from where it was, then comes exactly to rest", () => {
		const lifts = landing.map(({ landing }) => landing.finishing.lift);
		const rows = after[0]?.game.slam ?? 0;
		expect(lifts[0]).toBeCloseTo(rows, 0);
		expect(Math.min(...lifts)).toBeLessThan(0.2);
		expect(landing.length).toBeGreaterThan(20);
		expect(after.at(-1)?.landing).toBeNull();
	});

	test("on the way down it covers nothing", () => {
		for (const { landing: drawn, game } of landing) {
			if (drawn.press > 0) continue; // pressing, the pile gives with it (#24)
			const { index } = drawn.finishing;
			const body = game.bodies[index] ?? [];
			const others = game.bodies.filter((_, i) => i !== index);
			expect(isClear(body, others, drawn.finishing, GAP)).toBe(true);
		}
	});

	// Designer, 2026-12-21: it enters with the whole animation like any other
	// piece: the preview rises and fades, then it flies out of the top line.
	test("the next piece plays its whole entry after it is down, then is as it is", () => {
		const next = after.filter(({ tick }) => tick < 190);
		const unseen = next.filter(({ opacity }) => opacity === 0);
		const hiddenMs = unseen.length * (1000 / 120);
		expect(hiddenMs).toBeGreaterThan(config.motion.slamTime.value + 100);
		expect(hiddenMs).toBeLessThan(500);
		expect(
			next.some(({ waiting }) => waiting.lift > 0.2),
			"the preview rises",
		).toBe(true);
		const widths = next.flatMap(({ flight, game }) =>
			flight && game.piece
				? [drawnBox(pieceOnBoard(game.piece), flight, GAP)]
				: [],
		);
		expect(widths.length).toBeGreaterThan(5);
		expect(next.at(-1)?.flight).toBeNull();
		expect(next.at(-1)?.opacity).toBe(1);
	});
});
