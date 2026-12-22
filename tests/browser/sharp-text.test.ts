import { chromium } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { config } from "../../src/config";
import { layoutBoard } from "../../src/render/minimal/layout";
import { holdGameTime, pressPlay } from "./game-time";

// Designer, 2026-12-17: the text over the board, "especially the number", looked blurry.
// Each text's own picture must be on screen pixel for pixel, not smeared between two.
const OUT_DIR = "node_modules/.cache/minis-browser-text";
const SAME = 3; // out of 255, on average: rounding only
let server: PreviewServer;

declare global {
	interface Window {
		textPictures: string[];
	}
}

beforeAll(async () => {
	await build({
		logLevel: "silent",
		build: { outDir: OUT_DIR, emptyOutDir: true },
	});
	server = await preview({
		logLevel: "silent",
		build: { outDir: OUT_DIR },
		preview: { host: "127.0.0.1", port: 5215, strictPort: false },
	});
});

afterAll(async () => {
	await server?.close();
});

describe.each([1, 1.25, 1.5, 2])("at pixel ratio %s", (ratio) => {
	test.each([
		[1920, 1080],
		[985, 1221],
		[800, 809],
		[613, 1221],
		[375, 600],
	] as const)("the readouts are sharp, %i x %i", async (width, height) => {
		// A really scaled screen: an emulated one stretches the whole canvas a little.
		const browser = await chromium.launch({
			channel: "chrome",
			args: [
				`--force-device-scale-factor=${ratio}`,
				"--high-dpi-support=1",
				`--window-size=${width},${height}`,
			],
		});
		try {
			const page = await browser.newPage({
				viewport: null,
				colorScheme: "light",
			});
			await holdGameTime(page);
			// Keep a copy of each text's picture, as it goes to the graphics card.
			await page.addInitScript(() => {
				window.textPictures = [];
				const proto = WebGL2RenderingContext.prototype as unknown as Record<
					string,
					(...args: unknown[]) => unknown
				>;
				for (const name of ["texImage2D", "texSubImage2D"]) {
					const upload = proto[name];
					if (!upload) continue;
					proto[name] = function (...args: unknown[]) {
						const picture = args.find(
							(arg) => arg instanceof HTMLCanvasElement,
						);
						if (picture) window.textPictures.push(picture.toDataURL());
						return upload.apply(this, args);
					};
				}
			});
			await page.goto(server.resolvedUrls?.local[0] ?? "");
			await pressPlay(page);
			await page.locator("canvas").waitFor();
			await page.waitForTimeout(100);
			const screen = await page.evaluate(
				() => [innerWidth, innerHeight] as const,
			);
			const devtools = await page.context().newCDPSession(page);
			const { data: png } = await devtools.send("Page.captureScreenshot", {
				format: "png",
			});
			const { header, footer } = layoutBoard(screen[0], screen[1], config);
			const { look } = config;
			const worst = await page.evaluate(
				async ({ png, ratio, places, back, colours }) => {
					const load = async (src: string) => {
						const image = new Image();
						image.src = src;
						await image.decode();
						const canvas = new OffscreenCanvas(image.width, image.height);
						const context = canvas.getContext("2d");
						if (!context) throw new Error("can't read a picture");
						context.drawImage(image, 0, 0);
						return context.getImageData(0, 0, image.width, image.height);
					};
					const screen = await load(`data:image/png;base64,${png}`);
					const pictures = [...new Set(window.textPictures)];
					const found: number[] = [];
					for (const src of pictures) {
						const text = await load(src);
						let [left, top, right, bottom] = [text.width, text.height, 0, 0];
						let solid = 0; // the most opaque pixel tells which colour it's in
						let red = 0;
						for (let y = 0; y < text.height; y++) {
							for (let x = 0; x < text.width; x++) {
								const at = (y * text.width + x) * 4;
								const alpha = text.data[at + 3] ?? 0;
								if (alpha < 8) continue;
								left = Math.min(left, x);
								right = Math.max(right, x + 1);
								top = Math.min(top, y);
								bottom = Math.max(bottom, y + 1);
								if (alpha > solid) [solid, red] = [alpha, text.data[at] ?? 0];
							}
						}
						if (right <= left) continue; // nothing in it
						const ink = colours.reduce((best, colour) =>
							Math.abs(colour - red) < Math.abs(best - red) ? colour : best,
						);
						// How dark each pixel of it is on screen, if it isn't smeared.
						const wanted: number[] = [];
						for (let y = top; y < bottom; y++) {
							for (let x = left; x < right; x++) {
								const alpha = text.data[(y * text.width + x) * 4 + 3] ?? 0;
								wanted.push(back + ((ink - back) * alpha) / 255);
							}
						}
						// The steps from pixel to pixel, so the board's shadow doesn't count.
						const [wide, tall] = [right - left, bottom - top];
						let best = Number.POSITIVE_INFINITY;
						for (const place of places) {
							const startX = Math.max(1, Math.floor(place.x * ratio) - 2);
							const startY = Math.max(1, Math.floor(place.y * ratio) - 2);
							const endX =
								Math.ceil((place.x + place.width) * ratio) + 2 - wide;
							const endY =
								Math.ceil((place.y + place.height) * ratio) + 2 - tall;
							for (let oy = startY; oy <= endY; oy++) {
								for (let ox = startX; ox <= endX; ox++) {
									const enough = best * tall * (wide - 1);
									let off = 0;
									for (let y = 0; y < tall && off < enough; y++) {
										const row = (oy + y) * screen.width + ox;
										for (let x = 1; x < wide; x++) {
											const real =
												(screen.data[(row + x) * 4] ?? 0) -
												(screen.data[(row + x - 1) * 4] ?? 0);
											const ideal =
												(wanted[y * wide + x] ?? 0) -
												(wanted[y * wide + x - 1] ?? 0);
											off += Math.abs(real - ideal);
										}
									}
									best = Math.min(best, off / (tall * (wide - 1)));
								}
							}
						}
						found.push(best);
					}
					return found;
				},
				{
					png,
					ratio,
					places: [header, footer],
					back: Number.parseInt(look.page.light.slice(1, 3), 16),
					colours: [look.label.light, look.ink.light].map((colour) =>
						Number.parseInt(colour.slice(1, 3), 16),
					),
				},
			);
			expect(worst, "three labels and three numbers").toHaveLength(6);
			for (const off of worst)
				expect(
					off,
					worst.map((each) => each.toFixed(1)).join(" "),
				).toBeLessThan(SAME);
		} finally {
			await browser.close();
		}
	});
});
