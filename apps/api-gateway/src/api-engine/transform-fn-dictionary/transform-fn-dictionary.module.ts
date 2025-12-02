import { forwardRef, Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService],
})
export class TransformFnDictionaryModule {}
