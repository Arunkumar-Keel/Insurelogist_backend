import { NestFactory } from '@nestjs/core';
import { InsurelogistSvcModule } from './insurelogist-svc.module';
import { ConfigService } from '@nestjs/config';
import {Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';
import { cwd } from 'process';
import { GRPC_CHANNEL_OPTIONS } from "@app/shared";

async function bootstrap() {
   const appContext = await NestFactory.createApplicationContext(InsurelogistSvcModule);
    const configService = appContext.get(ConfigService);
  
    const port = configService.get<string>('GRPC_INSURELOGIST_PORT') || '50057';
  
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
      InsurelogistSvcModule,
      {
        transport: Transport.GRPC,
        options: {
          package: "insurelogist",
          protoPath: join(cwd(), "proto/insurelogist.proto"),
          url: `0.0.0.0:${port}`,
          channelOptions: GRPC_CHANNEL_OPTIONS
        },
      }
    );
  
    app.useGlobalFilters(new PrismaExceptionFilter());
  
    await app.listen();
    console.log(`Insurologist Service running on port ${port}`);
  }
  bootstrap();
