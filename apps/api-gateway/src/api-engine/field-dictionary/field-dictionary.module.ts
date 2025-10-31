import { forwardRef, Module } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { FieldDictionaryController } from './field-dictionary.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [FieldDictionaryController],
  providers: [FieldDictionaryService],
})
export class FieldDictionaryModule {}
