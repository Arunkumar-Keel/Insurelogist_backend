import { firstValueFrom, Observable } from 'rxjs';
import { Inject } from "@nestjs/common";
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { VehicleBodyStyle } from '../interfaces/motor-body-style';



interface MotorbodyStyleGrpc {
createBodyStyle(data: CreateBodyStyleDto): Observable<VehicleBodyStyle>;
  getBodyStyle(data: { id: string }): Observable<VehicleBodyStyle>;
  listBodyStyles(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyStyle[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateBodyStyle(data: { id: string } & UpdateBodyStyleDto): Observable<VehicleBodyStyle>;
  deleteBodyStyle(data: { id: string }): Observable<{}>;
}

export class MotorBodyStyleService {

 private grpcService: MotorbodyStyleGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<MotorbodyStyleGrpc>('MasterManagementService');
      }

async createBodyStyle(dto: CreateBodyStyleDto) {
    return await firstValueFrom(this.grpcService.createBodyStyle(dto));
  }

  async getBodyStyle(id: string) {
    return await firstValueFrom(this.grpcService.getBodyStyle({ id }));
  }

  async updateBodyStyle(dto: UpdateBodyStyleDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateBodyStyle(dto));
  }


  async listBodyStyles(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyStyles({ page: pagination.page, limit: pagination.limit })
    );
    console.log('resssssssss', res)

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }


  async deleteBodyStyle(id: string) {
    return await firstValueFrom(this.grpcService.deleteBodyStyle({ id }));
  }

  

}