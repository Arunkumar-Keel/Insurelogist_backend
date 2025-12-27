import { MotorInsuranceSvcModule } from './motor-insurance-svc.module';
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName(
    "MOTOR_INSURANCE",
    MotorInsuranceSvcModule
  );
}
bootstrap();
