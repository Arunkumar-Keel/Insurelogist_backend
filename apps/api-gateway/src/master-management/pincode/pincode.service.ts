import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GeneralPincodeValue } from '../interfaces/motor-general-pincode.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {

  createGeneralPincode(data: CreateGeneralPincodeDto,meta?: Record<string, any>): Observable<GeneralPincodeValue>;
  listGeneralPincode(ata: { page: number; limit: number }): Observable<{
    items: GeneralPincodeValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  getGeneralPincode(data: { id: string }): Observable<GeneralPincodeValue>;
  updateGeneralPincode(data: { id: string,meta?: Record<string, any> } & UpdateGeneralPincodeDto): Observable<GeneralPincodeValue>;
  deleteGeneralPincode(data: { ids: string[] }): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: GeneralPincodeValue[] }>;
  pincodeSearch(data: SearchGeneralPincodeDto): Observable<{ items: SearchGeneralPincodeDto[]; total: number }>;
  
}
@Injectable()
export class PincodeService {
  private grpcService: IMasterManagementServiceGrpc;
  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }
  async createGeneralPincode(dto: CreateGeneralPincodeDto,meta?: Record<string, any>) {
      const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createGeneralPincode(payload));
  }



  async getPincode(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getGeneralPincode({ id }));
  }
  async listPincode(pagination: {
    page: number; limit: number;
    searchTerm?: string;
    isActive?: boolean;
    countryId?: string;
    stateId?: string;
    districtId?: string;
    cityId?:string;

  },
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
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
      dropdown,
    };
    const res: any = await firstValueFrom(this.grpcService.listGeneralPincode(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }
  async updatePincode(dto: UpdateGeneralPincodeDto & { id: string},meta?: any) {
    return await firstValueFrom(this.grpcService.updateGeneralPincode({ ...dto, meta }));
  }

  async deletePincode(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralPincode({ ids: dto.ids })
    );
  }
  async pincodeSearch(searchDto: SearchGeneralPincodeDto) {
    return await firstValueFrom(
      this.grpcService.pincodeSearch(searchDto)
    );

  }

}
