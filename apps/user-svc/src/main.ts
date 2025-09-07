import { NestFactory } from '@nestjs/core';
import { AppModule } from './user-svc.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      package: 'user',
      protoPath: join(__dirname, '../../../proto/user.proto'),
      url: '0.0.0.0:50052',
    },
  });

  await app.listen();
  console.log('👤 User Service running on port 50052');
}
bootstrap();
