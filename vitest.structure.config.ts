// Rules on how the code is laid out: `npm run test:structure`.
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: { include: ["tests/structure/**/*.test.ts"] },
});
