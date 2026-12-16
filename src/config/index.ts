import { board } from "./board";
import { look } from "./look";
import { motion } from "./motion";
import { ui } from "./ui";

/** Everything tunable, by topic. */
export const config = { board, look, motion, ui };
export type Config = typeof config;
