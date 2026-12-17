import { slider } from "./define";

// How the keys feel.
// biome-ignore format: one value per line, so it reads like a settings list.
export const controls = {
  repeatWait: slider("Hold before repeating", 0.17, { min: 0.05, max: 0.4, step: 0.01, unit: "s" }),
  repeatEvery: slider("Repeat every", 0.05, { min: 0.02, max: 0.2, step: 0.01, unit: "s" }),
  maxLifts: slider("Turning lifts per piece", 15, { min: 0, max: 30, step: 1, unit: "lifts" }),
};
