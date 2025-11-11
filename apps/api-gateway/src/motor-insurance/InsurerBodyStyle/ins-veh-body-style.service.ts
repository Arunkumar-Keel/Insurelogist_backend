import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsVehBodyStyleDto, UpdateInsVehBodyStyleDto } from '../dtos/insurer-body-style.dto';
import { VehicleBodyStyleInterface } from '../interfaces/insuer-veh-body-style.interface';

interface InsVehBodyStyleGrpc {
  createInsVehBodyStyle(data: CreateInsVehBodyStyleDto,meta?: Record<string, any>): Observable<VehicleBodyStyleInterface>;
  getInsVehBodyStyle(data: { id: string,meta?: Record<string, any> }): Observable<VehicleBodyStyleInterface>;
  ListInsVehBodyStyles(data: { page: number; limit: number;   filters: Record<string, string>;
 }): Observable<{
    items: VehicleBodyStyleInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsVehBodyStyle(data: { id: string ,meta?: Record<string, any>} & UpdateInsVehBodyStyleDto): Observable<VehicleBodyStyleInterface>;
  deleteInsVehBodyStyle(data:  { ids: string[],meta?: Record<string, any>}): Observable<{}>;
}

@Injectable()
export class InsVehBodyStyleService implements OnModuleInit {
  private grpcService: InsVehBodyStyleGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsVehBodyStyleGrpc>('MotorInsuranceService');
  }

  async createInsVehBodyStyle(dto: CreateInsVehBodyStyleDto,meta?: Record<string, any>) {
     const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createInsVehBodyStyle(payload));
  }

  async findById(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getInsVehBodyStyle({ id ,meta}));
  }

  async update(dto: UpdateInsVehBodyStyleDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateInsVehBodyStyle({ ...dto, meta }));
  }

 async list(pagination: any) {
  const { page, limit, ...rest } = pagination;

  const filtersMap: Record<string, string> = {};

  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined && value !== null) {
      filtersMap[key] = String(value);
    }
  }
  const grpcPayload = {
    page,
    limit,
    filters: filtersMap,
  };

  const res = await firstValueFrom(
    this.grpcService.ListInsVehBodyStyles(grpcPayload)
  );

  return {
    items: res.items || [],
    total: res.totalItems || 0,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || 1,
  };
}


  async delete(ids: string[],meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteInsVehBodyStyle({ ids,meta }));
  }
}
