import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, UpdateInsurerDto } from '../dtos/insurer-master.dto';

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
  deleteInsurer(data: { id: string }): Observable<{}>;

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
  if (pagination.active !== undefined) filtersMap.active = String(pagination.active);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.iplIntegrated) filtersMap.iplIntegrated = pagination.iplIntegrated;
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
   
  const grpcPayload = {
    page: pagination.page || 1,
    limit: pagination.limit || 10,
    filters: filtersMap,
  };

    const res = await firstValueFrom(
      this.grpcService.listInsurers(grpcPayload)
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteInsurerMaster(id: string) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ id }));
  }
}