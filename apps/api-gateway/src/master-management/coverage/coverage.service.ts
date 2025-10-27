import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/coverage.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CoverageValue } from '../interfaces/coverage.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from './interface/general-coverage.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

    CreateGeneralCoverage(data: CreateGeneralCoveragesDto): Observable<CoverageValue>;
    ListGeneralCoverage(data: { page: number; limit: number }): Observable<{
        items: CoverageValue[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
      }>;
    GetGeneralCoverage(data: { id: string }): Observable<CoverageValue>;
    UpdateGeneralCoverage(data: { id: string } & UpdateCoveragedto): Observable<CoverageValue>;
    DeleteGeneralCoverage(data: { ids: string[] }): Observable<{}>;
    GeneralCoverageSearch(data: SearchGeneralCoverageDto): Observable<{ items: SearchGeneralCoverageDto[]; total: number }>;
    ListGeneralCoverageAll(data: {}): Observable<{ items: CoverageValue[] }>;
}
@Injectable()
export class CoverageService {
    private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
     onModuleInit() {
     this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
   }

  async createGeneralCoverage(dto: CreateGeneralCoveragesDto) {
       return await firstValueFrom(this.grpcService.CreateGeneralCoverage(dto));
     }
   
     async listCoverageAll() {
       const res = await firstValueFrom(this.grpcService.ListGeneralCoverageAll({}));
       return res.items;
     }
   
     async getGeneralCoverage(id: string) {
       return await firstValueFrom(this.grpcService.GetGeneralCoverage({ id }));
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
   
     async updateGeneralCoverage(dto: UpdateCoveragedto & { id: string }) {
       return await firstValueFrom(this.grpcService.UpdateGeneralCoverage(dto));
     }
   
    async deleteGeneralCoverage(dto: DeleteDto) {
  await firstValueFrom(
    this.grpcService.DeleteGeneralCoverage({ ids: dto.ids })
  );

  return {};
}

     async coverageSearch(searchDto: SearchGeneralCoverageDto) {
       return await firstValueFrom(
         this.grpcService.GeneralCoverageSearch(searchDto)
       );
     }
}
