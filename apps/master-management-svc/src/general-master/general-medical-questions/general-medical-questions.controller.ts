import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { GeneralMedicalQuestionsService } from './general-medical-questions.service';

@Controller('general-medical-questions')
export class GeneralMedicalQuestionsController {
  constructor(private readonly service: GeneralMedicalQuestionsService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralMedicalQuestion')
  async create(data: any) {
    const result = await this.service.create(data);
    return { question: result };
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralMedicalQuestion')
  async get(payload: { id: string }) {
    const result = await this.service.getById(payload.id);
    return { question: result };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralMedicalQuestions')
  async list(data: any) {
    return this.service.list(data);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralMedicalQuestion')
  async update(data: any) {
    const { id, ...dto } = data;
    const result = await this.service.update(id, dto);
    return { question: result };
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralMedicalQuestion')
  async delete(payload: { id: string }) {
    await this.service.delete(payload.id);
    return {};
  }
}
