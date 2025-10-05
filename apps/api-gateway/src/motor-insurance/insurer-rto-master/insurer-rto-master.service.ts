import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';
import { RtoMaster } from './interface/insurer-rto-master.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerRto(data: CreateInsurerRtoDto): Observable<RtoMaster>;
  GetInsurerRto(data: { id: string }): Observable<RtoMaster>;
  ListInsurerRto(data: { page: number; limit: number }): Observable<{
    items: RtoMaster[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerRto(data: { id: string } & UpdateInsurerRtoDto): Observable<RtoMaster>;
  DeleteInsurerRto(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsurerRtoMasterService implements OnModuleInit {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async createRto(dto: CreateInsurerRtoDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerRto(dto));
  }

  async getRto(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerRto({ id }));
  }

  async listRto(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.ListInsurerRto({
        page: pagination.page,
        limit: pagination.limit,
      }),
    );

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: pagination.page,
      totalPages: Math.ceil((res.totalItems || 0) / pagination.limit),
    };
  }

  async updateRto(dto: UpdateInsurerRtoDto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateInsurerRto(dto));
  }

  async deleteRto(id: string) {
    return await firstValueFrom(this.grpcService.DeleteInsurerRto({ id }));
  }
}
