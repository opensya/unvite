import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { Readable } from "node:stream";

import { contentType } from "mime-types";

import type { StaticOptions, WebMiddleware } from "./web.types.js";

/**
 * Ensures that a path remains inside the static root.
 */
function isInsideRoot(root: string, path: string): boolean {
  const difference = relative(root, path);

  return (
    difference !== ".." &&
    !difference.startsWith(`..${sep}`) &&
    !isAbsolute(difference)
  );
}

/**
 * Identifies missing files and directories.
 */
function isNotFound(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException)?.code;

  return code === "ENOENT" || code === "ENOTDIR";
}

/**
 * Creates a Web Standard middleware for serving static files.
 */
export function createStaticMiddleware(options: StaticOptions): WebMiddleware {
  const root = resolve(options.root);
  const index = options.index ?? "index.html";

  return async (request): Promise<Response | undefined> => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return undefined;
    }

    const url = new URL(request.url);

    let pathname: string;

    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response("Bad Request", {
        status: 400,
      });
    }

    // Reject malformed paths and hidden files.
    if (pathname.includes("\0") || pathname.includes("\\")) {
      return new Response("Bad Request", {
        status: 400,
      });
    }

    if (pathname.split("/").some((part) => part.startsWith("."))) {
      return undefined;
    }

    let filePath = resolve(root, `.${pathname}`);

    if (!isInsideRoot(root, filePath)) {
      return undefined;
    }

    try {
      const realRoot = await realpath(root);

      let fileStats = await stat(filePath);

      // Resolve directory index files when enabled.
      if (fileStats.isDirectory()) {
        if (index === false) {
          return undefined;
        }

        filePath = resolve(filePath, index);
      }

      // Resolve symbolic links before serving the file.
      filePath = await realpath(filePath);

      if (!isInsideRoot(realRoot, filePath)) {
        return undefined;
      }

      fileStats = await stat(filePath);

      if (!fileStats.isFile()) {
        return undefined;
      }

      const headers = new Headers({
        "Content-Type": contentType(filePath) || "application/octet-stream",

        "Content-Length": String(fileStats.size),

        "Last-Modified": fileStats.mtime.toUTCString(),

        "Cache-Control": "public, max-age=0",

        "X-Content-Type-Options": "nosniff",
      });

      if (request.method === "HEAD") {
        return new Response(null, {
          status: 200,
          headers,
        });
      }

      // Stream the file instead of loading it into memory.
      const stream = createReadStream(filePath);

      const body = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

      return new Response(body, {
        status: 200,
        headers,
      });
    } catch (error) {
      if (isNotFound(error)) {
        return undefined;
      }

      throw error;
    }
  };
}
