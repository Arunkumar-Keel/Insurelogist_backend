import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';
import {
  InsurerCoverageValue,
  ListInsurerCoverageParams,
} from './interface/insurer-coverage.interface';
import { DeleteInsurerAddonDto } from '../insurer-addon/dto/insurer-addon.dto';


interface IMotorInsuranceServiceGrpc {
  CreateInsurerCoverage(
    data: CreateInsurerCoverageDto,meta?: Record<string, any>
  ): Observable<InsurerCoverageValue>;

  ListInsurerCoverage(data: any): Observable<{
    items: InsurerCoverageValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  GetInsurerCoverage(data: { id: string,meta?: Record<string, any> }): Observable<InsurerCoverageValue>;

  UpdateInsurerCoverage(
    data: { id: string,meta?: Record<string, any> } & UpdateInsurerCoverageDto,
  ): Observable<InsurerCoverageValue>;

  DeleteInsurerCoverage(data: { ids: string[],meta?: Record<string, any> }): Observable<void>;
}

@Injectable()
export class InsurerCoverageService implements OnModuleInit {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(
    @Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService =
      this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createInsurerCoverage(dto: CreateInsurerCoverageDto,meta?: Record<string, any>) {
     const payload = { ...dto, meta }; 
     console.log('payloadddd', payload);
     
    return await firstValueFrom(this.grpcService.CreateInsurerCoverage(payload));
  }

  async getInsurerCoverage(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerCoverage({ id,meta }));
  }
async listInsurerCoverage(params: ListInsurerCoverageParams) {
  const {
    page = 1,
    limit = 10,
    filters = {},
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = params;

  const grpcPayload = {
    page,
    limit,
    ...filters,
    ...(sortBy && { sortBy }),
    ...(sortOrder && { sortOrder }),
    ...(searchTerm && { searchTerm }),
    ...(dropdown !== undefined && { dropdown }),
  };

  const res: any = await firstValueFrom(
    this.grpcService.ListInsurerCoverage(grpcPayload),
  );

  const total = res.total ?? res.totalItems ?? 0;

  return {
    items: res.items ?? [],
    total,
    currentPage: res.currentPage ?? page,
    totalPages: res.totalPages ?? Math.ceil(total / limit),
    limit,
  };
}

  async updateInsurerCoverage(dto: UpdateInsurerCoverageDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.UpdateInsurerCoverage({ ...dto, meta }));
  }
  async deleteInsurerCoverage(dto: DeleteInsurerAddonDto,meta?: Record<string, any>) {
    await firstValueFrom(
      this.grpcService.DeleteInsurerCoverage({ ids: dto.ids,meta }),
    );
    return {};
  }
}
