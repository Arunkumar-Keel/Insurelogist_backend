import { Module } from '@nestjs/common';
import { FormTemplateGatewayController } from './form-template.controller';
import { FormTemplateGatewayService } from './form-template.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';


@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FormTemplateGatewayController],
  providers: [FormTemplateGatewayService],
})
export class FormTemplateModule {}
