import { Container, Graphics } from "pixi.js";
import type { Config } from "../../config";
import type { Jelly } from "../motion/jelly";
import type { Theme } from "./board-view";
import { strokeSeams } from "./body-shape";
import type { BoardLayout } from "./layout";

const PERCENT = 100;

/** A rounded box of a line on its way out, in cells of the board. */
export interface Vanishing {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
	/** From 0, square, over 1, a piece's corners, to 2, round. */
	readonly round: number;
	/** Turned about its middle by this many radians. */
	readonly turn: number;
	/**
	 * How much it is still part of its piece, from 1 to 0: on the sides it was
	 * joined on, it reaches out to the piece and its corners are square.
	 */
	readonly joined: number;
	/** How square the corners on its joined sides are, from 1 to 0. */
	readonly sharp: number;
	readonly ties: Ties;
	/** Cells of its piece it spans at first, on each side, shrinking with `joined`. */
	readonly reach: { readonly left: number; readonly right: number };
	/** Its cell, and which of its seam lines show; they fade as `joined` goes. */
	readonly x: number;
	readonly y: number;
	readonly seams: { right: boolean; down: boolean; up: boolean };
	/** Whether the board's wall is right beside it, so no corner curves there. */
	readonly wall: { readonly left: boolean; readonly right: boolean };
}

/** The sides of a square that were joined to the rest of its piece. */
export interface Ties {
	readonly up: boolean;
	readonly right: boolean;
	readonly down: boolean;
	readonly left: boolean;
}

const CORNER_STEPS = 6; // points of a rounded corner

/**
 * A box with its own corners, turned about its middle, as the points of its
 * outline. `radii` run clockwise from the top left.
 */
function turnedBox(
	cx: number,
	cy: number,
	width: number,
	height: number,
	radii: readonly [number, number, number, number],
	turn: number,
): number[] {
	const hw = width / 2;
	const hh = height / 2;
	const cos = Math.cos(turn);
	const sin = Math.sin(turn);
	const points: number[] = [];
	const [tl, tr, br, bl] = radii.map((r) => Math.min(r, hw, hh)) as [
		number,
		number,
		number,
		number,
	];
	// Each corner's arc, clockwise from the top right, then turned and moved.
	const corners = [
		{ x: hw - tr, y: -hh + tr, r: tr, from: -Math.PI / 2 },
		{ x: hw - br, y: hh - br, r: br, from: 0 },
		{ x: -hw + bl, y: hh - bl, r: bl, from: Math.PI / 2 },
		{ x: -hw + tl, y: -hh + tl, r: tl, from: Math.PI },
	];
	for (const { x, y, r, from } of corners) {
		for (let i = 0; i <= CORNER_STEPS; i++) {
			const angle = from + (Math.PI / 2) * (i / CORNER_STEPS);
			const px = x + Math.cos(angle) * r;
			const py = y + Math.sin(angle) * r;
			points.push(cx + px * cos - py * sin, cy + px * sin + py * cos);
		}
	}
	return points;
}

/** The full lines while they squash, and their squares as they pop. */
export class VanishView extends Container {
	private readonly shapes = new Graphics();
	private readonly seamLines = new Graphics();
	private empty = true;

	constructor() {
		super({ eventMode: "none" });
		this.addChild(this.shapes, this.seamLines);
	}

	show(
		boxes: readonly Vanishing[],
		{ cell, cells, scale }: BoardLayout,
		config: Config,
		theme: Theme,
		jellies: readonly Jelly[] = [],
	): void {
		const nothing = boxes.length === 0 && jellies.length === 0;
		if (nothing && this.empty) return;
		this.empty = nothing;
		this.shapes.clear();
		this.seamLines.clear();
		const { look } = config;
		const corner = (cell * look.pieceCorner.value) / PERCENT;
		for (const box of boxes) {
			const gap = (cell * look.pieceGap.value) / PERCENT;
			const width = box.width * cell;
			const height = box.height * cell;
			if (width <= 0 || height <= 0) continue;
			const half = Math.min(width, height) / 2;
			const usual = Math.min(corner, half);
			const radius =
				box.round <= 1
					? usual * box.round
					: usual + (half - usual) * (box.round - 1);
			// While it is still part of its piece it reaches the piece on the sides
			// it was joined on, past the piece's own rounded corner.
			const { ties, joined } = box;
			const upDown = joined * (gap + corner);
			const left = cells.x + (box.left - joined * box.reach.left) * cell;
			const right =
				cells.x + (box.left + box.width + joined * box.reach.right) * cell;
			// A square that spans others of its piece is joined up and down only
			// where its own cell is, so those joins are bridges, not the whole box.
			const spans = joined > 0 && box.reach.left + box.reach.right > 0;
			const raise = (tied: boolean): number => (tied && !spans ? upDown : 0);
			const top = cells.y + box.top * cell - raise(ties.up);
			const bottom = cells.y + (box.top + box.height) * cell + raise(ties.down);
			// Only the sides toward a piece above or below stay square.
			const loose = (tied: boolean): number =>
				tied && !spans ? radius * (1 - box.sharp) : radius;
			const middleX = (left + right) / 2;
			const middleY = (top + bottom) / 2;
			this.shapes
				.poly(
					turnedBox(
						middleX,
						middleY,
						right - left,
						bottom - top,
						[
							loose(ties.up),
							loose(ties.up),
							loose(ties.down),
							loose(ties.down),
						],
						box.turn,
					),
				)
				.fill(look.piece[theme]);
			const own = {
				left: cells.x + box.left * cell,
				right: cells.x + (box.left + box.width) * cell,
			};
			const cos = Math.cos(box.turn);
			const sin = Math.sin(box.turn);
			const turned = (points: readonly (readonly [number, number])[]) =>
				points.flatMap(([x, y]) => {
					const dx = x - middleX;
					const dy = y - middleY;
					return [middleX + dx * cos - dy * sin, middleY + dx * sin + dy * cos];
				});
			// Where a piece's own outline curved into its notch, the join eases from
			// that curve to a hard corner as the square lets go.
			const fillet =
				box.joined * ((cell * look.pieceInnerCorner.value) / PERCENT);
			const fillCorner = (x: number, side: -1 | 1, y: number, away: -1 | 1) => {
				if (fillet <= 0) return;
				const points: [number, number][] = [
					[x, y],
					[x + side * fillet, y],
				];
				const steps = CORNER_STEPS;
				for (let i = 0; i <= steps; i++) {
					const t = (Math.PI / 2) * (i / steps);
					points.push([
						x + side * fillet - side * fillet * Math.sin(t),
						y + away * fillet - away * fillet * Math.cos(t),
					]);
				}
				points.push([x, y + away * fillet]);
				this.shapes.poly(turned(points)).fill(look.piece[theme]);
			};
			for (const [tied, edge, away] of [
				[ties.up, cells.y + box.top * cell - gap, 1],
				[ties.down, cells.y + (box.top + box.height) * cell + gap, -1],
			] as const) {
				if (!tied) continue;
				if (!ties.left && !box.wall.left) fillCorner(own.left, -1, edge, away);
				if (!ties.right && !box.wall.right)
					fillCorner(own.right, 1, edge, away);
			}
			if (!spans) continue;
			const bridge = (from: number, to: number): void => {
				const points = turned([
					[own.left, from],
					[own.right, from],
					[own.right, to],
					[own.left, to],
				]);
				this.shapes.poly(points).fill(look.piece[theme]);
			};
			if (ties.up) bridge(top - upDown, top + radius);
			if (ties.down) bridge(bottom - radius, bottom + upDown);
		}
		this.fadeSeams(boxes, cells, cell, scale, config, theme);
		if (jellies.length === 0) return;
		const flat = (points: readonly { x: number; y: number }[]): number[] =>
			points.flatMap(({ x, y }) => [cells.x + x * cell, cells.y + y * cell]);
		for (const { loops, seams } of jellies) {
			for (const { points, hole } of loops) {
				if (!hole) this.shapes.poly(flat(points)).fill(look.piece[theme]);
			}
			for (const { points, hole } of loops) {
				if (hole) this.shapes.poly(flat(points)).cut();
			}
			for (const [first, ...rest] of seams) {
				if (!first) continue;
				const [x, y] = flat([first]) as [number, number];
				this.seamLines.moveTo(x, y);
				for (const point of rest) {
					const [toX, toY] = flat([point]) as [number, number];
					this.seamLines.lineTo(toX, toY);
				}
			}
		}
		strokeSeams(this.seamLines, scale, config, theme);
	}

	/** The seam lines of a piece's squares, fading as the squares let go. */
	private fadeSeams(
		boxes: readonly Vanishing[],
		cells: { x: number; y: number },
		cell: number,
		scale: number,
		{ look }: Config,
		theme: Theme,
	): void {
		if (look.seamStrength.value === 0) return;
		const shorten = look.seamInset.value / PERCENT;
		for (const box of boxes) {
			const { seams, joined } = box;
			if (joined <= 0 || !(seams.right || seams.down || seams.up)) continue;
			// The line goes with its square: moved, and turned about its middle.
			const middle = {
				x: box.left + box.width / 2,
				y: box.top + box.height / 2,
			};
			const shift = {
				x: middle.x - (box.x + 0.5),
				y: middle.y - (box.y + 0.5),
			};
			const cos = Math.cos(box.turn);
			const sin = Math.sin(box.turn);
			const put = (x: number, y: number): [number, number] => {
				const dx = x + shift.x - middle.x;
				const dy = y + shift.y - middle.y;
				return [
					cells.x + (middle.x + dx * cos - dy * sin) * cell,
					cells.y + (middle.y + dx * sin + dy * cos) * cell,
				];
			};
			const line = (ax: number, ay: number, bx: number, by: number): void => {
				const [fromX, fromY] = put(ax, ay);
				const [toX, toY] = put(bx, by);
				this.seamLines.moveTo(fromX, fromY).lineTo(toX, toY);
			};
			const { x, y } = box;
			if (seams.right) line(x + 1, y + shorten, x + 1, y + 1 - shorten);
			if (seams.down) line(x + shorten, y + 1, x + 1 - shorten, y + 1);
			if (seams.up) line(x + shorten, y, x + 1 - shorten, y);
			this.seamLines.stroke({
				width: Math.max(1, look.seamWidth.value * scale),
				color: look.card[theme],
				alpha: (look.seamStrength.value / PERCENT) * joined,
				cap: "round",
			});
		}
	}
}
