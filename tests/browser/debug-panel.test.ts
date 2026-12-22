import { chromium, type Page } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { layoutBoard } from "../../src/render/minimal/layout";
import { holdGameTime, playGameTime, pressPlay } from "./game-time";

const OUT_DIR = "node_modules/.cache/minis-browser-panel";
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
		preview: { host: "127.0.0.1", port: 5195, strictPort: false },
	});
});

afterAll(async () => {
	await server?.close();
});

/** Waits for every animation on the page to end. */
async function atRest(page: Page): Promise<void> {
	await page.evaluate(async () => {
		await new Promise(requestAnimationFrame);
		await Promise.allSettled(document.getAnimations().map((a) => a.finished));
		await new Promise(requestAnimationFrame);
	});
}

function moving(page: Page, selector: string): Promise<number> {
	return page
		.locator(selector)
		.evaluate((element) => element.getAnimations().length);
}

describe.each(["no-preference", "reduce"] as const)(
	"the Debug panel, reduced motion: %s",
	(reducedMotion) => {
		test("opens, changes the pieces, keeps one gap and closes", async () => {
			const browser = await chromium.launch({ channel: "chrome" });
			try {
				const page = await browser.newPage({ reducedMotion });
				await holdGameTime(page); // so only the slider can change the picture
				await page.goto(server.resolvedUrls?.local[0] ?? "");
				await pressPlay(page);
				await page.locator("canvas").waitFor();
				await playGameTime(page, 3000, 20); // so a piece has fallen in
				const panel = page.locator(".debug-panel");
				const tab = page.locator(".debug-tab");
				expect(await panel.isHidden()).toBe(true);

				const button = await tab.boundingBox();
				if (!button) throw new Error("no tab");
				await page.mouse.move(
					button.x + button.width / 2,
					button.y + button.height / 2,
				);
				await atRest(page);
				await page.mouse.down();
				const squish = await moving(page, ".debug-tab");
				await page.mouse.up();
				const growing = await moving(page, ".debug-panel");
				if (reducedMotion === "reduce") {
					expect([squish, growing]).toEqual([0, 0]);
				} else {
					expect(squish, "the press doesn't squish").toBeGreaterThan(0);
					expect(growing, "the panel doesn't grow").toBeGreaterThan(0);
				}
				await page.mouse.move(1, 1);
				await atRest(page);
				expect(await panel.isVisible()).toBe(true);
				for (const part of [panel, tab]) {
					const rest = await part.evaluate((element) => {
						const { transform, scale } = getComputedStyle(element);
						return [transform, scale];
					});
					expect(rest[0]).toMatch(/^none$|^matrix\(1, 0, 0, 1, 0, 0\)$/);
					expect(rest[1]).toMatch(/^none$|^1$/);
				}

				// Only the cells: the slider's own knob and number change anyway.
				const start = page.viewportSize();
				if (!start) throw new Error("no window size");
				const clip = layoutBoard(start.width, start.height, config).cells;
				// Groups start closed.
				expect(await panel.locator("input").first().isHidden()).toBe(true);
				const closed = await panel.boundingBox();
				await panel.getByRole("button", { name: "Pieces" }).click();
				await page.mouse.move(1, 1);
				await atRest(page);
				// Opening a group changes its height only, as much above as below.
				const opened = await panel.boundingBox();
				expect(opened?.width).toBe(closed?.width);
				expect(opened?.height).toBeGreaterThan(closed?.height ?? 0);
				const middle = (box: typeof opened): number =>
					(box?.y ?? 0) + (box?.height ?? 0) / 2;
				expect(Math.abs(middle(opened) - middle(closed))).toBeLessThan(1.5);
				const before = await page.screenshot({ clip });
				await panel.locator("input").first().fill("30");
				expect(await panel.locator("output").first().textContent()).toBe("30");
				await atRest(page);
				expect(
					(await page.screenshot({ clip })).equals(before),
					"the pieces didn't change",
				).toBe(false);

				// The same gap as the tab has to the board, wherever it opens.
				for (const [width, height, beside] of [
					[1920, 1080, true],
					[1280, 960, true],
					[1024, 768, false], // the board is smaller since the readouts: no room beside
					[800, 809, false], // not room for all of it: it doesn't shrink
					[640, 480, false],
					[375, 600, false],
				] as const) {
					await page.setViewportSize({ width, height });
					await atRest(page);
					const { card, tab } = layoutBoard(width, height, config);
					const gap = card.x - (tab.x + tab.width);
					const box = await panel.boundingBox();
					if (!box) throw new Error("no panel");
					const at = `at ${width} x ${height}`;
					if (beside) {
						expect(tab.x - (box.x + box.width), at).toBeCloseTo(gap, 0);
					} else {
						expect(box.y, `${at}, top`).toBeGreaterThanOrEqual(
							card.y + gap - 0.5,
						);
						expect(box.y + box.height, `${at}, bottom`).toBeLessThanOrEqual(
							card.y + card.height - gap + 0.5,
						);
						expect(box.x - card.x, at).toBeCloseTo(gap, 0);
						expect(box.x + box.width, at).toBeLessThanOrEqual(
							card.x + card.width - gap + 0.5,
						);
					}
				}

				// Narrowing the window, it never gets narrower to stay outside.
				const sides = new Set<boolean>();
				const widths: number[] = [];
				for (let width = 1200; width >= 500; width -= 10) {
					await page.setViewportSize({ width, height: 809 });
					await page.evaluate(() => new Promise(requestAnimationFrame));
					const sliding = await moving(page, ".debug-panel");
					await atRest(page);
					const { tab, uiScale } = layoutBoard(width, 809, config);
					const box = await panel.boundingBox();
					if (!box) throw new Error("no panel");
					const beside = box.x < tab.x;
					// It slides only as it changes sides.
					const flipped = sides.size > 0 && !sides.has(beside);
					if (flipped && reducedMotion === "no-preference") {
						expect(sliding, `at ${width}`).toBeGreaterThan(0);
					} else if (reducedMotion === "reduce") {
						expect(sliding, `at ${width}`).toBe(0);
					}
					sides.add(beside);
					widths.push(box.width / uiScale);
				}
				expect([...sides].sort()).toEqual([false, true]);
				// Snapping text to the screen moves it by a few pixels at most.
				expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(4);

				// The board's size changes, and the game goes on there.
				const errors: string[] = [];
				page.on("pageerror", (error) => errors.push(error.message));
				await page.setViewportSize({ width: 800, height: 809 });
				await panel.getByRole("button", { name: "Board" }).click();
				await atRest(page);
				const wide = await page.screenshot();
				await panel.getByRole("slider", { name: "Rows" }).fill("3");
				await playGameTime(page, 6000);
				expect((await page.screenshot()).equals(wide)).toBe(false);
				expect(errors).toEqual([]);

				await tab.click();
				await atRest(page);
				expect(await panel.isHidden()).toBe(true);
			} finally {
				await browser.close();
			}
		});
	},
);
