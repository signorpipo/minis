import { slider } from "./define";

export const board = {
	columns: slider("Columns", 10, { min: 6, max: 14, step: 1, unit: "cells" }),
	rows: slider("Rows", 14, { min: 12, max: 16, step: 1, unit: "cells" }),
	hiddenRows: slider("Hidden rows", 2, {
		min: 2,
		max: 4,
		step: 1,
		unit: "cells",
	}),
};
