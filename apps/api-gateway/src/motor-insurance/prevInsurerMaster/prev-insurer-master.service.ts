import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerPreviousInsurerDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';


interface MotorInsPrevInsGrpc {
  createInsurerPreviousInsurer(
    data: CreateInsurerPreviousInsurerDto,
  ): Observable<InsurerPreviousInsurer>;

  getInsurerPreviousInsurer(data: { id: string }): Observable<InsurerPreviousInsurer>;

  listInsurerPreviousInsurer(data: {
    page: number;
    limit: number;
  }): Observable<{
    items: InsurerPreviousInsurer[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerPreviousInsurer(
    data: { id: string } & UpdateInsurerPreviousInsurerDto,
  ): Observable<InsurerPreviousInsurer>;

  deleteInsurerPreviousInsurer(data: { ids: string[] }): Observable<{ deleted: number; ids: string[]}>;
}

@Injectable()
export class InsurerPreviousInsurerService implements OnModuleInit {
  private grpcService: MotorInsPrevInsGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService =
      this.client.getService<MotorInsPrevInsGrpc>('MotorInsuranceService');
  }

  async createPreviousInsurer(dto: CreateInsurerPreviousInsurerDto) {
    return await firstValueFrom(
      this.grpcService.createInsurerPreviousInsurer(dto),
    );
  }

  async findById(id: string) {
    return await firstValueFrom(
      this.grpcService.getInsurerPreviousInsurer({ id }),
    );
  }

  async update(dto: UpdateInsurerPreviousInsurerDto & { id: string }) {
    return await firstValueFrom(
      this.grpcService.updateInsurerPreviousInsurer(dto),
    );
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

      const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };
    const res = await firstValueFrom(
      this.grpcService.listInsurerPreviousInsurer(grpcPayload),
    );
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(ids: string[]) {
    return await firstValueFrom(
      this.grpcService.deleteInsurerPreviousInsurer({ ids }),
    );
  }
}
