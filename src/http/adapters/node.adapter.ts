import type { IncomingMessage, ServerResponse } from "node:http";

import type {
  HttpAdapter,
  HttpContext,
  NodeHttpArguments,
} from "../http.types.js";

import { isNodeRequest, isNodeResponse } from "../http.guards.js";

type NodeRequestInit = RequestInit & {
  duplex?: "half";
};

export interface NodeHttpAdapterOptions {
  origin?: string;
}

export class NodeHttpAdapter implements HttpAdapter<NodeHttpArguments, void> {
  constructor(private readonly options: NodeHttpAdapterOptions = {}) {}

  supports(args: unknown[]): args is NodeHttpArguments {
    return isNodeRequest(args[0]) && isNodeResponse(args[1]);
  }

  async adapt(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<HttpContext<void>> {
    const controller = new AbortController();

    const handleClose = () => {
      if (!response.writableFinished) {
        controller.abort();
      }
    };

    response.once("close", handleClose);

    try {
      const webRequest = await this.createRequest(request, controller.signal);

      return {
        request: webRequest,

        respond: async (webResponse: Response) => {
          try {
            await this.sendResponse(webRequest, webResponse, response);
          } finally {
            response.off("close", handleClose);
          }
        },
      };
    } catch (error) {
      response.off("close", handleClose);
      throw error;
    }
  }

  /**
   * Builds the absolute URL required by the Web Request constructor.
   *
   * The adapter prefers the configured origin, which is useful behind a
   * reverse proxy, and falls back to the protocol and Host header reported by
   * Node.js.
   */
  private createUrl(request: IncomingMessage): string {
    const socket = request.socket as typeof request.socket & {
      encrypted?: boolean;
    };

    const protocol = socket.encrypted ? "https" : "http";

    const host = request.headers.host ?? "localhost";

    const origin = this.options.origin ?? `${protocol}://${host}`;

    return new URL(request.url ?? "/", origin).href;
  }

  /**
   * Converts Node's raw header pairs while preserving duplicate values.
   *
   * Using rawHeaders instead of the normalized headers object is important for
   * headers such as Set-Cookie and any request header that may occur more than
   * once.
   */
  private createHeaders(request: IncomingMessage): Headers {
    const headers = new Headers();

    for (let i = 0; i < request.rawHeaders.length; i += 2) {
      headers.append(request.rawHeaders[i]!, request.rawHeaders[i + 1]!);
    }

    return headers;
  }

  /**
   * Converts IncomingMessage into a Web Standard Request.
   *
   * Request bodies are exposed as a Web ReadableStream. Node requires the
   * `duplex` flag when a streaming body is passed to the Request constructor.
   */
  private async createRequest(
    request: IncomingMessage,
    signal: AbortSignal,
  ): Promise<Request> {
    const method = request.method ?? "GET";

    const init: NodeRequestInit = {
      method,
      headers: this.createHeaders(request),
      signal,
    };

    if (method !== "GET" && method !== "HEAD") {
      const { Readable } = await import("node:stream");

      init.body = Readable.toWeb(request) as ReadableStream<Uint8Array>;

      init.duplex = "half";
    }

    return new Request(this.createUrl(request), init);
  }

  /**
   * Convertit une Response Web Standard en ServerResponse.
   */
  private async sendResponse(
    request: Request,
    source: Response,
    target: ServerResponse,
  ): Promise<void> {
    if (target.headersSent || target.writableEnded) {
      throw new Error("HTTP response has already been sent.");
    }

    target.statusCode = source.status;

    if (source.statusText) {
      target.statusMessage = source.statusText;
    }

    // Set-Cookie may contain multiple values and must not be joined into one
    // comma-separated header by the generic header copying below.
    source.headers.forEach((value, name) => {
      if (name.toLowerCase() !== "set-cookie") {
        target.setHeader(name, value);
      }
    });

    const cookies = source.headers.getSetCookie();

    if (cookies.length > 0) {
      target.setHeader("Set-Cookie", cookies);
    }

    // HEAD and these status codes must be sent without a response body,
    // regardless of whether the Web Response contains one.
    const hasNoBody =
      request.method === "HEAD" ||
      source.status === 204 ||
      source.status === 205 ||
      source.status === 304 ||
      source.body === null;

    if (hasNoBody) {
      await source.body?.cancel();
      target.end();
      return;
    }

    // Load Node stream helpers lazily so the adapter stays lighter for Web-only
    // consumers.
    const { Readable } = await import("node:stream");
    const { pipeline } = await import("node:stream/promises");

    const stream = Readable.fromWeb(
      source.body as Parameters<typeof Readable.fromWeb>[0],
    );

    await pipeline(stream, target);
  }
}
