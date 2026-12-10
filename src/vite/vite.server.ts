import type { Server } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";

import {
  type ViteDevServer,
  createServer,
  loadConfigFromFile,
  mergeConfig,
} from "vite";
import { createRuntimeAdapter, type RuntimeAdapter } from "oruntime";

import type {
  InlineConfig,
  SSRModule,
  ViteBuildOptions,
  ViteSSROptions,
} from "./vite.types.js";
import { normalizeConfig } from "./vite.utils.js";
import { buildVite } from "./vite.build.js";

/**
 * Coordinates Vite's development server, SSR runtime, and production builds.
 *
 * The class deliberately keeps these operations lazy: creating a ViteServer
 * does not start Vite, read the SSR template, or import the server entry until
 * the corresponding feature is requested.
 */
export class ViteServer {
  private serverPromise?: Promise<ViteDevServer>;
  private productionModulePromise?: Promise<SSRModule>;
  private productionTemplatePromise?: Promise<string>;
  private httpServer?: Server;
  private readonly runtime: RuntimeAdapter;

  private configPromise?: Promise<InlineConfig>;
  private config: InlineConfig;
  private readonly inlineConfig: InlineConfig;

  constructor(config: InlineConfig = {}) {
    this.inlineConfig = config;
    this.config = config;
    this.runtime = createRuntimeAdapter();
  }

  get mode(): string {
    return this.runtime.getEnv("NODE_ENV") || "development";
  }

  get isDev(): boolean {
    return this.mode === "development";
  }

  get isProduction(): boolean {
    return this.mode === "production";
  }

  get isSSR(): boolean {
    const { ssr } = this.config;

    return ssr === true || typeof ssr === "object";
  }

  get ssrOptions(): ViteSSROptions {
    const { ssr } = this.config;

    return typeof ssr === "object" ? (ssr.options ?? {}) : {};
  }

  get root(): string {
    return resolve(this.config?.root ?? ".");
  }

  get outDir(): string {
    const outDir = this.isSSR
      ? (this.ssrOptions.clientOutDir ?? "dist/client")
      : (this.config?.build?.outDir ?? "dist");

    return resolve(this.root, outDir);
  }

  /**
   * Charge la configuration utilisateur et la fusionne
   * avec la configuration passée au constructeur.
   */
  initialize(): Promise<InlineConfig> {
    if (!this.configPromise) {
      this.configPromise = this.loadConfig().catch((error) => {
        this.configPromise = undefined;
        throw error;
      });
    }

    return this.configPromise;
  }

  private async loadConfig(): Promise<InlineConfig> {
    if (this.inlineConfig.configFile === false) {
      return this.config;
    }

    const loaded = await loadConfigFromFile(
      {
        command: this.isDev ? "serve" : "build",
        mode: this.inlineConfig.mode ?? this.mode,
        isSsrBuild: false,
        isPreview: false,
      },
      this.inlineConfig.configFile,
      this.inlineConfig.root,
    );

    this.config = mergeConfig(loaded?.config ?? {}, this.inlineConfig);

    return this.config;
  }

  attachServer(server: Server): void {
    if (this.serverPromise) {
      throw new Error("Vite server is already initialized.");
    }

    this.httpServer = server;
  }

  getServer(): Promise<ViteDevServer> | undefined {
    if (!this.isDev) {
      return undefined;
    }

    if (!this.serverPromise) {
      this.serverPromise = this.createDevServer().catch((error) => {
        this.serverPromise = undefined;
        throw error;
      });
    }

    return this.serverPromise;
  }

  private async createDevServer(): Promise<ViteDevServer> {
    const config = normalizeConfig(await this.initialize());
    const hmr = config.server?.hmr;

    return createServer({
      ...config,

      // The configuration has already been loaded and merged by Unvite.
      // Disabling configFile prevents Vite from loading it a second time.
      configFile: false,

      appType: this.isSSR ? "custom" : (config.appType ?? "spa"),

      server: {
        ...config.server,

        middlewareMode: true,

        hmr:
          hmr === false
            ? false
            : this.httpServer
              ? {
                  ...(typeof hmr === "object" ? hmr : {}),
                  server: this.httpServer,
                }
              : hmr,
      },
    });
  }

  /**
   * Loads and, in development, transforms the HTML template for the request.
   *
   * The production template is cached because it is immutable for the lifetime
   * of a server process. Development templates are transformed on every call
   * so Vite can inject HMR data and apply plugin transforms.
   */
  private async getTemplate(request: Request): Promise<string> {
    if (this.isDev) {
      const server = await this.getServer();

      if (!server) {
        throw new Error("Vite development server is unavailable.");
      }

      const templatePath = resolve(
        server.config.root,
        this.ssrOptions.template ?? "index.html",
      );

      const template = await readFile(templatePath, "utf-8");

      const url = new URL(request.url);

      return server.transformIndexHtml(
        `${url.pathname}${url.search}`,
        template,
      );
    }

    if (!this.productionTemplatePromise) {
      const templatePath = resolve(
        this.outDir,
        this.ssrOptions.template ?? "index.html",
      );

      this.productionTemplatePromise = readFile(templatePath, "utf-8").catch(
        (error) => {
          this.productionTemplatePromise = undefined;
          throw error;
        },
      );
    }

    return this.productionTemplatePromise;
  }

  /**
   * Loads the SSR module from source in development or from the server bundle
   * in production. Both paths are cached after the first successful load.
   */
  private async getSSRModule(): Promise<SSRModule> {
    if (this.isDev) {
      const server = await this.getServer();

      if (!server) {
        throw new Error("Vite development server is unavailable.");
      }

      const entry = this.ssrOptions.entry ?? "/src/entry-server.ts";

      return server.ssrLoadModule(entry) as Promise<SSRModule>;
    }

    if (!this.productionModulePromise) {
      const entry = resolve(
        this.root,
        this.ssrOptions.serverEntry ?? "dist/server/entry-server.js",
      );

      const entryUrl = pathToFileURL(entry).href;

      this.productionModulePromise = import(/* @vite-ignore */ entryUrl).catch(
        (error) => {
          this.productionModulePromise = undefined;
          throw error;
        },
      );
    }

    return this.productionModulePromise;
  }

  /**
   * Renders a Web Standard request through the application's SSR entry.
   *
   * Stack traces are fixed up in development so errors point to the original
   * source files instead of Vite's transformed modules.
   */
  async render(request: Request): Promise<Response> {
    if (!this.isSSR) {
      throw new Error("SSR is not enabled.");
    }

    try {
      const [template, module] = await Promise.all([
        this.getTemplate(request),
        this.getSSRModule(),
      ]);

      if (typeof module.render !== "function") {
        throw new TypeError("The SSR entry must export a render function.");
      }

      return await module.render({
        request,
        template,
      });
    } catch (error) {
      if (this.isDev && error instanceof Error) {
        const server = await this.getServer();

        server?.ssrFixStacktrace(error);
      }

      throw error;
    }
  }

  async close(): Promise<void> {
    if (!this.serverPromise) {
      return;
    }

    try {
      const server = await this.serverPromise;

      await server.close();
    } finally {
      this.serverPromise = undefined;
    }
  }

  /**
   * Compiles the application for production.
   *
   * Generates the browser bundle and, when SSR is enabled, the server bundle.
   * The --only-client and --only-server flags select a single target.
   */
  async build(options?: ViteBuildOptions): Promise<void> {
    const config = await this.initialize();

    if (!options) {
      const args = this.runtime.argv();
      options = {
        target: args.includes("--only-client")
          ? "client"
          : args.includes("--only-server")
            ? "server"
            : "all",
      };
    }

    await buildVite(
      {
        ...config,
        configFile: false,
        mode: config.mode ?? "production",
      },
      options,
    );
  }
}
