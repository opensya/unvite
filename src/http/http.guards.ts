import type { IncomingMessage, ServerResponse } from "node:http";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isWebRequest(value: unknown): value is Request {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.url === "string" &&
    typeof value.method === "string" &&
    typeof value.arrayBuffer === "function" &&
    typeof value.clone === "function" &&
    isObject(value.headers) &&
    typeof value.headers.get === "function"
  );
}

export function isNodeRequest(value: unknown): value is IncomingMessage {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.method === "string" &&
    typeof value.url === "string" &&
    Array.isArray(value.rawHeaders) &&
    typeof value.pipe === "function" &&
    typeof value.on === "function" &&
    isObject(value.socket)
  );
}

export function isNodeResponse(value: unknown): value is ServerResponse {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.statusCode === "number" &&
    typeof value.setHeader === "function" &&
    typeof value.write === "function" &&
    typeof value.end === "function"
  );
}
