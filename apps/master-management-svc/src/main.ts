import { NestFactory } from '@nestjs/core';
import { MasterManagementModule } from './master-management.module';

async function bootstrap() {
  const app = await NestFactory.create(MasterManagementModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
