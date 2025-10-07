import { firstValueFrom, Observable } from 'rxjs';
import { CreateBranchRequestDto, CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from "../dtos/branch-address-map.dto";
import { BranchWithAddress } from "../interfaces/branch-address-map.interface";
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';



interface generalBankBranchGrpc {
        createBranch(data: CreateBranchRequestDto): Observable<BranchWithAddress>;
    getBranch(data: { iplBankBranchId: string }): Observable<BranchWithAddress>;
    listBranches(data: { page: number; limit: number }): Observable<{
      items: BranchWithAddress[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
    updateBankBranch(data: { iplBankBranchId: string } & UpdateBranchWithAddressDto): Observable<BranchWithAddress>;
    deleteBankBranch(data: { iplBankBranchId: string }): Observable<{}>;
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


  async getBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.getBranch({ iplBankBranchId }));
  }

  async updateBranch(dto: UpdateBranchWithAddressDto & { iplBankBranchId: string }) {
    return await firstValueFrom(this.grpcService.updateBankBranch(dto));
  }

  async listBranches(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listBranches({ page: pagination.page, limit: pagination.limit }));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.deleteBankBranch({ iplBankBranchId }));
  }
  

}