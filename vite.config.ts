import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** The folder address the prototype's files are relative to, or null if `url` already works. */
export function prototypeRedirect(url: string): string | null {
	return /^\/prototype(\?.*)?$/.test(url)
		? url.replace("/prototype", "/prototype/")
		: null;
}

const redirect: Connect.NextHandleFunction = (req, res, next) => {
	const to = prototypeRedirect(req.url ?? "");
	if (to === null) return next();
	res.writeHead(302, { Location: to });
	res.end();
};

/** Makes `/prototype`, without the last slash, open the prototype. */
const prototypeLink: Plugin = {
	name: "minis-prototype-link",
	configureServer(server) {
		server.middlewares.use(redirect);
	},
	configurePreviewServer(server) {
		server.middlewares.use(redirect);
	},
};

export default defineConfig({
	base: "./",
	appType: "mpa",
	plugins: [prototypeLink],
	server: { port: 5173, strictPort: true },
	build: {
		rolldownOptions: {
			input: { game: "index.html", prototype: "prototype/index.html" },
		},
	},
	test: {
		include: ["tests/**/*.test.ts"],
		// npm test never needs a browser. The structure rules have their own command.
		exclude: ["tests/browser/**", "tests/structure/**", "node_modules/**"],
	},
});
