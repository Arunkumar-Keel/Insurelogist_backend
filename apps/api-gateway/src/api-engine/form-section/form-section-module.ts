import { Module } from '@nestjs/common';
import { FormSectionController } from './form-section-controller';
import { FormSectionService } from './form-section-service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';


@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FormSectionController],
  providers: [FormSectionService],
})
export class FormSectionModule {}
