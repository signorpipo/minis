import { chromium } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { layoutBoard } from "../../src/render/minimal/layout";
import { holdGameTime, playGameTime, pressPlay } from "./game-time";

// The down key in the built game, also after the mouse used the panel (#21).
const OUT_DIR = "node_modules/.cache/minis-browser-keys";
const SIZE = { width: 1920, height: 1080 }; // the panel is beside the board
let server: PreviewServer;

beforeAll(async () => {
	await build({
		mode: "playtest",
		logLevel: "silent",
		build: { outDir: OUT_DIR, emptyOutDir: true },
	});
	server = await preview({
		logLevel: "silent",
		build: { outDir: OUT_DIR },
		preview: { host: "127.0.0.1", port: 5205, strictPort: false },
	});
});

afterAll(async () => {
	await server?.close();
});

describe.each(["chrome", "msedge"])("in %s", (channel) => {
	test.each(["nothing", "the tab", "the slider's name", "the slider"] as const)(
		"down moves the piece after a click on %s",
		async (clicked) => {
			const browser = await chromium.launch({ channel });
			try {
				const page = await browser.newPage({ viewport: SIZE });
				await holdGameTime(page);
				await page.goto(server.resolvedUrls?.local[0] ?? "");
				await pressPlay(page);
				await page.locator("canvas").waitFor();
				await playGameTime(page, 3000, 20); // the start wait and the first piece's entry

				const row = page.locator(".debug-panel label").nth(1);
				if (clicked !== "nothing") {
					await page.locator(".debug-tab").click();
					await page.getByRole("button", { name: "Pieces" }).click();
				}
				if (clicked === "the slider's name") await row.locator("span").click();
				if (clicked === "the slider") await row.locator("input").click();
				const focused = await page.evaluate(
					() => document.activeElement?.tagName,
				);
				expect(focused, "the keys don't go to the game").toBe("BODY");

				const value = await row.locator("input").inputValue();
				const clip = layoutBoard(SIZE.width, SIZE.height, config).cells;
				const before = await page.screenshot({ clip });
				await page.keyboard.down("ArrowDown");
				await playGameTime(page, 100, 20);
				await page.keyboard.up("ArrowDown");
				const after = await page.screenshot({ clip });
				expect(after.equals(before), "the piece didn't move").toBe(false);
				expect(await row.locator("input").inputValue()).toBe(value);
			} finally {
				await browser.close();
			}
		},
	);
});
