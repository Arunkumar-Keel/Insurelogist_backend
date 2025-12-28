import { Module } from '@nestjs/common';
import { StatusService } from './status.service';
import { StatusController } from './status.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule, HttpModule],
  controllers: [StatusController],
  providers: [StatusService],
})
export class StatusModule {}
