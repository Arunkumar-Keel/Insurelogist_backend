process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
});

import { createGrpcMicroserviceByName } from "@app/shared";
import { MasterManagementModule } from "./master-management.module";

async function bootstrap() {
  await createGrpcMicroserviceByName(
    "MASTER_MANAGEMENT",
    MasterManagementModule,
  );
}
bootstrap();
