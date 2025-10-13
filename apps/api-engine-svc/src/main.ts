import { NestFactory } from '@nestjs/core';
import { ApiEngineSvcModule } from './api-engine-svc.module';

async function bootstrap() {
  const app = await NestFactory.create(ApiEngineSvcModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
