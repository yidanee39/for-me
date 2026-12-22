import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages에는 /for-me/box 같은 파일이 없어서 404.html을 보여 줘요.
// 404.html을 index.html과 똑같이 만들어 두면, 어떤 주소로 들어와도 앱이 열리고 주소는 앱(router.jsx)이 읽어요.
const spaFallback = () => ({
  name: "spa-404-fallback",
  apply: "build",
  writeBundle({ dir }) {
    copyFileSync(`${dir}/index.html`, `${dir}/404.html`);
  },
});

// https://yidanee39.github.io/for-me/
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), spaFallback()],
  base: "/for-me/",
});
