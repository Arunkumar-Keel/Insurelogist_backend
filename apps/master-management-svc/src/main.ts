import { NestFactory } from "@nestjs/core";
import { MasterManagementModule } from "./master-management.module";
import { Transport, MicroserviceOptions } from "@nestjs/microservices";
import { join } from "path";
import { cwd } from "process";
import { ConfigService } from "@nestjs/config";
import { PrismaExceptionFilter } from "@app/shared/helpers/prisma-error.helper";
import { GRPC_CHANNEL_OPTIONS } from "@app/shared"

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(
    MasterManagementModule
  );
  const configService = appContext.get(ConfigService);

  const port = configService.get<string>("GRPC_MASTER_MANAGEMENT_PORT") || "50052";

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    MasterManagementModule,
    {
      transport: Transport.GRPC,
      options: {
        package: "masters",
        protoPath: join(cwd(), "proto/master.proto"),
        url: `0.0.0.0:${port}`,
        channelOptions: GRPC_CHANNEL_OPTIONS
      },
    }
  );

  app.useGlobalFilters(new PrismaExceptionFilter());

  await app.listen();
  console.log(`Master Management Service running on port ${port}`);
}
bootstrap();
