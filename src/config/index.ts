import { board } from "./board";
import { look } from "./look";
import { ui } from "./ui";

/** Everything tunable, by topic. */
export const config = { board, look, ui };
export type Config = typeof config;
