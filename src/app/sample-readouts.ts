import type { ReadoutValues } from "../render/minimal/readouts";

// FAKE values, only to judge the look. Delete this file once core provides real ones.
export const SAMPLE_READOUTS: ReadoutValues = {
	lines: 23,
	bestLines: 48,
	seconds: 102,
	next: [
		{ x: 2, y: 0 },
		{ x: 0, y: 1 },
		{ x: 1, y: 1 },
		{ x: 2, y: 1 },
	],
};
