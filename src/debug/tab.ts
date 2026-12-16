import type { Config } from "../config";
import type { Slider } from "../config/define";
import type { Theme } from "../render/minimal/board-view";
import type { BoardLayout } from "../render/minimal/layout";
import "./tab.css";

const PERCENT = 100;

/** The Debug tab and the panel it opens. One value for now: more as we need them. */
export class DebugTab {
	private readonly element = document.createElement("button");
	private readonly panel = document.createElement("label");

	constructor(setting: Slider, change: (value: number) => void) {
		this.element.type = "button";
		this.element.className = "debug-tab";
		this.element.setAttribute("aria-expanded", "false");
		const text = document.createElement("span");
		text.textContent = "Debug";
		this.element.append(text);
		this.element.addEventListener("click", () => {
			this.panel.hidden = !this.panel.hidden;
			this.element.setAttribute("aria-expanded", String(!this.panel.hidden));
		});

		this.panel.className = "debug-panel";
		this.panel.hidden = true;
		const input = document.createElement("input");
		input.type = "range";
		input.min = String(setting.min);
		input.max = String(setting.max);
		input.step = String(setting.step);
		input.value = String(setting.value);
		const number = document.createElement("output");
		number.value = input.value;
		input.addEventListener("input", () => {
			number.value = input.value;
			change(input.valueAsNumber);
		});
		// So the keys don't keep moving the slider after a drag.
		input.addEventListener("pointerup", () => input.blur());
		this.panel.append(setting.label, input, number);

		document.body.append(this.element, this.panel);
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

		// Beside the board, left of the tab. Over the board only if there's no room.
		const gap = ui.tabGap.value * uiScale;
		Object.assign(this.panel.style, {
			top: `${tab.y}px`,
			borderRadius: `${ui.tabCorner.value * uiScale}px`,
			background: look.card[theme],
			color: look.ink[theme],
			fontSize: `${fontSize}px`,
		});
		// A hidden panel has no width, so measure it shown.
		const { hidden } = this.panel;
		this.panel.hidden = false;
		const left = tab.x - gap - this.panel.offsetWidth;
		this.panel.hidden = hidden;
		this.panel.style.left = `${left >= 0 ? left : tab.x + tab.width + gap}px`;
	}
}
