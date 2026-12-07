import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    target: "es2022",
    minify: true,
    cssMinify: true,
    rollupOptions: {
      input: "mcp-app.html"
    },
    outDir: "dist",
    emptyOutDir: true
  }
});