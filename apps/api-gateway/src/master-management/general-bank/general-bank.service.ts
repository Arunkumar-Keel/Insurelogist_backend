import { firstValueFrom, Observable } from 'rxjs';
import { CreateBranchRequestDto, CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from "../dtos/branch-address-map.dto";
import { BranchWithAddress } from "../interfaces/branch-address-map.interface";
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { VehicleBodyStyle } from '../interfaces/motor-body-style';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankInterface } from '../interfaces/general-bank.interface';



interface GeneralBankGrpc {
 createGeneralBank(data: CreateGeneralBankDto): Observable<GeneralBankInterface>;
  getGeneralBank(data: { iplBankId: string }): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number }): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { iplBankId: string } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { iplBankId: string }): Observable<{}>;

}

export class GeneralBankService {

 private grpcService: GeneralBankGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<GeneralBankGrpc>('MasterManagementService');
      }

  async createGeneralBank(dto: CreateGeneralBankDto) {
    return await firstValueFrom(this.grpcService.createGeneralBank(dto));
  }

  async getGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.getGeneralBank({ iplBankId }));
  }
  async updateGeneralBank(dto: UpdateGeneralBankDto & { iplBankId: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralBank(dto));
  }
  async listGeneralBank(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listGeneralBank({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.deleteGeneralBank({ iplBankId }));
  }

  

}