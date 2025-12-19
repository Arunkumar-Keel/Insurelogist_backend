import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WorkflowQueueService } from './workflow-queue.service';

@Module({
  imports: [ConfigModule],
  providers: [WorkflowQueueService],
  exports: [WorkflowQueueService],
})
export class RabbitMqModule {}
