import { board } from "./board";
import { look } from "./look";

/** Everything tunable, by topic. */
export const config = { board, look };
export type Config = typeof config;
