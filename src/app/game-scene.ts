import type { Config } from "../config";
import { type Game, nextType, pieceOnBoard } from "../core/game";
import { type Cell, type PieceType, pieceCells } from "../core/pieces";
import type { Theme } from "../render/minimal/board-view";
import type { BoardWindow } from "../render/minimal/board-window";
import type { BodiesView } from "../render/minimal/bodies-view";
import type { BoardLayout } from "../render/minimal/layout";
import type { PileView } from "../render/minimal/pile-view";

/** What the board's picture is made of: the views, which the scene draws into. */
export interface SceneViews {
	readonly pile: PileView;
	readonly falling: BodiesView;
	/** The window over the pile and the vanishing squares. */
	readonly inBoard: BoardWindow;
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
		public layout: BoardLayout,
		game: Game,
	) {
		this.previewed = nextType(game);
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

	/** The piece above the board, as it will appear. */
	previewCells(): readonly Cell[] {
		return this.previewed ? pieceCells(this.previewed, 0) : [];
	}
}
