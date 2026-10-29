import { Module } from '@nestjs/common';
import { GrpcModule } from '@app/shared';
import { GeneralMedicalQuestionsController } from './general-medical-questions.controller';
import { GeneralMedicalQuestionsGatewayService } from './general-medical-questions.service';

@Module({
  imports: [GrpcModule],
  controllers: [GeneralMedicalQuestionsController],
  providers: [GeneralMedicalQuestionsGatewayService],
  exports: [GeneralMedicalQuestionsGatewayService],
})
export class GeneralMedicalQuestionsGatewayModule {}
