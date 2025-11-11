import { firstValueFrom, Observable } from 'rxjs';
import { Inject, } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dto/motor-body-type.dto';
import { VehicleBodyType } from '../interfaces/motor-body-type';
import { ListBodyType } from './interface/motor-body-type.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface MotorbodyTypeGrpc {
  createBodyType(data: CreateBodyTypeDto,meta?: Record<string, any>): Observable<VehicleBodyType>;
  getBodyType(data: { id: string,meta?: Record<string, any> }): Observable<VehicleBodyType>;
  listBodyTypes(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyType[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateBodyType(data: { id: string,meta?: Record<string, any> } & UpdateBodyTypeDto): Observable<VehicleBodyType>;
  deleteBodyType(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;

}

export class MotorBodyTypeService {

 private grpcService: MotorbodyTypeGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<MotorbodyTypeGrpc>('MasterManagementService');
      }

async createBodyType(dto: CreateBodyTypeDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createBodyType(payload));
  }

async getBodyType(id: string,meta?: Record<string, any>) {
    const bodyType = await firstValueFrom(this.grpcService.getBodyType({ id ,meta}));
    return bodyType;
  
}


  async updateBodyType(dto: UpdateBodyTypeDto & { id: any },meta?: any) {
    return await firstValueFrom(this.grpcService.updateBodyType({ ...dto, meta }));
  }
  
  async listBodyType(pagination:ListBodyType) {
 const {
    page,
    limit,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = pagination;
   
     const grpcPayload = { page, limit, sortBy, sortOrder, searchTerm, dropdown, ...filters };

     const res: any= await firstValueFrom(
      this.grpcService.listBodyTypes(grpcPayload)
    );
      const total = res.total ?? 0;

    return {
     items: res.items || [],
  total,
  currentPage: res.page ?? page, 
  limit,
  totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }
  async deleteBodyType(dto:DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.deleteBodyType({ ids: dto.ids,meta  }));
  }
}