import { firstValueFrom, Observable } from 'rxjs';
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { BodyStyleListDto, CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { VehicleBodyStyle } from '../interfaces/motor-body-style';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';



interface MotorbodyStyleGrpc {
createBodyStyle(data: CreateBodyStyleDto,meta?: Record<string, any>): Observable<VehicleBodyStyle>;
  getBodyStyle(data: { id: string,meta?: Record<string, any> }): Observable<VehicleBodyStyle>;
listBodyStyles(data: {
  page: number;
  limit: number;
  filters: Record<string, string>;
}): Observable<{
  items: VehicleBodyStyle[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;
  updateBodyStyle(data: { id: string,meta?: Record<string, any> } & UpdateBodyStyleDto): Observable<VehicleBodyStyle>;
  deleteBodyStyle(data: { ids: string[],meta?: Record<string, any>}): Observable<{}>;
}

export class MotorBodyStyleService {

 private grpcService: MotorbodyStyleGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<MotorbodyStyleGrpc>('MasterManagementService');
      }

async createBodyStyle(dto: CreateBodyStyleDto,meta?: Record<string, any>) {
  const payload = { ...dto, meta };  
  return await firstValueFrom(this.grpcService.createBodyStyle(payload));
  }

  async getBodyStyle(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getBodyStyle({ id ,meta}));
  }

  async updateBodyStyle(dto: UpdateBodyStyleDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateBodyStyle({ ...dto, meta }));
  }


async listBodyStyle(pagination: BodyStyleListDto) {
  const filtersMap: Record<string, string> = {};

  if (pagination.searchTerm) filtersMap.searchTerm = pagination.searchTerm;
  if (pagination.sortBy) filtersMap.sortBy = pagination.sortBy;
  if (pagination.sortOrder) filtersMap.sortOrder = pagination.sortOrder;
  if (pagination.isActive !== undefined) filtersMap.isActive = String(pagination.isActive);
  if (pagination.deleted !== undefined) filtersMap.deleted = String(pagination.deleted);
  if (pagination.bodyTypeId) filtersMap.bodyTypeId = pagination.bodyTypeId;
  if (pagination.dropdown !== undefined) filtersMap.dropdown = String(pagination.dropdown);
  if (pagination.createdBy) filtersMap.createdBy = pagination.createdBy;
  if (pagination.updatedBy) filtersMap.updatedBy = pagination.updatedBy;
  

  const grpcPayload = {
    page: pagination.page || 0,
    limit: pagination.limit || 0,
    filters: filtersMap,
  };

  const res = await firstValueFrom(
    this.grpcService.listBodyStyles(grpcPayload)
  );

  return {
    items: res.items || [],
    total: res.totalItems || 0,
    currentPage: res.currentPage || pagination.page,
    totalPages: res.totalPages || 1,
  };
}


  async deleteBodyStyle(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteBodyStyle({ ids: dto.ids,meta}));
  }
}