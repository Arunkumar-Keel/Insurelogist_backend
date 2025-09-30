import { Inject, Injectable } from '@nestjs/common';
import { CreateKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from '../dtos/motor-key-value.category.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CategorykeyValue } from '../interfaces/motor-category-key-value.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
   createKeyValueCategory(data: CreateKeyValueCategoryDto): Observable<CategorykeyValue>;
    listCategoryKeyValue(data: {}): Observable<{ items: CategorykeyValue[] }>;
    getCategoryKeyValue(data: { id: string }): Observable<CategorykeyValue>;
    listCategoryValue(data: { page: number; limit: number; categoryName?: string }): Observable<{ items: CategorykeyValue[]; total: number }>;
    updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto): Observable<CategorykeyValue>;
    deleteCategoryKeyValue(data: { id: string }): Observable<{}>;
  
}
@Injectable()
export class MotorKeyValueCategoryService {
   private grpcService: IMasterManagementServiceGrpc;
      
        constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
      
        onModuleInit() {
          this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
        }
  async createCategory(dto: CreateKeyValueCategoryDto) {
     return await firstValueFrom(this.grpcService.createKeyValueCategory(dto));
 
   }
   async listCategorykeyValue() {
     const res = await firstValueFrom(this.grpcService.listCategoryKeyValue({}));
     return res.items;
   }
 
   async getCategoryKeyValue(id: string) {
     return await firstValueFrom(this.grpcService.getCategoryKeyValue({ id }));
   }
   async listCategoryValue(filterDto: ListCategoryFilterDto) {
     return await firstValueFrom(
       this.grpcService.listCategoryValue(filterDto)
     );
   }
   async updateCategoryKeyValue(dto: UpdateKeyValueCategoryDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateCategoryKeyValue(dto));
   }
    async deleteCategoryValue(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteCategoryKeyValue({ id })
    );
  }
 
}
