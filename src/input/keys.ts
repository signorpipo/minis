import type { Down } from "../core/game";

// Physical key positions, whatever the keyboard's layout.
const SOFT_DROP = "ArrowDown";

/** The keys, as the named actions the game understands. */
export class Keys {
	private held = false;
	private tapped = false; // kept until a tick reads it, so no tap is lost

	constructor(source: EventTarget) {
		source.addEventListener("keydown", (event) => {
			const { code, repeat, ctrlKey, altKey, metaKey, target } =
				event as KeyboardEvent;
			if (code !== SOFT_DROP || ctrlKey || altKey || metaKey) return;
			// A slider reached with Tab keeps its arrows.
			if ((target as { tagName?: string } | null)?.tagName === "INPUT") return;
			event.preventDefault(); // the page doesn't scroll
			if (repeat) return;
			this.held = true;
			this.tapped = true;
		});
		source.addEventListener("keyup", (event) => {
			if ((event as KeyboardEvent).code === SOFT_DROP) this.held = false;
		});
		source.addEventListener("blur", () => this.newPressNeeded());
	}

	/** Soft drop, for one tick. */
	softDrop(): Down {
		if (this.tapped) {
			this.tapped = false;
			return "pressed";
		}
		return this.held ? "held" : null;
	}

	/** For each new piece, and when the window loses focus. */
	newPressNeeded(): void {
		this.held = false;
		this.tapped = false;
	}
}
