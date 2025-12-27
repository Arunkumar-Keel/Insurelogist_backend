import { ApiEngineSvcModule } from "./api-engine-svc.module";
import { createGrpcMicroserviceByName } from "@app/shared";

async function bootstrap() {
  await createGrpcMicroserviceByName("API_ENGINE", ApiEngineSvcModule);
}
bootstrap();
