import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';


interface insurKeyValCat {
      createInsurerKeyValueCategory(
          data: CreateInsurerKeyValueCategoryDto
        ): Observable<InsurerKeyValueCategory>;
      
        getInsurerKeyValueCategory(
          data: { iplIdFormat: string }
        ): Observable<InsurerKeyValueCategory>;
      
        listInsurerKeyValueCategories(
          data: { page: number; limit: number }
        ): Observable<{
          items: InsurerKeyValueCategory[];
          totalItems: number;
          currentPage: number;
          totalPages: number;
        }>;
      
        updateInsurerKeyValueCategory(
          data: { iplIdFormat: string } & UpdateInsurerKeyValueCategoryDto
        ): Observable<InsurerKeyValueCategory>;
      
        deleteInsurerKeyValueCategory(
          data: { iplIdFormat: string }
        ): Observable<{}>;
}


@Injectable()
export class InsuranceKeyValueCatService implements OnModuleInit {
      private grpcService: insurKeyValCat;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<insurKeyValCat>('MasterManagementService');
  }
  
   async createInsKeyvalue(dto: CreateInsurerKeyValueCategoryDto) {
      return await firstValueFrom(this.grpcService.createInsurerKeyValueCategory(dto));
    }
  
    async findByIdInskeyValue(iplIdFormat: string) {
      return await firstValueFrom(this.grpcService.getInsurerKeyValueCategory({ iplIdFormat }));
    }
  
    async updateInsKeyValue(dto: UpdateInsurerKeyValueCategoryDto & { iplIdFormat: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerKeyValueCategory(dto));
    }
  
      async listInsurerKeyValue(pagination: { page: number; limit: number }) {
      const res = await firstValueFrom(this.grpcService.listInsurerKeyValueCategories({ page: pagination.page, limit: pagination.limit }));
      return {
        items: res.items || [],
        total: res.totalItems || 0,
        currentPage: res.currentPage || pagination.page,
        totalPages: res.totalPages || 1,
      };
    }
  
    async deleteInsKeyValue(iplIdFormat: string) {
      return await firstValueFrom(this.grpcService.deleteInsurerKeyValueCategory({ iplIdFormat }));
    }
}
