import type { Config } from "../config";
import type { Theme } from "../render/minimal/board-view";
import type { BoardLayout } from "../render/minimal/layout";
import "./tab.css";

const PERCENT = 100;

/** The Debug tab beside the board. Only its look for now: the panel comes later. */
export class DebugTab {
	private readonly element = document.createElement("div");

	constructor() {
		this.element.className = "debug-tab";
		this.element.setAttribute("aria-hidden", "true");
		const text = document.createElement("span");
		text.textContent = "Debug";
		this.element.append(text);
		document.body.append(this.element);
	}

	redraw(
		{ tab, uiScale }: BoardLayout,
		{ look, ui }: Config,
		theme: Theme,
	): void {
		const fontSize = ui.tabTextSize.value * uiScale;
		Object.assign(this.element.style, {
			left: `${tab.x}px`,
			top: `${tab.y}px`,
			width: `${tab.width}px`,
			height: `${tab.height}px`,
			borderRadius: `${ui.tabCorner.value * uiScale}px`,
			background: look.card[theme],
			color: look.label[theme],
			fontSize: `${fontSize}px`,
			letterSpacing: `${(fontSize * ui.tabLetterSpacing.value) / PERCENT}px`,
		});
	}
}
