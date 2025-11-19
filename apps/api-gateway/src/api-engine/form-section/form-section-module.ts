import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormSectionController } from './form-section-controller';
import { FormSectionService } from './form-section-service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormSectionController],
  providers: [FormSectionService],
})
export class FormSectionModule {}
