import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerPreviousInsurerDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';

interface MotorInsPrevInsGrpc {
  CreateInsurerPreviousInsurer(
    data: CreateInsurerPreviousInsurerDto,
  ): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

  GetInsurerPreviousInsurer(data: { id: string }): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

  ListInsurerPreviousInsurers(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    prevInsurers: InsurerPreviousInsurer[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateInsurerPreviousInsurer(
    data: { id: string } & UpdateInsurerPreviousInsurerDto,
  ): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

  DeleteInsurerPreviousInsurer(data: { ids: string[] }): Observable<{ success: boolean }>;
}

@Injectable()
export class InsurerPreviousInsurerService implements OnModuleInit {
  private grpcService: MotorInsPrevInsGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService =
      this.client.getService<MotorInsPrevInsGrpc>('MotorInsuranceService');
  }

  async createPreviousInsurer(dto: CreateInsurerPreviousInsurerDto): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.CreateInsurerPreviousInsurer(dto),
    );
    return result.prevInsurer;
  }

  async findById(id: string): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.GetInsurerPreviousInsurer({ id }),
    );
    return result.prevInsurer;
  }

  async update(dto: UpdateInsurerPreviousInsurerDto & { id: string }): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.UpdateInsurerPreviousInsurer(dto),
    );
    return result.prevInsurer;
  }

  async list(pagination: any) {
    const filtersMap: Record<string, string> = {};
    
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
    if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
    if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
    if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
    if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
    if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
    if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
    if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
    if (pagination.businessType) filtersMap.businessType = pagination.businessType;

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };
    
    const res = await firstValueFrom(
      this.grpcService.ListInsurerPreviousInsurers(grpcPayload),
    );
    
    return {
      items: res.prevInsurers || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[]) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerPreviousInsurer({ ids }),
    );
  }
}