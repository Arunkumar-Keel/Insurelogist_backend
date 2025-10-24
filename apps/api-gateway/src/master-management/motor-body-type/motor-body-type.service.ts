import { firstValueFrom, Observable } from 'rxjs';
import { BadRequestException, Inject, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateBodyTypeDto, DeleteBodyTypeDto, UpdateBodyTypeDto } from './dto/motor-body-type.dto';
import { VehicleBodyType } from '../interfaces/motor-body-type';
import { ListBodyType } from './interface/motor-body-type.interface';

interface MotorbodyTypeGrpc {
  createBodyType(data: CreateBodyTypeDto): Observable<VehicleBodyType>;
  getBodyType(data: { id: string }): Observable<VehicleBodyType>;
  listBodyTypes(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyType[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateBodyType(data: { id: string } & UpdateBodyTypeDto): Observable<VehicleBodyType>;
  deleteBodyType(data: { ids: string[] }): Observable<{}>;

}

export class MotorBodyTypeService {

 private grpcService: MotorbodyTypeGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<MotorbodyTypeGrpc>('MasterManagementService');
      }

async createBodyType(dto: CreateBodyTypeDto) {
    return await firstValueFrom(this.grpcService.createBodyType(dto));
  }

async getBodyType(id: string) {
    const bodyType = await firstValueFrom(this.grpcService.getBodyType({ id }));
    return bodyType;
  
}


  async updateBodyType(dto: UpdateBodyTypeDto & { id: any }) {
    return await firstValueFrom(this.grpcService.updateBodyType(dto));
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
  async deleteBodyType(dto:DeleteBodyTypeDto) {
    return await firstValueFrom(this.grpcService.deleteBodyType({ ids: dto.ids }));
  }
}