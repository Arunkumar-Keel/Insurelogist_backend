import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../dtos/insurer-bank-branch.dto';
import { InsBankBranchInterface } from '../interfaces/insurer-bank-branch.interface';

interface MotorInsBankBranchGrpc {
  createInsurerBankBranch(data: CreateInsurerBankBranchDto): Observable<InsBankBranchInterface>;
  getInsurerBankBranch(data: { id: string }): Observable<InsBankBranchInterface>;
  listInsurerBankBranch(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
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

  async list(pagination: any) {
    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;

    const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };
    const res = await firstValueFrom(this.grpcService.listInsurerBankBranch(grpcPayload));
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
