import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';
import { InsurerVehicleBodyStyleService } from './ins-veh-body-style.service';
import { CreateInsurerVehBodyStyleDto, UpdateInsurerVehBodyStyleDto } from '../model/dtos/insurer-bank-style.dto';

@Controller()
export class InsVehBodyStyleController {
  constructor(private readonly bodyStyleService: InsurerVehicleBodyStyleService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsVehBodyStyle')
  async createBodyType(data: CreateInsurerVehBodyStyleDto) {
    return this.bodyStyleService.createVehicleBodyStyle(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsVehBodyStyle')
  async getBodyType(data: { id: string }) {
    return this.bodyStyleService.getVehicleBodyStyle(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsVehBodyStyle')
  async updateBodyType(data: { id: string } & UpdateInsurerVehBodyStyleDto) {
    return this.bodyStyleService.updateVehicleBodyStyle(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsVehBodyStyle')
  async listBodyType(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.bodyStyleService.listVehicleBodyStyle(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsVehBodyStyle')
  async deleteBodyType(data: { id: string }) {
    await this.bodyStyleService.deleteVehicleBodyStyle(data.id);
    return {};
  }
}
