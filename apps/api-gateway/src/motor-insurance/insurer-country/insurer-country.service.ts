import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerCountryValue } from './interface/insurer-country.interface';

interface IMasterManagementServiceGrpc {
  CreateInsurerCountry(data: CreateInsurerCountryDto): Observable<InsurerCountryValue>;
    ListInsurerCountryAll(data: {}): Observable<{ items: InsurerCountryValue[] }>;
    GetInsurerCountry(data: { id: string }): Observable<InsurerCountryValue>;
    listInsurerCountry(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: InsurerCountryValue[]; total: number; }>;
    updateInsurerCountry(data: { id: string } & UpdateInsurerCountryDto): Observable<InsurerCountryValue>;
    deleteInsurerCountry(data: { id: string }): Observable<{}>;
}
@Injectable()
export class InsurerCountryService {
 private grpcService: IMasterManagementServiceGrpc;
     
       constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
     
       onModuleInit() {
         this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
       }
   async CreateInsurerCountry(dto: CreateInsurerCountryDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerCountry(dto));
  
    }
    
    async ListInsurerCountryAll() {
      const res = await firstValueFrom(this.grpcService.ListInsurerCountryAll({}));
      return res.items;
    }
  
    async GetInsurerCountry(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerCountry({ id }));
    }
  
    async listInsurerCountry(page = 1, limit = 10) {
      return await firstValueFrom(
        this.grpcService.listInsurerCountry({ page, limit })
      );
    }
    async updateInsurerCountry(dto: UpdateInsurerCountryDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerCountry(dto));
    }
  
    async deleteInsurerCountry(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerCountry({ id })
      );
    }
    
}
