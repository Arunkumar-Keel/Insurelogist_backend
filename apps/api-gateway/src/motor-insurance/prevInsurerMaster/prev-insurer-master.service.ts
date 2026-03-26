import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerPreviousInsurerDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';

interface MotorInsPrevInsGrpc {
  CreateInsurerPreviousInsurer(
    data: CreateInsurerPreviousInsurerDto, meta?: Record<string, any>
  ): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

  GetInsurerPreviousInsurer(data: { id: string, meta?: Record<string, any> }): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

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
    data: { id: string, meta?: Record<string, any> } & UpdateInsurerPreviousInsurerDto,
  ): Observable<{ prevInsurer: InsurerPreviousInsurer }>;

  DeleteInsurerPreviousInsurer(data: { ids: string[], meta?: Record<string, any> }): Observable<{ success: boolean }>;
}

@Injectable()
export class InsurerPreviousInsurerService implements OnModuleInit {
  private grpcService: MotorInsPrevInsGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService =
      this.client.getService<MotorInsPrevInsGrpc>('MotorInsuranceService');
  }

  async createPreviousInsurer(dto: CreateInsurerPreviousInsurerDto, meta?: Record<string, any>): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.CreateInsurerPreviousInsurer(dto, meta),
    );
    return result.prevInsurer;
  }

  async findById(id: string, meta?: Record<string, any>): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.GetInsurerPreviousInsurer({ id, meta }),
    );
    return result.prevInsurer;
  }

  async update(dto: UpdateInsurerPreviousInsurerDto & { id: string }, meta?: Record<string, any>): Promise<InsurerPreviousInsurer> {
    const result = await firstValueFrom(
      this.grpcService.UpdateInsurerPreviousInsurer({ ...dto, meta }),
    );
    return result.prevInsurer;
  }

  async list(pagination: any) {
    const filterableFields = [
      'searchTerm',
      'sortBy',
      'sortOrder',
      'active',
      'deleted',
      'dropdown',
      'createdBy',
      'updatedBy',
      'businessType',
    ];

    const filters = filterableFields.reduce((acc, field) => {
      const value = pagination[field];
      if (value !== undefined && value !== null && value !== '') {
        acc[field] = typeof value === 'boolean' ? String(value) : value;
      }
      return acc;
    }, {} as Record<string, string>);

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters,
    };

    const res = await firstValueFrom(
      this.grpcService.ListInsurerPreviousInsurers(grpcPayload),
    );

    return {
      items: res.prevInsurers || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page || 1,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[], meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerPreviousInsurer({ ids, meta }),
    );
  }
}