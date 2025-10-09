import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto, SearchGeneralDistrictDto } from './dto/district.dto';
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
  deleteGeneralDistrict(data: { id: string }): Observable<{}>;
  listDistrictAll(data: {}): Observable<{ items: GeneralDistrict[] }>;
  districtSearch(data: SearchGeneralDistrictDto): Observable<{ items: SearchGeneralDistrictDto[]; total: number }>;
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

  async listDistrictAll() {
    const res = await firstValueFrom(this.grpcService.listDistrictAll({}));
    return res.items;
  }

  async getDistrict(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralDistrict({ id }));
  }
  async listDistrict(pagination: { page: number; limit: number ; filters?: Record<string, any>}) {
      const { page, limit, filters = {} } = pagination;

    const res = await firstValueFrom(
      this.grpcService.listGeneralDistrict({
         page,
      limit,
      ...filters, 
      })
    );
     const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;

    return {
      items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
    };
  }


  async updateDistrict(dto: UpdateGeneralDistrictDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralDistrict(dto));
  }

  async deleteDistrict(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralDistrict({ id })
    );
  }
  async districtSearch(searchDto: SearchGeneralDistrictDto) {
    return await firstValueFrom(
      this.grpcService.districtSearch(searchDto)
    );

  }
}
