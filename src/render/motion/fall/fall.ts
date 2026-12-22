import { bell } from "../curves/ease";

/**
 * How much of a fall is still to go, `run` from 0 to 1: it speeds up all the
 * way down, so it is slowest at the top and fastest as it lands.
 */
export function fallLeft(run: number): number {
	return 1 - run * run;
}

/**
 * How stretched a falling body is, as a share of `most`: none at both ends,
 * most at `peak` (a power above 1 puts the most nearer the landing).
 */
export function fallStretch(run: number, most: number, peak = 1): number {
	return most * bell(run ** peak);
}
