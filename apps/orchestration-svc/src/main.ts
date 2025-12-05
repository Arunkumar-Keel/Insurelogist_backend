import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { OrchestrationSvcModule } from './orchestration-svc.module';
import { join } from 'path';
import { cwd } from 'process';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(OrchestrationSvcModule);
  const configService = appContext.get(ConfigService);

  const port = configService.get<number>('GRPC_ORCHESTRATION_SVC_PORT') || 50056;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    OrchestrationSvcModule, 
    {
      transport: Transport.GRPC,
      options: {
        url: `0.0.0.0:${port}`,
        package: 'orchestration_svc',   
      protoPath: join(cwd(), 'proto/orchestration.proto'),
      },
    }
  );

  await app.listen();
  console.log(`Orchestration gRPC Service running on port ${port}`);
}

bootstrap();
