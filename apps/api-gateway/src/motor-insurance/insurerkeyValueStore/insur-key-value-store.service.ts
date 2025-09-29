import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerKeyValueStore } from '../interfaces/insurer-key-value-store.interface';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../dtos/insurer-key-value-store.dto';

interface MotorInsKeyValueStore {
  createInsuranceKeyValStore(data: CreateInsurerKeyValueStoreDto): Observable<InsurerKeyValueStore>;
  getInsurancekeyValueStore(data: { id: string }): Observable<InsurerKeyValueStore>;
  listInsuranceKeyValueStore(data: { page: number; limit: number }): Observable<{
    items: InsurerKeyValueStore[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsuranceKeyValueStore(data: { id: string } & UpdateInsurerKeyValueStoreDto): Observable<InsurerKeyValueStore>;
  deleteInsuranceKeyValueStore(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsuranceKeyValueStoreService implements OnModuleInit {
  private grpcService: MotorInsKeyValueStore;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<MotorInsKeyValueStore>('MotorInsuranceService');
  }

  async createKeyValueStore(dto: CreateInsurerKeyValueStoreDto) {
    return await firstValueFrom(this.grpcService.createInsuranceKeyValStore(dto));
  }

  async findById(id: string) {
    return await firstValueFrom(this.grpcService.getInsurancekeyValueStore({ id }));
  }

 async update(dto: UpdateInsurerKeyValueStoreDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsuranceKeyValueStore(dto));
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listInsuranceKeyValueStore(pagination));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsuranceKeyValueStore({ id }));
  }

}