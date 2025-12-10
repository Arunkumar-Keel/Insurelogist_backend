import { NestFactory } from '@nestjs/core';
import { InsurelogistSvcModule } from './insurelogist-svc.module';

async function bootstrap() {
  const app = await NestFactory.create(InsurelogistSvcModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
