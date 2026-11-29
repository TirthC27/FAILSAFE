import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: "assets",
    emptyOutDir: true,
    manifest: "manifest.json",
    lib: { entry: "./src/index.tsx", formats: ["es"] },
    license: { fileName: "LICENSE-Bundle.md" },
    rolldownOptions: {
      onLog(level, log, handler) {
        // The bundle runs entirely in the browser, so RSC directives have no effect.
        if (log.code === "MODULE_LEVEL_DIRECTIVE" && log.message.includes('"use client"')) return;
        handler(level, log);
      },
      output: { entryFileNames: "lab-[hash].js", assetFileNames: "lab-[hash][extname]" },
    },
  },
});
