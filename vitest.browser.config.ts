import { defineConfig } from "vitest/config";

// Tests that need a real browser: `npm run test:browser`. They use the installed Chrome and Edge.
export default defineConfig({
	test: {
		include: ["tests/browser/**/*.test.ts"],
		testTimeout: 30_000,
		hookTimeout: 60_000,
	},
});
