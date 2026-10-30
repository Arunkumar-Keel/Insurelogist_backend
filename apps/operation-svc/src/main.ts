process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
});

import { NestFactory } from "@nestjs/core";
import { OperationSvcModule } from "./operation-svc.module";

async function bootstrap() {
  const app = await NestFactory.create(OperationSvcModule);
  await app.listen(process.env.PORT || 50056, "0.0.0.0");
  console.log("Operation service HTTP server started");
}

bootstrap();
