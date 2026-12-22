import type { Down, Shift, Spin } from "../core/game";

// Physical key positions, whatever the keyboard's layout.
const SOFT_DROP = "ArrowDown";
const HARD_DROP = "Space";
const SLOW_MOTION = "KeyQ"; // a debug key: slow motion while it is held
const RESTART_SETUP = "KeyT"; // a debug key: the same setup again
const NEXT_SETUP = "KeyR"; // a debug key: the dev test board's next setup
const PAUSE = "KeyP";
const SIDES: Readonly<Record<string, -1 | 1>> = {
	ArrowLeft: -1,
	ArrowRight: 1,
};
const SPINS: Readonly<Record<string, -1 | 1>> = {
	ArrowUp: 1,
	KeyZ: -1,
};

/**
 * The keys, as the named actions the game understands. Holding a side moves
 * once, waits `waitTicks`, then repeats every `everyTicks`. A turn is one press.
 */
export class Keys {
	private held = false;
	private tapped = false; // kept until a tick reads it, so no tap is lost
	private sides: (-1 | 1)[] = []; // held, the last one pressed at the end
	private presses: (-1 | 1)[] = []; // not yet read by a tick
	private untilRepeat = 0;
	private spins: (-1 | 1)[] = []; // turns not yet read by a tick
	private slams = 0; // hard drops not yet read by a tick
	private slowing = false;
	private swaps = 0; // setup swaps not yet read
	private restarts = 0; // T: the same setup again, not yet read
	private pauses = 0; // P, not yet read

	constructor(
		source: EventTarget,
		private readonly waitTicks: number,
		private readonly everyTicks: number,
	) {
		source.addEventListener("keydown", (event) => {
			const { code, repeat, ctrlKey, altKey, metaKey, target } =
				event as KeyboardEvent;
			const side = SIDES[code];
			const spin = SPINS[code];
			if (code === SLOW_MOTION && !ctrlKey && !altKey && !metaKey) {
				// A text field keeps its letters.
				const field = (target as { tagName?: string } | null)?.tagName;
				if (field !== "INPUT") this.slowing = true;
				return;
			}
			if (code === PAUSE && !ctrlKey && !altKey && !metaKey) {
				const field = (target as { tagName?: string } | null)?.tagName;
				if (field !== "INPUT" && !repeat) this.pauses++;
				return;
			}
			if (code === RESTART_SETUP && !ctrlKey && !altKey && !metaKey) {
				const field = (target as { tagName?: string } | null)?.tagName;
				if (field !== "INPUT" && !repeat) this.restarts++;
				return;
			}
			if (code === NEXT_SETUP && !ctrlKey && !altKey && !metaKey) {
				const field = (target as { tagName?: string } | null)?.tagName;
				if (field !== "INPUT" && !repeat) this.swaps++;
				return;
			}
			if (
				(code !== SOFT_DROP && code !== HARD_DROP && !side && !spin) ||
				ctrlKey ||
				altKey ||
				metaKey
			)
				return;
			// A slider reached with Tab keeps its arrows.
			const tag = (target as { tagName?: string } | null)?.tagName;
			if (tag === "INPUT") return;
			// And a button reached with Tab keeps its Space.
			if (tag === "BUTTON" && code === HARD_DROP) return;
			event.preventDefault(); // the page doesn't scroll
			if (repeat) return;
			if (code === HARD_DROP) {
				this.slams++;
			} else if (side) {
				this.sides = [...this.sides.filter((held) => held !== side), side];
				this.presses.push(side);
			} else if (spin) {
				this.spins.push(spin);
			} else {
				this.held = true;
				this.tapped = true;
			}
		});
		source.addEventListener("keyup", (event) => {
			const { code } = event as KeyboardEvent;
			if (code === SLOW_MOTION) this.slowing = false;
			if (code === SOFT_DROP) this.held = false;
			const side = SIDES[code];
			if (!side) return;
			// Back to the other side, if it's held: it waits again before repeating.
			if (this.sides.at(-1) === side) this.untilRepeat = this.waitTicks;
			this.sides = this.sides.filter((held) => held !== side);
		});
		source.addEventListener("blur", () => this.releaseAll());
	}

	/** Lets go of every key, as when the window is left or the game pauses. */
	releaseAll(): void {
		this.newPressNeeded();
		this.sides = [];
		this.presses = [];
		this.spins = [];
		this.slams = 0;
		this.slowing = false;
	}

	/** Whether P was pressed since the last call. */
	pause(): boolean {
		if (this.pauses === 0) return false;
		this.pauses = 0;
		return true;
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

	/** A turn, for one tick. */
	spin(): Spin {
		return this.spins.shift() ?? 0;
	}

	/** A hard drop, for one tick. A held key drops only once. */
	slam(): boolean {
		if (this.slams === 0) return false;
		this.slams--;
		return true;
	}

	/** The side that is held, whether or not it moves in this tick. */
	heldSide(): Shift {
		return this.sides.at(-1) ?? 0;
	}

	/** Whether the setup key was pressed since the last call. */
	nextSetup(): boolean {
		if (this.swaps === 0) return false;
		this.swaps = 0;
		return true;
	}

	/** Whether the restart key (T) was pressed since the last call. */
	restartSetup(): boolean {
		if (this.restarts === 0) return false;
		this.restarts = 0;
		return true;
	}

	/** Whether the slow motion key is held. */
	slowMotion(): boolean {
		return this.slowing;
	}

	/** Soft drop, for each new piece. */
	newPressNeeded(): void {
		this.held = false;
		this.tapped = false;
	}
}
