import type { Config } from "../../config";

const REFERENCE_HEIGHT = 1080; // the screen height that config's px sizes are written for
const PERCENT = 100;

export interface Rect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface BoardLayout {
	/** The side of one cell, in whole pixels. */
	readonly cell: number;
	/** Multiply a config px size by this to fit the current screen. */
	readonly scale: number;
	/** The rounded card. */
	readonly card: Rect;
	/** The cells, inside the card's padding. */
	readonly cells: Rect;
}

/** Fits the board to the screen: centred, whole-pixel cells, never cropped. */
export function layoutBoard(
	screenWidth: number,
	screenHeight: number,
	{ board, look }: Config,
): BoardLayout {
	const columns = board.columns.value;
	const rows = board.rows.value;
	const edge = 2 * (look.screenMargin.value + look.cardPadding.value);
	const boardShare = look.boardHeight.value / PERCENT;

	const cell = Math.max(
		1,
		Math.floor(
			Math.min(
				(screenHeight * boardShare) / rows,
				(screenHeight - edge) / rows,
				(screenWidth - edge) / columns,
			),
		),
	);
	const scale = Math.min(1, (cell * rows) / (REFERENCE_HEIGHT * boardShare));
	const padding = Math.round(look.cardPadding.value * scale);

	const width = cell * columns + 2 * padding;
	const height = cell * rows + 2 * padding;
	const x = Math.floor((screenWidth - width) / 2);
	const y = Math.floor((screenHeight - height) / 2);

	return {
		cell,
		scale,
		card: { x, y, width, height },
		cells: {
			x: x + padding,
			y: y + padding,
			width: cell * columns,
			height: cell * rows,
		},
	};
}
