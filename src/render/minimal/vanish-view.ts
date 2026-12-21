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
			const top = cells.y + box.top * cell - (ties.up ? upDown : 0);
			const bottom =
				cells.y + (box.top + box.height) * cell + (ties.down ? upDown : 0);
			// Only the sides toward a piece above or below stay square.
			const loose = (tied: boolean): number =>
				tied ? radius * (1 - box.sharp) : radius;
			this.shapes
				.poly(
					turnedBox(
						(left + right) / 2,
						(top + bottom) / 2,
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
		}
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
}
