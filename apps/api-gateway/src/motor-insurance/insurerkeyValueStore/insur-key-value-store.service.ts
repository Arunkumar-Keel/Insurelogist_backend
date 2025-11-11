import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerKeyValueStoreInterface } from '../interfaces/insurer-key-value-store.interface';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../dtos/insurer-key-value-store.dto';
import { InsurerkeyvaluestoreList } from './insur-key-store.dto';

interface MotorInsKeyValueStore {
  CreateInsurerKeyValueStore(data: CreateInsurerKeyValueStoreDto,meta?: Record<string, any>): Observable<InsurerKeyValueStoreInterface>;
  GetInsurerKeyValueStore(data: { id: string,meta?: Record<string, any> }): Observable<InsurerKeyValueStoreInterface>;
  ListInsurerKeyValueStores(data: any): Observable<{
    items: InsurerKeyValueStoreInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerKeyValueStore(data: { id: string,meta?: Record<string, any> } & UpdateInsurerKeyValueStoreDto): Observable<InsurerKeyValueStoreInterface>;
  DeleteInsurerKeyValueStore(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsuranceKeyValueStoreService implements OnModuleInit {
  private grpcService: MotorInsKeyValueStore;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsKeyValueStore>('MotorInsuranceService');
  }

  async createKeyValueStore(dto: CreateInsurerKeyValueStoreDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.CreateInsurerKeyValueStore(payload));
  }

  async findById(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerKeyValueStore({ id ,meta}));
  }

  async update(dto: UpdateInsurerKeyValueStoreDto & { id: string} ,meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsurerKeyValueStore({ ...dto, meta }));
  }

  async list(query: InsurerkeyvaluestoreList) {
    const {
      page = 1,
      limit = 10,
      sortBy,
      sortOrder,
      searchTerm,
      gInsurerId,
      categoryId,
      parentKeyId,
      code,
      parent,
      dropdown,
      isActive,
      deleted,
      createdBy,
      updatedBy
    } = query;

    const payload = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      gInsurerId,
      categoryId,
      parentKeyId,
      code,
      parent,
      dropdown,
      isActive,
      deleted,
      createdBy,
      updatedBy
    };

    const res = await firstValueFrom(this.grpcService.ListInsurerKeyValueStores(payload));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || 1,
    };
  }

async bulkDelete(ids: string[],meta?: Record<string, any>) {
  return await firstValueFrom(this.grpcService.DeleteInsurerKeyValueStore({ ids,meta }));
}

}
