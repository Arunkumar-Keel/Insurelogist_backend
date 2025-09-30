import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCoveragesDto, ListGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/coverage.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CoverageValue } from '../interfaces/coverage.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

    CreateGeneralCoverage(data: CreateGeneralCoveragesDto): Observable<CoverageValue>;
    ListGeneralCoverage(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<CoverageValue[]>;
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
       console.log(res,"njnj")
       return res.items;
     }
   
     async getGeneralCoverage(id: string) {
       return await firstValueFrom(this.grpcService.GetGeneralCoverage({ id }));
     }
     async listGeneralCoverage(filterDto: ListGeneralCoveragesDto) {
       return await firstValueFrom(
         this.grpcService.ListGeneralCoverage(filterDto)
       );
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
