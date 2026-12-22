import { type Config, config } from "../config";
import type { Slider } from "../config/define";

/** What the Debug sliders need from the game: the live settings and two ways to show a change. */
export interface Tuning {
	current(): Config;
	replace(next: Config): void;
	redraw(): void;
	/** A rule of the game changed: start a new game. */
	startOver(): void;
}

type Group = "look" | "speed" | "motion" | "board";

/** `values` with one slider of one group set to `value`. */
function withValue(
	values: Config,
	group: Group,
	key: string,
	value: number,
): Config {
	const section = values[group] as unknown as Record<string, Slider>;
	return {
		...values,
		[group]: { ...section, [key]: { ...section[key], value } },
	};
}

/** The Debug panel's sections. Left out of release builds: players don't get it. */
export function debugSections(tuning: Tuning) {
	const set = (group: Group, key: string, value: number): void =>
		tuning.replace(withValue(tuning.current(), group, key, value));
	/** A slider for one of the motion's values. */
	const moving = (key: keyof Config["motion"]) => ({
		setting: config.motion[key],
		change: (value: number): void => set("motion", key, value),
	});
	/** A slider for the board's size: it starts a new game on the new board. */
	const sized = (key: "columns" | "rows") => ({
		setting: tuning.current().board[key],
		onRelease: true,
		change: (value: number): void => {
			set("board", key, value);
			tuning.startOver();
		},
	});
	/** Also a rule of the game, so it starts a new one. */
	const lineWait = {
		setting: config.speed.lineWait,
		onRelease: true,
		change: (value: number): void => {
			set("speed", "lineWait", value);
			tuning.startOver();
		},
	};
	const pieceGap = {
		setting: config.look.pieceGap,
		change: (value: number): void => {
			set("look", "pieceGap", value);
			tuning.redraw();
		},
	};
	/** How slow the game runs while Q is held. */
	const slowing = {
		setting: config.speed.slowMotion,
		change: (value: number): void => set("speed", "slowMotion", value),
	};
	return [
		{ title: "Pieces", rows: [pieceGap, moving("squish"), lineWait] },
		{
			title: "Line clear",
			rows: [
				moving("clearWobble"),
				moving("clearTime"),
				moving("clearHop"),
				moving("clearLift"),
				moving("clearFallStretch"),
				moving("clearTurn"),
			],
		},
		{
			title: "Next piece",
			rows: [moving("enterTime"), moving("injectBounce")],
		},
		{ title: "Board", rows: [sized("columns"), sized("rows")] },
		{ title: "Slow motion (hold Q)", rows: [slowing] },
	];
}
