import type { Config } from "../../../config";
import type { Cell } from "../../../core/pieces";

const PERCENT = 100;

/** At the height of a hit: how far a body sinks, in cells, and how squashed it is. */
export interface Give {
	readonly sink: number;
	readonly squash: number;
}

/** No give: it neither sinks nor squashes. */
export const STILL: Give = { sink: 0, squash: 0 };

/** The same give, sunk `rows` further down. */
export function sunkBy(give: Give, rows: number): Give {
	return { ...give, sink: give.sink + rows };
}

/**
 * When a piece lands, everything under it squashes a little, less with each
 * piece down, and what stands on that sinks with it, the landed piece too.
 * Nothing sinks into what's below it by more than the gap between them.
 */
export function reaction(
	piece: readonly Cell[],
	bodies: readonly (readonly Cell[])[],
	rows: number,
	{ look, motion }: Pick<Config, "look" | "motion">,
): { readonly pile: readonly Give[]; readonly piece: Give } {
	const all = [...bodies, piece];
	const owner = new Map<string, number>();
	all.forEach((body, i) => {
		for (const { x, y } of body) owner.set(`${x},${y}`, i);
	});
	const bottoms = all.map((body) => Math.max(...body.map(({ y }) => y + 1)));
	const gap = look.pieceGap.value / PERCENT;

	// For each body: the edges under it, and what is first below each.
	const unders = all.map((body, i) =>
		body.flatMap(({ x, y }) => {
			if (owner.get(`${x},${y + 1}`) === i) return [];
			let empty = 0;
			while (y + 1 + empty < rows && !owner.has(`${x},${y + 1 + empty}`))
				empty++;
			const edge = y + 1;
			return [{ edge, empty, below: owner.get(`${x},${edge + empty}`) }];
		}),
	);

	// The landed piece hits what it stands on, which hits what that stands on.
	const hit = all.map(() => 0);
	const fade = motion.pileFade.value / PERCENT;
	let layer = [all.length - 1];
	let strength = motion.pileSquash.value / PERCENT;
	const reached = new Set(layer);
	while (layer.length > 0) {
		const next: number[] = [];
		for (const i of layer) {
			for (const { empty, below } of unders[i] ?? []) {
				if (empty > 0 || below === undefined || reached.has(below)) continue;
				reached.add(below);
				hit[below] = strength;
				next.push(below);
			}
		}
		layer = next;
		strength *= fade;
	}

	const gives = new Map<number, Give>();
	const giveOf = (i: number): Give => {
		const known = gives.get(i);
		if (known) return known;
		gives.set(i, STILL); // bodies hooked into each other don't go round forever
		const bottom = bottoms[i] as number;
		const rooms = (unders[i] ?? []).map(({ edge, empty, below }) => {
			let room = empty;
			if (empty === 0 && below !== undefined) {
				// The top of what it stands on gives way by this much.
				const { sink, squash } = giveOf(below);
				const height = (bottoms[below] as number) - edge - gap;
				room = sink + squash * Math.max(0, height);
			}
			return { hang: bottom - edge, room };
		});
		// A body with nothing to stand on (only air under it) has nothing to sink with:
		// its free room is not a give. It was, and it dipped down and came back.
		const held = (unders[i] ?? []).some(
			({ empty, below }) => empty === 0 && below !== undefined,
		);
		const sink = held ? Math.min(...rooms.map(({ room }) => room)) : 0;
		let squash = hit[i] as number;
		for (const { hang, room } of rooms) {
			if (hang > 0) squash = Math.min(squash, (room + gap - sink) / hang);
		}
		const give = { sink, squash };
		gives.set(i, give);
		return give;
	};

	return {
		pile: bodies.map((_, i) => giveOf(i)),
		piece: giveOf(all.length - 1),
	};
}
