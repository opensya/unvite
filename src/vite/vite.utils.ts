import type { InlineConfig as ViteInlineConfig } from "vite";
import type { InlineConfig } from "./vite.types.js";

export function isSSRRequest(request: Request): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return false;
  }

  const accept = request.headers.get("accept") ?? "";

  return accept.split(",").some((value) => {
    const [mediaType, ...parameters] = value.trim().split(";");

    const quality = parameters.find((parameter) =>
      parameter.trim().startsWith("q="),
    );

    return (
      mediaType?.trim() === "text/html" &&
      (!quality || Number(quality.trim().slice(2)) > 0)
    );
  });
}

export function normalizeConfig(config?: InlineConfig): ViteInlineConfig {
  const { ssr, ...configOptions } = config ?? {};

  if (typeof ssr !== "object") {
    return configOptions;
  }

  const { options: _, ...ssrOptions } = ssr;

  return {
    ...configOptions,
    ssr: ssrOptions,
  };
}
