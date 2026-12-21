import { slider } from "./define";

// How fast the game runs.
// biome-ignore format: one value per line, so it reads like a settings list.
export const speed = {
  fallTime: slider("Time to fall one cell", 0.8, { min: 0.1, max: 1.5, step: 0.05, unit: "s" }),
  softDrop: slider("Soft drop, times faster", 20, { min: 2, max: 40, step: 1, unit: "x" }),
  softDropMost: slider("Soft drop, fastest", 60, { min: 10, max: 60, step: 1, unit: "rows/s" }),
  lineWait: slider("Wait before a line clears", 0.15, { min: 0, max: 0.8, step: 0.05, unit: "s" }),
  againAfter: slider("Wait before starting again", 1, { min: 0.5, max: 3, step: 0.1, unit: "s" }),
  startWait: slider("Wait after the page loads, before the first piece enters", 0.1, { min: 0, max: 3, step: 0.05, unit: "s" }),
  slowMotion: slider("Slow motion while Q is held, times slower", 4, { min: 1.5, max: 20, step: 0.5, unit: "x" }),
  catchUp: slider("Most time made up after a stall", 0.25, { min: 0.1, max: 1, step: 0.05, unit: "s" }),
};
