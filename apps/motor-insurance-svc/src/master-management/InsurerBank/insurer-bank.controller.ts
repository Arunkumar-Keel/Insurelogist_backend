import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerBankService } from './insurer-bank.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';

@Controller()
export class InsurerBankController {
  constructor(private readonly bankService: InsurerBankService) {}

  @GrpcMethod('InsurerService', 'CreateInsurerBank')
  async createBank(data: CreateInsurerBankDto) {
    return this.bankService.createBank(data);
  }

  @GrpcMethod('InsurerService', 'GetInsurerBank')
  async getBank(data: { id: string }) {
    return this.bankService.getBank(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdateInsurerBank')
  async updateBank(data: { id: string } & UpdateInsurerBankDto) {
    return this.bankService.updateBank(data);
  }

  @GrpcMethod('InsurerService', 'ListInsurerBank')
  async listBanks(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.bankService.listBanks(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeleteInsurerBank')
  async deleteBank(data: { id: string }) {
    await this.bankService.deleteBank(data.id);
    return {};
  }
}
