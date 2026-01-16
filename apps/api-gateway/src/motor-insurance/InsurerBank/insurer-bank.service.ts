import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../dtos/insurer-bank.dto';
import { InsurerBankInterface } from '../interfaces/insurer-bank.interface';

interface MotorInsBankGrpc {
  CreateInsurerBank(data: CreateInsurerBankDto,meta?: Record<string, any>): Observable<InsurerBankInterface>;
  getInsurerBank(data: { id: string,meta?: Record<string, any> }): Observable<InsurerBankInterface>;
  ListInsurerBanks(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsurerBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurerBank(data: { id: string,meta?: Record<string, any> } & UpdateInsurerBankDto): Observable<InsurerBankInterface>;
  deleteInsurerBank(data: { ids: string[],meta?: Record<string, any> }): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsurerBankService implements OnModuleInit {
  private grpcService: MotorInsBankGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsBankGrpc>('MotorInsuranceService');
  }

  async createBank(dto: CreateInsurerBankDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.CreateInsurerBank(dto,meta));
  }

  async findById(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getInsurerBank({ id,meta }));
  }

  async update(dto: UpdateInsurerBankDto & { id: string },meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.updateInsurerBank({...dto,meta}));
  }

  async list(pagination: any) {

      const { page, limit, ...rest } = pagination;

    const filtersMap: Record<string, string> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined && value !== null) {
      filtersMap[key] = String(value);
    }
  }
   const grpcPayload = {
    page,
    limit,
    filters: filtersMap,
  };
    
    const res = await firstValueFrom(
      this.grpcService.ListInsurerBanks(grpcPayload)
    );
    
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteInsurerBank({ ids ,meta}));
  }
}