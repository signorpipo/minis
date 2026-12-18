import { expect, test } from "vitest";
import { withTestRow } from "../../src/app/test-board";
import { startGame, stepGame } from "../../src/core/game";

test.each([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])(
	"%i wide: dropping the first piece completes one line",
	(columns) => {
		const game = withTestRow(
			startGame({
				columns,
				rows: 14,
				ticksPerRow: 48,
				softDrop: 20,
				hiddenRows: 2,
				maxLifts: 15,
			}),
		);
		expect(stepGame(game, null, 0, 0, true).lines).toBe(1);
	},
);
