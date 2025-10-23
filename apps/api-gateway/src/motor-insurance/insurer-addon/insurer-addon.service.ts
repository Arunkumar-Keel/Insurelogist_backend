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

  GetInsurerAddons(data: { id: string }): Observable<InsurerAddonsValue>;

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

  DeleteInsurerAddons(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class InsurerAddonService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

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
    return await firstValueFrom(this.grpcService.GetInsurerAddons({ id }));
  }

  async listInsurerAddons(params: {
    page: number;
    limit: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const { page, limit, filters = {}, ...rest } = params;

    const grpcPayload: any = { page, limit, ...filters, ...rest };

    const res: any = await firstValueFrom(
      this.grpcService.ListInsurerAddons(grpcPayload),
    );

    const total = res?.totalItems ?? res?.total ?? 0;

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
      this.grpcService.DeleteInsurerAddons({ ids: dto.ids }),
    );
  }
}
