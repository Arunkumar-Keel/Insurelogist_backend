import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../dtos/insurer-bank.dto';
import { InsurerBankInterface } from '../interfaces/insurer-bank.interface';

interface MotorInsBankGrpc {
  createInsurerBank(data: CreateInsurerBankDto): Observable<InsurerBankInterface>;
  getInsurerBank(data: { id: string }): Observable<InsurerBankInterface>;
  listInsurerBank(data: { page: number; limit: number }): Observable<{
    items: InsurerBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurerBank(data: { id: string } & UpdateInsurerBankDto): Observable<InsurerBankInterface>;
  deleteInsurerBank(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsurerBankService implements OnModuleInit {
  private grpcService: MotorInsBankGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsBankGrpc>('MotorInsuranceService');
  }

  async createBank(dto: CreateInsurerBankDto) {
    return await firstValueFrom(this.grpcService.createInsurerBank(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsurerBank({ id }));
  }

  async update(dto: UpdateInsurerBankDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurerBank(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listInsurerBank(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsurerBank({ id }));
  }
}
