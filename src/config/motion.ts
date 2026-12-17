import { slider } from "./define";

// How pieces move, and buttons, panels and pages (those are Breakout Orbit's values).
// biome-ignore format: one value per line, so it reads like a settings list.
export const motion = {
  glideTime: slider("Glide time", 100, { min: 0, max: 400, step: 10, unit: "ms" }),
  glideShare: slider("Glide, most of a step", 50, { min: 10, max: 100, step: 5, unit: "% of step" }),
  squish: slider("Squish", 10, { min: 0, max: 30, step: 1, unit: "%" }),
  squishTime: slider("Squish time", 240, { min: 0, max: 500, step: 10, unit: "ms" }),
  landTime: slider("Landing time", 280, { min: 100, max: 700, step: 10, unit: "ms" }),
  squishPeak: slider("Squish moment", 35, { min: 10, max: 60, step: 5, unit: "% of squish" }),
  squishBounce: slider("Squish bounce", 6, { min: 0, max: 20, step: 1, unit: "% of squish" }),
  squishBounceAt: slider("Squish bounce moment", 65, { min: 30, max: 90, step: 5, unit: "% of return" }),
  stretch: slider("Stretch", 12, { min: 0, max: 30, step: 1, unit: "%" }),
  stretchTime: slider("Stretch time", 200, { min: 0, max: 500, step: 10, unit: "ms" }),
  stretchReach: slider("Stretch, furthest down", 50, { min: 0, max: 100, step: 5, unit: "% of cell" }),
  pileSquash: slider("Pile squash", 6, { min: 0, max: 20, step: 1, unit: "%" }),
  pileFade: slider("Pile squash, kept per piece down", 70, { min: 0, max: 100, step: 5, unit: "%" }),
  sideGlideTime: slider("Sideways glide time", 50, { min: 0, max: 150, step: 10, unit: "ms" }),
  sideSquish: slider("Side squash", 10, { min: 0, max: 30, step: 1, unit: "%" }),
  sideSquishTime: slider("Side squash time", 200, { min: 0, max: 500, step: 10, unit: "ms" }),
  turnTime: slider("Turn time", 180, { min: 0, max: 500, step: 10, unit: "ms" }),
  turnFinish: slider("Turn finishing after a lock, at least", 100, { min: 20, max: 300, step: 10, unit: "ms" }),
  turnEdgeSquash: slider("Turn squash against an edge", 15, { min: 0, max: 30, step: 1, unit: "%" }),
  turnSqueeze: slider("Turn squeeze through, at most", 30, { min: 0, max: 50, step: 5, unit: "%" }),
  runStretch: slider("Held stretch", 20, { min: 0, max: 40, step: 1, unit: "%" }),
  runThin: slider("Held stretch, thinner by", 25, { min: 0, max: 100, step: 5, unit: "% of stretch" }),
  runGrow: slider("Held stretch grows over", 120, { min: 20, max: 500, step: 10, unit: "ms" }),
  runFade: slider("Held stretch lets go over", 60, { min: 0, max: 300, step: 10, unit: "ms" }),
  runReach: slider("Held stretch, furthest back", 90, { min: 0, max: 100, step: 5, unit: "% of cell" }),
  smoothing: slider("Smoothing", 25, { min: 0, max: 80, step: 5, unit: "ms" }),
  calmFor: slider("No squish while moving, for", 220, { min: 0, max: 500, step: 10, unit: "ms" }),
  calmEase: slider("Squish fades out and in over", 60, { min: 0, max: 200, step: 10, unit: "ms" }),
  sideWait: slider("Side squash waits", 120, { min: 0, max: 400, step: 10, unit: "ms" }),
  seriesWait: slider("Side squash waits, after quick moves", 180, { min: 0, max: 400, step: 10, unit: "ms" }),
  enterTime: slider("Fall in from above", 250, { min: 0, max: 600, step: 10, unit: "ms" }),
  hoverSize: slider("Button size under the mouse", 105, { min: 100, max: 120, step: 1, unit: "%" }),
  hoverTime: slider("Button grow time", 180, { min: 0, max: 600, step: 10, unit: "ms" }),
  pressWidth: slider("Press squish, width", 106, { min: 100, max: 130, step: 1, unit: "%" }),
  pressHeight: slider("Press squish, height", 90, { min: 70, max: 100, step: 1, unit: "%" }),
  bounceWidth: slider("Press bounce, width", 98, { min: 80, max: 100, step: 1, unit: "%" }),
  bounceHeight: slider("Press bounce, height", 103, { min: 100, max: 120, step: 1, unit: "%" }),
  pressPeak: slider("Press squish moment", 35, { min: 5, max: 50, step: 5, unit: "% of press" }),
  bouncePeak: slider("Press bounce moment", 70, { min: 55, max: 95, step: 5, unit: "% of press" }),
  pressTime: slider("Press time", 300, { min: 0, max: 800, step: 10, unit: "ms" }),
  closedSize: slider("Panel size when closed", 10, { min: 0, max: 100, step: 5, unit: "%" }),
  openTime: slider("Panel open time", 320, { min: 0, max: 800, step: 10, unit: "ms" }),
  openFade: slider("Panel fade in", 200, { min: 0, max: 800, step: 10, unit: "ms" }),
  closeTime: slider("Panel close time", 220, { min: 0, max: 800, step: 10, unit: "ms" }),
  closeFade: slider("Panel fade out", 180, { min: 0, max: 800, step: 10, unit: "ms" }),
};

/** The curves that go with them. */
export const EASING = {
	button: "cubic-bezier(0.3, 0.7, 0.4, 1)",
	open: "cubic-bezier(0.2, 1.1, 0.3, 1)", // goes a little past, then settles
	close: "cubic-bezier(0.4, 0, 0.8, 0.4)",
};
