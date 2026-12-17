import { Container, Graphics, Text } from "pixi.js";
import type { Config } from "../../config";
import { type Cell, PIECE_TYPES, pieceCells } from "../../core/pieces";
import type { Theme } from "./board-view";
import { FadeMask } from "./fade-mask";
import type { BoardLayout } from "./layout";
import { drawNextPiece } from "./next-piece";
import { formatTime, type ReadoutValues, rowScale } from "./readouts";

const PERCENT = 100;
// The room kept for the next piece, so the row doesn't change with each shape.
const WIDEST = Math.max(
	...PIECE_TYPES.flatMap((type) => pieceCells(type, 0).map(({ x }) => x + 1)),
);
const FONT = ["Nunito", "system-ui", "sans-serif"];

interface NextPose {
	readonly width: number;
	readonly height: number;
	readonly lift: number;
	/** All of it, none of it, or fading toward a line, in cells. */
	readonly shows: "all" | "nowhere" | { line: number; fade: number };
}

/** A small grey label and its number. */
class Readout extends Container {
	private readonly caption: Text;
	private readonly number = new Text({ text: "" });
	private numberX = 0;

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

		this.numberX = this.caption.width + ui.valueGap.value * scale;
		return this.numberX + this.number.width;
	}

	/**
	 * Puts it at x, centred on y. Each text starts on a whole screen pixel:
	 * between two, its picture is smeared over both.
	 */
	place(x: number, y: number, ratio: number): void {
		const snap = (value: number): number => Math.round(value * ratio) / ratio;
		this.caption.position.set(snap(x), snap(y - this.caption.height / 2));
		this.number.position.set(
			snap(x + this.numberX),
			snap(y - this.number.height / 2),
		);
	}
}

/** The thin rows of readouts above and below the board. */
export class ReadoutsView extends Container {
	private readonly lines = new Readout("Lines");
	private readonly time = new Readout("Time");
	private readonly best = new Readout("Best");
	private readonly next = new Graphics();
	private readonly nextMarks = new Graphics();
	private readonly nextFade = new FadeMask();
	private readonly nextPiece = new Container();

	constructor() {
		super({ eventMode: "none" });
		this.nextPiece.addChild(this.nextFade, this.next, this.nextMarks);
		this.addChild(this.lines, this.nextPiece, this.time, this.best);
	}

	/** Squishes or lifts the next piece about its middle, and fades or hides it. */
	poseNext(
		layout: BoardLayout,
		{ width, height, lift, shows }: NextPose,
	): void {
		const { header, cells, cell } = layout;
		const fading = typeof shows !== "string";
		this.nextPiece.visible = shows !== "nowhere";
		this.nextFade.visible = fading;
		if (fading) {
			const line = cells.y + shows.line * cell;
			this.nextFade.place("above", line, shows.fade, layout);
		}
		const mask = fading ? this.nextFade : null;
		if ((this.nextPiece.mask ?? null) !== mask) this.nextPiece.mask = mask;
		const x = header.x + header.width / 2;
		const y = header.y + header.height / 2;
		for (const part of [this.next, this.nextMarks]) {
			part.pivot.set(x, y);
			part.position.set(x, y - lift * cell);
			part.scale.set(width, height);
		}
	}

	/** Only the next piece: it changes with every piece, the texts don't. */
	showNext(
		cells: readonly Cell[],
		{ header, nextCell, cell, scale }: BoardLayout,
		config: Config,
		theme: Theme,
	): void {
		drawNextPiece(
			this.next,
			this.nextMarks,
			cells,
			header,
			nextCell,
			// Every line in it is that share of a real piece's.
			(scale * nextCell) / cell,
			config,
			theme,
		);
	}

	redraw(
		layout: BoardLayout,
		config: Config,
		theme: Theme,
		values: ReadoutValues,
		ratio: number,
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

		const inset = ui.readoutInset.value * uiScale;
		const shrink = rowScale(header.width, {
			inset,
			side: Math.max(linesWidth, timeWidth),
			space: ui.nextSpace.value * uiScale,
			middle: WIDEST * layout.nextCell,
		});

		const nextScale = uiScale * shrink;
		this.showNext(values.next, layout, config, theme);
		// A row that must shrink is written smaller, not scaled: that blurs it too.
		const written = (readout: Readout, value: string, width: number): number =>
			shrink < 1 ? readout.update(value, config, theme, nextScale) : width;
		written(this.lines, String(values.lines), linesWidth);
		const timeWide = written(this.time, formatTime(values.seconds), timeWidth);
		const bestWide = written(this.best, String(values.bestLines), bestWidth);
		const right = header.x + header.width - inset * shrink;
		this.lines.place(header.x + inset * shrink, middleY, ratio);
		this.time.place(right - timeWide, middleY, ratio);
		this.best.place(
			centreX - bestWide / 2,
			footer.y + footer.height / 2,
			ratio,
		);
	}
}
