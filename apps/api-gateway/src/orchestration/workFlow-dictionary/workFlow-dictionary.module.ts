import { Module } from '@nestjs/common';
import { WorkflowDictionaryController } from './workFlow-dictionary.controller';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [WorkflowDictionaryController],
  providers: [WorkflowDictionaryService],
})
export class WorkFlowDictionaryModule {}
