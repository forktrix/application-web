import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const web = resolve(import.meta.dirname, "web"), pages = ["index", "sign-in", "account", "admin", "privacy", "terms", "404"];

export default defineConfig({
  root: web,
  publicDir: "../public",
  build: {
    outDir: "../dist", emptyOutDir: true, modulePreload: { polyfill: false }, chunkSizeWarningLimit: 900,
    rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, resolve(web, `${p}.html`)])) },
  },
  plugins: [{
    // <!-- include header --> puts web/partials/header.html there.
    name: "include",
    transformIndexHtml: { order: "pre", handler: (html) => html.replace(/<!-- include ([a-z-]+) -->/g, (_, name) => readFileSync(resolve(web, `partials/${name}.html`), "utf8").trim()) },
  }],
});
