import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormBlueprintController } from './form-blue-print-controller';
import { FormBlueprintService } from './form-blue-print.service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService],
})
export class FormBluePrintModule {}
