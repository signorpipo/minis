import { colour, slider } from "./define";

// Sizes in px are for a 1080p screen. They scale with the board.
// biome-ignore format: one value per line, so it reads like a settings list.
export const look = {
  page: colour("Page", "#e6e2d4", "#2a2924"),
  card: colour("Board", "#eeebdf", "#33322b"),
  cardLine: colour("Board edge", "#786e46", "#786e46"),
  shadow: colour("Board shadow", "#3c361e", "#14130f"),
  ink: colour("Ink", "#3b392f", "#ece8d8"),
  label: colour("Labels", "#636050", "#a5a18e"),
  piece: colour("Pieces", "#847e6b", "#bcb69f"),
  panel: colour("Debug panel tint", "#8d8976", "#9b9785"),
  sliderTrack: colour("Slider track", "#c4bea7", "#736f5d"),
  gridLine: colour("Cell lines", "#c4bea7", "#89846f"),

  boardHeight: slider("Board height", 66.7, { min: 40, max: 85, step: 0.1, unit: "% of screen" }),
  screenMargin: slider("Space around the board", 16, { min: 0, max: 80, step: 1, unit: "px" }),
  gridStrength: slider("Cell lines strength", 80, { min: 0, max: 100, step: 1, unit: "%" }),
  gridDotSize: slider("Cell lines thickness", 1.8, { min: 0.5, max: 5, step: 0.1, unit: "px" }),
  gridDotsPerCell: slider("Dots along each cell", 6, { min: 2, max: 16, step: 1, unit: "dots" }),
  pieceGap: slider("Gap between pieces", 12.5, { min: 0, max: 30, step: 0.5, unit: "% of cell" }),
  pieceCorner: slider("Piece corners", 27, { min: 0, max: 45, step: 1, unit: "% of cell" }),
  pieceInnerCorner: slider("Piece inner corners", 14, { min: 0, max: 45, step: 1, unit: "% of cell" }),
  seamStrength: slider("Seams strength", 40, { min: 0, max: 100, step: 1, unit: "%" }),
  seamWidth: slider("Seams thickness", 1.5, { min: 0.5, max: 5, step: 0.1, unit: "px" }),
  seamInset: slider("Seams shortened", 21, { min: 0, max: 45, step: 1, unit: "% of cell" }),
  cardPadding: slider("Board padding", 12, { min: 0, max: 40, step: 1, unit: "px" }),
  cardCorner: slider("Board corners", 32, { min: 0, max: 64, step: 1, unit: "px" }),
  cardLineWidth: slider("Board edge width", 1, { min: 0, max: 4, step: 0.5, unit: "px" }),
  cardLineOpacity: slider("Board edge strength", 12, { min: 0, max: 100, step: 1, unit: "%" }),
  shadowOpacity: slider("Shadow strength", 35, { min: 0, max: 100, step: 1, unit: "%" }),
  shadowDrop: slider("Shadow drop", 18, { min: 0, max: 60, step: 1, unit: "px" }),
  shadowInset: slider("Shadow pulled in", 22, { min: 0, max: 60, step: 1, unit: "px" }),
  shadowBlur: slider("Shadow softness", 16, { min: 0, max: 60, step: 1, unit: "px" }),
  panelTint: slider("Debug panel tint", 22, { min: 0, max: 50, step: 1, unit: "%" }),
  panelSolidness: slider("Debug panel solidness", 80, { min: 0, max: 100, step: 1, unit: "%" }),
  panelBlur: slider("Debug panel blur", 0, { min: 0, max: 30, step: 1, unit: "px" }),
};
