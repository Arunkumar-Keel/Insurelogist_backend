import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerKeyValueStore } from '../interfaces/insurer-key-value-store.interface';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../dtos/insurer-key-value-store.dto';

interface MotorInsKeyValueStore {
  CreateInsurerKeyValueStore(data: CreateInsurerKeyValueStoreDto): Observable<InsurerKeyValueStore>;
  GetInsurerKeyValueStore(data: { id: string }): Observable<InsurerKeyValueStore>;
  ListInsurerKeyValueStores(data: { page: number; limit: number }): Observable<{
    items: InsurerKeyValueStore[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerKeyValueStore(data: { id: string } & UpdateInsurerKeyValueStoreDto): Observable<InsurerKeyValueStore>;
  DeleteInsurerKeyValueStore(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsuranceKeyValueStoreService implements OnModuleInit {
  private grpcService: MotorInsKeyValueStore;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsKeyValueStore>('MotorInsuranceService');
  }

  async createKeyValueStore(dto: CreateInsurerKeyValueStoreDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerKeyValueStore(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerKeyValueStore({ id }));
  }

 async update(dto: UpdateInsurerKeyValueStoreDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerKeyValueStore(dto));
  }

 async list(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(this.grpcService.ListInsurerKeyValueStores(pagination));
  
  console.log("REST Service - gRPC response:", res);
  console.log("REST Service - items:", res.items);
  console.log("REST Service - totalItems:", res.totalItems);
  
  return {
    items: res.items || [],
    total: res.totalItems || 0,
    currentPage: res.currentPage || pagination.page,
    totalPages: res.totalPages || 1,
  };
}

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.DeleteInsurerKeyValueStore({ id }));
  }

}