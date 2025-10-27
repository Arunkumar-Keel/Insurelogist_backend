import { firstValueFrom, Observable } from 'rxjs';
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankInterface } from '../interfaces/general-bank.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';



interface GeneralBankGrpc {
 createGeneralBank(data: CreateGeneralBankDto): Observable<GeneralBankInterface>;
  getGeneralBank(data: { id: string }): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number , filters: Record<string, string>;}): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { id: string } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { ids: string[] }): Observable<{}>;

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

  async getGeneralBank(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralBank({ id }));
  }
  async updateGeneralBank(dto: UpdateGeneralBankDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralBank(dto));
  }
  async listGeneralBank(pagination: any) {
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
    const res = await firstValueFrom(
      this.grpcService.listGeneralBank(grpcPayload)
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteGeneralBank(dto:DeleteDto) {
    return await firstValueFrom(this.grpcService.deleteGeneralBank({ids: dto.ids }));
  }

  

}