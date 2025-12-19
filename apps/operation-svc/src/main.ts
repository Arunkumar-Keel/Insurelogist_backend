import { NestFactory } from '@nestjs/core';
import { OperationSvcModule } from './operation-svc.module';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';
import { GRPC_CHANNEL_OPTIONS } from "@app/shared";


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
          channelOptions: GRPC_CHANNEL_OPTIONS,
          loader: {
            keepCase: true,
            arrays: true,
            objects: true,
            defaults: true,
          }
        },
      }
    );
  
    app.useGlobalFilters(new PrismaExceptionFilter());

  await app.listen();
    console.log(`operation Service running on port ${port}`);

}
bootstrap();
