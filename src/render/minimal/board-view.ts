import {
	BlurFilter,
	Container,
	Graphics,
	Rectangle,
	type Renderer,
	Sprite,
	Texture,
} from "pixi.js";
import type { Config } from "../../config";
import { gridDots } from "./grid";
import type { BoardLayout } from "./layout";

const PERCENT = 100;
const BLUR_QUALITY = 4; // passes, for a smooth falloff
const BLUR_REACH = 4; // a blur is invisible beyond 4 times its strength

export type Theme = "light" | "dark";

/** The empty board: a rounded card on a soft shadow, with faint dotted cell lines. */
export class BoardView extends Container {
	private readonly shadow = new Sprite();
	private readonly card = new Graphics();
	private readonly grid = new Graphics();

	constructor(private readonly renderer: Renderer) {
		super({ eventMode: "none" });
		this.addChild(this.shadow, this.card, this.grid);
	}

	/** Redraws for a new size or theme. Never call it every frame: it blurs. */
	redraw(layout: BoardLayout, { board, look }: Config, theme: Theme): void {
		this.drawShadow(layout, look, theme);
		this.drawGrid(layout, board, look, theme);

		const { x, y, width, height } = layout.card;
		const corner = look.cardCorner.value * layout.scale;
		this.card
			.clear()
			.roundRect(x, y, width, height, corner)
			.fill(look.card[theme]);
		if (look.cardLineWidth.value > 0) {
			this.card.roundRect(x, y, width, height, corner).stroke({
				width: look.cardLineWidth.value,
				color: look.cardLine[theme],
				alpha: look.cardLineOpacity.value / PERCENT,
				alignment: 1, // inside the card
			});
		}
	}

	private drawGrid(
		{ cells, scale }: BoardLayout,
		board: Config["board"],
		look: Config["look"],
		theme: Theme,
	): void {
		this.grid.clear();
		if (look.gridStrength.value === 0) return;
		const radius = (look.gridDotSize.value * scale) / 2;
		const dots = gridDots(
			cells,
			board.columns.value,
			board.rows.value,
			look.gridDotsPerCell.value,
		);
		for (const { x, y } of dots) this.grid.circle(x, y, radius);
		this.grid.fill({
			color: look.gridLine[theme],
			alpha: look.gridStrength.value / PERCENT,
		});
	}

	/** Blurs the shadow once, into a texture that is reused every frame. */
	private drawShadow(
		{ card, scale }: BoardLayout,
		look: Config["look"],
		theme: Theme,
	): void {
		const inset = look.shadowInset.value * scale;
		const blur = look.shadowBlur.value * scale;
		const room = Math.ceil(blur * BLUR_REACH);
		const width = Math.max(1, Math.round(card.width - 2 * inset));
		const height = Math.max(1, Math.round(card.height - 2 * inset));

		const shape = new Graphics()
			.roundRect(room, room, width, height, look.cardCorner.value * scale)
			.fill({
				color: look.shadow[theme],
				alpha: look.shadowOpacity.value / PERCENT,
			});
		const filter =
			blur > 0
				? new BlurFilter({ strength: blur, quality: BLUR_QUALITY })
				: null;
		if (filter) {
			// Pixi only pads by 2x the strength, which cuts the fade off in a hard edge.
			filter.padding = room;
			shape.filters = [filter];
		}
		const holder = new Container({ children: [shape] });

		const previous = this.shadow.texture;
		this.shadow.texture = this.renderer.generateTexture({
			target: holder,
			frame: new Rectangle(0, 0, width + 2 * room, height + 2 * room),
			resolution: 1, // it's blurred, so more pixels would be wasted
		});
		this.shadow.position.set(
			Math.round(card.x + inset - room),
			Math.round(card.y + inset + look.shadowDrop.value * scale - room),
		);

		if (previous !== Texture.EMPTY) previous.destroy(true);
		holder.destroy({ children: true });
		filter?.destroy();
	}
}
