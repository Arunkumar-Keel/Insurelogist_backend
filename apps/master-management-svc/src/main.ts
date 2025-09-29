import { NestFactory } from '@nestjs/core';
import { MasterManagementModule } from './master-management.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';


async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(MasterManagementModule, {
    transport: Transport.GRPC,
    options: {
      package: 'masters',
      protoPath: join(cwd(), 'proto/master.proto'),
      url: '0.0.0.0:50052',
    },
  });

  await app.listen();
  console.log('master management service running on port 50052');
}
bootstrap();
