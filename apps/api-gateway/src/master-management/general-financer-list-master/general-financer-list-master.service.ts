import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateGeneralFinancerListDto,SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
 CreateGeneralFinancerListMaster(data: CreateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMasterAll(data: {}): Observable<{ items: GeneralFinancerList[] }>;
  GetGeneralFinancerListMaster(data: { id: string }): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMaster(data: { page: number; limit: number }): Observable<{
      items: GeneralFinancerList[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralFinancerListMaster(data: { id: string } & UpdateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  deleteGeneralFinancerListMaster(data: { id: string }): Observable<{}>;
  SearchGeneralFinancerListMaster(data: SearchGeneralFinancerListDto): Observable<{ items: SearchGeneralFinancerListDto[]; total: number }>;
}
@Injectable()
export class GeneralFinancerListMasterService {
   private grpcService: IMasterManagementServiceGrpc;
  
    constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
    }
  async CreateGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
     return await firstValueFrom(this.grpcService.CreateGeneralFinancerListMaster(dto));
 
   }
   
   async ListGeneralFinancerListMasterAll() {
     const res = await firstValueFrom(this.grpcService.ListGeneralFinancerListMasterAll({}));
     return res.items;
   }
 
   async GetGeneralFinancerListMaster(id: string) {
     return await firstValueFrom(this.grpcService.GetGeneralFinancerListMaster({ id }));
   }
 
   async listGeneralFinancerListMaster(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(
    this.grpcService.ListGeneralFinancerListMaster({
      page: pagination.page,
      limit: pagination.limit,
    })
  );

  return {
    items: res.items || [],
    total: res.totalItems || 0,   // proto fields
    currentPage: pagination.page, // derive locally
    totalPages: Math.ceil((res.totalItems || 0) / pagination.limit), // calculate manually
  };
}

   async updateGeneralFinancerListMaster(dto: UpdateGeneralFinancerListDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralFinancerListMaster(dto));
   }
 
   async deleteGeneralFinancerListMaster(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralFinancerListMaster({ id })
     );
   }
   
  async GeneralFinancerListMasterSearch(searchDto: SearchGeneralFinancerListDto) {
     return await firstValueFrom(
       this.grpcService.SearchGeneralFinancerListMaster(searchDto)
     );
 
   }
}
