import { chromium } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { holdGameTime, pressPlay } from "./game-time";

// Designer, 2026-12-17: some slider lines looked thicker than others.
const OUT_DIR = "node_modules/.cache/minis-browser-lines";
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
		preview: { host: "127.0.0.1", port: 5210, strictPort: false },
	});
});

afterAll(async () => {
	await server?.close();
});

describe.each([1, 1.25, 1.5, 1.75, 2])("at pixel ratio %s", (ratio) => {
	test.each([
		[1920, 1080],
		[1536, 730],
		[800, 809],
		[641, 481],
		[613, 1221],
	] as const)(
		"every slider line is as thick, %i x %i",
		async (width, height) => {
			const browser = await chromium.launch({ channel: "chrome" });
			try {
				const page = await browser.newPage({
					viewport: { width, height },
					deviceScaleFactor: ratio,
					reducedMotion: "reduce", // so the panel is open at once
				});
				await holdGameTime(page);
				await page.goto(server.resolvedUrls?.local[0] ?? "");
				await pressPlay(page);
				await page.locator(".debug-tab").click();
				await page.mouse.move(1, 1);
				await page.waitForTimeout(100);
				// The panel is see-through: a piece behind it would be measured too.
				await page.addStyleTag({ content: "canvas { visibility: hidden }" });
				const panel = page.locator(".debug-panel");
				// Every group open, so every line is there to measure.
				await panel.locator("section").evaluateAll((sections) => {
					for (const section of sections) section.classList.add("is-open");
				});
				const count = await panel.locator("input").count();
				// All full, or a knob at the left end would be measured instead of its line.
				await panel.locator("input").evaluateAll((inputs) => {
					for (const input of inputs as HTMLInputElement[]) {
						input.value = input.max;
						input.dispatchEvent(new Event("input", { bubbles: true }));
					}
				});
				const lines: number[][] = [];
				// When the rows don't all fit it scrolls: measure at several places down it (with more rows, both ends miss some), whole rows only.
				for (const along of [0, 0.25, 0.5, 0.75, 1]) {
					await panel.evaluate((element, fraction) => {
						element.scrollTop =
							(element.scrollHeight - element.clientHeight) * fraction;
					}, along);
					await page.waitForTimeout(100);
					const png = (await page.screenshot()).toString("base64");
					// Down the filled end of each slider: how dark each pixel is.
					const seen = await page.evaluate(
						async ({ png, ratio }) => {
							const image = new Image();
							image.src = `data:image/png;base64,${png}`;
							await image.decode();
							const canvas = new OffscreenCanvas(image.width, image.height);
							const context = canvas.getContext("2d");
							if (!context) throw new Error("can't read the screenshot");
							context.drawImage(image, 0, 0);
							const panel = document.querySelector(".debug-panel");
							if (!panel) throw new Error("no panel");
							const view = panel.getBoundingClientRect();
							const found: [number, number[]][] = [];
							for (const [i, input] of [
								...panel.querySelectorAll("input"),
							].entries()) {
								const box = input.getBoundingClientRect();
								// Within a pixel of the edge, the edge would be measured too.
								if (box.top < view.top + 1 || box.bottom > view.bottom - 1)
									continue;
								const x = Math.round((box.left + box.width * 0.06) * ratio);
								const top = Math.round(box.top * ratio);
								const tall = Math.round(box.height * ratio);
								const { data } = context.getImageData(x, top, 1, tall);
								const back = data[0] ?? 0;
								const ink: number[] = [];
								for (let y = 0; y < tall; y++) {
									const change = Math.abs((data[y * 4] ?? 0) - back);
									if (change > 10) ink.push(change);
								}
								found.push([i, ink]);
							}
							return found;
						},
						{ png, ratio },
					);
					for (const [i, ink] of seen) lines[i] ??= ink;
				}
				expect(Object.keys(lines), "a row wasn't measured").toHaveLength(count);
				const [first = []] = lines;
				expect(first.length, "no line found").toBeGreaterThan(0);
				for (const [i, line] of lines.entries()) {
					expect(line.length, `slider ${i}: ${lines.join(" | ")}`).toBe(
						first.length,
					);
					line.forEach((ink, at) => {
						expect(
							Math.abs(ink - (first[at] ?? 0)),
							`slider ${i}: ${lines.join(" | ")}`,
						).toBeLessThan(16);
					});
				}
			} finally {
				await browser.close();
			}
		},
	);
});
