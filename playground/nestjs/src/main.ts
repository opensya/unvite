import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { UnviteModule } from "../../../src/plugins/nestjs/index.js";

@Controller("api")
class AppController {
  @Get("health")
  health() {
    return { status: "ok" };
  }
}

@Module({
  controllers: [AppController],
  imports: [UnviteModule.forRoot()],
})
class AppModule {}

const application = await NestFactory.create(AppModule);

await application.listen(3000);

console.log("http://localhost:3000");
