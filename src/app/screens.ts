import type { Config } from "../config";
import type { Theme } from "../render/minimal/board-view";
import type { Flow } from "./flow";

const TEXT: Readonly<
	Record<"start" | "paused", { title: string; line: string; button: string }>
> = {
	start: { title: "Minis", line: "A Tetromino Experiment", button: "Play" },
	paused: { title: "Paused", line: "Your game is waiting", button: "Resume" },
};

/**
 * The start and pause screens, in Breakout Orbit's menu style: the page colour
 * over the game, a title, a line, one pill button. Plain HTML over the canvas.
 */
export class Screens {
	private readonly element = document.createElement("div");
	private readonly title = document.createElement("h1");
	private readonly line = document.createElement("p");
	private readonly button = document.createElement("button");
	private shown: Flow["screen"] | null = null;

	constructor(
		private readonly flow: Flow,
		/** Called when the player starts or resumes. */
		private readonly onPlay: () => void,
	) {
		this.element.className = "screen";
		this.button.type = "button";
		this.button.addEventListener("click", () => {
			this.flow.play();
			this.onPlay();
			this.update();
		});
		this.element.append(this.title, this.line, this.button);
		document.body.append(this.element);
		this.update();
	}

	/** Shows the screen that matches the flow. Call after the flow changes. */
	update(): void {
		const { screen } = this.flow;
		if (screen === this.shown) return;
		this.shown = screen;
		this.element.hidden = screen === "playing";
		if (screen === "playing") {
			// The keys must reach the game, not a button.
			this.button.blur();
			return;
		}
		const text = TEXT[screen];
		this.title.textContent = text.title;
		this.line.textContent = text.line;
		this.button.textContent = text.button;
		this.button.focus();
	}

	paint({ look }: Config, theme: Theme): void {
		const { style } = this.element;
		style.setProperty("--ink", look.ink[theme]);
		style.setProperty("--soft", look.label[theme]);
		style.setProperty("--board", look.card[theme]);
		style.setProperty("--cover", `${look.screenCover.value}%`);
	}
}
