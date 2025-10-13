import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../dtos/insurer-bank-branch.dto';
import { InsBankBranchInterface } from '../interfaces/insurer-bank-branch.interface';

interface MotorInsBankBranchGrpc {
  createInsurerBankBranch(data: CreateInsurerBankBranchDto): Observable<InsBankBranchInterface>;
  getInsurerBankBranch(data: { id: string }): Observable<InsBankBranchInterface>;
  listInsurerBankBranch(data: { page: number; limit: number }): Observable<{
    items: InsBankBranchInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurerBankBranch(data: { id: string } & UpdateInsurerBankBranchDto): Observable<InsBankBranchInterface>;
  deleteInsurerBankBranch(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsurerBankBranchService implements OnModuleInit {
  private grpcService: MotorInsBankBranchGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsBankBranchGrpc>('MotorInsuranceService');
  }

  async createBankBranch(dto: CreateInsurerBankBranchDto) {
    return await firstValueFrom(this.grpcService.createInsurerBankBranch(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsurerBankBranch({ id }));
  }

  async update(dto: UpdateInsurerBankBranchDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurerBankBranch(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listInsurerBankBranch(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsurerBankBranch({ id }));
  }
}
