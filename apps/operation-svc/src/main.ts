import { NestFactory } from '@nestjs/core';
import { OperationSvcModule } from './operation-svc.module';

async function bootstrap() {
  const app = await NestFactory.create(OperationSvcModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
