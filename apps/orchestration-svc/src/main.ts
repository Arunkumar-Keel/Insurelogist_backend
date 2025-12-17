import { NestFactory } from "@nestjs/core";
import { OrchestrationModule } from "./orchestration-svc.module";
import { Transport, MicroserviceOptions } from "@nestjs/microservices";
import { join } from "path";
import { cwd } from "process";
import { ConfigService } from "@nestjs/config";
import { PrismaExceptionFilter } from "@app/shared/helpers/prisma-error.helper";
import { GRPC_CHANNEL_OPTIONS } from "@app/shared";

async function bootstrap() {
  // Create main app with controllers
  const appContext =
    await NestFactory.createApplicationContext(OrchestrationModule);
  const configService = appContext.get(ConfigService);
  const port =
    configService.get<string>("GRPC_ORCHESTRATION_SVC_PORT") || "50056";

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    OrchestrationModule,
    {
      transport: Transport.GRPC,
      options: {
        package: "orchestration_svc",
        protoPath: join(cwd(), "proto/orchestration.proto"),
        url: `0.0.0.0:${port}`,
        channelOptions: GRPC_CHANNEL_OPTIONS,
      },
    }
  );
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.useLogger(["debug", "error", "warn", "log", "verbose"]);

  await app.listen();
  console.log(`Service running on port ${port}`);
}
bootstrap();
