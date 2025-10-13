import { firstValueFrom, Observable } from 'rxjs';
import { CreateBranchRequestDto, CreateBranchWithAddressDto, ListInsurerBankBranchDto, UpdateBranchWithAddressDto } from "../dtos/branch-address-map.dto";
import { BranchWithAddress } from "../interfaces/branch-address-map.interface";
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';

interface generalBankBranchGrpc {
  createBranch(data: CreateBranchRequestDto): Observable<BranchWithAddress>;
  getBranch(data: { id: string }): Observable<BranchWithAddress>;
  listBranches(data: { page: number; limit: number;   filters: Record<string, string>; }): Observable<{
    items: BranchWithAddress[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateBranch(data: UpdateBranchWithAddressDto): Observable<BranchWithAddress>;
  DeleteBranch(data: { id: string }): Observable<{}>;
}

export class GeneralBankBranchService {

  private grpcService: generalBankBranchGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<generalBankBranchGrpc>('MasterManagementService');
  }

  async createBranch(dto: CreateBranchWithAddressDto) {
    const grpcRequest: CreateBranchRequestDto = { branchWithAddress: dto };
    return await firstValueFrom(this.grpcService.createBranch(grpcRequest));
  }


  async getBranch(id: string) {
    return await firstValueFrom(this.grpcService.getBranch({ id }));
  }

async updateBranch(dto: UpdateBranchWithAddressDto) {
  console.log('dto in gateway', dto);

  const grpcPayload = {
    branchWithAddress: {
      branch: dto.branch,
      address: dto.address,
    },
  };

  return await firstValueFrom(this.grpcService.UpdateBranch(grpcPayload as any));
}


  async listBranches(pagination: ListInsurerBankBranchDto) {
      const filtersMap: Record<string, string> = {};
     
     if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);

  if (pagination.bankId) filtersMap.bankId = pagination.bankId;
  if (pagination.entityTypeId) filtersMap.entityTypeId = pagination.entityTypeId;
  if (pagination.pinCodeId) filtersMap.pinCodeId = pagination.pinCodeId;
  if (pagination.cityId) filtersMap.cityId = pagination.cityId;
  if (pagination.districtId) filtersMap.districtId = pagination.districtId;
  if (pagination.stateId) filtersMap.stateId = pagination.stateId;
  if (pagination.countryId) filtersMap.countryId = pagination.countryId;

  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;

    const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };

    const res = await firstValueFrom(this.grpcService.listBranches(grpcPayload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteBranch(id: string) {
    return await firstValueFrom(this.grpcService.DeleteBranch({ id }));
  }
}