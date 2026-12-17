import type { Config } from "../../config";
import { glideLift } from "./glide";

/** How many cells behind it's drawn, `ms` after moving a cell toward `side`. */
export function sideGlide(
	ms: number,
	side: number,
	{ sideGlideTime }: Config["motion"],
): number {
	const behind = glideLift(ms, sideGlideTime.value);
	return behind === 0 ? 0 : -side * behind;
}
