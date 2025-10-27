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
    data: CreateInsurerCoverageDto,
  ): Observable<InsurerCoverageValue>;

  ListInsurerCoverage(data: any): Observable<{
    items: InsurerCoverageValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  GetInsurerCoverage(data: { id: string }): Observable<InsurerCoverageValue>;

  UpdateInsurerCoverage(
    data: { id: string } & UpdateInsurerCoverageDto,
  ): Observable<InsurerCoverageValue>;

  DeleteInsurerCoverage(data: { ids: string[] }): Observable<void>;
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

  async createInsurerCoverage(dto: CreateInsurerCoverageDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerCoverage(dto));
  }

  async getInsurerCoverage(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerCoverage({ id }));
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

    const grpcPayload: Record<string, any> = {
      page,
      limit,
      ...filters,
    };

    if (sortBy) grpcPayload.sortBy = sortBy;
    if (sortOrder) grpcPayload.sortOrder = sortOrder;
    if (searchTerm) grpcPayload.searchTerm = searchTerm;
    if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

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

  async updateInsurerCoverage(dto: UpdateInsurerCoverageDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerCoverage(dto));
  }
  async deleteInsurerCoverage(dto: DeleteInsurerAddonDto) {
    await firstValueFrom(
      this.grpcService.DeleteInsurerCoverage({ ids: dto.ids }),
    );
    return {};
  }
}
