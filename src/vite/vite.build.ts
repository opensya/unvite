import { build } from "vite";
import { resolve } from "node:path";

import type { InlineConfig, ViteBuildOptions } from "./vite.types.js";
import { normalizeConfig } from "./vite.utils.js";

export async function buildVite(
  config: InlineConfig = {},
  options: ViteBuildOptions = {},
): Promise<void> {
  const { target = "all" } = options;
  const { ssr } = config;

  const isSSR = ssr === true || typeof ssr === "object";

  const ssrOptions = typeof ssr === "object" ? (ssr.options ?? {}) : {};

  const viteConfig = normalizeConfig(config);
  const root = resolve(config.root ?? ".");

  if (target === "server" && !isSSR) {
    throw new Error("Cannot build server: SSR is not enabled.");
  }

  // Build the browser bundle first. This is also the only build performed for
  // non-SSR applications.
  if (target === "all" || target === "client") {
    await build({
      ...viteConfig,

      build: {
        ...viteConfig.build,

        ssr: false,

        outDir: isSSR
          ? (ssrOptions.clientOutDir ?? "dist/client")
          : (viteConfig.build?.outDir ?? "dist"),
      },
    });
  }

  // Build the SSR entry separately so the server bundle can be deployed and
  // loaded independently from the browser assets.
  if (isSSR && (target === "all" || target === "server")) {
    await build({
      ...viteConfig,

      build: {
        ...viteConfig.build,

        ssr: resolve(
          root,
          ssrOptions.entry?.replace(/^\//, "") ?? "src/entry-server.ts",
        ),

        outDir: ssrOptions.serverOutDir ?? "dist/server",
      },
    });
  }
}
