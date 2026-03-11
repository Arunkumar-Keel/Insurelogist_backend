import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../dtos/insurer-bank-branch.dto';
import { InsBankBranchInterface } from '../interfaces/insurer-bank-branch.interface';

interface MotorInsBankBranchGrpc {
  createInsurerBankBranch(data: CreateInsurerBankBranchDto, meta?: Record<string, any>
  ): Observable<InsBankBranchInterface>;
  getInsurerBankBranch(data: { id: string, meta?: Record<string, any> }): Observable<InsBankBranchInterface>;
  ListInsurerBankBranches(data: { page: number; limit: number, filters: Record<string, string>; }): Observable<{
    items: InsBankBranchInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurerBankBranch(data: {
    id: string, meta?: Record<string, any>
  } & UpdateInsurerBankBranchDto): Observable<InsBankBranchInterface>;
  deleteInsurerBankBranch(data: {
    ids: string[], meta?: Record<string, any>
  }): Observable<{ deleted: number; ids: string[] }>;
}

@Injectable()
export class InsurerBankBranchService implements OnModuleInit {
  private grpcService: MotorInsBankBranchGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsBankBranchGrpc>('MotorInsuranceService');
  }

  async createBankBranch(dto: CreateInsurerBankBranchDto, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.createInsurerBankBranch(dto, meta));
  }

  async findById(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getInsurerBankBranch({ id, meta }));
  }

  async update(dto: UpdateInsurerBankBranchDto & { id: string }, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.updateInsurerBankBranch({ ...dto, meta }));
  }

  async list(pagination: any) {
    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
    if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
    if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
        if (pagination.gInsurerId) filtersMap.gInsurerId = pagination.gInsurerId;
    if (pagination.gBankBranchId) filtersMap.gBankBranchId = pagination.gBankBranchId;
    if (pagination.iBankId) filtersMap.iBankId = pagination.iBankId;
    if (pagination.code) filtersMap.code = pagination.code;
    if (pagination.branchCode) filtersMap.branchCode = pagination.branchCode;


    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };
    const res = await firstValueFrom(this.grpcService.ListInsurerBankBranches(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[], meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteInsurerBankBranch({ ids, meta }));
  }
}