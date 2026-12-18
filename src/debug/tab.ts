import type { Config } from "../config";
import type { Slider } from "../config/define";
import type { Theme } from "../render/minimal/board-view";
import type { BoardLayout } from "../render/minimal/layout";
import "./tab.css";

const PERCENT = 100;
const MOST_STEP = 4; // css px: enough for Windows' 125, 150 and 175% scales
const WHOLE = 1e-6;
const SAMPLES = 30; // keyframes of the spring
const TIMES = Array.from({ length: SAMPLES + 1 }, (_, i) => i / SAMPLES);

/** From 0 to 1, going past by the bounce (%) a third of the way through. */
function spring(bounce: number): (at: number) => number {
	const damping = -3 * Math.log(bounce / PERCENT || 1e-4);
	return (at) =>
		at === 1 ? 1 : 1 - Math.exp(-damping * at) * Math.cos(3 * Math.PI * at);
}

/**
 * The smallest distance that is whole in css px and in screen px. Rows that
 * are that far apart are all drawn alike. At an odd zoom: one screen px.
 */
function rowStep(ratio: number): number {
	for (let step = 1; step <= MOST_STEP; step++) {
		const screen = step * ratio;
		if (Math.abs(screen - Math.round(screen)) < WHOLE) return step;
	}
	return 1 / ratio;
}

interface Row {
	readonly setting: Slider;
	readonly change: (value: number) => void;
	/** Only once the slider is let go, not on the way. */
	readonly onRelease?: boolean;
}

interface Group {
	readonly title: string;
	readonly rows: readonly Row[];
}

/** The Debug tab and the panel it opens. A few values: more as we need them. */
export class DebugTab {
	private readonly element = document.createElement("button");
	private readonly panel = document.createElement("div");
	private readonly sections: HTMLElement[] = [];
	private drawn: Parameters<DebugTab["redraw"]> | null = null;
	/** Which side of the tab it was drawn on last. */
	private beside: boolean | null = null;
	private slide: Animation | null = null;

	constructor(groups: readonly Group[]) {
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
		for (const group of groups) this.addGroup(group);
		document.body.append(this.element, this.panel);
	}

	/** A heading that folds its rows away, like Breakout Orbit's. Closed at first. */
	private addGroup({ title, rows }: Group): void {
		const section = document.createElement("section");
		const heading = document.createElement("h2");
		const button = document.createElement("button");
		button.type = "button";
		const name = document.createElement("span");
		name.textContent = title;
		name.dataset.squish = ""; // only the name reacts (ui-motion.ts)
		button.append(name);
		button.setAttribute("aria-expanded", "false");
		button.addEventListener("click", (event) => {
			// After the mouse, the keys go back to the game (#21).
			if (event.detail > 0) button.blur();
			this.open(section);
		});
		heading.append(button);
		const body = document.createElement("div");
		for (const row of rows) this.addRow(body, row);
		section.append(heading, body);
		this.sections.push(section);
		this.panel.append(section);
	}

	/** Opens one and closes the others, or closes it if it was open. */
	private open(wanted: HTMLElement): void {
		const opening = !wanted.classList.contains("is-open");
		// How it looks now, to move from there.
		const top = this.panel.offsetTop;
		const height = this.panel.offsetHeight;
		const was = this.sections.map((section) => this.rowsHeight(section));
		for (const section of this.sections) {
			const open = opening && section === wanted;
			section.classList.toggle("is-open", open);
			section
				.querySelector("button")
				?.setAttribute("aria-expanded", String(open));
		}
		this.unfold({ top, height }, was);
	}

	/** As tall as a group's rows are drawn now: 0 while folded. */
	private rowsHeight(section: HTMLElement): number {
		return section.querySelector("div")?.offsetHeight ?? 0;
	}

	/**
	 * Places it again, and gets there on one spring: the rows unfold past their
	 * height and bounce back, and the whole menu squashes with them.
	 */
	private unfold(
		old: { top: number; height: number },
		was: readonly number[],
	): void {
		if (!this.drawn) return;
		this.redraw(...this.drawn);
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const { motion } = this.drawn[1];
		const top = this.panel.offsetTop;
		const height = this.panel.offsetHeight;
		// How far from its new height the menu is, frame by frame.
		const off = TIMES.map(() => 0);
		const timing = { duration: motion.groupTime.value };
		const rise = spring(motion.groupBounce.value);
		this.sections.forEach((section, i) => {
			const rows = section.querySelector("div");
			const from = was[i] ?? 0;
			const to = this.rowsHeight(section);
			if (!rows || from === to) return;
			const gap = Number.parseFloat(getComputedStyle(section).rowGap) || 0;
			const frames = TIMES.map((at) => {
				// Folding away it has nowhere to go past, so it only eases.
				const done = to > from ? rise(at) : 1 - (1 - at) ** 3;
				const height = Math.max(0, from + (to - from) * done);
				// Folded, it takes no room, not even the gap above it.
				const whole = Math.max(from, to);
				const share = whole > 0 ? Math.min(1, height / whole) : 0;
				return { height, share };
			});
			frames.forEach((frame, k) => {
				const shown = to > 0 ? 1 : 0;
				off[k] =
					(off[k] ?? 0) + frame.height - to + gap * (frame.share - shown);
			});
			rows.animate(
				frames.map(({ height }) => ({
					height: `${height}px`,
					overflow: "hidden",
					display: "grid",
					alignContent: "start",
				})),
				timing,
			);
			// The gap above the rows too: a margin can't take it away.
			section.animate(
				frames.map(({ share }) => ({ rowGap: `${gap * share}px` })),
				timing,
			);
		});
		const squash = motion.groupSquash.value / PERCENT;
		// Its middle goes straight to the new one, however the height bounces.
		const from = old.top + old.height / 2;
		const to = top + height / 2;
		this.panel.animate(
			TIMES.map((at, k) => {
				// Wide and low, then tall and narrow, dying away.
				const wobble = squash * Math.sin(3 * Math.PI * at) * (1 - at);
				return {
					top: `${from + (to - from) * (1 - (1 - at) ** 3) - (height + (off[k] ?? 0)) / 2}px`,
					transform: `scale(${1 + wobble}, ${1 - wobble})`,
					transformOrigin: "50% 50%",
				};
			}),
			timing,
		);
	}

	private addRow(body: HTMLElement, { setting, change, onRelease }: Row): void {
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
			if (!onRelease) change(input.valueAsNumber);
		});
		if (onRelease) {
			input.addEventListener("change", () => change(input.valueAsNumber));
		}
		// So the keys don't keep moving the slider after a drag.
		input.addEventListener("pointerup", () => input.blur());
		// A click on the name would give the slider the keys (#21).
		line.addEventListener("click", (event) => {
			if (event.target !== input) event.preventDefault();
		});
		line.append(name, input, number);
		body.append(line);
	}

	redraw(layout: BoardLayout, config: Config, theme: Theme): void {
		this.drawn = [layout, config, theme];
		const { card, tab, uiScale } = layout;
		const { look, ui } = config;
		const fontSize = ui.tabTextSize.value * uiScale;
		const spaced = (size: number): string =>
			`${(size * ui.tabLetterSpacing.value) / PERCENT}px`;
		const panelFontSize = ui.panelTextSize.value * uiScale;
		// Every row starts in the same place within a pixel, or some lines come
		// out thicker than others.
		const ratio = window.devicePixelRatio;
		const snap = (size: number): number => Math.round(size * ratio) / ratio;
		const pixels = (size: number): number =>
			Math.max(1, Math.round(size * ratio));
		const track = pixels(ui.sliderTrackHeight.value * uiScale);
		const step = rowStep(ratio);
		const inSteps = (size: number): number =>
			step * Math.max(1, Math.round(size / step));
		const rowGap = ui.panelRowGap.value * uiScale;
		const betweenRows = inSteps(2 * rowGap);
		const nameGap = betweenRows / 2;
		const slider = inSteps(nameGap + ui.sliderHeight.value * uiScale) - nameGap;
		// Centred on the line, with whole pixels left on both sides.
		const thumb =
			track +
			2 * Math.round((ui.sliderThumb.value * uiScale * ratio - track) / 2);
		const line = (panelFontSize * ui.panelLineHeight.value) / PERCENT;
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
			padding: `${snap(ui.panelPaddingY.value * uiScale)}px ${snap(ui.panelPaddingX.value * uiScale)}px`,
			lineHeight: `${inSteps(line)}px`,
			borderRadius: `${ui.panelCorner.value * uiScale}px`,
			background: `color-mix(in srgb, ${tint} ${look.panelSolidness.value}%, transparent)`,
			// Even a blur of 0 is a filter, and it freezes the first opening.
			backdropFilter:
				look.panelBlur.value > 0 ? `blur(${look.panelBlur.value}px)` : "none",
			fontSize: `${panelFontSize}px`,
			letterSpacing: spaced(panelFontSize),
		});
		const { style } = this.panel;
		style.setProperty("--rest", look.sliderTrack[theme]);
		for (const [name, size] of [
			["--between-rows", betweenRows],
			["--row-gap", nameGap],
			["--slider", slider],
			// In whole steps too, so the rows below stay on whole pixels.
			["--heading-room", inSteps(ui.panelHeadingRoom.value * uiScale)],
			["--track", track / ratio],
			["--thumb", thumb / ratio],
		] as const) {
			style.setProperty(name, `${size}px`);
		}

		// Beside the board, left of the tab. It never gets narrower to stay there:
		// with no room for all of it, it goes inside the board.
		// Not getBoundingClientRect: that shrinks while the panel pops.
		// As wide as its widest group, whichever is open: it only changes in height.
		const open = this.sections.map((s) => s.classList.contains("is-open"));
		for (const section of this.sections) section.classList.add("is-open");
		const widest = this.panel.offsetWidth + 1;
		this.sections.forEach((section, i) => {
			section.classList.toggle("is-open", open[i]);
		});
		// And never narrower than its least.
		const wanted = Math.min(
			Math.max(widest, ui.panelMinWidth.value * uiScale),
			card.width - 2 * gap,
		);
		const room = tab.x - 2 * gap;
		const beside = room >= wanted;
		const left = beside ? tab.x - gap - wanted : card.x + gap;
		style.width = `${wanted}px`;
		// Where it is on screen now, halfway across or not.
		const moved = Number.parseFloat(getComputedStyle(this.panel).translate);
		const oldLeft = Number.parseFloat(style.left) + (moved || 0);
		style.left = `${left}px`;
		// No taller than the board, less the same gap.
		style.maxHeight = `${card.height - 2 * gap}px`;
		// Centred on the tab: it grows up and down alike.
		const middle = tab.y + (tab.height - this.panel.offsetHeight) / 2;
		const lowest = card.y + card.height - gap - this.panel.offsetHeight;
		style.top = `${snap(Math.max(card.y + gap, Math.min(middle, lowest)))}px`;
		// It grows out of the tab.
		const from = beside ? tab.x : tab.x + tab.width;
		style.transformOrigin = `${from - left}px 50%`;
		const changed = this.beside !== null && this.beside !== beside;
		this.beside = beside;
		if (changed) this.slideAcross(oldLeft - left, config);
	}

	/** To the tab's other side: stretched on the way, squished as it lands. */
	private slideAcross(away: number, { motion }: Config): void {
		this.slide?.cancel();
		if (this.panel.classList.contains("is-closed")) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const arrive = spring(motion.sideBounce.value);
		const squash = motion.sideSquash.value / PERCENT;
		this.slide = this.panel.animate(
			TIMES.map((at) => {
				const wobble = squash * Math.sin(3 * Math.PI * at) * (1 - at);
				return {
					translate: `${away * (1 - arrive(at))}px 0`,
					scale: `${1 + wobble} ${1 - wobble}`,
					transformOrigin: "50% 50%",
				};
			}),
			{ duration: motion.sideTime.value },
		);
	}
}
