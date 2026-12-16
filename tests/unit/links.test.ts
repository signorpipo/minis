import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { prototypeRedirect } from "../../vite.config";

describe("the two links", () => {
	test("/prototype opens the prototype, with or without the last slash", () => {
		expect(prototypeRedirect("/prototype")).toBe("/prototype/");
		expect(prototypeRedirect("/prototype?seed=7")).toBe("/prototype/?seed=7");
		expect(prototypeRedirect("/prototype/")).toBeNull();
	});

	test("other addresses are left alone", () => {
		expect(prototypeRedirect("/")).toBeNull();
		expect(prototypeRedirect("/prototypes")).toBeNull();
	});

	test.each([
		["index.html", "./src/app/main.ts"],
		["prototype/index.html", "../src/app/main.ts"],
	])("%s starts the game", (page, script) => {
		expect(readFileSync(page, "utf8")).toContain(`src="${script}"`);
	});
});
