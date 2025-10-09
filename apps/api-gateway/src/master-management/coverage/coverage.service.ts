import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/coverage.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CoverageValue } from '../interfaces/coverage.interface';
import type { ClientGrpc } from '@nestjs/microservices';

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
    DeleteGeneralCoverage(data: { id: string }): Observable<{}>;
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
   async listGeneralCoverage(pagination: { page: number; limit: number; filters?: Record<string, any> }) {
  const { page, limit, filters = {} } = pagination;
console.log(filters,"filters")
  const res = await firstValueFrom(
    this.grpcService.ListGeneralCoverage({
      page: pagination.page,
      limit: pagination.limit,
      ...filters, 
    })
  );
  
  const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;

  return {
    items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
  };
}
   
     async updateGeneralCoverage(dto: UpdateCoveragedto & { id: string }) {
       return await firstValueFrom(this.grpcService.UpdateGeneralCoverage(dto));
     }
   
     async deleteGeneralCoverage(id: string) {
       return await firstValueFrom(
         this.grpcService.DeleteGeneralCoverage({ id })
       );
     }
   
     async coverageSearch(searchDto: SearchGeneralCoverageDto) {
       return await firstValueFrom(
         this.grpcService.GeneralCoverageSearch(searchDto)
       );
     }
}
