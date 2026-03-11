process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
});

import { ApiEngineSvcModule } from "./api-engine-svc.module";
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName("API_ENGINE", ApiEngineSvcModule);
}
bootstrap();
