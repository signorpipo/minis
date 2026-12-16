import { chromium } from "playwright";
import { build, preview } from "vite";
import { expect, test } from "vitest";

const OUT_DIR = "node_modules/.cache/minis-browser-panel";

test("the Debug tab opens the panel, and its slider changes the pieces", async () => {
	await build({
		mode: "playtest",
		logLevel: "silent",
		build: { outDir: OUT_DIR, emptyOutDir: true },
	});
	const server = await preview({
		logLevel: "silent",
		build: { outDir: OUT_DIR },
		preview: { host: "127.0.0.1", port: 5195, strictPort: false },
	});
	const browser = await chromium.launch({ channel: "chrome" });
	try {
		const page = await browser.newPage();
		await page.goto(server.resolvedUrls?.local[0] ?? "");
		const panel = page.locator(".debug-panel");
		await page.locator(".debug-tab").click();
		expect(await panel.isVisible()).toBe(true);

		const before = await page.screenshot();
		await panel.locator("input").fill("30");
		expect(await panel.locator("output").textContent()).toBe("30");
		expect((await page.screenshot()).equals(before)).toBe(false);

		await page.locator(".debug-tab").click();
		expect(await panel.isHidden()).toBe(true);
	} finally {
		await browser.close();
		await server.close();
	}
});
