import { NestFactory } from '@nestjs/core';
import { AuditSvcModule } from './audit-svc.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {  

  const rmqUser = process.env.RMQ_USER;
  const rmqPass = process.env.RMQ_PASS;
  const rmqHost = process.env.RMQ_HOST;
  const rmqPort = process.env.RMQ_PORT || 5672;
  const rmqQueue = process.env.RMQ_QUEUE || 'audit_log_queue';

  console.log(`Connecting to RabbitMQ at ${rmqHost}:${rmqPort}, queue: ${rmqQueue}`);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AuditSvcModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [`amqp://${rmqUser}:${rmqPass}@${rmqHost}:${rmqPort}`],
        queue: rmqQueue,
        queueOptions: {
          durable: true,
        },
      },
    }
  );

  await app.listen();
  console.log('Audit Log Service is listening on RabbitMQ queue: audit_log_queue');
}

bootstrap();
