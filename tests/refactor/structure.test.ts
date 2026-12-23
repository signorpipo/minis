// What the refactor (ISSUES.md #42) must change in the code. These fail until it
// is done: run them with `npm run test:refactor`. `npm test` leaves them out, so
// it keeps passing while the work goes on.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MOTION = "src/render/motion";
/** The motion folder's subfolders. No file stays directly in it. */
const FOLDERS = ["clear", "curves", "fall", "piece"];
/** The most lines a motion file, or main.ts, may have. */
const MOST_LINES = 300;
const EASE = `${MOTION}/curves/ease.ts`;

/** Each may be written in one file only: its home. */
const ONCE = [
	{
		what: "the length of a tick in ms",
		find: /\bconst MS_PER_TICK\b/g,
		home: "src/config/ticks.ts",
	},
	{
		what: "the 100 of a percentage",
		find: /\bconst PERCENT\b/g,
		home: "src/config/units.ts",
	},
	{
		what: "a body at rest",
		find: /\{ sink: 0, squash: 0 \}/g,
		home: `${MOTION}/curves/rest.ts`,
	},
];

/** Curve maths that only ease.ts may do; the rest of the motion calls it. */
const CURVES = [
	{
		what: "holding a number between 0 and 1",
		find: /Math\.(min\(1, Math\.max\(0|max\(0, Math\.min\(1),/g,
	},
	{ what: "a slow start and end", find: /Math\.cos\(Math\.PI \*/g },
	{ what: "a smooth step", find: /\(3 - 2 \* /g },
	{ what: "a bell or a half bell", find: /Math\.sin\(\(?Math\.PI \*/g },
	{ what: "easing toward a target", find: /Math\.exp\(/g },
];

/** The drawing objects that are made new for each game. */
const MADE_ONCE = ["PieceMotion", "Injection", "Slam", "LineClear", "Settling"];

const files = (dir: string): string[] =>
	readdirSync(dir, { recursive: true, encoding: "utf8" })
		.filter((name) => name.endsWith(".ts"))
		.map((name) => join(dir, name).replaceAll("\\", "/"));

const read = (path: string): string => readFileSync(path, "utf8");
const lines = (path: string): number => read(path).trimEnd().split("\n").length;

/** "file (times)" for each file that has `find` in it. */
const found = (paths: string[], find: RegExp): string[] =>
	paths.flatMap((path) => {
		const times = read(path).match(find)?.length ?? 0;
		return times ? [`${path} (${times})`] : [];
	});

describe("the motion folder", () => {
	it("is split into its named subfolders", () => {
		const entries = readdirSync(MOTION, { withFileTypes: true });
		const names = entries.map((entry) => entry.name).sort();

		expect(names).toEqual(FOLDERS);
		for (const folder of FOLDERS) {
			expect(files(`${MOTION}/${folder}`), folder).not.toEqual([]);
		}
	});
});

describe("file length", () => {
	it.each([...files(MOTION), "src/app/main.ts"])(
		`%s has at most ${MOST_LINES} lines`,
		(path) => {
			expect(lines(path)).toBeLessThanOrEqual(MOST_LINES);
		},
	);
});

describe("shared values are defined once", () => {
	it.each(ONCE)("$what, in $home", ({ find, home }) => {
		expect(existsSync(home), `${home} is missing`).toBe(true);
		expect(found(files("src"), find)).toEqual([`${home} (1)`]);
	});
});

describe("curves are written in one place", () => {
	it.each(CURVES)("$what, only in ease.ts", ({ find }) => {
		expect(existsSync(EASE), `${EASE} is missing`).toBe(true);
		const elsewhere = files(MOTION).filter((path) => path !== EASE);

		expect(found(elsewhere, find)).toEqual([]);
	});
});

describe("drawing objects are created in one place", () => {
	it.each(MADE_ONCE)("new %s is written once", (name) => {
		const made = found(files("src"), new RegExp(`new ${name}\\(`, "g"));

		expect(made).toHaveLength(1);
		expect(made[0]).toMatch(/\(1\)$/);
	});
});
