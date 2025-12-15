import { NestFactory } from '@nestjs/core';
import { MasterManagementModule } from './master-management.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { ConfigService } from '@nestjs/config';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';


async function bootstrap() {

  const appContext = await NestFactory.createApplicationContext(MasterManagementModule);
  const configService = appContext.get(ConfigService);

  const port = configService.get<string>('GRPC_MASTER_MANAGEMENT_PORT') || '50052';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    MasterManagementModule,
    {
      transport: Transport.GRPC,
      options: {
        package: "masters",
        protoPath: join(cwd(), "proto/master.proto"),
        url: `0.0.0.0:${port}`,
        channelOptions: {
          "grpc.keepalive_time_ms": 15000,
          "grpc.keepalive_timeout_ms": 5000,
          "grpc.keepalive_permit_without_calls": 1,
          "grpc.max_receive_message_length": -1,
          "grpc.max_send_message_length": -1,
        }
      },
    }
  );

  app.useGlobalFilters(new PrismaExceptionFilter());

  await app.listen();
  console.log(`Master Management Service running on port ${port}`);
}
bootstrap();
