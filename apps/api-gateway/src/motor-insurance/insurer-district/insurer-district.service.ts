import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerDistrictDto, DeleteDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerDistrictValue } from './interface/insurer-district.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerDistrict(data: CreateInsurerDistrictDto): Observable<InsurerDistrictValue>;
  GetInsurerDistrict(data: { id: string }): Observable<InsurerDistrictValue>;
  ListInsurerDistrict(data: { page: number; limit: number }): Observable<{
    items: InsurerDistrictValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerDistrict(data: { id: string } & UpdateInsurerDistrictDto): Observable<InsurerDistrictValue>;
  deleteInsurerDistrict(data: { ids: string[] }): Observable<{}>;
}
@Injectable()
export class InsurerDistrictService {
 private grpcService: IMotorInsuranceServiceGrpc;
      
      
            constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
        onModuleInit() {
          this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
        }
  async createDistrict(dto: CreateInsurerDistrictDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerDistrict(dto));
  
    }
    
   
    async getDistrict(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerDistrict({ id }));
    }
  
    async listDistrict(pagination: {
    page: number;
    limit: number;
    name?: string;
    active?: boolean;
    stateId?: string;
    countryId?: string;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    sortBy?: string;
    searchTerm?: string;
    filter?: Record<string, any>;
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

  // Ensure page and limit are numbers
  const parsedPage = Number(page) ;
  const parsedLimit = Number(limit) ;
  // Prepare payload for gRPC
  const payload = {
    page: parsedPage,
    limit: parsedLimit,
    ...filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  };
  // Call gRPC service
  const res = await firstValueFrom(this.grpcService.ListInsurerDistrict(payload));

  const total =
    (res as any).total ?? (res as any).totalItems ?? res?.items?.length ?? 0;

  // If limit is 0 or page is 0, return all records
  const effectiveLimit = parsedLimit === 0 ? total : parsedLimit;
  const effectivePage = parsedPage === 0 ? 1 : parsedPage;
  const totalPages = effectiveLimit > 0 ? Math.ceil(total / effectiveLimit) : 1;

  return {
    items: res.items || [],
    total,
    currentPage: effectivePage,
    totalPages,
    limit: effectiveLimit,
  };
}

   
    async updateDistrict(dto: UpdateInsurerDistrictDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerDistrict(dto));
    }
  
    async deleteDistrict(dto:DeleteDistrictDto) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerDistrict({ids: dto.ids })
      );
    }
    
}

