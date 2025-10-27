import { NestFactory } from '@nestjs/core';
import { ApiEngineSvcModule } from './api-engine-svc.module';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';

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
        },
      });
    await app.listen();
    console.log(`Api Engine Service running on port ${port}`);
}
bootstrap();
