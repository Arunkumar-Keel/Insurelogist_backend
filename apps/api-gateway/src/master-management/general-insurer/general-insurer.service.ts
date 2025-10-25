import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, UpdateInsurerDto } from '../dtos/insurer-master.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface generalInsurerServiceGrpc {
  createInsurer(data: CreateInsurerDto): Observable<insurerMaster>;
  GetInsurer(data: { id: string }): Observable<insurerMaster>;
  GetInsurerByIplId(data: { iplInsurerId: string }): Observable<insurerMaster>;

  listInsurers(data: { page: number; limit: number }): Observable<{
    items: insurerMaster[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurer(data: { id: string } & UpdateInsurerDto): Observable<insurerMaster>;
  deleteInsurer(data: { ids: string[] }): Observable<{}>;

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

  async createInsurerMaster(dto: CreateInsurerDto) {
    return await firstValueFrom(this.grpcService.createInsurer(dto));
  }

  async getInsurerMaster(id: string) {    
    return await firstValueFrom(this.grpcService.GetInsurer({ id }));
  }
async getInsurerByIplId(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.GetInsurerByIplId({ iplInsurerId }));
  }
  async updateInsurerMaster(dto: UpdateInsurerDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurer(dto));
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
  async deleteInsurerMaster(dto:DeleteDto) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ids: dto.ids  }));
  }
}