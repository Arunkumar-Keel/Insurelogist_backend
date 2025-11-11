import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto, SearchGeneralDistrictDto } from './dto/district.dto';
import { GeneralDistrict } from './interfaces/general-district.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

  createGeneralDistrict(data: CreateGeneralDistrictDto,meta?: Record<string, any>): Observable<GeneralDistrict>;
  listGeneralDistrict(data: { page: number; limit: number }): Observable<{
    items: GeneralDistrict[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  getGeneralDistrict(data: { id: string,meta?: Record<string, any> }): Observable<GeneralDistrict>;
  updateGeneralDistrict(data: { id: string,meta?: Record<string, any> } & UpdateGeneralDistrictDto): Observable<GeneralDistrict>;
  deleteGeneralDistrict(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  districtSearch(data: SearchGeneralDistrictDto): Observable<{ items: SearchGeneralDistrictDto[]; total: number }>;

}
@Injectable()
export class DistrictService {
  private grpcService: IMasterManagementServiceGrpc;
  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }


  async createGeneralDistrict(dto: CreateGeneralDistrictDto, meta?: Record<string, any>) {
      const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createGeneralDistrict(payload));
  }



  async getDistrict(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getGeneralDistrict({ id ,meta}));
  }


  async listDistrict(
    pagination: {
      page: number;
      limit: number;
      name?: string;
      isActive?: boolean;
      stateId?: string;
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

    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const payload = {
      page: parsedPage,
      limit: parsedLimit,
      ...filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };
    const res = await firstValueFrom(this.grpcService.listGeneralDistrict(payload));

    const total =
      (res as any).total ?? (res as any).totalItems ?? res?.items?.length ?? 0;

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



 async updateDistrict(dto: UpdateGeneralDistrictDto & { id: string }, meta?: any) {
  return await firstValueFrom(this.grpcService.updateGeneralDistrict({ ...dto, meta }));
}

  async deleteDistrict(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralDistrict({ ids: dto.ids,meta }))
  }
  async districtSearch(searchDto: SearchGeneralDistrictDto) {
    return await firstValueFrom(
      this.grpcService.districtSearch(searchDto)
    );

  }
}
