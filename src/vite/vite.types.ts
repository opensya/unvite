import type {
  UserConfig as ViteUserConfig,
  InlineConfig as ViteInlineConfig,
  SSROptions,
} from "vite";
import type { Awaitable } from "../http/index.js";

export interface ViteSSROptions {
  entry?: string;
  template?: string;

  serverEntry?: string;

  clientOutDir?: string;
  serverOutDir?: string;
}

export interface SSRContext {
  request: Request;
  template: string;
}

export type SSRHandler = (context: SSRContext) => Awaitable<Response>;

export interface SSRModule {
  render: SSRHandler;
}

export interface UserConfig extends Omit<ViteUserConfig, "ssr"> {
  ssr?: boolean | SSROptions;
}

export interface InlineConfig extends Omit<ViteInlineConfig, "ssr"> {
  ssr?: boolean | SSROptions;
}

export type BuildTarget = "all" | "client" | "server";

export interface ViteBuildOptions {
  target?: BuildTarget;
}

declare module "vite" {
  interface SSROptions {
    options?: ViteSSROptions;
  }
}
