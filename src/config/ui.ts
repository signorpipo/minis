import { slider } from "./define";

// The readouts and the Debug tab. Sizes in px are for a 1080p screen.
// biome-ignore format: one value per line, so it reads like a settings list.
export const ui = {
  minScale: slider("Smallest text scale", 85, { min: 50, max: 100, step: 1, unit: "%" }),

  readoutHeight: slider("Readout height", 34, { min: 20, max: 60, step: 1, unit: "px" }),
  readoutGap: slider("Readout to board", 12, { min: 0, max: 40, step: 1, unit: "px" }),
  readoutInset: slider("Readouts pulled in", 24, { min: 0, max: 80, step: 1, unit: "px" }),
  textSize: slider("Readout text", 18, { min: 9, max: 24, step: 1, unit: "px" }),
  letterSpacing: slider("Space between letters", 14, { min: 0, max: 30, step: 1, unit: "% of text" }),
  valueGap: slider("Label to number", 8, { min: 0, max: 20, step: 1, unit: "px" }),

  nextSize: slider("Next piece size", 50, { min: 25, max: 100, step: 5, unit: "% of a real piece" }),
  nextSpace: slider("Space around next piece", 10, { min: 0, max: 40, step: 1, unit: "px" }),

  tabWidth: slider("Debug tab width", 36, { min: 20, max: 60, step: 1, unit: "px" }),
  tabHeight: slider("Debug tab height", 112, { min: 50, max: 140, step: 1, unit: "px" }),
  tabGap: slider("Debug tab to board", 8, { min: 0, max: 30, step: 1, unit: "px" }),
  tabCorner: slider("Debug tab corners", 14, { min: 0, max: 30, step: 1, unit: "px" }),
  tabTextSize: slider("Debug tab text", 18, { min: 8, max: 20, step: 1, unit: "px" }),
  tabLetterSpacing: slider("Debug tab letters", 10, { min: 0, max: 40, step: 1, unit: "% of text" }),
  // Breakout Orbit's proportions, at half the size (not the tab): it's only for debugging (designer, 2026-12-17).
  panelTextSize: slider("Debug panel text", 9, { min: 8, max: 20, step: 1, unit: "px" }),
  panelLineHeight: slider("Debug panel line height", 140, { min: 100, max: 200, step: 5, unit: "% of text" }),
  panelPaddingX: slider("Debug panel padding, sides", 14, { min: 0, max: 48, step: 1, unit: "px" }),
  panelPaddingY: slider("Debug panel padding, top", 11, { min: 0, max: 48, step: 1, unit: "px" }),
  panelCorner: slider("Debug panel corners", 9, { min: 0, max: 40, step: 1, unit: "px" }),
  panelMinWidth: slider("Debug panel, narrowest beside the board", 130, { min: 100, max: 400, step: 10, unit: "px" }),
  panelHeadingRoom: slider("Debug panel, room above and below a heading", 6, { min: 0, max: 16, step: 1, unit: "px" }),
  panelRowGap: slider("Debug panel name to slider", 3, { min: 0, max: 20, step: 1, unit: "px" }),
  sliderHeight: slider("Slider grab height", 14, { min: 12, max: 40, step: 1, unit: "px" }),
  sliderTrackHeight: slider("Slider line", 3, { min: 2, max: 12, step: 1, unit: "px" }),
  sliderThumb: slider("Slider knob", 9, { min: 8, max: 30, step: 1, unit: "px" }),
};
