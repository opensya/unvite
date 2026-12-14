import { Controller, Get, MiddlewareConsumer, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { UnviteMiddleware } from "../../../src/plugins/nestjs/index.js";

@Controller("api")
class AppController {
  @Get("health")
  health() {
    return { status: "ok" };
  }
}

@Module({
  controllers: [AppController],
})
class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UnviteMiddleware).forRoutes("*");
  }
}

const application = await NestFactory.create(AppModule);

await application.listen(3000);

console.log("http://localhost:3000");
