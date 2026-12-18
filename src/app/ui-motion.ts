import type { Config } from "../config";
import { EASING } from "../config/motion";
import "./ui-motion.css";

const PERCENT = 100;
const PRESS = "ui-press"; // the animation's name, to restart it

/** Gives every button, panel and page the same motion (ui-motion.css). */
export function startUiMotion({ motion }: Config): void {
	const values: Record<string, string> = {
		"--hover-size": String(motion.hoverSize.value / PERCENT),
		"--hover-time": `${motion.hoverTime.value}ms`,
		"--button-ease": EASING.button,
		"--closed-size": String(motion.closedSize.value / PERCENT),
		"--open-time": `${motion.openTime.value}ms`,
		"--open-fade": `${motion.openFade.value}ms`,
		"--open-ease": EASING.open,
		"--close-time": `${motion.closeTime.value}ms`,
		"--close-fade": `${motion.closeFade.value}ms`,
		"--close-ease": EASING.close,
	};
	for (const [name, value] of Object.entries(values)) {
		document.documentElement.style.setProperty(name, value);
	}

	const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
	// Capture, so it works whatever the button does with the press.
	window.addEventListener(
		"pointerdown",
		({ target }) => {
			if (lessMotion.matches || !(target instanceof Element)) return;
			const button = target.closest("button");
			if (!button) return;
			// A button may name the part that reacts: then only that, with no bounce.
			const part = button.querySelector<HTMLElement>("[data-squish]");
			squish(part ?? button, motion, part === null);
		},
		{ capture: true },
	);
}

/** Squashes, bounces a little if wanted, and ends exactly at rest. */
function squish(
	button: HTMLElement,
	motion: Config["motion"],
	bounces: boolean,
): void {
	for (const animation of button.getAnimations()) {
		if (animation.id === PRESS) animation.cancel();
	}
	const size = (width: number, height: number): string =>
		`scale(${width / PERCENT}, ${height / PERCENT})`;
	const easing = EASING.button; // on each stretch, as in CSS keyframes
	button.animate(
		[
			{ transform: "scale(1)", easing },
			{
				transform: size(motion.pressWidth.value, motion.pressHeight.value),
				offset: motion.pressPeak.value / PERCENT,
				easing,
			},
			...(bounces
				? [
						{
							transform: size(
								motion.bounceWidth.value,
								motion.bounceHeight.value,
							),
							offset: motion.bouncePeak.value / PERCENT,
							easing,
						},
					]
				: []),
			{ transform: "scale(1)" },
		],
		{ id: PRESS, duration: motion.pressTime.value },
	);
}
