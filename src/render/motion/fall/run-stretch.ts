import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";
import { type Edges, isClear, type Placed } from "../piece/clearance";

const PERCENT = 100;
const SEARCH = 8; // halvings, to under 1% of the stretch

/** The piece drawn `amount` longer behind, with its leading edge where it was. */
function stretched(
	cells: readonly Cell[],
	placed: Placed,
	side: number,
	amount: number,
	gap: number,
	thin: number,
): Placed {
	const xs = cells.map(({ x }) => x);
	const ys = cells.map(({ y }) => y);
	const across = Math.max(...xs) - Math.min(...xs) + 1 - gap;
	const tall = Math.max(...ys) - Math.min(...ys) + 1 - gap;
	return {
		...placed,
		aside: placed.aside - (side * amount * across * placed.width) / 2,
		width: placed.width * (1 + amount),
		// A little thinner as it gets longer.
		height: placed.height * (1 - Math.min(amount * thin, gap / tall)),
	};
}

/**
 * While an arrow repeats, the piece stretches out behind itself, more the
 * longer it runs, to give the idea of moving. Only into room there is.
 */
export class RunStretch {
	private amount = 0;
	private side = 0;
	private thinning = 1; // none while it also goes down, so its height stays calm

	reset(): void {
		this.amount = 0;
		this.side = 0;
		this.thinning = 1;
	}

	/** The piece stretched. `running` is the way it runs, or 0. */
	apply(
		cells: readonly Cell[],
		bodies: readonly (readonly Cell[])[],
		placed: Placed,
		running: number,
		goingDown: boolean,
		edges: Edges,
		elapsedMs: number,
		{ look, motion }: Pick<Config, "look" | "motion">,
	): Placed {
		// Turning back, it lets go of one side before it takes the other.
		if (this.amount === 0) this.side = running;
		const most = motion.runStretch.value / PERCENT;
		const wanted = running !== 0 && running === this.side ? most : 0;
		if (this.amount < wanted) {
			const grown = (most * elapsedMs) / Math.max(1, motion.runGrow.value);
			this.amount = Math.min(wanted, this.amount + grown);
		} else {
			const fade = motion.runFade.value;
			const left = fade > 0 ? Math.exp(-elapsedMs / fade) : 0;
			this.amount = wanted + (this.amount - wanted) * left;
			if (this.amount < 0.001) this.amount = 0;
		}
		const eased = Math.exp(-elapsedMs / Math.max(1, motion.runFade.value));
		const thinned = goingDown ? 0 : 1;
		this.thinning = thinned + (this.thinning - thinned) * eased;
		if (this.amount === 0) return placed;

		const gap = look.pieceGap.value / PERCENT;
		const xs = cells.map(({ x }) => x);
		const left = Math.min(...xs);
		const right = Math.max(...xs) + 1;
		const long = (right - left - gap) * placed.width;
		// The room behind: up to the wall, and less than a cell.
		const back =
			this.side > 0
				? left + placed.aside
				: edges.columns - right - placed.aside;
		const room = Math.max(0, Math.min(motion.runReach.value / PERCENT, back));
		let fits = Math.min(this.amount, room / long);

		const thin = (motion.runThin.value / PERCENT) * this.thinning;
		const clear = (amount: number): boolean =>
			isClear(
				cells,
				bodies,
				stretched(cells, placed, this.side, amount, gap, thin),
				look.pieceGap.value,
				// Mid-swing it may not poke past a wall or the floor.
				placed.angle ? edges : undefined,
			);
		if (!clear(fits)) {
			let low = 0;
			for (let i = 0; i < SEARCH; i++) {
				const half = (low + fits) / 2;
				if (clear(half)) low = half;
				else fits = half;
			}
			fits = low;
		}
		// It grows again from what fitted, so nothing pops when there's room.
		this.amount = fits;
		return fits > 0
			? stretched(cells, placed, this.side, fits, gap, thin)
			: placed;
	}
}
