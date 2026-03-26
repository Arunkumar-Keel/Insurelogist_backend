import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCityDto, DeleteCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CityValue } from './interface/general-city.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralCity(data: CreateGeneralCityDto,meta?: Record<string, any>): Observable<CityValue>;
  listGeneralCity(data: { page: number; limit: number }): Observable<{
      items: CityValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  getGeneralCity(data: { id: string ,meta?: Record<string, any>}): Observable<CityValue>;
  updateGeneralCity(data: { id: string,meta?: Record<string, any> } & UpdateGeneralCityDto): Observable<CityValue>;
  deleteGeneralCity(data: { ids: string[],meta?: Record<string, any>}): Observable<{}>;
  citySearch(data: SearchGeneralCityDto): Observable<{ items: SearchGeneralCityDto[]; total: number }>;
  
}
@Injectable()
export class CityService {
    private grpcService: IMasterManagementServiceGrpc;

 constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }    
  async createGeneralCity(dto: CreateGeneralCityDto,meta?: Record<string, any>) {
    
      const payload = { ...dto, meta };  
     return await firstValueFrom(this.grpcService.createGeneralCity(payload));
   }
 
 
 
   async getCity(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.getGeneralCity({ id,meta }));
   }

    
 async listCity(
  pagination: {
    page: number;
    limit: number;
    searchTerm?: string;
    isActive?: boolean;
    countryId?: string;
    stateId?: string;
    districtId?: string;
  },
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const { page, limit, ...filters } = pagination;

 const payload = {
    page,
    limit,
    ...filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  };

   const res: any = await firstValueFrom(this.grpcService.listGeneralCity(payload));

  const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
    total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
    };
  

 
}
 
   async updateCity(dto: UpdateGeneralCityDto & { id: string },meta?: any) {
     return await firstValueFrom(this.grpcService.updateGeneralCity({ ...dto, meta }));
   }
 
   async deleteCity(dto: DeleteCityDto,meta?: Record<string, any>) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralCity({ ids: dto.ids ,meta})
     );
   }
   async citySearch(searchDto: SearchGeneralCityDto) {
     return await firstValueFrom(
       this.grpcService.citySearch(searchDto)
     );
 
   }
}
