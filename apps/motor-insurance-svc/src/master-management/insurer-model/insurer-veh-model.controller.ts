import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../model/dtos/insurer-make.dto';
import { InsurerModelService } from './insurer-veh-model.service';

@Controller('insurer_model')
export class InsurerModelController {
  constructor(private readonly insurerModelService: InsurerModelService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsModel')
  async createInsurerMake(data: CreateInsurerMakeDto) {
    const created = await this.insurerModelService.createModel(data);
    return { insurerMake: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsModel')
  async getInsurerMake({ id }: { id: string }) {
    const insurerMake = await this.insurerModelService.getModel(id);
    return { insurerMake };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsModel')
  async listInsurerMakes(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.insurerModelService.listModel(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsModel')
  async updateInsurerMake(data: { id: string } & UpdateInsurerMakeDto) {
    const { id, ...dto } = data;
    return this.insurerModelService.updateModel(id, dto);
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsModel')
  async deleteInsurerMake(data: { id: string }) {
    await this.insurerModelService.deleteModel(data.id);
    return {};
  }
}
