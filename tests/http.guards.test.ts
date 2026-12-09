import { describe, expect, it } from "vitest";

import {
  isNodeRequest,
  isNodeResponse,
  isWebRequest,
} from "../src/http/http.guards.js";

// Verify the structural checks used to select the correct HTTP adapter.
describe("HTTP guards", () => {
  // Web requests are identified by the methods and body APIs required by the
  // adapter, not merely by an object having a URL or method property.
  it("recognizes a Web Request", () => {
    expect(isWebRequest(new Request("http://localhost/"))).toBe(true);
    expect(isWebRequest({ method: "GET", url: "/" })).toBe(false);
  });

  // Node request and response objects are detected using the small subset of
  // stream and response methods that Unvite actually needs.
  it("recognizes Node request and response shapes", () => {
    const request = {
      method: "GET",
      url: "/",
      rawHeaders: [],
      pipe() {},
      on() {},
      socket: {},
    };
    const response = {
      statusCode: 200,
      setHeader() {},
      write() {},
      end() {},
    };

    expect(isNodeRequest(request)).toBe(true);
    expect(isNodeResponse(response)).toBe(true);
  });

  // Partial look-alikes must be rejected so unsupported inputs fail clearly.
  it("rejects incomplete Node objects", () => {
    expect(isNodeRequest({ method: "GET", url: "/" })).toBe(false);
    expect(isNodeResponse({ statusCode: 200 })).toBe(false);
  });
});
