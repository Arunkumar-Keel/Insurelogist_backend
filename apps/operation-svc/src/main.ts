import { OperationSvcModule } from './operation-svc.module';
import { createGrpcMicroserviceByName } from '@app/shared';

async function bootstrap() {
  await createGrpcMicroserviceByName("OPERATION", OperationSvcModule);
}
bootstrap();

