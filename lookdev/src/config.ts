// Shared constants for the look test. 1 world unit = 1 board cell.
export const W = 10;
export const H = 18;
export const EXIT_ROW = 13;
export const CELL_DEPTH = 0.9;

/** World x of a column's center. */
export const colX = (c: number) => c - W / 2 + 0.5;
/** World y of a row's center. */
export const rowY = (r: number) => r + 0.5;

// Gel colors: cool tones only (teal to magenta). See docs/VISUAL_STYLE.md, "Color language".
export const GEL7 = {
  teal: 0x39c2b4,
  sky: 0x52a8f0,
  cobalt: 0x5b7cf2,
  indigo: 0x8a6cf0,
  purple: 0xb468e0,
  magenta: 0xe0589f,
  sea: 0x4fbf86,
} as const;
export type GelName = keyof typeof GEL7;

// 5-color test: merge close neighbours (sea -> teal, purple -> indigo).
export const GEL5_MAP: Record<GelName, GelName> = {
  teal: 'teal', sky: 'sky', cobalt: 'cobalt', indigo: 'indigo', purple: 'indigo', magenta: 'magenta', sea: 'teal',
};

export const SIGNAL = {
  egg: 0xffc867,
  mini: 0xffffff,
  exitOpen: 0x5fe0ff,
  danger: 0xff5a3d,
  amber: 0xffb347,
};

export type Kind = 'gel' | 'stone' | 'debris';
export interface BodyDef { color: GelName | null; cells: [number, number][]; eggs: number; kind: Kind; }

// Same board as concept v7 (docs/concept/gen7.py).
export const BODIES: BodyDef[] = [
  { color: 'teal', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], eggs: 3, kind: 'gel' },
  { color: 'cobalt', cells: [[4, 0], [5, 0], [4, 1], [5, 1]], eggs: 4, kind: 'gel' },
  { color: null, cells: [[6, 0]], eggs: 0, kind: 'stone' },
  { color: null, cells: [[7, 0]], eggs: 0, kind: 'stone' },
  { color: 'magenta', cells: [[8, 0], [9, 0], [9, 1], [9, 2]], eggs: 2, kind: 'gel' },
  { color: null, cells: [[7, 1], [8, 1]], eggs: 0, kind: 'debris' },
  { color: 'indigo', cells: [[1, 2], [2, 2], [3, 2], [2, 3]], eggs: 1, kind: 'gel' },
  { color: 'sea', cells: [[6, 1], [6, 2], [5, 2], [5, 3]], eggs: 4, kind: 'gel' },
  { color: 'sky', cells: [[0, 2], [0, 3], [0, 4], [0, 5]], eggs: 2, kind: 'gel' },
  { color: 'purple', cells: [[7, 2], [8, 2], [8, 3], [8, 4]], eggs: 2, kind: 'gel' },
  { color: null, cells: [[9, 3]], eggs: 0, kind: 'stone' },
  { color: 'magenta', cells: [[1, 3], [1, 4], [2, 4], [1, 5]], eggs: 0, kind: 'gel' },
  { color: 'teal', cells: [[0, 6], [0, 7], [0, 8], [1, 6]], eggs: 1, kind: 'gel' },
  { color: null, cells: [[0, 9]], eggs: 0, kind: 'stone' },
  { color: 'purple', cells: [[0, 10], [1, 10], [0, 11], [1, 11]], eggs: 3, kind: 'gel' },
];

export const SCIENTIST_LOG = [
  '#112 is now a rock. Noted.',
  'Specimens seem happy. Odd.',
  'Do not name them. Again.',
  'Collected 10 more. Lunch.',
  'Note: buy more gel.',
];
