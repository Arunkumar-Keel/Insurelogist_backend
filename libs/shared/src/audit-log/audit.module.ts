import { Module } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { AuditPublisher } from "./audit-publisher";

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: "AUDIT_SERVICE",
        inject: [ConfigService], 
        useFactory: (config: ConfigService) => {
          const host = config.get<string>("RMQ_HOST");
          const port = config.get<string>("RMQ_PORT");
          const queue = config.get<string>("RMQ_QUEUE", "audit_log_queue");

          return {
            transport: Transport.RMQ,
            options: {
              urls: [`amqp://${host}:${port}`],
              queue,
              queueOptions: { durable: true },
            },
          };
        },
      },
    ]),
    LoggerModule.forRoot(),
  ],
  providers: [AuditPublisher],
  exports: [AuditPublisher, ClientsModule],
})
export class AuditModule {}
