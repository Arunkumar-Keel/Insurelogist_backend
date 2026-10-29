import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerMedicalQuestionsService } from './insurer-medical-questions.service';

@Controller('insurer-medical-questions')
export class InsurerMedicalQuestionsController {
  constructor(private readonly service: InsurerMedicalQuestionsService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerMedicalQuestion')
  async create(data: any) {
    const question = await this.service.create(data);
    return { question };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerMedicalQuestion')
  async get(payload: { id: string }) {
    const question = await this.service.getById(payload.id);
    return { question };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerMedicalQuestions')
  async getByFilter(payload: any) {
    return this.service.list(payload);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerMedicalQuestions')
  async list(payload: any) {
    return this.service.list(payload);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerMedicalQuestion')
  async update(data: any) {
    const { id, ...dto } = data;
    const question = await this.service.update(id, dto);
    return { question };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerMedicalQuestion')
  async delete(payload: { id: string }) {
    await this.service.delete(payload.id);
    return {};
  }
}
