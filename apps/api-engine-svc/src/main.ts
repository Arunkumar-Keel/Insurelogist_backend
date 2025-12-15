import { NestFactory } from '@nestjs/core';
import { ApiEngineSvcModule } from './api-engine-svc.module';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(ApiEngineSvcModule);
  const configService = appContext.get(ConfigService);

  const port = configService.get<string>('GRPC_MOTOR_API_ENGINE_PORT') || '50054';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(ApiEngineSvcModule, {
    transport: Transport.GRPC,
    options: {
      package: 'api_engine',
      protoPath: join(cwd(), 'proto/api-engine.proto'),
      url: `0.0.0.0:${port}`,
      channelOptions: {
        "grpc.keepalive_time_ms": 15000,
        "grpc.keepalive_timeout_ms": 5000,
        "grpc.keepalive_permit_without_calls": 1,
        "grpc.max_receive_message_length": -1,
        "grpc.max_send_message_length": -1,
      },
      loader: {
        keepCase: true,
        arrays: true,
        objects: true,
        defaults: true,
      },
    },
  });

  app.useGlobalFilters(new PrismaExceptionFilter());

  await app.listen();
  console.log(`Api Engine Service running on port ${port}`);
}
bootstrap();
