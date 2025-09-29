import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreatePreviousInsurerMasterDto, UpdatePreviousInsurerMasterDto } from '../master-management/dtos/prev-insurer-master.dto';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';


@Controller()
export class InsurerPreviousInsurerController {
  constructor(private readonly previousInsurerService: InsurerPreviousInsurerService) {}

  @GrpcMethod('InsurerService', 'CreatePreviousInsurer')
  async createPreviousInsurer(data: CreatePreviousInsurerMasterDto) {
    return this.previousInsurerService.createPreviousInsurer(data);
  }

  @GrpcMethod('InsurerService', 'GetPreviousInsurer')
  async getPreviousInsurer(data: { id: string }) {
    return this.previousInsurerService.getPreviousInsurer(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdatePreviousInsurer')
  async updatePreviousInsurer(data: { id: string } & UpdatePreviousInsurerMasterDto) {
    return this.previousInsurerService.updatePreviousInsurer(data);
  }

  @GrpcMethod('InsurerService', 'ListPreviousInsurers')
  async listPreviousInsurers(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.previousInsurerService.listPreviousInsurers(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeletePreviousInsurer')
  async deletePreviousInsurer(data: { id: string }) {
    await this.previousInsurerService.deletePreviousInsurer(data.id);
    return {};
  }
}
