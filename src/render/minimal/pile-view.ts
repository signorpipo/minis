import { Container } from "pixi.js";
import type { Config } from "../../config";
import type { Cell } from "../../core/pieces";
import type { Theme } from "./board-view";
import { BodiesView, bottomMiddle } from "./bodies-view";
import type { BoardLayout } from "./layout";

const PERCENT = 100;

/** What has landed, each body on its own so that each can give a little. */
export class PileView extends Container {
	private readonly views: BodiesView[] = [];

	constructor() {
		super({ eventMode: "none" });
	}

	redraw(
		bodies: readonly (readonly Cell[])[],
		layout: BoardLayout,
		config: Config,
		theme: Theme,
	): void {
		for (const view of this.views.splice(bodies.length)) {
			view.destroy({ children: true });
		}
		bodies.forEach((body, i) => {
			let view = this.views[i];
			if (!view) {
				view = new BodiesView();
				this.views.push(view);
				this.addChild(view);
			}
			view.redraw([body], layout, config, theme);
		});
	}

	/** Shows each body sunk and squashed, `strength` of the way. */
	pose(
		bodies: readonly (readonly Cell[])[],
		gives: readonly { readonly sink: number; readonly squash: number }[],
		strength: number,
		layout: BoardLayout,
		config: Config,
	): void {
		const gap = config.look.pieceGap.value / PERCENT;
		bodies.forEach((body, i) => {
			const { sink, squash } = gives[i] ?? { sink: 0, squash: 0 };
			const xs = body.map(({ x }) => x);
			const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;
			// It widens no further than its own half of the gap.
			this.views[i]?.pose(
				bottomMiddle(body, layout, config),
				-sink * strength * layout.cell,
				1 + Math.min(squash, gap / across) * strength,
				1 - squash * strength,
			);
		});
	}
}
