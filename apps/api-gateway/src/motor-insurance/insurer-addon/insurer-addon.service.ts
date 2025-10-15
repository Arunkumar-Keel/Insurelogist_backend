import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerAddonsDto, DeleteInsurerAddonDto, UpdateInsurerAddonsDto } from './dto/insurer-addon.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerAddon(data: CreateInsurerAddonsDto): Observable<InsurerAddonsValue>;
  UpdateInsurerAddon(data: { id: string } & UpdateInsurerAddonsDto): Observable<InsurerAddonsValue>;
  GetInsurerAddons(data: { id: string }): Observable<InsurerAddonsValue>;
  listInsurerAddons(data: { page: number; limit: number }): Observable<{
    items: InsurerAddonsValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  deleteInsurerAddons(data: { ids: string[] }): Observable<{}>;


}
@Injectable()
export class InsurerAddonService {
  private grpcService: IMotorInsuranceServiceGrpc;


  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }
  async CreateInsurerAddon(dto: CreateInsurerAddonsDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerAddon(dto));

  }
  async updateInsurerAddons(dto: UpdateInsurerAddonsDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerAddon(dto));
  }

  async GetInsurerAddons(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerAddons({ id }));
  }

  async listInsurerAddons(pagination: { page: number; limit: number; filters?: Record<string, any>; sortBy?: string; sortOrder?: "asc" | "desc"; searchTerm?: string; dropdown?: boolean }) {
    const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;

    const grpcPayload: any = { page, limit, ...filters };
    if (sortBy) grpcPayload.sortBy = sortBy;
    if (sortOrder) grpcPayload.sortOrder = sortOrder;
    if (searchTerm) grpcPayload.searchTerm = searchTerm;
    if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

    const res: any = await firstValueFrom(this.grpcService.listInsurerAddons(grpcPayload));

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

  async deleteInsurerAddons(dto: DeleteInsurerAddonDto) {
    return await firstValueFrom(
      this.grpcService.deleteInsurerAddons({ ids: dto.ids })
    );
  }
}
