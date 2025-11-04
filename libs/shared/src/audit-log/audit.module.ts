import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuditPublisher } from './audit-publisher';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'AUDIT_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: ['amqp://localhost:5672'],
          queue: 'audit_log_queue',
          queueOptions: { durable: true },
        },
      },
    ]),
  ],
  providers: [AuditPublisher],
  exports: [AuditPublisher, ClientsModule],
})
export class AuditModule {}
