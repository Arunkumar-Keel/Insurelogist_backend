import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerPreviousInsurerDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';


interface MotorInsPrevInsGrpc {
  createInsurerPreviousInsurer(
    data: CreateInsurerPreviousInsurerDto,
  ): Observable<InsurerPreviousInsurer>;

  getInsurerPreviousInsurer(data: { id: string }): Observable<InsurerPreviousInsurer>;

  listInsurerPreviousInsurer(data: {
    page: number;
    limit: number;
  }): Observable<{
    items: InsurerPreviousInsurer[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerPreviousInsurer(
    data: { id: string } & UpdateInsurerPreviousInsurerDto,
  ): Observable<InsurerPreviousInsurer>;

  deleteInsurerPreviousInsurer(data: { id: string }): Observable<{}>;
}

@Injectable()
export class InsurerPreviousInsurerService implements OnModuleInit {
  private grpcService: MotorInsPrevInsGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService =
      this.client.getService<MotorInsPrevInsGrpc>('MotorInsuranceService');
  }

  async createPreviousInsurer(dto: CreateInsurerPreviousInsurerDto) {
    return await firstValueFrom(
      this.grpcService.createInsurerPreviousInsurer(dto),
    );
  }

  async findById(id: string) {
    return await firstValueFrom(
      this.grpcService.getInsurerPreviousInsurer({ id }),
    );
  }

  async update(dto: UpdateInsurerPreviousInsurerDto & { id: string }) {
    return await firstValueFrom(
      this.grpcService.updateInsurerPreviousInsurer(dto),
    );
  }

  async list(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listInsurerPreviousInsurer(pagination),
    );
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async delete(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteInsurerPreviousInsurer({ id }),
    );
  }
}
