// What the refactor must change in the code (#42): `npm run test:refactor`.
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: { include: ["tests/refactor/**/*.test.ts"] },
});
