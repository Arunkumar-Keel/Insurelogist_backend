import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerCityDto, DeleteCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { CityValue } from './interface/insurer-city.interface';
import { firstValueFrom, Observable } from 'rxjs';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerCity(data: CreateInsurerCityDto): Observable<CityValue>;
  GetInsurerCity(data: { id: string }): Observable<CityValue>;
  ListInsurerCity(data: { page: number; limit: number }): Observable<{
    items: CityValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerCity(data: { id: string } & UpdateInsurerCityDto): Observable<CityValue>;
  deleteInsurerCity(data: { ids: string[] }): Observable<{}>;
}
@Injectable()
export class InsurerCityService {
 private grpcService: IMotorInsuranceServiceGrpc;
      
      
            constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
        onModuleInit() {
          this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
        }
 async createInsurerCity(dto: CreateInsurerCityDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerCity(dto));
    }
  
   
  
    async getCity(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerCity({ id }));
    }
    async listCity( pagination: {
    page: number;
    limit: number;
    searchTerm?: string;
    active?: boolean;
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

   const res: any = await firstValueFrom(this.grpcService.ListInsurerCity(payload));

  const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
    total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
    };
}
   
    async updateCity(dto: UpdateInsurerCityDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerCity(dto));
    }
  
    async deleteCity(dto: DeleteCityDto) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerCity({ ids: dto.ids})
      );
    }
 
   
 
}
