import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerCountryDto, DeleteCountriesDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerCountryValue } from './interface/insurer-country.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerCountry(data: any): Observable<InsurerCountryValue>;
  GetInsurerCountry(data: { id: string ;meta?: Record<string, any>}): Observable<InsurerCountryValue>;
  ListInsurerCountries(data: {
      page: number;
      limit: number;
      name?: string;
      code?: string;
      displayName?: string;
      active?: boolean;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
      sortBy?: string;
      sortOrder?: string;
      searchTerm?: string;
      dropdown?: boolean;
    }): Observable<{
      items: InsurerCountryValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
  
  }>;

  updateInsurerCountry(data: { id: string,meta?: Record<string, any> } & UpdateInsurerCountryDto): Observable<InsurerCountryValue>;
  deleteInsurerCountry(data: { ids: string [],meta?: Record<string, any>}): Observable<{}>;
}
@Injectable()
export class InsurerCountryService {
 private grpcService: IMotorInsuranceServiceGrpc;
     
     
           constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
       onModuleInit() {
         this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
       }
   async CreateInsurerCountry(dto: CreateInsurerCountryDto,meta?: Record<string, any>) {
      return await firstValueFrom(this.grpcService.CreateInsurerCountry({ ...dto, meta }));
  
    }
    
   
    async GetInsurerCountry(id: string,meta?: Record<string, any>) {
      return await firstValueFrom(this.grpcService.GetInsurerCountry({ id ,meta}));
    }
  
    async listInsurerCountry(  pagination: {
      page?: number;
      limit?: number;
      name?: string;
      code?: string;
      active?: boolean;
      displayName?: string;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
      sortBy?: string;
      searchTerm?: string;
      dropdown?: boolean;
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
    // Default values if not provided
    const {
      page = 1,
      limit = 10,
      name,
      code,
      active,
      displayName,
      createdBy,
      updatedBy,
      deleted,
    } = pagination;
    // Prepare payload
    const payload = {
      page,
      limit,
      name,
      code,
      active,
      displayName,
      createdBy,
      updatedBy,
      deleted,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };
    const res: any = await firstValueFrom(this.grpcService.ListInsurerCountries(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage ?? page,
      limit: limit || 10,
      totalPages: res.totalPages ?? (limit ? Math.ceil(total / limit) : 1),
    };
  }

 

   
    async updateInsurerCountry(dto: UpdateInsurerCountryDto & { id: string,meta?: Record<string, any> }) {
      return await firstValueFrom(this.grpcService.updateInsurerCountry(dto));
    }
  
    async deleteInsurerCountry(dto:DeleteCountriesDto,meta?: Record<string, any>) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerCountry({ ids: dto.ids,meta })
      );
    }
    
}
