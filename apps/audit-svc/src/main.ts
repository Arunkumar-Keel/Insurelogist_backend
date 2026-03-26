process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
});

import { NestFactory } from "@nestjs/core";
import { AuditSvcModule } from "./audit-svc.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(AuditSvcModule, {
    logger: ["error", "warn"],
  });
  const configService = appContext.get(ConfigService);

  const rmqUser = configService.get<string>("RMQ_USER");
  const rmqPass = configService.get<string>("RMQ_PASS");
  const rmqHost = configService.get<string>("RMQ_HOST");
  const rmqPort = configService.get<string>("RMQ_PORT");
  const rmqQueue = configService.get<string>("RMQ_QUEUE", "audit_log_queue");

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AuditSvcModule,
    {
      logger: ["error", "warn"],
      transport: Transport.RMQ,
      options: {
        urls: [`amqp://${rmqUser}:${rmqPass}@${rmqHost}:${rmqPort}`],
        queue: rmqQueue,
        queueOptions: {
          durable: true,
        },
      },
    },
  );

  await app.listen();
  console.log(
    "Audit Log Service is listening on RabbitMQ queue: audit_log_queue",
  );
}

bootstrap();
