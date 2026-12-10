import { defineCommand } from "citty";
import { resolve } from "node:path";

import { ViteServer } from "../../vite/vite.server.js";
import type { BuildTarget, InlineConfig } from "../../vite/vite.types.js";
import { logger } from "../cli.logger.js";

export default defineCommand({
  meta: {
    name: "build",
    description: "Build the application for production.",
  },
  args: {
    "only-client": {
      type: "boolean",
      description: "Build only the client bundle.",
      default: false,
    },
    "only-server": {
      type: "boolean",
      description: "Build only the SSR server bundle.",
      default: false,
    },
    root: {
      type: "string",
      description: "Project root directory.",
    },
    config: {
      type: "string",
      alias: "c",
      description: "Path to the Vite configuration file.",
    },
    mode: {
      type: "string",
      alias: "m",
      description: "Build mode.",
      default: "production",
    },
  },
  async run({ args }) {
    if (args["only-client"] && args["only-server"]) {
      throw new Error(
        "--only-client and --only-server cannot be used together.",
      );
    }

    const target: BuildTarget = args["only-client"]
      ? "client"
      : args["only-server"]
        ? "server"
        : "all";

    const config: InlineConfig = { mode: args.mode };

    if (args.root) {
      config.root = resolve(args.root);
    }

    if (args.config) {
      config.configFile = resolve(args.config);
    }

    process.env.NODE_ENV = "production";

    const vite = new ViteServer(config);
    const startTime = performance.now();

    logger.start(`Building application (${target})...`);

    await vite.build({ target });

    const duration = ((performance.now() - startTime) / 1000).toFixed(2);

    logger.success(`Build completed in ${duration}s.`);
  },
});
