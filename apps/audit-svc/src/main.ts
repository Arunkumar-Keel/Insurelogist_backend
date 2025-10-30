import { NestFactory } from '@nestjs/core';
import { AuditSvcModule } from './audit-svc.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AuditSvcModule, {
    transport: Transport.RMQ,
    options: {
      urls: ['amqp://guest:guest@localhost:5672'], 
      queue: 'audit_log_queue',                   
      queueOptions: {
        durable: true,                            
      },
    },
  });

  await app.listen();
  console.log('🚀 Audit Log Service is listening on RabbitMQ queue: audit_log_queue');
}

bootstrap();
