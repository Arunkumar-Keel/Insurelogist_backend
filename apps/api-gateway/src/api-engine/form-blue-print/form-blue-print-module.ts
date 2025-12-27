import { Module } from '@nestjs/common';
import { FormBlueprintController } from './form-blue-print-controller';
import { FormBlueprintService } from './form-blue-print.service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService],
})
export class FormBluePrintModule {}
