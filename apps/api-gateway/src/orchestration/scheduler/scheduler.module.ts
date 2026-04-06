import { Module } from '@nestjs/common';
import { SchedulerController } from './scheduler.controller';
import { SchedulerService } from './scheduler.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule, HttpModule],
  controllers: [SchedulerController],
  providers: [SchedulerService],
})
export class SchedulerModule {}