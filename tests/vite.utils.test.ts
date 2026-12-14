import { describe, expect, it } from "vitest";

import { isSSRRequest, normalizeConfig } from "../src/vite/vite.utils.js";

// Verify which HTTP requests are eligible for server-side rendering.
describe("isSSRRequest", () => {
  // A browser navigation may advertise several media types; HTML should still
  // be selected when it has a positive quality value.
  it("accepts GET requests that explicitly accept HTML", () => {
    const request = new Request("http://localhost/products", {
      headers: { accept: "application/json, text/html;q=0.9" },
    });

    expect(isSSRRequest(request)).toBe(true);
  });

  // HEAD follows the same SSR routing rules as GET but must not return a body.
  it("accepts HEAD requests that explicitly accept HTML", () => {
    const request = new Request("http://localhost/", {
      method: "HEAD",
      headers: { accept: "text/html" },
    });

    expect(isSSRRequest(request)).toBe(true);
  });

  // API mutations must never be routed to the SSR renderer.
  it("rejects non-read methods", () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      headers: { accept: "text/html" },
    });

    expect(isSSRRequest(request)).toBe(false);
  });

  // An explicit q=0 means that the client does not accept HTML.
  it("rejects HTML with a zero quality value", () => {
    const request = new Request("http://localhost/", {
      headers: { accept: "text/html;q=0, application/json" },
    });

    expect(isSSRRequest(request)).toBe(false);
  });

  // Requests for JSON or other non-HTML resources should continue through the
  // regular middleware chain instead of being rendered by SSR.
  it("rejects requests that do not accept HTML", () => {
    const request = new Request("http://localhost/data", {
      headers: { accept: "application/json" },
    });

    expect(isSSRRequest(request)).toBe(false);
  });
});

// Verify that Unvite.js-specific SSR options are separated from Vite's config.
describe("normalizeConfig", () => {
  // The public Unvite.js options must not be forwarded to Vite as native SSR
  // options, because they control Unvite.js's runtime and output paths.
  it("keeps Unvite.js SSR options out of Vite's SSR configuration", () => {
    const normalized = normalizeConfig({
      root: "/tmp/app",
      ssr: {
        target: "node",
        options: {
          entry: "/src/entry-server.ts",
          clientOutDir: "dist/client",
        },
      },
    });

    expect(normalized.root).toBe("/tmp/app");
    expect(normalized.ssr).toEqual({ target: "node" });
  });

  // A non-object ssr value should leave the rest of the configuration intact.
  it("does not add an SSR configuration when SSR is disabled", () => {
    expect(normalizeConfig({ root: "/tmp/app", ssr: false })).toEqual({
      root: "/tmp/app",
    });
  });
});
