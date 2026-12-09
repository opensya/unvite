import type { IncomingMessage, ServerResponse } from "node:http";

export type Awaitable<T> = T | Promise<T>;

export type HttpHandler = (request: Request) => Awaitable<Response>;

export type NodeHttpArguments = [
  request: IncomingMessage,
  response: ServerResponse,
];

export type WebHttpArguments = [request: Request, ...context: unknown[]];

export type HttpArguments = NodeHttpArguments | WebHttpArguments;

export interface HttpContext<TResult = unknown> {
  readonly request: Request;

  respond(response: Response): Promise<TResult>;
}

export interface HttpAdapter<TArguments extends unknown[], TResult = unknown> {
  supports(args: unknown[]): args is TArguments;

  adapt(...args: TArguments): Awaitable<HttpContext<TResult>>;
}

export type NodeNextFunction = (error?: unknown) => void;

export interface NodeHttpContext {
  readonly req: IncomingMessage;
  readonly res: ServerResponse;
  readonly next: NodeNextFunction;

  readonly response: Promise<Response | undefined> | undefined;
}
