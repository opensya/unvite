import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";

export type FastifyPlugin = FastifyPluginAsync;

export type FastifyHookRequest = FastifyRequest;
export type FastifyHookReply = FastifyReply;
export type FastifyServer = FastifyInstance;
