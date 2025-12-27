import { Module } from '@nestjs/common';
import { WorkflowDictionaryController } from './workFlow-dictionary.controller';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [WorkflowDictionaryController],
  providers: [WorkflowDictionaryService],
})
export class WorkFlowDictionaryModule {}
