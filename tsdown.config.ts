import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/cli/index.ts",
    "src/plugins/express/index.ts",
    "src/plugins/fastify/index.ts",
    "src/plugins/hono/index.ts",
    "src/plugins/nestjs/index.ts",
    "src/plugins/node/index.ts",
    "src/plugins/web/index.ts",
  ],

  dts: { generator: "oxc" },
  deps: { neverBundle: ["vite"] },

  exports: true,
  minify: true,
  clean: true,

  format: {
    esm: { outDir: "dist/esm" },
    cjs: { outDir: "dist/cjs" },
  },

  outExtensions: ({ format }) => ({
    js: format === "es" ? ".js" : ".cjs",
  }),
});
