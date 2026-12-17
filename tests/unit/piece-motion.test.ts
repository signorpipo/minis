import { describe, expect, test } from "vitest";
import { config } from "../../src/config";
import {
	canFall,
	type Down,
	type Game,
	pieceOnBoard,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { pieceCells, TURNS } from "../../src/core/pieces";
import { isClear } from "../../src/render/motion/clearance";
import { PieceMotion } from "../../src/render/motion/piece-motion";

// Designer, 2026-12-17: quick moves gave "lots of fast squish and squash".
const RULES = {
	columns: 10,
	rows: 14,
	ticksPerRow: 48,
	softDrop: 20,
	hiddenRows: 2,
	maxLifts: 15,
};
const TICK = 1000 / 60;

interface Keys {
	readonly down?: Down;
	readonly shift?: Shift;
	readonly held?: Shift;
	readonly spin?: Spin;
}

// They start half a second in, with the piece injected and settled: a quarter second's way in.
const { injectHidden } = config.motion;
const SETTLED = {
	...config,
	motion: { ...config.motion, injectHidden: { ...injectHidden, value: 0 } },
};

/** Plays at 120 frames a second and gives every picture. */
function play(
	start: Game,
	ticks: number,
	keys: (tick: number) => Keys,
	settled = 30,
) {
	let game = start;
	const motion = new PieceMotion(game);
	const frames = [];
	for (let tick = -settled; tick < ticks; tick++) {
		const {
			down = null,
			shift = 0,
			held = 0,
			spin = 0,
		} = tick < 0 ? {} : keys(tick);
		const before = game;
		game = stepGame(game, down, shift, spin);
		motion.tick(before, game, down, held, SETTLED);
		for (const part of [0, 0.5]) {
			const drawn = motion.draw(game, {
				config: SETTLED,
				part,
				elapsedMs: TICK / 2,
				lessMotion: false,
			});
			if (tick >= 0 && game.piece) frames.push({ drawn, game, tick });
		}
	}
	return frames;
}

/** How often a value turns between growing and shrinking, ignoring tiny wobbles. */
function turns(values: readonly number[]): number {
	let count = 0;
	let way = 0;
	let anchor = values[0] ?? 0;
	for (const value of values) {
		if (Math.abs(value - anchor) < 0.02) continue;
		const now = Math.sign(value - anchor);
		if (way && now !== way) count++;
		way = now;
		anchor = value;
	}
	return count;
}

const start = () => startGame(RULES, ["T"]);

describe("quick moves are one smooth movement", () => {
	test("taps in a row squash once, at the end", () => {
		const frames = play(start(), 45, (tick) => ({
			shift: [0, 7, 14].includes(tick) ? 1 : 0,
		}));
		const during = frames.filter(({ tick }) => tick >= 4 && tick < 20);
		expect(turns(during.map(({ drawn }) => drawn.width))).toBe(0);
		expect(Math.min(...frames.map(({ drawn }) => drawn.width))).toBeLessThan(
			0.95,
		);
	});

	test("left and right quickly: no squash until it stops", () => {
		const frames = play(start(), 30, (tick) => ({
			shift: tick % 6 ? 0 : tick % 12 ? 1 : -1,
		}));
		for (const { drawn } of frames) {
			expect(Math.abs(drawn.width - 1)).toBeLessThan(0.04);
			expect(Math.abs(drawn.height - 1)).toBeLessThan(0.04);
		}
	});

	test("down and right held: calm on the way, one squash on landing", () => {
		const frames = play(start(), 60, (tick) => ({
			down: tick === 0 ? "pressed" : "held",
			shift: [1, 11, 14, 17].includes(tick) ? 1 : 0,
			held: tick >= 1 ? 1 : 0,
		}));
		const onTheWay = frames.filter(
			({ tick, game }) => tick >= 6 && (game.piece?.y ?? 0) < 12,
		);
		for (const { drawn } of onTheWay.slice(0, 24))
			expect(Math.abs(drawn.height - 1)).toBeLessThan(0.06);
		expect(turns(frames.map(({ drawn }) => drawn.height))).toBeLessThanOrEqual(
			3,
		);
		expect(Math.min(...frames.map(({ drawn }) => drawn.height))).toBeLessThan(
			0.95,
		);
	});

	test("one tap still squashes", () => {
		const frames = play(start(), 24, (tick) => ({ shift: tick ? 0 : 1 }));
		expect(Math.min(...frames.map(({ drawn }) => drawn.width))).toBeLessThan(
			0.95,
		);
	});

	test("no frame jumps, whatever the keys", () => {
		const frames = play(start(), 60, (tick) => ({
			down: tick < 3 || tick > 30 ? null : "held",
			shift: tick % 7 ? 0 : tick % 21 ? 1 : -1,
		}));
		for (let i = 1; i < frames.length; i++) {
			const a = frames[i - 1];
			const b = frames[i];
			if (!a?.game.piece || !b?.game.piece) continue;
			const across = b.game.piece.x + b.drawn.aside;
			expect(Math.abs(across - a.game.piece.x - a.drawn.aside)).toBeLessThan(
				0.4,
			);
			const down = b.game.piece.y - b.drawn.lift;
			expect(Math.abs(down - a.game.piece.y + a.drawn.lift)).toBeLessThan(0.4);
			expect(Math.abs(b.drawn.width - a.drawn.width)).toBeLessThan(0.035);
			expect(Math.abs(b.drawn.height - a.drawn.height)).toBeLessThan(0.035);
		}
	});

	test("in 100 random games the piece is never drawn over a body", () => {
		let seed = 7;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		let covered = "";
		for (let run = 0; run < 100 && !covered; run++) {
			let down: Down = null;
			let held: Shift = 0;
			const frames = play(
				startGame(RULES),
				900,
				(tick) => {
					if (tick % 20 === 0) {
						down = next(4) ? "held" : null;
						held = ([-1, 0, 1] as const)[next(3)] ?? 0;
					}
					return { down, held, shift: next(3) ? 0 : held };
				},
				0,
			);
			for (const { drawn, game, tick } of frames) {
				// While the pile gives, the piece rides on it: reaction.test.ts checks that.
				if (!game.piece || drawn.press > 0) continue;
				const cells = pieceOnBoard(game.piece);
				if (!isClear(cells, game.bodies, drawn, config.look.pieceGap.value))
					covered = `run ${run}, tick ${tick}`;
			}
		}
		expect(covered).toBe("");
	});
});

describe("every touchdown presses on what's below (#22)", () => {
	test("a Z that catches, slides off and lands again", () => {
		const under = [0, 1, 2, 3].map((x) => ({ x, y: 13 }));
		const post = [12, 13].map((y) => ({ x: 6, y }));
		let game = startGame(RULES, ["Z"]);
		if (!game.piece) throw new Error("no piece in play");
		game = { ...game, bodies: [under, post], piece: { ...game.piece, x: 4 } };
		// It's on the post after 10 drops, and slides off half a second later.
		const frames = play(
			game,
			700,
			(tick) => ({ shift: tick === 510 ? -1 : 0 }),
			0,
		);
		const second = frames.filter(
			({ game }) => game.bodies.length === 2 && game.piece?.y === 12,
		);
		expect(second.length, "it never landed again").toBeGreaterThan(20);
		const squash = second.map(
			({ drawn }) => (drawn.gives[0]?.squash ?? 0) * drawn.press,
		);
		expect(Math.max(...squash)).toBeGreaterThan(0.05);
	});

	test("in random games: each landing the piece stays on", () => {
		let seed = 11;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		const stiff: string[] = [];
		let landings = 0;
		for (let run = 0; run < 150; run++) {
			let game = startGame(RULES);
			const motion = new PieceMotion(game);
			let down: Down = null;
			let side: Shift = 0;
			let landed = -1;
			let press = 0;
			for (let tick = 0; tick < 3000 && game.piece; tick++) {
				if (tick % 25 === 0) {
					down = next(3) ? null : "held";
					side = ([-1, 0, 0, 1] as const)[next(4)] ?? 0;
				}
				const before = game;
				game = stepGame(game, down, tick % 25 === next(25) ? side : 0);
				motion.tick(before, game, down, 0, config);
				const drawn = motion.draw(game, {
					config,
					part: 0,
					elapsedMs: TICK,
					lessMotion: false,
				});
				if (!game.piece || game.bodies !== before.bodies || canFall(game)) {
					landed = -1;
					continue;
				}
				if (game.piece.y !== before.piece?.y || canFall(before)) {
					landed = tick;
					press = 0;
				} else if (game.piece.x !== before.piece.x) landed = -1; // it slid on
				if (landed < 0) continue;
				press = Math.max(press, drawn.press);
				// 0.35 s is long after the deepest point of a landing.
				if (tick - landed !== 21) continue;
				landings++;
				if (press < 0.9) stiff.push(`run ${run}, tick ${tick}: ${press}`);
			}
		}
		expect(landings).toBeGreaterThan(300);
		expect(stiff).toEqual([]);
	});
});

describe("a held arrow stretches it (designer: the idea of moving)", () => {
	// An I against the left wall, then right held: a move, a wait, then repeats.
	const run = (released = 999) => {
		let game = startGame({ ...RULES, columns: 14 }, ["I"]);
		if (!game.piece) throw new Error("no piece in play");
		game = { ...game, piece: { ...game.piece, x: 0 } };
		return play(
			game,
			70,
			(tick) => ({
				held: tick < released ? 1 : 0,
				shift:
					tick < released &&
					(tick === 0 || (tick >= 10 && (tick - 10) % 3 === 0))
						? 1
						: 0,
			}),
			0,
		);
	};

	test("long while it runs", () => {
		const running = run().filter(({ tick }) => tick >= 10 && tick < 34);
		expect(
			Math.max(...running.map(({ drawn }) => drawn.width)),
		).toBeGreaterThan(1.12);
	});

	test("it grows behind, never ahead or through a wall", () => {
		for (const { drawn, game } of run()) {
			if (!game.piece) continue;
			const xs = pieceOnBoard(game.piece).map(({ x }) => x);
			const left = Math.min(...xs);
			const right = Math.max(...xs) + 1;
			const half = ((right - left - 0.125) * drawn.width) / 2;
			const middle = (left + right) / 2 + drawn.aside;
			expect(middle - half).toBeGreaterThan(-0.07);
			expect(middle + half).toBeLessThan(right + 0.07);
		}
	});

	test("let go, it's back to its shape", () => {
		const after = run(22).filter(({ tick }) => tick >= 66);
		for (const { drawn } of after) expect(drawn.width).toBeCloseTo(1, 1);
		expect(after.at(-1)?.drawn.width).toBeLessThan(1.03);
	});

	test("a tap, or a hold shorter than the wait, doesn't stretch", () => {
		for (const released of [2, 9]) {
			const widest = Math.max(
				...run(released)
					.filter(({ tick }) => tick < 40)
					.map(({ drawn }) => drawn.width),
			);
			expect(widest).toBeLessThan(1.05);
		}
	});

	test("it comes and goes with no pop", () => {
		const frames = run(22);
		for (let i = 1; i < frames.length; i++) {
			const a = frames[i - 1];
			const b = frames[i];
			if (!a || !b) continue;
			expect(Math.abs(b.drawn.width - a.drawn.width)).toBeLessThan(0.04);
		}
	});
});

describe("turning swings round", () => {
	const once = () =>
		play(start(), 30, (tick) => ({ spin: tick === 0 ? 1 : 0 }));

	test("it starts as the old shape and ends exactly as the new", () => {
		const frames = once();
		expect(frames[0]?.drawn.angle).toBeCloseTo(-Math.PI / 2, 1);
		expect(frames.at(-1)?.drawn.angle).toBe(0);
		for (let i = 1; i < frames.length; i++) {
			const turn =
				(frames[i]?.drawn.angle ?? 0) - (frames[i - 1]?.drawn.angle ?? 0);
			expect(turn).toBeGreaterThanOrEqual(0); // one way only
			expect(turn).toBeLessThan(0.4); // and no jump, at 120 frames a second
		}
	});

	test("then one small squash", () => {
		const lowest = Math.min(...once().map(({ drawn }) => drawn.height));
		expect(lowest).toBeLessThan(0.95);
	});

	test("quick turns squash once, at the end", () => {
		const frames = play(start(), 45, (tick) => ({
			spin: [0, 7, 14].includes(tick) ? 1 : 0,
		}));
		const during = frames.filter(({ tick }) => tick >= 2 && tick < 22);
		for (const { drawn } of during)
			expect(Math.abs(drawn.height - 1)).toBeLessThan(0.05);
		expect(Math.min(...frames.map(({ drawn }) => drawn.height))).toBeLessThan(
			0.95,
		);
	});

	test("boxed in, it flows into the new shape", () => {
		let game = startGame(RULES, ["I"]);
		if (!game.piece) throw new Error("no piece in play");
		// The corners it would swing through are full.
		game = {
			...game,
			bodies: [[{ x: 3, y: 4 }], [{ x: 6, y: 4 }]],
			piece: { ...game.piece, y: 4 },
		};
		const frames = play(game, 10, (tick) => ({ spin: tick === 0 ? 1 : 0 }), 0);
		expect(frames[0]?.game.piece?.turn).toBe(1);
		for (const { drawn, game } of frames) {
			if (!game.piece) continue;
			const gap = config.look.pieceGap.value;
			expect(isClear(pieceOnBoard(game.piece), game.bodies, drawn, gap)).toBe(
				true,
			);
		}
	});

	test("in 100 random games with turns it covers no body, wall or floor", () => {
		let seed = 13;
		const next = (below: number): number => {
			seed = (seed * 16807) % 2147483647;
			return seed % below;
		};
		let wrong = "";
		let swings = 0;
		for (let run = 0; run < 100 && !wrong; run++) {
			let down: Down = null;
			let held: Shift = 0;
			const frames = play(
				startGame(RULES),
				900,
				(tick) => {
					if (tick % 20 === 0) {
						down = next(3) ? null : "held";
						held = ([-1, 0, 1] as const)[next(3)] ?? 0;
					}
					const spin = next(9) ? 0 : next(2) ? 1 : -1;
					return { down, held, spin, shift: next(4) ? 0 : held };
				},
				0,
			);
			for (const { drawn, game, tick } of frames) {
				if (!game.piece || drawn.press > 0) continue;
				if (drawn.angle !== 0) swings++;
				const cells = pieceOnBoard(game.piece);
				const gap = config.look.pieceGap.value;
				if (!isClear(cells, game.bodies, drawn, gap))
					wrong = `over a body: run ${run}, tick ${tick}`;
				// A stretch may reach a little into the card's padding, a swing may not.
				if (drawn.angle !== 0 && !isClear(cells, [], drawn, gap, game.rules))
					wrong = `past an edge: run ${run}, tick ${tick}`;
			}
		}
		expect(wrong).toBe("");
		expect(swings).toBeGreaterThan(500);
	});
});

// Designer, 2026-12-17: "if you are close to the edge, it just pops".
describe("a turn near an edge doesn't pop", () => {
	/** The outside of what's drawn, on the board. */
	function outline({ drawn, game }: ReturnType<typeof play>[number]) {
		if (!game.piece) throw new Error("no piece in play");
		const cells = pieceOnBoard(game.piece);
		const xs = cells.map(({ x }) => x);
		const middle = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
		const half = config.look.pieceGap.value / 200;
		const base = Math.max(...cells.map(({ y }) => y + 1)) - half;
		const { about, angle, aside, height, lift, width } = drawn;
		const points = cells.flatMap(({ x, y }) =>
			[x + half, x + 1 - half].flatMap((cornerX) =>
				[y + half, y + 1 - half].map((cornerY) => {
					const dx = cornerX - about.x;
					const dy = cornerY - about.y;
					const turnedX = about.x + dx * Math.cos(angle) - dy * Math.sin(angle);
					const turnedY = about.y + dx * Math.sin(angle) + dy * Math.cos(angle);
					return {
						x: middle + (turnedX - middle) * width + aside,
						y: base + (turnedY - base) * height - lift,
					};
				}),
			),
		);
		return [
			Math.min(...points.map(({ x }) => x)),
			Math.max(...points.map(({ x }) => x)),
			Math.min(...points.map(({ y }) => y)),
			Math.max(...points.map(({ y }) => y)),
		];
	}

	test.each(
		(["I", "T", "S", "Z", "J", "L"] as const).flatMap((type) =>
			TURNS.flatMap((turn) =>
				(
					[
						"left wall",
						"right wall",
						"floor",
						"pieces on the left",
						"pieces on the right",
					] as const
				).flatMap((edge) =>
					([1, -1] as const).map((spin) => [type, turn, edge, spin] as const),
				),
			),
		),
	)("%s turned %i at the %s, toward %i", (type, turn, edge, spin) => {
		let game = startGame(RULES, [type]);
		if (!game.piece) throw new Error("no piece in play");
		const cells = pieceCells(type, turn);
		let x = 3;
		let y = 5;
		if (edge === "left wall") x = -Math.min(...cells.map((cell) => cell.x));
		if (edge === "right wall") x = 9 - Math.max(...cells.map((cell) => cell.x));
		if (edge === "floor") y = 13 - Math.max(...cells.map((cell) => cell.y));
		game = { ...game, piece: { ...game.piece, turn, x, y } };
		if (edge === "pieces on the left" || edge === "pieces on the right") {
			const at = cells.map((cell) => cell.x + x);
			const column =
				edge === "pieces on the left"
					? Math.min(...at) - 1
					: Math.max(...at) + 1;
			const wall = Array.from({ length: 12 }, (_, i) => ({
				x: column,
				y: i + 2,
			}));
			game = { ...game, bodies: [wall] };
		}
		const frames = play(
			game,
			14,
			(tick) => ({ spin: tick === 2 ? spin : 0 }),
			30, // settled
		);
		let jump = 0;
		for (let i = 1; i < frames.length; i++) {
			const a = frames[i - 1];
			const b = frames[i];
			if (!a || !b) continue;
			const now = outline(b);
			outline(a).forEach((value, k) => {
				jump = Math.max(jump, Math.abs((now[k] ?? 0) - value));
			});
		}
		// In cells, in one frame at 120 a second. A pop is 1 to 3.
		expect(jump).toBeLessThan(0.75);
	});

	test.each(
		(["I", "T", "S", "Z", "J", "L"] as const).flatMap((type) =>
			TURNS.flatMap((turn) =>
				(["left wall", "right wall", "middle"] as const).flatMap((edge) =>
					([5, 8] as const).map((every) => [type, turn, edge, every] as const),
				),
			),
		),
	)(
		"%s turned %i at the %s, tapped every %i ticks",
		(type, turn, edge, every) => {
			let game = startGame(RULES, [type]);
			if (!game.piece) throw new Error("no piece in play");
			const cells = pieceCells(type, turn);
			let x = 3;
			if (edge === "left wall") x = -Math.min(...cells.map((cell) => cell.x));
			if (edge === "right wall")
				x = 9 - Math.max(...cells.map((cell) => cell.x));
			game = { ...game, piece: { ...game.piece, turn, x, y: 5 } };
			const frames = play(game, 4 * every + 16, (tick) => ({
				spin:
					tick >= 2 && tick < 2 + 4 * every && (tick - 2) % every === 0 ? 1 : 0,
			}));
			let jump = 0;
			for (let i = 1; i < frames.length; i++) {
				const a = frames[i - 1];
				const b = frames[i];
				if (!a || !b) continue;
				const now = outline(b);
				outline(a).forEach((value, k) => {
					jump = Math.max(jump, Math.abs((now[k] ?? 0) - value));
				});
			}
			expect(jump).toBeLessThan(0.75);
		},
	);
});

// Designer, 2026-12-17: "a little bit slow, even if the piece is already turned".
describe("the turn looks slower than it is", () => {
	test("the rules turn at once, the picture follows", () => {
		const frames = play(start(), 24, (tick) => ({ spin: tick === 0 ? 1 : 0 }));
		expect(frames[0]?.game.piece?.turn).toBe(1);
		const later = frames.find(({ tick }) => tick === 6); // a tenth of a second
		expect(Math.abs(later?.drawn.angle ?? 0)).toBeGreaterThan(0.3);
		expect(frames.at(-1)?.drawn.angle).toBe(0);
	});

	test("it squashes once it's round, not on the way", () => {
		for (const { drawn } of play(start(), 24, (tick) => ({
			spin: tick === 0 ? 1 : 0,
		}))) {
			if (Math.abs(drawn.angle) > 0.15)
				expect(Math.abs(drawn.height - 1)).toBeLessThan(0.05);
		}
	});

	test("locked while it turns, it still finishes turning", () => {
		let game = startGame(RULES, ["T"]);
		if (!game.piece) throw new Error("no piece in play");
		game = { ...game, piece: { ...game.piece, turn: 1, x: 3, y: 11 } };
		const motion = new PieceMotion(game);
		const angles: number[] = [];
		for (let tick = -20; tick < 20; tick++) {
			if (tick === 0) game = { ...game, untilFall: 5 }; // about to lock
			const before = game;
			game = stepGame(game, null, 0, tick === 0 ? 1 : 0);
			motion.tick(before, game, null, 0, config);
			for (const part of [0, 0.5]) {
				const drawn = motion.draw(game, {
					config,
					part,
					elapsedMs: TICK / 2,
					lessMotion: false,
				});
				if (tick < 0) continue;
				const landed = game.bodies.length > 0;
				angles.push(landed ? (drawn.finishing?.angle ?? 0) : drawn.angle);
			}
		}
		expect(game.bodies).toHaveLength(1);
		for (let i = 1; i < angles.length; i++)
			expect(Math.abs((angles[i] ?? 0) - (angles[i - 1] ?? 0))).toBeLessThan(
				0.4,
			);
		expect(angles.at(-1)).toBe(0);
	});
});
