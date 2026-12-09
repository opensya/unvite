import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/plugins/express/index.ts",
    "src/plugins/node/index.ts",
  ],

  dts: { generator: "oxc" },
  deps: { neverBundle: true },

  exports: true,
  minify: true,
  clean: true,

  format: {
    esm: { outDir: "dist/esm" },
    cjs: { outDir: "dist/cjs" },
  },
});
