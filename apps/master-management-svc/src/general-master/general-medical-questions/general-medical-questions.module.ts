import { Module } from '@nestjs/common';
import { GeneralMedicalQuestionsService } from './general-medical-questions.service';
import { GeneralMedicalQuestionsController } from './general-medical-questions.controller';

@Module({
  controllers: [GeneralMedicalQuestionsController],
  providers: [GeneralMedicalQuestionsService],
})
export class GeneralMedicalQuestionsModule {}
