import type { IncomingMessage, Server, ServerResponse } from "node:http";

export type NextFunction = (error?: unknown) => void;

export type NodeMiddleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: NextFunction,
) => void | Promise<void>;

export interface NodePlugin {
  middleware: NodeMiddleware;
  attachServer(server: Server): void;
  close(): Promise<void>;
}
