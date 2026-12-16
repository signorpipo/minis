import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("the debug tools only load outside release builds", () => {
	const main = readFileSync("src/app/main.ts", "utf8");
	expect(main).not.toMatch(/^import[^;]*debug\//m);
	expect(main).toMatch(
		/MODE === "production"\s*\?\s*null\s*:[^;]*import\("\.\.\/debug\/tab"\)/,
	);
});
