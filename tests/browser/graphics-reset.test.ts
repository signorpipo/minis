import { type Browser, chromium, type Page } from "playwright";
import { build, type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { holdGameTime, playGameTime, pressPlay } from "./game-time";

// Regression for #20: the board lost its shadow after a WebGL context loss.
// The built game runs in a real browser, with a fresh profile, on this PC only.
const OUT_DIR = "node_modules/.cache/minis-browser-test";
const SIZE = { width: 900, height: 700 };
const RESIZED = { width: 700, height: 600 };

declare global {
	interface Window {
		restoreGraphics?: () => Promise<void>;
	}
}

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
		preview: { host: "127.0.0.1", port: 5190, strictPort: false },
	});
	const address = server.httpServer.address();
	if (!address || typeof address === "string")
		throw new Error("no test server");
	origin = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
	await server?.close();
});

async function settle(page: Page): Promise<void> {
	await page.evaluate(async () => {
		for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
	});
}

async function open(page: Page, path: string): Promise<void> {
	await holdGameTime(page); // or the falling piece would change the picture
	await page.goto(origin + path);
	await pressPlay(page);
	await page.locator("canvas").waitFor();
	await playGameTime(page, 500); // so a piece has fallen in and is at rest
	await settle(page);
}

async function loseGraphics(page: Page): Promise<void> {
	await page.evaluate(async () => {
		const canvas = document.querySelector("canvas");
		const gl = canvas?.getContext("webgl2");
		const extension = gl?.getExtension("WEBGL_lose_context");
		if (!canvas || !gl || !extension) throw new Error("can't force a reset");
		const lost = new Promise((done) => {
			canvas.addEventListener("webglcontextlost", done, { once: true });
		});
		extension.loseContext();
		await lost;
		if (!gl.isContextLost()) throw new Error("the context was not lost");
		window.restoreGraphics = async () => {
			const restored = new Promise((done) => {
				canvas.addEventListener("webglcontextrestored", done, { once: true });
			});
			// The browser refuses to restore in the same task as the loss.
			await new Promise((done) => setTimeout(done, 50));
			extension.restoreContext();
			await restored;
		};
	});
}

async function restoreGraphics(page: Page): Promise<void> {
	await page.evaluate(() => window.restoreGraphics?.());
	await settle(page);
}

describe.each(["chrome", "msedge"])("in %s", (channel) => {
	let browser: Browser;

	beforeAll(async () => {
		browser = await chromium.launch({ channel });
	});

	afterAll(async () => {
		await browser?.close();
	});

	describe.each(["light", "dark"] as const)("%s theme", (colorScheme) => {
		test.each(["/", "/prototype"])(
			"%s looks the same after a graphics reset",
			async (path) => {
				const page = await browser.newPage({ viewport: SIZE, colorScheme });
				const errors: string[] = [];
				page.on("pageerror", (error) => errors.push(error.message));
				try {
					await open(page, path);
					const before = await page.screenshot();
					await loseGraphics(page);
					await restoreGraphics(page);
					const after = await page.screenshot();
					expect(after.equals(before), "the picture changed").toBe(true);
					expect(errors).toEqual([]);
				} finally {
					await page.close();
				}
			},
		);

		test("a resize during the reset still ends with the right picture", async () => {
			const page = await browser.newPage({ viewport: SIZE, colorScheme });
			const fresh = await browser.newPage({ viewport: RESIZED, colorScheme });
			const errors: string[] = [];
			page.on("pageerror", (error) => errors.push(error.message));
			try {
				await open(fresh, "/prototype");
				const wanted = await fresh.screenshot();
				await open(page, "/prototype");
				await loseGraphics(page);
				await page.setViewportSize(RESIZED);
				await restoreGraphics(page);
				const after = await page.screenshot();
				expect(after.equals(wanted), "the picture changed").toBe(true);
				expect(errors).toEqual([]);
			} finally {
				await page.close();
				await fresh.close();
			}
		});
	});
});
