import { describe, expect, test } from "vitest";
import { type Config, config } from "../../src/config";
import { layoutBoard, type Rect } from "../../src/render/minimal/layout";

// These tests state the values they rely on, so tuning a default can't break them.
function sized(columns: number, rows: number): Config {
	return {
		...config,
		board: {
			...config.board,
			columns: { ...config.board.columns, value: columns },
			rows: { ...config.board.rows, value: rows },
		},
		look: {
			...config.look,
			boardHeight: { ...config.look.boardHeight, value: 66.7 },
			screenMargin: { ...config.look.screenMargin, value: 16 },
			cardPadding: { ...config.look.cardPadding, value: 12 },
		},
		ui: {
			...config.ui,
			minScale: { ...config.ui.minScale, value: 85 },
			readoutHeight: { ...config.ui.readoutHeight, value: 30 },
			readoutGap: { ...config.ui.readoutGap, value: 12 },
			tabWidth: { ...config.ui.tabWidth, value: 30 },
			tabHeight: { ...config.ui.tabHeight, value: 76 },
			tabGap: { ...config.ui.tabGap, value: 8 },
		},
	};
}

function inside({ x, y, width, height }: Rect, w: number, h: number): boolean {
	return x >= 0 && y >= 0 && x + width <= w && y + height <= h;
}

const screens: [number, number][] = [
	[3840, 2160],
	[1500, 3000],
	[1920, 1080],
	[2560, 1440],
	[3440, 1440],
	[1366, 768],
	[1280, 640],
	[800, 900],
	[375, 812],
	[240, 320],
];
const boards: [number, number][] = [
	[10, 12],
	[10, 14],
	[10, 16],
	[14, 12],
	[6, 16],
];
const cases = screens.flatMap(([width, height]) =>
	boards.map(([columns, rows]) => ({ width, height, columns, rows })),
);

describe("board layout", () => {
	test("a cell is 51 px at 1080p on the 10x14 board", () => {
		expect(layoutBoard(1920, 1080, sized(10, 14)).cell).toBe(51);
	});

	test("the interface grows with the board on a bigger screen", () => {
		const full = layoutBoard(1920, 1080, sized(10, 14));
		const large = layoutBoard(3840, 2160, sized(10, 14));
		expect(large.uiScale / full.uiScale).toBeCloseTo(2, 1);
	});

	test("text stops shrinking at the smallest text scale", () => {
		const small = layoutBoard(800, 450, sized(10, 14));
		expect(small.scale).toBeLessThan(0.85);
		expect(small.uiScale).toBe(0.85);
	});

	test("a board with fewer rows gets bigger cells", () => {
		const short = layoutBoard(1920, 1080, sized(10, 12)).cell;
		const tall = layoutBoard(1920, 1080, sized(10, 16)).cell;
		expect(short).toBeGreaterThan(tall);
	});

	test.each(screens)(
		"the next piece is half a real one, %i x %i",
		(width, height) => {
			const { ui } = config;
			const half = {
				...config,
				ui: { ...ui, nextSize: { ...ui.nextSize, value: 50 } },
			};
			const { cell, nextCell, header } = layoutBoard(width, height, half);
			expect(nextCell).toBe(cell / 2);
			expect(header.height).toBeGreaterThanOrEqual(2 * nextCell);
		},
	);

	describe.each(cases)(
		"$columns x $rows on $width x $height",
		({ width, height, columns, rows }) => {
			const { cell, card, cells, header, footer, tab } = layoutBoard(
				width,
				height,
				sized(columns, rows),
			);

			test("stays on the screen", () => {
				expect(card.x).toBeGreaterThanOrEqual(0);
				expect(card.y).toBeGreaterThanOrEqual(0);
				expect(card.x + card.width).toBeLessThanOrEqual(width);
				expect(card.y + card.height).toBeLessThanOrEqual(height);
			});

			test("the readouts and the tab stay on the screen", () => {
				for (const part of [header, footer, tab]) {
					expect(inside(part, width, height)).toBe(true);
				}
			});

			test("the readouts and the tab never cover the board", () => {
				expect(header.y + header.height).toBeLessThanOrEqual(card.y);
				expect(footer.y).toBeGreaterThanOrEqual(card.y + card.height);
				expect(tab.x + tab.width).toBeLessThanOrEqual(card.x);
			});

			test("is centred to the pixel", () => {
				expect(Math.abs(width - card.width - 2 * card.x)).toBeLessThanOrEqual(
					1,
				);
				expect(Math.abs(height - card.height - 2 * card.y)).toBeLessThanOrEqual(
					1,
				);
			});

			test("has square, whole-pixel cells", () => {
				expect(Number.isInteger(cell)).toBe(true);
				expect(cells.width).toBe(cell * columns);
				expect(cells.height).toBe(cell * rows);
			});

			test("keeps the same padding on every side", () => {
				const left = cells.x - card.x;
				expect(cells.y - card.y).toBe(left);
				expect(card.width - cells.width).toBe(2 * left);
				expect(card.height - cells.height).toBe(2 * left);
			});
		},
	);

	test("a window too small to be useful still gives a valid layout", () => {
		expect(layoutBoard(0, 0, sized(10, 14)).cell).toBe(1);
	});
});
