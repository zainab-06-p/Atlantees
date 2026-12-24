import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { copyFileSync, mkdirSync } from "node:fs";
export default defineConfig({
  root: "engine",
  publicDir: false,
  plugins: [
    viteSingleFile(),
    {
      name: "expo-assets",
      closeBundle() {
        for (const dir of ["assets", "public"]) {
          mkdirSync(dir, { recursive: true });
          copyFileSync("engine/dist/index.html", dir + "/runtime.html");
        }
      },
    },
  ],
  build: {
    target: "es2020",
    reportCompressedSize: false,
    chunkSizeWarningLimit: 14000,
  },
});
