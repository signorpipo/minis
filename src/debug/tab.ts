import type { Config } from "../config";
import type { Slider } from "../config/define";
import type { Theme } from "../render/minimal/board-view";
import type { BoardLayout } from "../render/minimal/layout";
import "./tab.css";

const PERCENT = 100;

interface Row {
	readonly setting: Slider;
	readonly change: (value: number) => void;
}

/** The Debug tab and the panel it opens. A few values: more as we need them. */
export class DebugTab {
	private readonly element = document.createElement("button");
	private readonly panel = document.createElement("div");

	constructor(rows: readonly Row[]) {
		this.element.type = "button";
		this.element.className = "debug-tab";
		this.element.setAttribute("aria-expanded", "false");
		const text = document.createElement("span");
		text.textContent = "Debug";
		this.element.append(text);
		this.element.addEventListener("click", (event) => {
			// After the mouse, the keys go back to the game (#21). Not after Enter.
			if (event.detail > 0) this.element.blur();
			const closed = this.panel.classList.toggle("is-closed");
			this.element.setAttribute("aria-expanded", String(!closed));
		});

		this.panel.className = "debug-panel ui-pop is-closed";
		for (const row of rows) this.addRow(row);
		document.body.append(this.element, this.panel);
	}

	private addRow({ setting, change }: Row): void {
		const line = document.createElement("label");
		const name = document.createElement("span");
		name.textContent = setting.label;
		const input = document.createElement("input");
		input.type = "range";
		input.min = String(setting.min);
		input.max = String(setting.max);
		input.step = String(setting.step);
		input.value = String(setting.value);
		const number = document.createElement("output");
		const show = (): void => {
			number.value = input.value;
			const filled =
				(input.valueAsNumber - setting.min) / (setting.max - setting.min);
			input.style.setProperty("--filled", `${filled * PERCENT}%`);
		};
		show();
		input.addEventListener("input", () => {
			show();
			change(input.valueAsNumber);
		});
		// So the keys don't keep moving the slider after a drag.
		input.addEventListener("pointerup", () => input.blur());
		// A click on the name would give the slider the keys (#21).
		line.addEventListener("click", (event) => {
			if (event.target !== input) event.preventDefault();
		});
		line.append(name, input, number);
		this.panel.append(line);
	}

	redraw(
		{ card, tab, uiScale }: BoardLayout,
		{ look, ui }: Config,
		theme: Theme,
	): void {
		const fontSize = ui.tabTextSize.value * uiScale;
		const spaced = (size: number): string =>
			`${(size * ui.tabLetterSpacing.value) / PERCENT}px`;
		const panelFontSize = ui.panelTextSize.value * uiScale;
		for (const part of [this.element, this.panel]) {
			part.style.setProperty("--ink", look.ink[theme]);
			part.style.setProperty("--soft", look.label[theme]);
		}
		Object.assign(this.element.style, {
			left: `${tab.x}px`,
			top: `${tab.y}px`,
			width: `${tab.width}px`,
			height: `${tab.height}px`,
			borderRadius: `${ui.tabCorner.value * uiScale}px`,
			background: look.card[theme],
			fontSize: `${fontSize}px`,
			letterSpacing: spaced(fontSize),
		});

		// A darker tint of the board, a little see-through and frosted, like Breakout
		// Orbit's. That game's is more see-through, but our pieces would hide the text.
		const tint = `color-mix(in srgb, ${look.panel[theme]} ${look.panelTint.value}%, ${look.card[theme]})`;
		// One gap everywhere: board to tab, tab to panel, board's edge to panel.
		const gap = card.x - (tab.x + tab.width);
		Object.assign(this.panel.style, {
			width: "",
			maxWidth: `${card.width - 2 * gap}px`,
			padding: `${ui.panelPaddingY.value * uiScale}px ${ui.panelPaddingX.value * uiScale}px`,
			borderRadius: `${ui.panelCorner.value * uiScale}px`,
			background: `color-mix(in srgb, ${tint} ${look.panelSolidness.value}%, transparent)`,
			backdropFilter: `blur(${look.panelBlur.value}px)`,
			fontSize: `${panelFontSize}px`,
			letterSpacing: spaced(panelFontSize),
		});
		const { style } = this.panel;
		style.setProperty("--rest", look.sliderTrack[theme]);
		for (const [name, size] of [
			["--row-gap", ui.panelRowGap],
			["--slider", ui.sliderHeight],
			["--track", ui.sliderTrackHeight],
			["--thumb", ui.sliderThumb],
		] as const) {
			style.setProperty(name, `${size.value * uiScale}px`);
		}

		// Beside the board, left of the tab, a bit narrower if needed.
		// Inside the board only if there isn't room for that.
		// Not getBoundingClientRect: that shrinks while the panel pops.
		const wanted = Math.min(this.panel.offsetWidth + 1, card.width - 2 * gap);
		const room = tab.x - 2 * gap;
		const beside = room >= Math.min(wanted, ui.panelMinWidth.value * uiScale);
		const width = beside ? Math.min(wanted, room) : wanted;
		const left = beside ? tab.x - gap - width : card.x + gap;
		style.width = `${width}px`;
		style.left = `${left}px`;
		// No taller than the board, less the same gap.
		style.maxHeight = `${card.height - 2 * gap}px`;
		const middle = tab.y + (tab.height - this.panel.offsetHeight) / 2;
		const lowest = card.y + card.height - gap - this.panel.offsetHeight;
		style.top = `${Math.max(card.y + gap, Math.min(middle, lowest))}px`;
		// It grows out of the tab.
		const from = beside ? tab.x : tab.x + tab.width;
		style.transformOrigin = `${from - left}px 50%`;
	}
}
