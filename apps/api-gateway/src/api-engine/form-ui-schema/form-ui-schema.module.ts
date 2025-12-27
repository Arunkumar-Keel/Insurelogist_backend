import { Module } from '@nestjs/common';
import { FormUiSchemaGatewayController } from './form-ui-schema.controller';
import { FormUiSchemaGatewayService } from './form-ui-schema.service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [FormUiSchemaGatewayController],
  providers: [FormUiSchemaGatewayService],
})
export class FormUiSchemaModule {}
