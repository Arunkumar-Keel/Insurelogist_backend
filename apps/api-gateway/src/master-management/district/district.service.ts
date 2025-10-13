import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto, SearchGeneralDistrictDto, DeleteDistrictDto } from './dto/district.dto';
import { GeneralDistrict } from './interfaces/general-district.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

  createGeneralDistrict(data: CreateGeneralDistrictDto): Observable<GeneralDistrict>;
  listGeneralDistrict(data: { page: number; limit: number }): Observable<{
    items: GeneralDistrict[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  getGeneralDistrict(data: { id: string }): Observable<GeneralDistrict>;
  updateGeneralDistrict(data: { id: string } & UpdateGeneralDistrictDto): Observable<GeneralDistrict>;
  deleteGeneralDistrict(data: { ids: string[] }): Observable<{}>;
  districtSearch(data: SearchGeneralDistrictDto): Observable<{ items: SearchGeneralDistrictDto[]; total: number }>;
    GetDistrictIplId(data: { iplDistrictId: string }): Observable<GeneralDistrict>;
  
}
@Injectable()
export class DistrictService {
  private grpcService: IMasterManagementServiceGrpc;
  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }


  async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
    return await firstValueFrom(this.grpcService.createGeneralDistrict(dto));
  }

  

  async getDistrict(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralDistrict({ id }));
  }
   async getDistrictIplId(iplDistrictId: string) {
    return await firstValueFrom(this.grpcService.GetDistrictIplId({ iplDistrictId }));
  }
 async listDistrict(
  pagination: {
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
  const res = await firstValueFrom(this.grpcService.listGeneralDistrict(payload));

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



  async updateDistrict(dto: UpdateGeneralDistrictDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralDistrict(dto));
  }

  async deleteDistrict(dto:DeleteDistrictDto) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralDistrict({ ids: dto.ids})
    );
  }
  async districtSearch(searchDto: SearchGeneralDistrictDto) {
    return await firstValueFrom(
      this.grpcService.districtSearch(searchDto)
    );

  }
}
