import { createGrpcMicroserviceByName } from '@app/shared';
import { InsurelogistSvcModule } from './insurelogist-svc.module';

async function bootstrap() {
  await createGrpcMicroserviceByName("INSURELOGIST", InsurelogistSvcModule);
}
bootstrap();

