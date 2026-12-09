import type { IncomingMessage, ServerResponse } from "node:http";

export type NextFunction = (error?: unknown) => void;

export type NodeMiddleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: NextFunction,
) => void | Promise<void>;
