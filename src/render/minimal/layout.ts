import type { Config } from "../../config";

const REFERENCE_HEIGHT = 1080; // the screen height that config's px sizes are written for
const PERCENT = 100;
const PREVIEW_ROWS = 2; // a piece is at most that tall as it appears

export interface Rect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface BoardLayout {
	/** The side of one cell, in whole pixels. */
	readonly cell: number;
	/** Multiply a config px size of the board by this to fit the current screen. */
	readonly scale: number;
	/** The same for text and the interface, which stop shrinking sooner. */
	readonly uiScale: number;
	/** The rounded card. */
	readonly card: Rect;
	/** The cells, inside the card's padding. */
	readonly cells: Rect;
	/** A cell of the next piece: a set share of a real one. */
	readonly nextCell: number;
	/** The row of readouts above the board. */
	readonly header: Rect;
	/** The row below the board. */
	readonly footer: Rect;
	/** The Debug tab, left of the board. */
	readonly tab: Rect;
}

/**
 * Fits the board and the interface around it to the screen: the board stays
 * centred with whole-pixel cells, and nothing is cropped.
 */
export function layoutBoard(
	screenWidth: number,
	screenHeight: number,
	{ board, look, ui }: Config,
): BoardLayout {
	const columns = board.columns.value;
	const rows = board.rows.value;
	const boardShare = look.boardHeight.value / PERCENT;
	const margin = look.screenMargin.value;

	const measure = (cell: number) => {
		const scale = (cell * rows) / (REFERENCE_HEIGHT * boardShare);
		const uiScale = Math.max(scale, ui.minScale.value / PERCENT);
		const padding = Math.round(look.cardPadding.value * scale);
		const readoutHeight = Math.round(ui.readoutHeight.value * uiScale);
		const nextCell = (cell * ui.nextSize.value) / PERCENT;
		// The row above is as tall as the next piece needs.
		const headerHeight = Math.max(
			readoutHeight,
			Math.ceil(nextCell * PREVIEW_ROWS),
		);
		const readoutGap = Math.round(ui.readoutGap.value * uiScale);
		const tabWidth = Math.round(ui.tabWidth.value * uiScale);
		const tabGap = Math.round(ui.tabGap.value * uiScale);
		const width = cell * columns + 2 * padding;
		const height = cell * rows + 2 * padding;
		// The room is the same on both sides, so the board stays centred.
		const fits =
			width + 2 * (tabWidth + tabGap + margin) <= screenWidth &&
			height + 2 * (headerHeight + readoutGap + margin) <= screenHeight;
		return {
			cell,
			scale,
			uiScale,
			padding,
			readoutHeight,
			headerHeight,
			nextCell,
			readoutGap,
			tabWidth,
			tabGap,
			width,
			height,
			fits,
		};
	};

	// Start from the size the board wants, then shrink until everything fits.
	let size = measure(
		Math.max(1, Math.floor((screenHeight * boardShare) / rows)),
	);
	while (!size.fits && size.cell > 1) size = measure(size.cell - 1);

	const { cell, scale, uiScale, padding, width, height } = size;
	const x = Math.floor((screenWidth - width) / 2);
	const y = Math.floor((screenHeight - height) / 2);
	const tabHeight = Math.min(height, Math.round(ui.tabHeight.value * uiScale));

	return {
		cell,
		scale,
		uiScale,
		nextCell: size.nextCell,
		card: { x, y, width, height },
		cells: {
			x: x + padding,
			y: y + padding,
			width: cell * columns,
			height: cell * rows,
		},
		header: {
			x,
			y: y - size.readoutGap - size.headerHeight,
			width,
			height: size.headerHeight,
		},
		footer: {
			x,
			y: y + height + size.readoutGap,
			width,
			height: size.readoutHeight,
		},
		tab: {
			x: x - size.tabGap - size.tabWidth,
			y: y + Math.floor((height - tabHeight) / 2),
			width: size.tabWidth,
			height: tabHeight,
		},
	};
}
