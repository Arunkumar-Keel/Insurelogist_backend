import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { RTOValue } from './interface/general-rto.interface';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
  CreateRTO(data: CreateRTODto): Observable<RTOValue>;
    ListRTO(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<RTOValue[]>;
    GetRTO(data: { id: string }): Observable<RTOValue>;
    UpdateRTO(data: { id: string } & UpdateRTODto): Observable<RTOValue>;
    DeleteRTO(data: { id: string }): Observable<{}>;
    ListRTOAll(data: {}): Observable<{ items: RTOValue[] }>;
    RTOSearch(data: SearchGeneralRTODto): Observable<{ items: SearchGeneralRTODto[]; total: number }>;
  
}
@Injectable()
export class RtoService {
   private grpcService: IMasterManagementServiceGrpc;    
          constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
           onModuleInit() {
           this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
         }
  async createRTO(dto: CreateRTODto) {
     return await firstValueFrom(this.grpcService.CreateRTO(dto));
   }
 
   async listRTOAll() {
     const res = await firstValueFrom(this.grpcService.ListRTOAll({}));
     return res.items;
   }
 
   async getRTO(id: string) {
     return await firstValueFrom(this.grpcService.GetRTO({ id }));
   }
   async listRTO(filterDto: ListRTODto) {
     return await firstValueFrom(
       this.grpcService.ListRTO(filterDto)
     );
   }
 
   async updateRTO(dto: UpdateRTODto & { id: string }) {
     return await firstValueFrom(this.grpcService.UpdateRTO(dto));
   }
 
   async deleteRTO(id: string) {
     return await firstValueFrom(
       this.grpcService.DeleteRTO({ id })
     );
   }
   async RTOSearch(searchDto: SearchGeneralRTODto) {
     return await firstValueFrom(
       this.grpcService.RTOSearch(searchDto)
     );
 
   }
}
