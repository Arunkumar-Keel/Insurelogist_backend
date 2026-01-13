import { firstValueFrom, Observable } from 'rxjs';
import { CreateBranchRequestDto, CreateBranchWithAddressDto, ListInsurerBankBranchDto, UpdateBranchWithAddressDto } from "../dtos/branch-address-map.dto";
import { BranchWithAddress } from "../interfaces/branch-address-map.interface";
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface generalBankBranchGrpc {
  createBranch(data: CreateBranchRequestDto,meta?: Record<string, any>): Observable<BranchWithAddress>;
  getBranch(data: { id: string,meta?: Record<string, any> }): Observable<BranchWithAddress>;
  listBranches(data: { page: number; limit: number;   filters: Record<string, string>; }): Observable<{
    items: BranchWithAddress[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateBranch(data: UpdateBranchWithAddressDto,meta?: Record<string, any>): Observable<BranchWithAddress>;
  DeleteBranch(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

export class GeneralBankBranchService {

  private grpcService: generalBankBranchGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<generalBankBranchGrpc>('MasterManagementService');
  }

  async createBranch(dto: CreateBranchWithAddressDto,meta?: Record<string, any>) {
    const grpcRequest: CreateBranchRequestDto = { branchWithAddress: dto,meta };
    console.log(grpcRequest,"grpcRequest")
    return await firstValueFrom(this.grpcService.createBranch(grpcRequest));
  }


  async getBranch(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getBranch({ id ,meta}));
  }

async updateBranch(id: string,dto: UpdateBranchWithAddressDto,meta?:Record<string,any>) {

  const grpcPayload = {
    branchWithAddress: {
     branch: { ...dto.branch, id },
      address: dto.address,
      contacts: dto.contacts,
    },
      meta
  };
  return await firstValueFrom(this.grpcService.UpdateBranch(grpcPayload as any));
}

  async listBranches(pagination: ListInsurerBankBranchDto) {
      const filtersMap: Record<string, string> = {};
     
     if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);

  if (pagination.bankId) filtersMap.bankId = pagination.bankId;
  if (pagination.pinCodeId) filtersMap.pincodeId = pagination.pinCodeId;
  if (pagination.cityId) filtersMap.cityId = pagination.cityId;

  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;

    const grpcPayload = {
    page: pagination.page || 0,
    limit: pagination.limit || 0,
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

  async deleteBranch(dto:DeleteDto,meta?:Record<string,any>) {
    return await firstValueFrom(this.grpcService.DeleteBranch({ ids: dto.ids,meta}));
  }
}