// Layout and colours for the bright-look render test (milestone 1).
// World units are board cells: the board spans x 0..10, y 0..14, front faces near z 0.45.

export const COLS = 10;
export const ROWS = 14;

/** Pixels per cell at 1080p: the tank keeps 75% of the screen height. */
export const VIEW_HEIGHT = 21; // world units visible vertically
export const CAMERA_FOV = 22; // degrees, narrow lens
export const CAMERA_TARGET_Y = 6.22;

export const FRAME_SIDE = 0.78; // tank frame width beside the board
export const FRAME_TOP = 0.97;
export const FRAME_BOTTOM = 0.78;

export const COLORS = {
  mint: '#8fe0b4',
  sky: '#7cc6f2',
  blue: '#7e9cf0',
  lilac: '#b39af0',
  orchid: '#d99ae0',
  pink: '#ee9cc8',
  debris: '#b9c8d3',
  egg: '#ffc867',
  intakeOpen: '#5fe0ff',
  danger: '#ff5a3d',
  digits: '#ffb347',
  wall: '#cfe0ea',
  floor: '#eadfd1',
  frame: '#a9bccb',
  cream: '#f1e8d8',
  brass: '#c9a45c',
} as const;

/** Candidates for the seventh gel colour (teal was dropped: too close to the aqua tank). */
export const SEVENTH = { periwinkle: '#8f9cf5', deepSky: '#5aa3e8' } as const;

/** Tank inside: aqua (decided) vs teal (old), blended by a slider. Top and bottom of the gradient. */
export const TANK_AQUA = { top: '#8fd3d6', bottom: '#3f8f98' };
export const TANK_TEAL = { top: '#3a7f88', bottom: '#215a62' };

export type GelColor = 'mint' | 'sky' | 'blue' | 'lilac' | 'orchid' | 'pink' | 'seventh' | 'debris';

/**
 * The mockup's board, top row first (row 8 down to row 0). Letters are bodies, '.' is empty.
 * Same content as docs/art/mockup so the two can be compared.
 */
export const GRID = [
  'A.........',
  'AA........',
  'BA........',
  'BBC.......',
  'BCCC.....K',
  'DDDDXX..KK',
  'DEEFQQ.RRK',
  'DEEFMQQRRR',
  'DDFFMMMRRR',
];
export const GRID_TOP_ROW = 8;

export const BODY_COLOR: Record<string, GelColor> = {
  A: 'pink', B: 'sky', C: 'lilac', D: 'mint', E: 'blue', F: 'seventh',
  Q: 'orchid', M: 'sky', R: 'blue', K: 'seventh', X: 'debris',
};

/** The poppable body (8 cells, 4 eggs). */
export const POPPABLE = 'D';

export const EGGS: [number, number][] = [[3, 3], [2, 3], [1, 3], [0, 3], [7, 2], [8, 2], [2, 2]];
export const FORMING_EGGS: [number, number][] = [[1, 2], [7, 1]];

/** The falling piece (a T), cells as [col, row]. */
export const FALLING: [number, number][] = [[4, 12], [5, 12], [6, 12], [5, 11]];

export type MiniState = 'walk' | 'platform' | 'collected' | 'old' | 'sleep' | 'panic';
/** Minis as [col, floor row, state]. The floor row is the top of what the Mini stands on. */
export const MINIS: [number, number, MiniState][] = [
  [0, 9, 'platform'],
  [0, 10, 'collected'],
  [1, 8, 'walk'],
  [2, 6, 'walk'],
  [4, 4, 'old'],
  [5, 4, 'sleep'],
  [9, 5, 'panic'],
];
export const STONE: [number, number] = [6, 2];

/** Intakes sit at row 11 of 14 (index 10). */
export const INTAKE_ROW = 10;
