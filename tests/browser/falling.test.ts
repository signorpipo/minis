import { chromium, type Page } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { layoutBoard } from "../../src/render/minimal/layout";
import { holdGameTime, playGameTime } from "./game-time";

// PLAN.md feature 3, in the built game: what is on screen while a piece falls.
const OUT_DIR = "node_modules/.cache/minis-browser-fall";
const SIZE = { width: 800, height: 809 };
let server: PreviewServer;
let origin: string;

beforeAll(async () => {
	await build({
		logLevel: "silent",
		build: { outDir: OUT_DIR, emptyOutDir: true },
	});
	server = await preview({
		logLevel: "silent",
		build: { outDir: OUT_DIR },
		preview: { host: "127.0.0.1", port: 5200, strictPort: false },
	});
	origin = (server.resolvedUrls?.local[0] ?? "").replace(/\/$/, "");
});

afterAll(async () => {
	await server?.close();
});

/** Every cell drawn in the pieces' colour, as "x,y", read from a screenshot. */
async function filledCells(page: Page, dark: boolean): Promise<string[]> {
	const png = (await page.screenshot()).toString("base64");
	const { cell, cells } = layoutBoard(SIZE.width, SIZE.height, config);
	return page.evaluate(
		async ({ png, cell, cells, colour, columns, rows }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${png}`;
			await image.decode();
			const canvas = document.createElement("canvas");
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext("2d");
			if (!context) throw new Error("can't read the screenshot");
			context.drawImage(image, 0, 0);
			const wanted = [1, 3, 5].map((i) =>
				Number.parseInt(colour.slice(i, i + 2), 16),
			);
			const found: string[] = [];
			for (let y = 0; y < rows; y++) {
				for (let x = 0; x < columns; x++) {
					const seen = context.getImageData(
						Math.round(cells.x + (x + 0.5) * cell),
						Math.round(cells.y + (y + 0.5) * cell),
						1,
						1,
					).data;
					if (wanted.every((v, i) => Math.abs(v - (seen[i] ?? 0)) < 8))
						found.push(`${x},${y}`);
				}
			}
			return found;
		},
		{
			png,
			cell,
			cells,
			colour: dark ? config.look.piece.dark : config.look.piece.light,
			columns: config.board.columns.value,
			rows: config.board.rows.value,
		},
	);
}

/** The T as it appears, `down` rows lower. */
const tee = (down: number): string[] => [
	`4,${down}`,
	`3,${down + 1}`,
	`4,${down + 1}`,
	`5,${down + 1}`,
];

describe.each(["chrome", "msedge"])("in %s", (channel) => {
	test.each([
		["/", "light"],
		["/prototype", "dark"],
	] as const)(
		"%s, %s: one T falls, rests and falls again",
		async (path, colorScheme) => {
			const browser = await chromium.launch({ channel });
			try {
				const page = await browser.newPage({ viewport: SIZE, colorScheme });
				const errors: string[] = [];
				page.on("pageerror", (error) => errors.push(error.message));
				await holdGameTime(page);
				await page.goto(origin + path);
				await page.locator("canvas").waitFor();
				const seen = () => filledCells(page, colorScheme === "dark");

				await playGameTime(page, 0);
				expect(await seen()).toEqual(tee(0));
				await playGameTime(page, 700);
				expect(await seen()).toEqual(tee(0));
				await playGameTime(page, 200);
				expect(await seen()).toEqual(tee(1));
				await playGameTime(page, 30_000, 30_000); // away for 30 seconds
				expect(await seen()).toEqual(tee(1));
				await playGameTime(page, 700);
				expect(await seen()).toEqual(tee(2));
				await playGameTime(page, 8000);
				expect(await seen()).toEqual(tee(12));
				await playGameTime(page, 600); // 0.85 s on the floor
				expect(await seen()).toEqual(tee(12));
				await playGameTime(page, 300); // over a second
				expect(await seen()).toEqual(tee(0));
				expect(errors).toEqual([]);
			} finally {
				await browser.close();
			}
		},
	);
});
