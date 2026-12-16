// The ways a tunable value can be described (TECH.md, "Tuning").
// The debug panel will build itself from these descriptions.

export interface Slider {
	readonly kind: "slider";
	readonly label: string;
	readonly value: number;
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly unit: string;
}

export interface Colour {
	readonly kind: "colour";
	readonly label: string;
	readonly light: string;
	readonly dark: string;
}

export type Setting = Slider | Colour;

export function slider(
	label: string,
	value: number,
	range: Omit<Slider, "kind" | "label" | "value">,
): Slider {
	return { kind: "slider", label, value, ...range };
}

export function colour(label: string, light: string, dark: string): Colour {
	return { kind: "colour", label, light, dark };
}
