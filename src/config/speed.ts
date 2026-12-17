import { slider } from "./define";

// How fast the game runs.
// biome-ignore format: one value per line, so it reads like a settings list.
export const speed = {
  fallTime: slider("Time to fall one cell", 0.8, { min: 0.1, max: 1.5, step: 0.05, unit: "s" }),
  againAfter: slider("Wait before starting again", 1, { min: 0.5, max: 3, step: 0.1, unit: "s" }),
  catchUp: slider("Most time made up after a stall", 0.25, { min: 0.1, max: 1, step: 0.05, unit: "s" }),
};
