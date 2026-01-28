process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
  process.exit(1);
});

import { OrchestrationModule } from "./orchestration-svc.module";
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName("ORCHESTRATION_SVC", OrchestrationModule);
}
bootstrap();
