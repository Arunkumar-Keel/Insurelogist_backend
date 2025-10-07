import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';

@Controller()
export class InsVehBodytypeController {
  constructor(private readonly bodyTypeService: InsurerVehicleBodyTypeService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehBodyType')
  async createBodyType(data: CreateInsurerVehBodyTypeDto) {
    return this.bodyTypeService.createVehicleBodyType(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehBodyType')
  async getBodyType(data: { id: string }) {
    return this.bodyTypeService.getVehicleBodyType(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehBodyType')
  async updateBodyType(data: { id: string } & UpdateInsurerVehBodyTypeDto) {
    return this.bodyTypeService.updateVehicleBodyType(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsVehBodyType')
  async listBodyType(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.bodyTypeService.listVehicleBodyType(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsVehBodyType')
  async deleteBodyType(data: { id: string }) {
    await this.bodyTypeService.deleteVehicleBodyType(data.id);
    return {};
  }
}
