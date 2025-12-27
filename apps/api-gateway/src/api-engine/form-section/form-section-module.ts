import { Module } from '@nestjs/common';
import { FormSectionController } from './form-section-controller';
import { FormSectionService } from './form-section-service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [FormSectionController],
  providers: [FormSectionService],
})
export class FormSectionModule {}
