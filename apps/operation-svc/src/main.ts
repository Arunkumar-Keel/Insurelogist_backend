import { NestFactory } from '@nestjs/core';
import { OperationSvcModule } from './operation-svc.module';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(OperationSvcModule);
  const configService = appContext.get(ConfigService);
  
    const port = configService.get<string>('GRPC_OPERATION_SVC_PORT') || '50055';
  
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
      OperationSvcModule,
      {
        transport: Transport.GRPC,
        options: {
          package: "operation",
          protoPath: join(cwd(), "proto/operation.proto"),
          url: `0.0.0.0:${port}`,
          loader: {
            keepCase: true,
            arrays: true,
            objects: true,
            defaults: true,
          },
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
    console.log(`operation Service running on port ${port}`);

}
bootstrap();
