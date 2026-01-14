import { Module } from '@nestjs/common';
import { FormUiSchemaGatewayController } from './form-ui-schema.controller';
import { FormUiSchemaGatewayService } from './form-ui-schema.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';


@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FormUiSchemaGatewayController],
  providers: [FormUiSchemaGatewayService],
})
export class FormUiSchemaModule {}
