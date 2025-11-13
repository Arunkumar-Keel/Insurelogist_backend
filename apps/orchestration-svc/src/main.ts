import { NestFactory } from '@nestjs/core';
import { OrchestrationSvcModule } from './orchestration-svc.module';

async function bootstrap() {
  const app = await NestFactory.create(OrchestrationSvcModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
