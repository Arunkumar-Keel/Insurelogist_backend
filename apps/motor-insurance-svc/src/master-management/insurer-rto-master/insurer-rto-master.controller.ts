import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerRtoMasterService } from './insurer-rto-master.service';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Controller('insurer-rto-master')
export class InsurerRtoMasterController {
  constructor(private readonly insurerRtoMasterService: InsurerRtoMasterService) {}

  // Create RTO
  @GrpcMethod('MotorInsuranceService', 'CreateInsurerRto')
  async createInsurerRto(data: CreateInsurerRtoDto) {
    const created = await this.insurerRtoMasterService.createRto(data);
    return { rto: created };
  }

  //  Get RTO by ID
  @GrpcMethod('MotorInsuranceService', 'GetInsurerRto')
  async getRto({ id }: { id: string }) {
    const rto = await this.insurerRtoMasterService.getRto(id);
    return { rto };
  }

  //  List with pagination
  @GrpcMethod('MotorInsuranceService', 'ListInsurerRto')
  async listRto(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.insurerRtoMasterService.listRto(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }

  //  Update RTO
  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerRto')
  async updateRto(data: { id: string } & UpdateInsurerRtoDto) {
    const { id, ...dto } = data;
    return this.insurerRtoMasterService.updateRto(id, dto);
  }

  //  Delete RTO
  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerRto')
  async deleteRto(data: { id: string }) {
    await this.insurerRtoMasterService.deleteRto(data.id);
    return {};
  }
}
