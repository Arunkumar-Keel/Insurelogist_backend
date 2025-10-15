import { Inject, Injectable } from '@nestjs/common';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from '../dtos/addons.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { GeneralAddonsValue } from './interface/general-addons.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteAddonDto } from './dto/general-addon.dto';

interface IMasterManagementServiceGrpc {

 CreateGeneralAddons(data: CreateAddonsDto): Observable<GeneralAddonsValue>;
  ListGeneralAddonsAll(data: {}): Observable<{ items: GeneralAddonsValue[] }>;
  GetGeneralAddons(data: { id: string }): Observable<GeneralAddonsValue>;
  GetAddonIplId(data: { iplAddonId: string }): Observable<GeneralAddonsValue>;
  
  listGeneralAddons(data: { page: number; limit: number }): Observable<{
      items: GeneralAddonsValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralAddons(data: { id: string } & UpdateAddonsDto): Observable<GeneralAddonsValue>;
  deleteGeneralAddons(data: { ids: string[] }): Observable<{}>;
  SearchGeneralAddons(data: SearchAddonsDto): Observable<{ items: SearchAddonsDto[]; total: number }>;
}
@Injectable()
export class GeneralAddonsService {
   private grpcService: IMasterManagementServiceGrpc;
  
    constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
    }
  async CreateGeneralAddons(dto: CreateAddonsDto) {
    return await firstValueFrom(this.grpcService.CreateGeneralAddons(dto));

  }
  
  async ListGeneralAddonsAll() {
    const res = await firstValueFrom(this.grpcService.ListGeneralAddonsAll({}));
    return res.items;
  }

  async GetGeneralAddons(id: string) {
    return await firstValueFrom(this.grpcService.GetGeneralAddons({ id }));
  }
 async getAddonIplId(iplAddonId: string) {
    return await firstValueFrom(this.grpcService.GetAddonIplId({ iplAddonId }));
  }
 async listGeneralAddons(pagination: { page: number; limit: number; filters?: Record<string, any>; sortBy?: string; sortOrder?: "asc"|"desc"; searchTerm?: string; dropdown?: boolean }) {
  const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;

  const grpcPayload: any = { page, limit, ...filters };
  if (sortBy) grpcPayload.sortBy = sortBy;
  if (sortOrder) grpcPayload.sortOrder = sortOrder;
  if (searchTerm) grpcPayload.searchTerm = searchTerm;
  if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

  const res: any = await firstValueFrom(this.grpcService.listGeneralAddons(grpcPayload));

  // Safe fallback if gRPC response structure varies
  const total = res?.total ?? res?.totalItems ?? 0;

  return {
    items: res?.items ?? [],
    total,
    currentPage: res?.currentPage ?? page,
    totalPages: res?.totalPages ?? Math.ceil(total / limit),
    limit,
  };
}


    
  async updateGeneralAddons(dto: UpdateAddonsDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralAddons(dto));
  }

  async deleteGeneralAddons(dto: DeleteAddonDto) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralAddons({ ids: dto.ids})
    );
  }
  
 async GeneralAddonsSearch(searchDto: SearchAddonsDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralAddons(searchDto)
    );

  }
}
