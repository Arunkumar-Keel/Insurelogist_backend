import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateInsurerAddonsDto,
  DeleteInsurerAddonDto,
  UpdateInsurerAddonsDto,
} from './dto/insurer-addon.dto';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerAddon(
    data: CreateInsurerAddonsDto,
  ): Observable<InsurerAddonsValue>;

  UpdateInsurerAddon(
    data: { id: string } & UpdateInsurerAddonsDto,
  ): Observable<InsurerAddonsValue>;

  GetInsurerAddon(data: { id: string }): Observable<InsurerAddonsValue>;

  ListInsurerAddons(data: {
    page: number;
    limit: number;
    [key: string]: any;
  }): Observable<{
    items: InsurerAddonsValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  DeleteInsurerAddon(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class InsurerAddonService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService =
      this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createInsurerAddon(dto: CreateInsurerAddonsDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerAddon(dto));
  }

  async updateInsurerAddons(dto: UpdateInsurerAddonsDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerAddon(dto));
  }

  async getInsurerAddons(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerAddon({ id }));
  }

  async listInsurerAddons(pagination: any) {

    const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
    if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
    if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
    if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
    if (pagination.gInsurerId) filtersMap.gInsurerId = pagination.gInsurerId;
    if (pagination.gAddonId) filtersMap.gAddonId = pagination.gAddonId;


    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    const res: any = await firstValueFrom(
      this.grpcService.ListInsurerAddons(grpcPayload),
    );
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteInsurerAddons(dto: DeleteInsurerAddonDto) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerAddon({ ids: dto.ids }),
    );
  }
}
