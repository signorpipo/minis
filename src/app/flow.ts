/** Which screen the player is on. The game only runs while `playing`. */
export type Screen = "start" | "playing" | "paused";

/** The start screen, then play, with a pause that can be left again. */
export class Flow {
	screen: Screen = "start";

	get running(): boolean {
		return this.screen === "playing";
	}

	/** The start button, or the resume button. */
	play(): void {
		this.screen = "playing";
	}

	/** P: pauses a running game, or resumes a paused one. Does nothing on the start screen. */
	togglePause(): void {
		if (this.screen === "playing") this.screen = "paused";
		else if (this.screen === "paused") this.screen = "playing";
	}
}
