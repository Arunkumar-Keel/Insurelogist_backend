import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerCoveragesDto, UpdateInsurerCoveragedto } from './dto/insurer-coverage.dto';
import { InsurerCoverageValue, ListInsurerCoverageParams } from './interface/insurer-coverage.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteInsurerAddonDto } from '../insurer-addon/dto/insurer-addon.dto';

interface IMotorInsuranceServiceGrpc {

    CreateInsurerCoverage(data: CreateInsurerCoveragesDto): Observable<InsurerCoverageValue>;
    ListInsurerCoverage(data: { page: number; limit: number }): Observable<{
        items: InsurerCoverageValue[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
      }>;
    GetInsurerCoverage(data: { id: string }): Observable<InsurerCoverageValue>;
    UpdateInsurerCoverage(data: { id: string } & UpdateInsurerCoveragedto): Observable<InsurerCoverageValue>;
    DeleteInsurerCoverage(data: { ids: string[] }): Observable<{}>;
}
@Injectable()
export class InsurerCoverageService {
  private grpcService: IMotorInsuranceServiceGrpc;
 
   constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
      onModuleInit() {
      this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
    }

     async createInsurerCoverage(dto: CreateInsurerCoveragesDto) {
           return await firstValueFrom(this.grpcService.CreateInsurerCoverage(dto));
         }
       
        
       
         async getInsurerCoverage(id: string) {
           return await firstValueFrom(this.grpcService.GetInsurerCoverage({ id }));
         }
      async listInsurerCoverage(pagination: ListInsurerCoverageParams) {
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
        this.grpcService.ListInsurerCoverage(grpcPayload)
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
       
         async updateInsurerCoverage(dto: UpdateInsurerCoveragedto & { id: string }) {
           return await firstValueFrom(this.grpcService.UpdateInsurerCoverage(dto));
         }
       
        async deleteInsurerCoverage(dto: DeleteInsurerAddonDto) {
      await firstValueFrom(
        this.grpcService.DeleteInsurerCoverage({ ids: dto.ids })
      );
    
      return {};
    }
}
