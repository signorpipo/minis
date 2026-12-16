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
		{ card, tab, uiScale }: BoardLayout,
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

		// A darker tint of the board, a little see-through and frosted, like Breakout
		// Orbit's. That game's is more see-through, but our pieces would hide the text.
		const tint = `color-mix(in srgb, ${look.panel[theme]} ${look.panelTint.value}%, ${look.card[theme]})`;
		const inset = ui.panelInset.value * uiScale;
		Object.assign(this.panel.style, {
			maxWidth: `${card.width - 2 * inset}px`,
			padding: `${ui.panelPaddingY.value * uiScale}px ${ui.panelPaddingX.value * uiScale}px`,
			borderRadius: `${ui.panelCorner.value * uiScale}px`,
			background: `color-mix(in srgb, ${tint} ${look.panelSolidness.value}%, transparent)`,
			backdropFilter: `blur(${look.panelBlur.value}px)`,
			color: look.ink[theme],
			fontSize: `${fontSize}px`,
		});
		// A hidden panel has no size, so measure it shown.
		const { hidden } = this.panel;
		this.panel.hidden = false;
		const { offsetWidth, offsetHeight } = this.panel;
		this.panel.hidden = hidden;

		// Beside the board, left of the tab. Inside it only if there's no room.
		const beside = tab.x - ui.tabGap.value * uiScale - offsetWidth;
		this.panel.style.left = `${beside >= 0 ? beside : card.x + inset}px`;
		this.panel.style.top = `${tab.y + (tab.height - offsetHeight) / 2}px`;
	}
}
