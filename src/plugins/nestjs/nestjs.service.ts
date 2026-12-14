import { Injectable } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

import { createNodePlugin } from "../node/node.plugin.js";

import type { NodeMiddleware } from "../node/node.types.js";
import type { UnviteModuleOptions } from "./nestjs.options.js";
import type { OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";

@Injectable()
export class UnviteService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly nodePlugin;

  constructor(
    options: UnviteModuleOptions,
    private readonly httpAdapterHost: HttpAdapterHost,
  ) {
    this.nodePlugin = createNodePlugin(options);
  }

  get middleware(): NodeMiddleware {
    return this.nodePlugin.middleware;
  }

  onApplicationBootstrap(): void {
    const server = this.httpAdapterHost.httpAdapter?.getHttpServer();

    if (server) {
      this.nodePlugin.attachServer(server);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.nodePlugin.close();
  }
}
