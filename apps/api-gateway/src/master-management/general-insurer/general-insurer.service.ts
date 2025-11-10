import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, UpdateInsurerDto } from '../dtos/insurer-master.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface generalInsurerServiceGrpc {
  createInsurer(data: CreateInsurerDto,meta?: Record<string, any>): Observable<insurerMaster>;
  GetInsurer(data: { id: string,meta?: Record<string, any> }): Observable<insurerMaster>;

  listInsurers(data: { page: number; limit: number }): Observable<{
    items: insurerMaster[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurer(data: { id: string,meta?: Record<string, any> } & UpdateInsurerDto): Observable<insurerMaster>;
  deleteInsurer(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;

  BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;
}

@Injectable()
export class InsurerMasterService implements OnModuleInit {
  private grpcService: generalInsurerServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<generalInsurerServiceGrpc>('MasterManagementService');
  }  

  async createInsurerMaster(dto: CreateInsurerDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createInsurer(payload));
  }

  async getInsurerMaster(id: string,meta?: Record<string, any>) { 
    return await firstValueFrom(this.grpcService.GetInsurer({ id,meta }));
  }

  async updateInsurerMaster(dto: UpdateInsurerDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateInsurer({ ...dto, meta }));
  }

  async listInsurerMaster(pagination: any) {
     const filtersMap: Record<string, string> = {};
    if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
  if (pagination.isDeleted !== undefined) filtersMap.isDeleted = String(pagination.isDeleted);
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
   
  const grpcPayload = {
    page: pagination.page ,
    limit: pagination.limit ,
    filters: filtersMap,
  };

    const res = await firstValueFrom(
      this.grpcService.listInsurers(grpcPayload)
    );

    return {
      items: res.items||[],
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 0,
    };
  }
  async deleteInsurerMaster(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ids: dto.ids,meta}));
  }
}