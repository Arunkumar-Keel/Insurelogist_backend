import { Module } from '@nestjs/common';
import { InsurerMedicalQuestionsService } from './insurer-medical-questions.service';
import { InsurerMedicalQuestionsController } from './insurer-medical-questions.controller';

@Module({
  controllers: [InsurerMedicalQuestionsController],
  providers: [InsurerMedicalQuestionsService],
})
export class InsurerMedicalQuestionsModule {}
