import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { WorkflowDictionaryController } from './workFlow-dictionary.controller';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [WorkflowDictionaryController],
  providers: [WorkflowDictionaryService],
})
export class WorkFlowDictionaryModule {}
