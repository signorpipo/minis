import type { Page } from "playwright";

declare global {
	interface Window {
		gameTime: number;
	}
}

/**
 * The game's time moves only when a test moves it, so screenshots can be
 * compared while a piece falls. PixiJS's ticker takes its time from the frames.
 */
export async function holdGameTime(page: Page): Promise<void> {
	await page.addInitScript(() => {
		window.gameTime = 0;
		const frame = window.requestAnimationFrame.bind(window);
		window.requestAnimationFrame = (done) => frame(() => done(window.gameTime));
	});
}

/** Plays `ms` of game time, in frames of `frameMs`. */
export async function playGameTime(
	page: Page,
	ms: number,
	frameMs = 100,
): Promise<void> {
	await page.evaluate(
		async ([total, size]) => {
			for (let left = total; left > 0; left -= size) {
				window.gameTime += Math.min(left, size);
				await new Promise(requestAnimationFrame);
			}
			// So the last one is on screen.
			for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
		},
		[ms, frameMs] as const,
	);
}

/** Presses the start screen's Play button, as a player does, so the game runs. */
export async function pressPlay(page: Page): Promise<void> {
	await page.getByRole("button", { name: "Play" }).click();
}
