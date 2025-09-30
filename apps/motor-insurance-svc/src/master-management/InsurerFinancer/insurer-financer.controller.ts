import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerFinancerService } from './insurer-financer.service';
import {
  CreateInsurerFinancerDto,
  UpdateInsurerFinancerDto,
} from '../model/dtos/insurer-financer.dto';

@Controller()
export class InsurerFinancerController {
  constructor(private readonly financerService: InsurerFinancerService) {}

  @GrpcMethod('InsurerService', 'CreateFinancer')
  async createFinancer(data: CreateInsurerFinancerDto) {
    return this.financerService.createFinancer(data);
  }

  @GrpcMethod('InsurerService', 'GetFinancer')
  async getFinancer(data: { id: string }) {
    return this.financerService.getFinancer(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdateFinancer')
  async updateFinancer(data: { id: string } & UpdateInsurerFinancerDto) {
    return this.financerService.updateFinancer(data);
  }

  @GrpcMethod('InsurerService', 'ListFinancers')
  async listFinancers(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.financerService.listFinancers(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeleteFinancer')
  async deleteFinancer(data: { id: string }) {
    await this.financerService.deleteFinancer(data.id);
    return {};
  }
}
