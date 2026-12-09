import vue from "@vitejs/plugin-vue";
import { defineConfig } from "../../src/vite/vite.config.js";

export default defineConfig({
  plugins: [vue()],
  ssr: true,
});
