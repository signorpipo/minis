import { Container, Graphics, Text } from "pixi.js";
import type { Config } from "../../config";
import type { Theme } from "./board-view";
import type { BoardLayout, Rect } from "./layout";
import { formatTime, type ReadoutValues, rowScale } from "./readouts";

const PERCENT = 100;
const FONT = ["Nunito", "system-ui", "sans-serif"];

/** A small grey label and its number. */
class Readout extends Container {
	private readonly caption: Text;
	private readonly number = new Text({ text: "" });

	constructor(label: string) {
		super();
		this.caption = new Text({ text: label.toUpperCase() });
		this.addChild(this.caption, this.number);
	}

	/** Restyles it and returns its width. */
	update(
		value: string,
		{ look, ui }: Config,
		theme: Theme,
		scale: number,
	): number {
		const fontSize = ui.textSize.value * scale;
		const letterSpacing = (fontSize * ui.letterSpacing.value) / PERCENT;
		const base = { fontFamily: FONT, fontSize, letterSpacing };

		this.caption.style = {
			...base,
			fontWeight: "700",
			fill: look.label[theme],
		};
		this.number.style = { ...base, fontWeight: "800", fill: look.ink[theme] };
		this.number.text = value;

		this.caption.position.set(0, -this.caption.height / 2);
		const numberX = this.caption.width + ui.valueGap.value * scale;
		this.number.position.set(numberX, -this.number.height / 2);
		return numberX + this.number.width;
	}
}

/** The thin rows of readouts above and below the board. */
export class ReadoutsView extends Container {
	private readonly lines = new Readout("Lines");
	private readonly time = new Readout("Time");
	private readonly best = new Readout("Best");
	private readonly next = new Graphics();

	constructor() {
		super({ eventMode: "none" });
		this.addChild(this.lines, this.next, this.time, this.best);
	}

	redraw(
		layout: BoardLayout,
		config: Config,
		theme: Theme,
		values: ReadoutValues,
	): void {
		const { header, footer, uiScale } = layout;
		const { ui } = config;
		const middleY = Math.round(header.y + header.height / 2);
		const centreX = header.x + header.width / 2;

		const linesWidth = this.lines.update(
			String(values.lines),
			config,
			theme,
			uiScale,
		);
		const timeWidth = this.time.update(
			formatTime(values.seconds),
			config,
			theme,
			uiScale,
		);
		const bestWidth = this.best.update(
			String(values.bestLines),
			config,
			theme,
			uiScale,
		);

		const xs = values.next.map((cell) => cell.x);
		const nextColumns = xs.length ? Math.max(...xs) - Math.min(...xs) + 1 : 0;
		const inset = ui.readoutInset.value * uiScale;
		const shrink = rowScale(header.width, {
			inset,
			side: Math.max(linesWidth, timeWidth),
			space: ui.nextSpace.value * uiScale,
			middle: nextColumns * ui.nextCell.value * uiScale,
		});

		this.drawNext(header, values.next, config, theme, uiScale * shrink);
		for (const readout of [this.lines, this.time, this.best]) {
			readout.scale.set(shrink);
		}
		this.lines.position.set(Math.round(header.x + inset * shrink), middleY);
		this.time.position.set(
			Math.round(header.x + header.width - (inset + timeWidth) * shrink),
			middleY,
		);
		this.best.position.set(
			Math.round(centreX - (bestWidth * shrink) / 2),
			Math.round(footer.y + footer.height / 2),
		);
	}

	/** Draws the next piece in the middle of the row. */
	private drawNext(
		header: Rect,
		cells: ReadoutValues["next"],
		{ look, ui }: Config,
		theme: Theme,
		scale: number,
	): void {
		this.next.clear();
		if (cells.length === 0) return;

		const size = ui.nextCell.value * scale;
		const gap = (size * ui.nextCellGap.value) / PERCENT;
		const corner = (size * ui.nextCellCorner.value) / PERCENT;
		const xs = cells.map((cell) => cell.x);
		const ys = cells.map((cell) => cell.y);
		const left = Math.min(...xs);
		const top = Math.min(...ys);
		const width = (Math.max(...xs) - left + 1) * size;
		const height = (Math.max(...ys) - top + 1) * size;
		const x = header.x + (header.width - width) / 2;
		const y = header.y + (header.height - height) / 2;

		for (const cell of cells) {
			this.next.roundRect(
				x + (cell.x - left) * size + gap / 2,
				y + (cell.y - top) * size + gap / 2,
				size - gap,
				size - gap,
				corner,
			);
		}
		this.next.fill(look.piece[theme]);
	}
}
