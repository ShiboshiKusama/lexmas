import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

function rewriteDisclaimer(req) {
  const [path, query] = String(req.url || "").split("?");
  if (path === "/disclaimer" || path === "/disclaimer/") {
    req.url = "/disclaimer.html" + (query ? `?${query}` : "");
  }
}

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        disclaimer: resolve(root, "disclaimer.html"),
      },
    },
  },
  plugins: [
    {
      name: "disclaimer-path",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          rewriteDisclaimer(req);
          next();
        });
      },
    },
  ],
  server: {
    port: 5173,
    host: "127.0.0.1",
  },
});
