import { createGrpcMicroserviceByName } from "@app/shared";
import { MasterManagementModule } from "./master-management.module";

async function bootstrap() {
  await createGrpcMicroserviceByName(
    "MASTER_MANAGEMENT",
    MasterManagementModule
  );
}
bootstrap();
