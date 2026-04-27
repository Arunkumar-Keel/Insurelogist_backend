import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/coverage.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CoverageValue } from '../interfaces/coverage.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from './interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

    CreateGeneralCoverage(data: CreateGeneralCoveragesDto,meta?: Record<string, any>): Observable<CoverageValue>;
    ListGeneralCoverage(data: { page: number; limit: number,  motorCategoryId: string; }): Observable<{
        items: CoverageValue[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
      }>;
    GetGeneralCoverage(data: { id: string ,meta?: Record<string, any>}): Observable<CoverageValue>;
    UpdateGeneralCoverage(data: { id: string,meta?: Record<string, any> } & UpdateCoveragedto): Observable<CoverageValue>;
    DeleteGeneralCoverage(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
    GeneralCoverageSearch(data: SearchGeneralCoverageDto): Observable<{ items: SearchGeneralCoverageDto[]; total: number }>;
}
@Injectable()
export class CoverageService {
    private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
     onModuleInit() {
     this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
   }

  async createGeneralCoverage(dto: CreateGeneralCoveragesDto,meta?: Record<string, any>) {
     const { policyTypeId, ...restDto } = dto;
     const payload = { ...restDto, policyTypeIds: policyTypeId, meta };
    return await firstValueFrom(this.grpcService.CreateGeneralCoverage(payload as any));
     }
   
    
     async getGeneralCoverage(id: string,meta?: Record<string, any>) {
       return await firstValueFrom(this.grpcService.GetGeneralCoverage({ id ,meta}));
     }
  async listGeneralCoverage(pagination: ListGeneralCoverageParams) {
  const {
    page,
    limit,
    filters = {},
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = pagination;

  const grpcPayload: any = {
    page,
    limit,
    ...filters,
  };

  if (sortBy) grpcPayload.sortBy = sortBy;
  if (sortOrder) grpcPayload.sortOrder = sortOrder;
  if (searchTerm) grpcPayload.searchTerm = searchTerm;
  if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

  const res: any = await firstValueFrom(
    this.grpcService.ListGeneralCoverage(grpcPayload)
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
   
     async updateGeneralCoverage(dto: UpdateCoveragedto & { id: string },meta?: any) {
       const { policyTypeId, ...restDto } = dto;
       const payload = { ...restDto, policyTypeIds: policyTypeId, meta };
       return await firstValueFrom(this.grpcService.UpdateGeneralCoverage(payload as any));
     }
   
    async deleteGeneralCoverage(dto: DeleteDto,meta?: Record<string, any>) {
  await firstValueFrom(
    this.grpcService.DeleteGeneralCoverage({ ids: dto.ids,meta })
  );

  return {};
}

     async coverageSearch(searchDto: SearchGeneralCoverageDto) {
       return await firstValueFrom(
         this.grpcService.GeneralCoverageSearch(searchDto)
       );
     }
}
