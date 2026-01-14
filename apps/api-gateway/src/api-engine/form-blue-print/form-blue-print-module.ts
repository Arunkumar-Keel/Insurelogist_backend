import { Module } from '@nestjs/common';
import { FormBlueprintController } from './form-blue-print-controller';
import { FormBlueprintService } from './form-blue-print.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';


@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService],
})
export class FormBluePrintModule {}
