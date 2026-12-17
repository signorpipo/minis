import type { ReadoutValues } from "../render/minimal/readouts";

// FAKE values, only to judge the look. Delete this file once core provides real ones.
export const SAMPLE_READOUTS: Omit<ReadoutValues, "next"> = {
	lines: 23,
	bestLines: 48,
	seconds: 102,
};
