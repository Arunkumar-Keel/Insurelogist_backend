import { firstValueFrom, Observable } from 'rxjs';
import { BadRequestException, Inject, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from '../dtos/motor-body-type.dto';
import { VehicleBodyType } from '../interfaces/motor-body-type';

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
  deleteBodyType(data: { id: string }): Observable<{}>;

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
  if (!id) throw new BadRequestException("ID is required"); // validation at service level

  console.log('Fetching body type with id:', id);

  try {
    const bodyType = await firstValueFrom(this.grpcService.getBodyType({ id }));
    if (!bodyType) throw new NotFoundException(`BodyType with ID ${id} not found`);
    return bodyType;
  } catch (error) {
    throw new InternalServerErrorException(error.message || 'Failed to fetch body type');
  }
}


  async updateBodyType(dto: UpdateBodyTypeDto & { id: any }) {
    return await firstValueFrom(this.grpcService.updateBodyType(dto));
  }


  async listBodyType(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyTypes({ page: pagination.page, limit: pagination.limit })
    );
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteBodyType(id: string) {
    return await firstValueFrom(this.grpcService.deleteBodyType({ id }));
  }
}