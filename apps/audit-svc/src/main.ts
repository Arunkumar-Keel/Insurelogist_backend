import { NestFactory } from '@nestjs/core';
import { AuditSvcModule } from './audit-svc.module';

async function bootstrap() {
  const app = await NestFactory.create(AuditSvcModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
