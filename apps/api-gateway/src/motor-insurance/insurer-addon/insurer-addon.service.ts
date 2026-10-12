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
    meta?: Record<string, any>
  ): Observable<InsurerAddonsValue>;

  UpdateInsurerAddon(
    data: { id: string,meta?: Record<string, any> } & UpdateInsurerAddonsDto,
  ): Observable<InsurerAddonsValue>;

  GetInsurerAddon(data: { id: string,meta?: Record<string, any> }): Observable<InsurerAddonsValue>;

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

  DeleteInsurerAddon(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsurerAddonService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService =
      this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createInsurerAddon(dto: CreateInsurerAddonsDto, meta?: Record<string, any>) {
    const payload : any = {
      ...dto,
      config: dto.config ? JSON.stringify(dto.config) : undefined,
      meta,
    };
    return await firstValueFrom(this.grpcService.CreateInsurerAddon(payload));
  }

  async updateInsurerAddons(dto: UpdateInsurerAddonsDto & { id: string }, meta?: any) {
    const payload: any = {
      ...dto,
      config: dto.config ? JSON.stringify(dto.config) : undefined,
      meta,
    };
    return await firstValueFrom(this.grpcService.UpdateInsurerAddon(payload));
  }

  async getInsurerAddons(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerAddon({ id ,meta}));
  }

 async listInsurerAddons(pagination: any) {

  const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 0,
    searchTerm: pagination.searchTerm,
    gInsurerId: pagination.gInsurerId,
    gAddonId: pagination.gAddonId,
    gProductId: pagination.gProductId,
    gSubProductId: pagination.gSubProductId,
    iPlanVariantId: pagination.iPlanVariantId,
    gPolicyTypeId: pagination.gPolicyTypeId,
    isActive: pagination.isActive ?? true,
    dropdown: pagination.dropdown ?? false,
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


  async deleteInsurerAddons(dto: DeleteInsurerAddonDto,meta?: any) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerAddon({ ids: dto.ids,meta }),
    );
  }
}
