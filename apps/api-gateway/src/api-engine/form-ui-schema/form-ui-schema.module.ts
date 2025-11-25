import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineModule } from '../api-engine.module';
import { FormUiSchemaGatewayController } from './form-ui-schema.controller';
import { FormUiSchemaGatewayService } from './form-ui-schema.service';


@Module({
   imports: [
        forwardRef(() => ApiEngineModule), 
      ],
  controllers: [FormUiSchemaGatewayController],
  providers: [FormUiSchemaGatewayService],
})
export class FormUiSchemaModule {}
