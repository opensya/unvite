import type {
  HttpAdapter,
  HttpContext,
  NodeHttpContext,
  NodeNextFunction,
  WebHttpArguments,
} from "../http.types.js";

import { isWebRequest } from "../http.guards.js";

export class WebHttpAdapter implements HttpAdapter<WebHttpArguments, Response> {
  supports(args: unknown[]): args is WebHttpArguments {
    return isWebRequest(args[0]);
  }

  adapt(request: Request): HttpContext<Response> {
    return {
      request,

      async respond(response: Response): Promise<Response> {
        return response;
      },
    };
  }

  async toNode(request: Request): Promise<NodeHttpContext> {
    const { IncomingMessage, ServerResponse } = await import("node:http");

    const { Socket } = await import("node:net");
    const { Readable } = await import("node:stream");

    const socket = new Socket();
    const url = new URL(request.url);

    const req = new IncomingMessage(socket);

    req.method = request.method;
    req.url = `${url.pathname}${url.search}`;
    req.httpVersion = "1.1";
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;

    req.headers = Object.fromEntries(request.headers);
    req.headers.host ??= url.host;

    req.rawHeaders = Object.entries(req.headers).flatMap(([name, value]) => [
      name,
      String(value),
    ]);

    // Bridge the Web request body to a Node readable stream while preserving
    // backpressure: pause the Web stream when req.push() reports a full buffer.
    if (request.body) {
      const body = Readable.fromWeb(
        request.body as Parameters<typeof Readable.fromWeb>[0],
      );

      req._read = () => {
        body.resume();
      };

      body.on("data", (chunk) => {
        if (!req.push(chunk)) {
          body.pause();
        }
      });

      body.once("end", () => {
        req.complete = true;
        req.push(null);
      });

      body.once("error", (error) => {
        req.destroy(error);
      });

      body.pause();
    } else {
      req.complete = true;
      req.push(null);
    }

    const res = new ServerResponse(req);

    const chunks: Uint8Array[] = [];

    let resolveResponse!: (response: Response | undefined) => void;

    let rejectResponse!: (error: unknown) => void;

    const response = new Promise<Response | undefined>((resolve, reject) => {
      resolveResponse = resolve;
      rejectResponse = reject;
    });

    // Capture bytes written by ServerResponse so they can be reconstructed as
    // a Web Response once the synthetic response finishes.
    socket._write = (chunk, encoding, callback) => {
      chunks.push(
        typeof chunk === "string"
          ? Buffer.from(chunk, encoding)
          : Buffer.from(chunk),
      );

      callback();
    };

    res.assignSocket(socket);

    res.once("finish", () => {
      try {
        const headers = new Headers();

        for (const [name, value] of Object.entries(res.getHeaders())) {
          if (Array.isArray(value)) {
            for (const item of value) {
              headers.append(name, item);
            }
          } else if (value !== undefined) {
            headers.set(name, String(value));
          }
        }

        const raw = Buffer.concat(chunks);
        const separator = raw.indexOf("\r\n\r\n");

        if (separator === -1) {
          throw new Error("Invalid HTTP response.");
        }

        const body = raw.subarray(separator + 4);

        const hasNoBody =
          request.method === "HEAD" || [204, 205, 304].includes(res.statusCode);

        // This bridge does not decode HTTP chunked framing. A response using
        // transfer-encoding therefore cannot be reconstructed safely here.
        if (headers.get("transfer-encoding")) {
          throw new Error("Transfer-encoded responses are not supported.");
        }

        resolveResponse(
          new Response(hasNoBody ? null : body, {
            status: res.statusCode,
            statusText: res.statusMessage,
            headers,
          }),
        );
      } catch (error) {
        rejectResponse(error);
      } finally {
        socket.destroy();
      }
    });

    res.once("error", rejectResponse);
    req.once("error", rejectResponse);

    const next: NodeNextFunction = (error) => {
      if (error) {
        rejectResponse(error);
      } else {
        resolveResponse(undefined);
      }

      socket.destroy();
    };

    return {
      req,
      res,
      next,
      response,
    };
  }
}
