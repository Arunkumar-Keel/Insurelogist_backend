import { forwardRef, Module } from '@nestjs/common';
import { WorkflowDictionaryController } from './workFlow-dictionary.controller';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';
import { OrchestrationModule } from '../orchestration.module';

@Module({
  imports: [
              forwardRef(() => OrchestrationModule), 
            ],
  controllers: [WorkflowDictionaryController],
  providers: [WorkflowDictionaryService],
})
export class WorkFlowDictionaryModule {}
