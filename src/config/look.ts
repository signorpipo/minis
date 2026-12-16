import { colour, slider } from "./define";

// Sizes in px are for a 1080p screen. They scale with the board.
// biome-ignore format: one value per line, so it reads like a settings list.
export const look = {
  page: colour("Page", "#e6e2d4", "#2a2924"),
  card: colour("Board", "#eeebdf", "#33322b"),
  cardLine: colour("Board edge", "#786e46", "#786e46"),
  shadow: colour("Board shadow", "#3c361e", "#14130f"),

  boardHeight: slider("Board height", 66.7, { min: 40, max: 85, step: 0.1, unit: "% of screen" }),
  screenMargin: slider("Space around the board", 16, { min: 0, max: 80, step: 1, unit: "px" }),
  cardPadding: slider("Board padding", 12, { min: 0, max: 40, step: 1, unit: "px" }),
  cardCorner: slider("Board corners", 32, { min: 0, max: 64, step: 1, unit: "px" }),
  cardLineWidth: slider("Board edge width", 1, { min: 0, max: 4, step: 0.5, unit: "px" }),
  cardLineOpacity: slider("Board edge strength", 12, { min: 0, max: 100, step: 1, unit: "%" }),
  shadowOpacity: slider("Shadow strength", 35, { min: 0, max: 100, step: 1, unit: "%" }),
  shadowDrop: slider("Shadow drop", 18, { min: 0, max: 60, step: 1, unit: "px" }),
  shadowInset: slider("Shadow pulled in", 22, { min: 0, max: 60, step: 1, unit: "px" }),
  shadowBlur: slider("Shadow softness", 16, { min: 0, max: 60, step: 1, unit: "px" }),
};
