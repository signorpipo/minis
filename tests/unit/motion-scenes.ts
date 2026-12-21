import {
	SETUPS,
	TEST_HIDDEN_ROWS,
	TEST_ROWS,
	withTestTetrominoes,
} from "../../src/app/test-board";
import { config } from "../../src/config";
import { type Game, startGame, stepGame } from "../../src/core/game";
import { Injection } from "../../src/render/motion/injection";
import { LineClear } from "../../src/render/motion/line-clear";
import { PieceMotion } from "../../src/render/motion/piece-motion";
import { Settling } from "../../src/render/motion/settling";
import { Slam } from "../../src/render/motion/slam";

// Plays whole scenes through the motion code the way main.ts does, and writes down
// what is drawn, frame by frame. The golden tests pin these numbers, and the
// invariant tests check what must hold for every one of them: so a refactor of the
// motion code (shared squash, fall and fade blocks) can be shown to draw the same.

const HALF_TICK = 1000 / 120;
const TOP = -0.3; // the card's edge, in cells

/** Numbers to three places, so float noise doesn't show. */
const n = (value: number): number => Math.round(value * 1000) / 1000;
const list = (values: readonly number[]): string => values.map(n).join(",");

export interface Scene {
	readonly name: string;
	readonly setup: string;
	/** Ticks at which Space is pressed. */
	readonly drops: readonly number[];
	readonly ticks: number;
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

export function play({ setup, drops, ticks }: Scene, every = 2): Frame[] {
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
		const part = 0.5;
		const holdMs = clearing.inflatesAfterMs(game, config) ?? 0;
		const view = { config, part, elapsedMs: HALF_TICK, lessMotion: false };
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
		if (tick % every === 0) {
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
		game = stepGame(game, null, 0, 0, drops.includes(tick));
		moving.tick(before, game, null, 0, config);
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
];
