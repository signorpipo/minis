import { board } from "./board";
import { controls } from "./controls";
import { look } from "./look";
import { motion } from "./motion";
import { speed } from "./speed";
import { ui } from "./ui";

/** Everything tunable, by topic. */
export const config = { board, controls, look, motion, speed, ui };
export type Config = typeof config;
