import { describe, expect, test } from "vitest";
import {
	PIECE_TYPES,
	type PieceType,
	pieceCells,
	TEST_TYPES,
	TURNS,
} from "../../src/core/pieces";

// Written by hand: every shape, in every rotation, turning right from how it appears.
// biome-ignore format: one shape per line, so it reads as pictures.
const PICTURES: Record<Exclude<PieceType, "I3" | "Tdown" | "Ivert">, string[]> = {
	I: [".... XXXX .... ....", "..X. ..X. ..X. ..X.", ".... .... XXXX ....", ".X.. .X.. .X.. .X.."],
	O: ["XX XX", "XX XX", "XX XX", "XX XX"],
	T: [".X. XXX ...", ".X. .XX .X.", "... XXX .X.", ".X. XX. .X."],
	S: [".XX XX. ...", ".X. .XX ..X", "... .XX XX.", "X.. XX. .X."],
	Z: ["XX. .XX ...", "..X .XX .X.", "... XX. .XX", ".X. XX. X.."],
	J: ["X.. XXX ...", ".XX .X. .X.", "... XXX ..X", ".X. .X. XX."],
	L: ["..X XXX ...", ".X. .X. .XX", "... XXX X..", "XX. .X. .X."],
};

function fromPicture(picture: string): string[] {
	return picture
		.split(" ")
		.flatMap((row, y) =>
			[...row].flatMap((c, x) => (c === "X" ? [`${x},${y}`] : [])),
		)
		.sort();
}

describe("the seven shapes", () => {
	test("there are exactly seven", () => {
		expect([...PIECE_TYPES].sort()).toEqual(Object.keys(PICTURES).sort());
		expect(TURNS).toEqual([0, 1, 2, 3]);
	});

	describe.each(PIECE_TYPES)("%s", (type) => {
		test.each([0, 1, 2, 3] as const)("turned right %i times", (turn) => {
			const cells = pieceCells(type, turn).map(({ x, y }) => `${x},${y}`);
			expect(cells.sort()).toEqual(fromPicture(PICTURES[type][turn] as string));
		});
	});

	test.each(["T", "J", "L"] as const)("%s appears flat side down", (type) => {
		const cells = pieceCells(type, 0);
		const lowest = Math.max(...cells.map((cell) => cell.y));
		expect(cells.filter((cell) => cell.y === lowest)).toHaveLength(3);
	});
});

describe("the test pieces", () => {
	test("a bar of three is three squares, and not one of the game's pieces", () => {
		expect(TEST_TYPES).toContain("I3");
		expect(PIECE_TYPES).not.toContain("I3");
		for (const turn of TURNS) expect(pieceCells("I3", turn)).toHaveLength(3);
	});
});
