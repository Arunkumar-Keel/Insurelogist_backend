process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
  process.exit(1);
});

import { MotorInsuranceSvcModule } from "./motor-insurance-svc.module";
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName(
    "MOTOR_INSURANCE",
    MotorInsuranceSvcModule,
  );
}
bootstrap();
