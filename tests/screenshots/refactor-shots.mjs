// Safety net for the motion and drawing refactor (#42, #41): screenshots of the
// game with its clock frozen, compared byte for byte.
//
//   npm run test:shots            the first run saves the baseline, later runs compare
//   npm run test:shots -- soft    only the soft-drop set (or: tap)
//
// Save the baseline BEFORE changing any code. To save it again, delete
// tests/screenshots/baseline. The pictures are only comparable on the same PC and
// browser, so they are not in the repository. It takes a few minutes and needs
// Chrome. It does not reach the settling wiring or a single instant hard drop.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const only = process.argv[2]; // "soft" or "tap": just that set
const home = "tests/screenshots";
const baseline = `${home}/baseline${only ? `-${only}` : ""}`;
const comparing = existsSync(`${baseline}/hashes.json`);
const out = comparing ? `${home}/latest${only ? `-${only}` : ""}` : baseline;
mkdirSync(out, { recursive: true });
const server = await createServer({
	logLevel: "silent",
	server: { port: 5199, strictPort: true, host: "127.0.0.1" },
});
await server.listen();
const base = "http://127.0.0.1:5199/";
const browser = await chromium.launch({ channel: "chrome" });
const hashes = {};
let shotNo = 0;

async function play(page, ms, frame = 16) {
	await page.evaluate(
		async ([total, size]) => {
			for (let left = total; left > 0; left -= size) {
				window.gameTime += Math.min(left, size);
				await new Promise(requestAnimationFrame);
			}
			for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
		},
		[ms, frame],
	);
}
async function shot(page, name) {
	const buf = await page.screenshot({ animations: "disabled" });
	const file = `${String(++shotNo).padStart(3, "0")}-${name}.png`;
	writeFileSync(`${out}/${file}`, buf);
	hashes[file] = createHash("sha1").update(buf).digest("hex");
}
async function open(url, opts = {}) {
	const page = await browser.newPage({
		viewport: { width: 1000, height: 900 },
		...opts,
	});
	await page.addInitScript(() => {
		window.gameTime = 0;
		const frame = window.requestAnimationFrame.bind(window);
		window.requestAnimationFrame = (done) => frame(() => done(window.gameTime));
	});
	await page.goto(base + url);
	await page.getByRole("button", { name: "Play" }).click();
	await page.locator("canvas").waitFor();
	return page;
}
const AFTER_DROP = [40, 120, 250, 450, 700, 1000, 1500, 2200, 3000];
async function dropAndWatch(page, name) {
	await page.keyboard.press("Space");
	let at = 0;
	for (const t of AFTER_DROP) {
		await play(page, t - at);
		at = t;
		await shot(page, `${name}-drop+${t}`);
	}
}

if (!only) {
	// 1. Test boards: the intro, a hard drop, then a second drop.
	for (const slug of [
		"two-lines-apart",
		"chain",
		"four-lines",
		"bridge",
		"tall-stub",
		"long-bar-on-a-base",
		"t",
		"z",
		"square-two-lines",
	]) {
		const page = await open(`?test=${slug}`);
		await play(page, 300);
		await shot(page, `${slug}-intro300`);
		await play(page, 1500);
		await shot(page, `${slug}-start`);
		await dropAndWatch(page, `${slug}-1`);
		await dropAndWatch(page, `${slug}-2`);
		await page.close();
	}
	// 1b. The next piece locks while the last clear is still playing (the settling case).
	for (const slug of [
		"two-lines-apart",
		"chain",
		"four-lines",
		"bridge",
		"square-two-lines",
		"t",
	]) {
		for (const wait of [0, 60, 150, 300, 500, 800, 1200]) {
			const page = await open(`?test=${slug}`);
			await play(page, 1800);
			await page.keyboard.press("Space");
			await play(page, wait);
			await page.keyboard.press("Space");
			let at = 0;
			for (const t of [60, 200, 400, 700, 1100, 1700]) {
				await play(page, t - at);
				at = t;
				await shot(page, `${slug}-early-w${wait}+${t}`);
			}
			await page.close();
		}
	}
	// 2. Moves: slide, spin and soft drop, then R to the next board, T to restart, P to pause.
	{
		const page = await open("?test=t");
		await play(page, 1800);
		for (const key of ["ArrowLeft", "ArrowUp", "ArrowLeft"]) {
			await page.keyboard.press(key);
			await play(page, 90);
			await shot(page, `moves-${key}`);
		}
		await page.keyboard.down("ArrowDown");
		await play(page, 200);
		await shot(page, "moves-softdrop-200");
		await play(page, 400);
		await shot(page, "moves-softdrop-600");
		await page.keyboard.up("ArrowDown");
		await play(page, 500);
		await shot(page, "moves-released");
		await page.keyboard.press("KeyP");
		await play(page, 300);
		await shot(page, "paused");
		await page.keyboard.press("KeyP");
		await play(page, 300);
		await shot(page, "unpaused");
		await page.keyboard.press("KeyR");
		await play(page, 1800);
		await shot(page, "next-board");
		await page.keyboard.press("KeyT");
		await play(page, 1800);
		await shot(page, "restarted");
		await page.close();
	}
	// 3. The look: dark, reduced motion, a small window (redraw), and the normal game.
	for (const [name, opts] of [
		["dark", { colorScheme: "dark" }],
		["reduced", { reducedMotion: "reduce" }],
		["small", { viewport: { width: 520, height: 700 } }],
	]) {
		const page = await open("?test=chain", opts);
		await play(page, 1800);
		await dropAndWatch(page, `chain-${name}`);
		await page.close();
	}
	{
		const page = await open("");
		await play(page, 2500);
		await shot(page, "normal-start");
		await page.keyboard.press("Space");
		await play(page, 1500);
		await shot(page, "normal-drop+1500");
		await page.setViewportSize({ width: 700, height: 800 });
		await play(page, 300);
		await shot(page, "normal-resized");
		await page.close();
	}
}
// 1c. The next piece is soft-dropped, so it locks while the last clear is still playing.
for (const slug of [
	"two-lines-apart",
	"chain",
	"four-lines",
	"bridge",
	"square-two-lines",
	"t",
]) {
	for (const wait of [0, 60, 150, 300, 500]) {
		if (only !== undefined && only !== "soft") continue;
		const page = await open(`?test=${slug}`);
		await play(page, 1800);
		await page.keyboard.press("Space");
		await play(page, wait);
		await page.keyboard.down("ArrowDown");
		let at = 0;
		for (const t of [100, 300, 600, 1000, 1500, 2200]) {
			await play(page, t - at);
			at = t;
			await shot(page, `${slug}-soft-w${wait}+${t}`);
		}
		await page.keyboard.up("ArrowDown");
		await page.close();
	}
}
// 1d. A player taps Space again and again: the next piece locks the moment it is in.
for (const slug of [
	"two-lines-apart",
	"chain",
	"four-lines",
	"bridge",
	"square-two-lines",
	"t",
]) {
	if (only !== undefined && only !== "tap") continue;
	const page = await open(`?test=${slug}`);
	await play(page, 1800);
	for (let i = 0; i < 24; i++) {
		await page.keyboard.press("Space");
		await play(page, 50);
		if (i % 2 === 1) await shot(page, `${slug}-tap-${(i + 1) * 50}`);
	}
	await page.close();
}
writeFileSync(`${out}/hashes.json`, JSON.stringify(hashes, null, 1));
console.log(`${shotNo} screenshots in ${out}`);
if (!comparing)
	console.log(
		"No baseline yet: these are now the baseline, nothing was compared.",
	);
await browser.close();
await server.close();
if (comparing) {
	const before = JSON.parse(readFileSync(`${baseline}/hashes.json`, "utf8"));
	const files = new Set([...Object.keys(before), ...Object.keys(hashes)]);
	const different = [...files].filter((file) => before[file] !== hashes[file]);
	console.log(`${different.length} of ${files.size} differ from the baseline`);
	for (const file of different.slice(0, 20)) console.log(`  ${file}`);
	if (different.length > 0) process.exitCode = 1;
}
