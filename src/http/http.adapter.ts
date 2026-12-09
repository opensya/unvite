import { NodeHttpAdapter } from "./adapters/node.adapter.js";
import { WebHttpAdapter } from "./adapters/web.adapter.js";

import type { NodeHttpAdapterOptions } from "./adapters/node.adapter.js";

import type {
  HttpContext,
  HttpHandler,
  NodeHttpArguments,
  NodeHttpContext,
  NodeNextFunction,
  WebHttpArguments,
} from "./http.types.js";

export class UniversalHttpAdapter {
  private readonly nodeAdapter: NodeHttpAdapter;

  private readonly webAdapter = new WebHttpAdapter();

  constructor(options: NodeHttpAdapterOptions = {}) {
    this.nodeAdapter = new NodeHttpAdapter(options);
  }

  adapt(...args: NodeHttpArguments): Promise<HttpContext<void>>;

  adapt(...args: WebHttpArguments): Promise<HttpContext<Response>>;

  adapt(...args: unknown[]): Promise<HttpContext<Response | void>>;

  async adapt(...args: unknown[]): Promise<HttpContext<Response | void>> {
    if (this.webAdapter.supports(args)) {
      return this.webAdapter.adapt(args[0]);
    }

    if (this.nodeAdapter.supports(args)) {
      return this.nodeAdapter.adapt(...args);
    }

    throw new TypeError("Unsupported HTTP request arguments.");
  }

  async adaptNode(...args: unknown[]): Promise<NodeHttpContext> {
    if (this.nodeAdapter.supports(args)) {
      const [req, res] = args;

      const next: NodeNextFunction =
        typeof args.at(2) === "function"
          ? (args.at(2) as unknown as NodeNextFunction)
          : (error) => {
              if (error) {
                throw error;
              }
            };

      return {
        req,
        res,
        next,
        response: undefined,
      };
    }

    if (this.webAdapter.supports(args)) {
      return this.webAdapter.toNode(args[0]);
    }

    throw new TypeError("Unsupported HTTP request arguments.");
  }

  /**
   * Wraps a Web Standard handler so it can run on any supported HTTP model.
   *
   * Node responses are written to the original ServerResponse, while Web
   * requests simply receive the returned Response object.
   */
  wrap(handler: HttpHandler) {
    return async (...args: unknown[]): Promise<Response | void> => {
      const context = await this.adapt(...args);

      let response: Response;

      try {
        response = await handler(context.request);
      } catch {
        response = new Response("Internal Server Error", {
          status: 500,
        });
      }

      return context.respond(response);
    };
  }
}
