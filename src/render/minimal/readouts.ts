import type { Point } from "./grid";

const SECONDS_PER_MINUTE = 60;

/** What the readouts show. */
export interface ReadoutValues {
	readonly lines: number;
	readonly bestLines: number;
	readonly seconds: number;
	/** The next piece's cells. */
	readonly next: readonly Point[];
}

export function formatTime(seconds: number): string {
	const whole = Math.floor(seconds);
	const rest = String(whole % SECONDS_PER_MINUTE).padStart(2, "0");
	return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${rest}`;
}

/** The widths in the row above the board, at full size. */
export interface RowWidths {
	readonly inset: number;
	/** The wider of the two sides. */
	readonly side: number;
	readonly space: number;
	readonly middle: number;
}

/**
 * How much to shrink the whole row so it fits: 1 when it already does.
 * Text and next piece shrink together, so neither looks out of size.
 */
export function rowScale(
	room: number,
	{ inset, side, space, middle }: RowWidths,
): number {
	const needed = 2 * (inset + side + space) + middle;
	return needed <= room ? 1 : Math.max(0, room) / needed;
}
