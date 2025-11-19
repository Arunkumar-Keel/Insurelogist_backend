import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormTemplateGatewayController } from './form-template.controller';
import { FormTemplateGatewayService } from './form-template.service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormTemplateGatewayController],
  providers: [FormTemplateGatewayService],
})
export class FormTemplateModule {}
