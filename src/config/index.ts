import { board } from "./board";
import { look } from "./look";
import { motion } from "./motion";
import { speed } from "./speed";
import { ui } from "./ui";

/** Everything tunable, by topic. */
export const config = { board, look, motion, speed, ui };
export type Config = typeof config;
