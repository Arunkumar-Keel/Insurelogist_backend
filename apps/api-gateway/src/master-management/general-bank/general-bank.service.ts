import { firstValueFrom, Observable } from 'rxjs';
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankInterface } from '../interfaces/general-bank.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';



interface GeneralBankGrpc {
 createGeneralBank(data: CreateGeneralBankDto,meta?: Record<string, any>): Observable<GeneralBankInterface>;
  getGeneralBank(data: { id: string ,meta?: Record<string, any>}): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number , filters: Record<string, string>;}): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { id: string,meta?: Record<string, any> } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;

}

export class GeneralBankService {

 private grpcService: GeneralBankGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<GeneralBankGrpc>('MasterManagementService');
      }

  async createGeneralBank(dto: CreateGeneralBankDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createGeneralBank(payload));
  }

  async getGeneralBank(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getGeneralBank({ id ,meta}));
  }
  async updateGeneralBank(dto: UpdateGeneralBankDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateGeneralBank({ ...dto, meta }));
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
    page: pagination.page || 0,
    limit: pagination.limit || 0,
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
  async deleteGeneralBank(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteGeneralBank({ids: dto.ids,meta }));
  }

  

}