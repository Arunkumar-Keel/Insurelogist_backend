import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormBindingController } from './form-binding.controller';
import { FormBindingService } from './form-binding.service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormBindingController],
  providers: [FormBindingService],
})
export class formBindingModule {}
