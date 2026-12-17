import type { Down, Shift } from "../core/game";

// Physical key positions, whatever the keyboard's layout.
const SOFT_DROP = "ArrowDown";
const SIDES: Readonly<Record<string, -1 | 1>> = {
	ArrowLeft: -1,
	ArrowRight: 1,
};

/**
 * The keys, as the named actions the game understands. Holding a side moves
 * once, waits `waitTicks`, then repeats every `everyTicks`.
 */
export class Keys {
	private held = false;
	private tapped = false; // kept until a tick reads it, so no tap is lost
	private sides: (-1 | 1)[] = []; // held, the last one pressed at the end
	private presses: (-1 | 1)[] = []; // not yet read by a tick
	private untilRepeat = 0;

	constructor(
		source: EventTarget,
		private readonly waitTicks: number,
		private readonly everyTicks: number,
	) {
		source.addEventListener("keydown", (event) => {
			const { code, repeat, ctrlKey, altKey, metaKey, target } =
				event as KeyboardEvent;
			const side = SIDES[code];
			if ((code !== SOFT_DROP && !side) || ctrlKey || altKey || metaKey) return;
			// A slider reached with Tab keeps its arrows.
			if ((target as { tagName?: string } | null)?.tagName === "INPUT") return;
			event.preventDefault(); // the page doesn't scroll
			if (repeat) return;
			if (side) {
				this.sides = [...this.sides.filter((held) => held !== side), side];
				this.presses.push(side);
			} else {
				this.held = true;
				this.tapped = true;
			}
		});
		source.addEventListener("keyup", (event) => {
			const { code } = event as KeyboardEvent;
			if (code === SOFT_DROP) this.held = false;
			const side = SIDES[code];
			if (!side) return;
			// Back to the other side, if it's held: it waits again before repeating.
			if (this.sides.at(-1) === side) this.untilRepeat = this.waitTicks;
			this.sides = this.sides.filter((held) => held !== side);
		});
		source.addEventListener("blur", () => {
			this.newPressNeeded();
			this.sides = [];
			this.presses = [];
		});
	}

	/** Soft drop, for one tick. */
	softDrop(): Down {
		if (this.tapped) {
			this.tapped = false;
			return "pressed";
		}
		return this.held ? "held" : null;
	}

	/** Left or right, for one tick. A held side carries into the next piece. */
	shift(): Shift {
		const pressed = this.presses.shift();
		if (pressed) {
			this.untilRepeat = this.waitTicks;
			return pressed;
		}
		const side = this.sides.at(-1);
		if (!side) return 0;
		this.untilRepeat--;
		if (this.untilRepeat > 0) return 0;
		this.untilRepeat = this.everyTicks;
		return side;
	}

	/** The side that is held, whether or not it moves in this tick. */
	heldSide(): Shift {
		return this.sides.at(-1) ?? 0;
	}

	/** Soft drop, for each new piece. */
	newPressNeeded(): void {
		this.held = false;
		this.tapped = false;
	}
}
