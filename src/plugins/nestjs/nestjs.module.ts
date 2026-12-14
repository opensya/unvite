import { Module } from "@nestjs/common";

import type { DynamicModule, MiddlewareConsumer, NestModule } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

import { UNVITE_MODULE_OPTIONS } from "./nestjs.constants.js";
import { UnviteModuleMiddleware } from "./nestjs.middleware.js";
import type { UnviteModuleOptions } from "./nestjs.options.js";
import { UnviteService } from "./nestjs.service.js";

/** Native NestJS module that registers and manages the Unvite.js middleware. */
@Module({})
export class UnviteModule implements NestModule {
  static forRoot(options: UnviteModuleOptions = {}): DynamicModule {
    return {
      module: UnviteModule,
      providers: [
        { provide: UNVITE_MODULE_OPTIONS, useValue: options },
        {
          provide: UnviteService,
          useFactory: (options: UnviteModuleOptions, httpAdapterHost: HttpAdapterHost) =>
            new UnviteService(options, httpAdapterHost),
          inject: [UNVITE_MODULE_OPTIONS, HttpAdapterHost],
        },
        UnviteModuleMiddleware,
      ],
      exports: [UnviteService],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(UnviteModuleMiddleware).forRoutes("*");
  }
}
