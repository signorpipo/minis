import type { Config } from "../config";
import { type Game, nextType, pieceOnBoard } from "../core/game";
import { type Cell, type PieceType, pieceCells } from "../core/pieces";
import type { BoardView, Theme } from "../render/minimal/board-view";
import type { BoardWindow } from "../render/minimal/board-window";
import { type BodiesView, bottomMiddle } from "../render/minimal/bodies-view";
import { type BoardLayout, layoutBoard } from "../render/minimal/layout";
import type { PileView } from "../render/minimal/pile-view";
import type { ReadoutsView } from "../render/minimal/readouts-view";
import type { VanishView } from "../render/minimal/vanish-view";
import type { MotionSet } from "./motion-set";
import { SAMPLE_READOUTS } from "./sample-readouts";

/** What the board's picture is made of: the views, which the scene draws into. */
export interface SceneViews {
	readonly board: BoardView;
	readonly pile: PileView;
	readonly falling: BodiesView;
	/** The window over the pile and the vanishing squares. */
	readonly inBoard: BoardWindow;
	readonly vanishing: VanishView;
	readonly readouts: ReadoutsView;
	/** The window over the falling piece. */
	readonly pieceWindow: BoardWindow;
}

/** What one frame of the picture needs from outside. */
export interface Frame {
	readonly game: Game;
	readonly config: Config;
	readonly theme: Theme;
	/** How far the screen is into the next tick, from 0 to 1. */
	readonly part: number;
	readonly elapsedMs: number;
	readonly lessMotion: boolean;
	/** How long the start-up wait has gone on, if it still does. */
	readonly waitedMs: number | undefined;
}

/**
 * The picture of the board: what it last showed, and how to draw its parts.
 * It reads the game and never changes it.
 */
export class GameScene {
	/** The bodies the pile shows. */
	piled: readonly (readonly Cell[])[] = [];
	/** The shape above the board. */
	previewed: PieceType | null;

	constructor(
		private readonly views: SceneViews,
		private readonly set: MotionSet,
		public layout: BoardLayout,
		game: Game,
	) {
		this.previewed = nextType(game);
	}

	/**
	 * Everything again, for a new size or look: the layout first, then each part
	 * in the order they are drawn. The page and the canvas are the caller's.
	 */
	redraw(
		width: number,
		height: number,
		frame: Frame,
		pixelRatio: number,
	): void {
		const { game, config, theme } = frame;
		this.layout = layoutBoard(width, height, config);
		this.views.board.redraw(this.layout, config, theme);
		this.views.inBoard.redraw(this.layout, config, theme);
		this.views.pieceWindow.redraw(this.layout, config, theme);
		this.drawPile(game.bodies, config, theme);
		this.drawPiece(game, config, theme);
		this.move(frame);
		this.drawReadouts(game, config, theme, pixelRatio);
	}

	/** The soft fade at the top of the board, as a share of a cell. */
	softTop(config: Config): number {
		return config.motion.injectFade.value / 100;
	}

	drawPile(
		bodies: readonly (readonly Cell[])[],
		config: Config,
		theme: Theme,
	): void {
		this.piled = bodies;
		this.views.inBoard.show(1, this.softTop(config));
		this.views.pile.redraw(bodies, this.layout, config, theme);
	}

	drawPiece(game: Game, config: Config, theme: Theme): void {
		const shapes = game.piece ? [pieceOnBoard(game.piece)] : [];
		this.views.falling.redraw(shapes, this.layout, config, theme);
	}

	/** The readouts: the lines and the next piece, as the picture shows it. */
	drawReadouts(
		game: Game,
		config: Config,
		theme: Theme,
		pixelRatio: number,
	): void {
		const values = {
			...SAMPLE_READOUTS,
			lines: game.lines,
			next: this.previewCells(),
		};
		this.views.readouts.redraw(this.layout, config, theme, values, pixelRatio);
	}

	/** The piece above the board, as it will appear. */
	previewCells(): readonly Cell[] {
		return this.previewed ? pieceCells(this.previewed, 0) : [];
	}

	/** Only the picture moves between cells: the game is always on one. */
	move(frame: Frame): void {
		const { game, config, theme, part, elapsedMs, lessMotion, waitedMs } =
			frame;
		// After a line, the next piece starts to come in as the landed one inflates.
		const holdMs = this.set.clearing.inflatesAfterMs(game, config) ?? 0;
		const drawn = this.set.piece.draw(game, {
			config,
			part,
			elapsedMs,
			lessMotion,
			wayInMs: this.set.injection.wayInMs(game, config, holdMs),
		});
		// A hard drop lands in the pile, where the next piece's motion doesn't reach.
		const slamming = this.set.slam.draw(game, {
			config,
			part,
			lessMotion,
		});
		const clear = this.set.clearing.draw(game, {
			config,
			part,
			lessMotion,
			wayInMs: this.set.injection.wayInMs(game, config, holdMs),
		});
		const bodies = clear?.bodies ?? game.bodies;
		if (bodies !== this.piled) this.drawPile(bodies, config, theme);
		this.views.vanishing.show(
			clear?.vanishing ?? [],
			this.layout,
			config,
			theme,
			clear?.jelly,
			clear?.ghosts,
		);
		const { gives, press, finishing } = clear
			? {
					gives: clear.gives,
					press: clear.press ?? 1,
					finishing: clear.finishing ?? null,
				}
			: (slamming ?? drawn);
		this.set.settling.watch(clear?.gives ?? null);
		// A landing's squash that the next landing would cut eases out (release.ts).
		const posed = this.set.release.apply(
			bodies,
			{
				gives: this.set.settling.apply(gives, config, part),
				press,
				finishing,
			},
			lessMotion ? 0 : elapsedMs,
			config,
		);
		this.views.pile.pose(
			bodies,
			posed.gives,
			posed.press,
			this.layout,
			config,
			posed.finishing,
		);
		const { cells, card, cell } = this.layout;
		const { waiting, flight, opacity } = this.set.injection.draw(game, {
			config,
			drawn,
			top: (card.y - cells.y) / cell,
			part,
			elapsedMs,
			lessMotion,
			holdMs,
			introMs:
				waitedMs === undefined
					? undefined
					: Math.max(0, waitedMs - config.speed.startWait.value * 1000),
		});
		if (waiting.type !== this.previewed) {
			this.previewed = waiting.type;
			this.views.readouts.showNext(
				this.previewCells(),
				this.layout,
				config,
				theme,
			);
		}
		this.views.readouts.poseNext(this.layout, waiting);
		// The soft fade at the top is part of the board and always on (designer,
		// 2026-12-21): a piece near the top is a little faded. To refine later.
		this.views.pieceWindow.show(
			clear?.hidesPiece ? 0 : opacity,
			this.softTop(config),
		);
		if (!game.piece) return;
		const pose = flight ?? drawn;
		this.views.falling.spin(
			{
				x: this.layout.cells.x + drawn.about.x * this.layout.cell,
				y: this.layout.cells.y + drawn.about.y * this.layout.cell,
			},
			drawn.angle,
		);
		this.views.falling.pose(
			bottomMiddle(pieceOnBoard(game.piece), this.layout, config),
			pose.lift * this.layout.cell,
			pose.width,
			pose.height,
			pose.aside * this.layout.cell,
		);
	}
}
