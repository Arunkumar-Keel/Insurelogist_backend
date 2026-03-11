process.on("unhandledRejection", (reason) => {
console.error("[ORCHESTRATION_SVC] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[ORCHESTRATION_SVC] UNCAUGHT EXCEPTION", error);
});

import { OrchestrationModule } from "./orchestration-svc.module";
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName("ORCHESTRATION_SVC", OrchestrationModule);
}
bootstrap();
