import {
	SETUPS,
	TEST_HIDDEN_ROWS,
	TEST_ROWS,
	withTestTetrominoes,
} from "../../src/app/test-board";
import { type Config, config as defaults } from "../../src/config";
import {
	type Down,
	type Game,
	type Shift,
	type Spin,
	startGame,
	stepGame,
} from "../../src/core/game";
import { LineClear } from "../../src/render/motion/clear/line-clear";
import { Settling } from "../../src/render/motion/clear/settling";
import { Slam } from "../../src/render/motion/fall/slam";
import { Injection } from "../../src/render/motion/piece/injection";
import { PieceMotion } from "../../src/render/motion/piece/piece-motion";

// Plays whole scenes through the motion code the way main.ts does, and writes down
// what is drawn, frame by frame. The golden tests pin these numbers, and the
// invariant tests check what must hold for every one of them: so a refactor of the
// motion code (shared squash, fall and fade blocks) can be shown to draw the same.

const HALF_TICK = 1000 / 120;
const TOP = -0.3; // the card's edge, in cells

/** Numbers to three places, so float noise doesn't show. */
const n = (value: number): number => Math.round(value * 1000) / 1000;
const list = (values: readonly number[]): string => values.map(n).join(",");

/** The keys held at a tick. */
export interface Keys {
	readonly down?: Down;
	readonly shift?: Shift;
	readonly spin?: Spin;
	/** The side key held down, which the picture follows (the stretch of a run). */
	readonly held?: Shift;
}

type Motion = Config["motion"];

export interface Scene {
	readonly name: string;
	readonly setup: string;
	/** Ticks at which Space is pressed. */
	readonly drops: readonly number[];
	readonly ticks: number;
	/** The other keys, tick by tick. */
	readonly keys?: (tick: number) => Keys;
	/** Reduced motion on. */
	readonly lessMotion?: boolean;
	/** How far into the tick the picture is drawn, and how long since the last one. */
	readonly part?: number;
	readonly frameMs?: number;
	/** Every `every` ticks, starting at `from`. */
	readonly every?: number;
	readonly from?: number;
	/** Motion settings set to these values, for the extremes. */
	readonly motion?: Partial<Record<keyof Motion, number>>;
}

export interface Frame {
	readonly tick: number;
	readonly text: string;
	/** Everything drawn, for the checks that all numbers are real. */
	readonly numbers: readonly number[];
	readonly at: Game;
}

function rules(columns: number) {
	return {
		columns,
		rows: TEST_ROWS,
		ticksPerRow: 48,
		softDrop: 20,
		hiddenRows: TEST_HIDDEN_ROWS,
		maxLifts: 15,
		afterClear: 30,
		spawnAbove: true,
	};
}

function withMotion(values: Scene["motion"]): Config {
	if (!values) return defaults;
	const motion = { ...defaults.motion } as Record<string, { value: number }>;
	for (const [key, value] of Object.entries(values))
		motion[key] = { ...(motion[key] as { value: number }), value };
	return { ...defaults, motion: motion as unknown as Motion };
}

export function play(scene: Scene): Frame[] {
	const { setup, drops, ticks, keys, lessMotion = false } = scene;
	const { part = 0.5, frameMs = HALF_TICK, every = 2, from = 0 } = scene;
	const config = withMotion(scene.motion);
	const found = SETUPS.find(({ name }) => name === setup);
	if (!found) throw new Error(`no setup ${setup}`);
	let game = withTestTetrominoes(
		startGame(rules(found.columns), found.falling),
		found.floor,
	);
	const motion = new PieceMotion(game);
	const injection = new Injection(game);
	const slam = new Slam();
	const clearing = new LineClear();
	const settling = new Settling();
	const moving = motion;
	const frames: Frame[] = [];
	for (let tick = 0; tick < ticks; tick++) {
		const holdMs = clearing.inflatesAfterMs(game, config) ?? 0;
		const view = { config, part, elapsedMs: frameMs, lessMotion };
		const drawn = moving.draw(game, {
			...view,
			wayInMs: injection.wayInMs(game, config, holdMs),
		});
		const slamming = slam.draw(game, view);
		const clear = clearing.draw(game, {
			...view,
			wayInMs: injection.wayInMs(game, config, holdMs),
		});
		settling.watch(clear?.gives ?? null);
		const used = clear
			? {
					gives: clear.gives,
					press: clear.press ?? 1,
					finishing: clear.finishing ?? null,
				}
			: (slamming ?? drawn);
		const gives = settling.apply(used.gives, config, part);
		const injected = injection.draw(game, {
			...view,
			drawn,
			top: TOP,
			holdMs,
		});
		if (tick >= from && (tick - from) % every === 0) {
			const pose = injected.flight ?? drawn;
			const fin = used.finishing;
			const numbers = [
				pose.lift,
				pose.width,
				pose.height,
				pose.angle,
				used.press,
				injected.opacity,
				injected.soft ?? 0,
				injected.waiting.lift,
				injected.waiting.width,
				injected.waiting.opacity,
				...gives.flatMap(({ sink, squash }) => [sink, squash]),
				...(fin ? [fin.lift, fin.width, fin.height] : []),
				...(clear?.vanishing.flatMap((v) => [v.width, v.height]) ?? []),
			];
			const text = [
				`t${tick}`,
				`piece ${list([pose.lift, pose.width, pose.height, pose.angle])}`,
				`press ${n(used.press)}`,
				`wait ${list([injected.waiting.lift, injected.waiting.width, injected.waiting.opacity])}`,
				`in ${n(injected.opacity)}/${n(injected.soft ?? -1)}`,
				`gives ${gives.map(({ sink, squash }) => `${n(sink)}:${n(squash)}`).join(" ")}`,
				fin ? `fin ${list([fin.lift, fin.width, fin.height])}` : "",
				clear
					? `clear ${clear.bodies.length}b ${clear.vanishing.length}v ${clear.jelly.length}j${clear.hidesPiece ? " hides" : ""}`
					: "",
			]
				.filter(Boolean)
				.join(" | ");
			frames.push({ tick, text, numbers, at: game });
		}
		const before = game;
		const {
			down = null,
			shift = 0,
			spin = 0,
			held = shift,
		} = keys?.(tick) ?? {};
		game = stepGame(game, down, shift, spin, drops.includes(tick));
		moving.tick(before, game, down, held, config);
		slam.tick(game);
		clearing.tick(before, game);
		injection.tick(before, game);
		settling.tick(before, game);
	}
	return frames;
}

/** The scenes the tests play: the setups, each hard dropped, early and late. */
export const SCENES: readonly Scene[] = [
	{
		name: "two lines apart, one drop",
		setup: "two lines apart",
		drops: [30],
		ticks: 260,
	},
	{
		name: "two lines apart, next piece dropped during the fall",
		setup: "two lines apart",
		drops: [30, 62],
		ticks: 260,
	},
	{
		name: "two lines apart, next piece dropped late",
		setup: "two lines apart",
		drops: [30, 140],
		ticks: 300,
	},
	{
		name: "two lines apart, next piece dropped the moment it can be",
		setup: "two lines apart",
		drops: [30, 112],
		ticks: 280,
	},
	{
		name: "two lines apart, next piece dropped a little later",
		setup: "two lines apart",
		drops: [30, 118],
		ticks: 280,
	},
	{
		name: "full board, bar of three",
		setup: "last cells at the top",
		drops: [30],
		ticks: 260,
	},
	{
		name: "full board, T",
		setup: "last cells at the top, T",
		drops: [30],
		ticks: 260,
	},
	{ name: "tall stub", setup: "tall stub", drops: [30], ticks: 200 },
	{ name: "bridge, a chain", setup: "bridge", drops: [30], ticks: 300 },
	{ name: "chain of squares", setup: "chain", drops: [30], ticks: 300 },
	{
		name: "square, one line",
		setup: "square, one line",
		drops: [30],
		ticks: 260,
	},
	{ name: "four lines at once", setup: "four lines", drops: [30], ticks: 260 },
	{
		name: "T clears line 2",
		setup: "T clears line 2",
		drops: [30],
		ticks: 260,
	},
	{ name: "Z falls on its own, no drop", setup: "Z", drops: [], ticks: 420 },
	{
		name: "long bar falls on its own, no drop",
		setup: "long bar",
		drops: [],
		ticks: 420,
	},
	// The pieces' own motion: slides, turns, soft drop (nothing above pressed a key).
	{
		name: "T slides, turns and is dropped",
		setup: "T",
		drops: [150],
		ticks: 220,
		keys: (tick) => ({
			shift: [20, 36, 100].includes(tick) ? -1 : tick === 120 ? 1 : 0,
			spin: [60, 76].includes(tick) ? 1 : tick === 90 ? -1 : 0,
		}),
	},
	{
		name: "Z held down, soft drop, then slides on the floor",
		setup: "Z",
		drops: [],
		ticks: 260,
		keys: (tick) => ({
			down: tick === 20 ? "pressed" : tick > 20 && tick < 140 ? "held" : null,
			shift: tick === 150 ? 1 : 0,
		}),
	},
	{
		name: "long bar runs sideways, held",
		setup: "long bar",
		drops: [],
		ticks: 200,
		keys: (tick) => ({
			shift: tick >= 10 && tick < 70 && (tick - 10) % 5 === 0 ? 1 : 0,
			held: tick >= 10 && tick < 70 ? 1 : 0,
			spin: tick === 90 ? 1 : 0,
		}),
	},
	{
		name: "at the wall, a T moved to the left wall",
		setup: "at the wall",
		drops: [60],
		ticks: 260,
		keys: (tick) => ({ shift: tick === 10 ? -1 : 0 }),
	},
	{
		name: "T into one hole",
		setup: "T into one hole",
		drops: [30],
		ticks: 260,
	},
	{
		name: "square, two lines",
		setup: "square, two lines",
		drops: [30],
		ticks: 260,
	},
	{
		name: "bar on a base",
		setup: "long bar on a base",
		drops: [30],
		ticks: 260,
		keys: (tick) => ({ shift: tick === 10 ? 1 : 0 }),
	},
	// The same picture drawn another way.
	{
		name: "reduced motion, clear and drops",
		setup: "two lines apart",
		drops: [30, 140],
		ticks: 260,
		lessMotion: true,
	},
	{
		name: "two lines apart, drawn at the start of each tick on odd ticks",
		setup: "two lines apart",
		drops: [30],
		ticks: 200,
		part: 0,
		from: 1,
	},
	{
		name: "two lines apart, drawn late in the tick at another frame time",
		setup: "two lines apart",
		drops: [30],
		ticks: 200,
		part: 0.9,
		frameMs: 33,
	},
	{
		name: "T moves with another frame time",
		setup: "T",
		drops: [120],
		ticks: 180,
		part: 0.2,
		frameMs: 25,
		keys: (tick) => ({ shift: tick === 20 ? 1 : 0, spin: tick === 50 ? 1 : 0 }),
	},
	// Settings at their ends: no bounce, no glide, no turn time, no fade.
	{
		name: "extreme settings: nothing eased, no bounce",
		setup: "T",
		drops: [100],
		ticks: 200,
		keys: (tick) => ({ shift: tick === 20 ? 1 : 0, spin: tick === 50 ? 1 : 0 }),
		motion: {
			squishBounce: 0,
			injectBounce: 0,
			sideGlideTime: 0,
			turnTime: 0,
			runFade: 0,
			injectFade: 0,
		},
	},
	{
		name: "extreme settings: a clear with no hop, no fall time",
		setup: "two lines apart",
		drops: [30],
		ticks: 200,
		motion: { clearFallTime: 0, clearLift: 0, clearSquish: 0, squishBounce: 0 },
	},
	// Step 5.0 of the refactor (#34): branches of the line clear the scenes above missed.
	...[
		"two lines apart",
		"square, one line",
		"four lines",
		"chain",
		"bridge",
		"T clears line 2",
	].flatMap((setup) =>
		[0, 25, 60].map((wait) => ({
			name: `${setup}, soft drop held, locks after a wait of ${wait}`,
			setup,
			drops: [],
			ticks: 700,
			keys: (tick: number): Keys => ({
				down: tick === 10 + wait ? "pressed" : tick > 10 + wait ? "held" : null,
			}),
		})),
	),
	{
		name: "chain, next piece dropped during the hop",
		setup: "chain",
		drops: [30, 90],
		ticks: 300,
	},
	{
		name: "bridge, next piece dropped during the fall",
		setup: "bridge",
		drops: [30, 140],
		ticks: 320,
	},
	{
		name: "extreme settings: a clear with no hold, no hop",
		setup: "chain",
		drops: [30],
		ticks: 300,
		motion: { clearHop: 60, clearGo: 100 },
	},
	{
		name: "extreme settings: a hard drop with no time down",
		setup: "two lines apart",
		drops: [30, 100],
		ticks: 260,
		motion: { slamTime: 0 },
	},
	{
		name: "extreme settings: squares go at the start",
		setup: "four lines",
		drops: [30],
		ticks: 260,
		motion: { clearGo: 50, slamTime: 0 },
	},
];
