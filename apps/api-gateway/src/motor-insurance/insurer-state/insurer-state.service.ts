import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerStateDto, DeleteInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerStateValue } from './interface/insurer-state.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerState(data: CreateInsurerStateDto): Observable<InsurerStateValue>;
  GetInsurerState(data: { id: string }): Observable<InsurerStateValue>;
  ListInsurerStates(data: {
    page: number;
    limit: number;
    searchTerm?: string;
    active?: boolean;
    iCountryId?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    dropdown?: boolean;
  }): Observable<{
    items: InsurerStateValue[];
    total?: number;
    totalItems?: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateInsurerState(data: { id: string } & UpdateInsurerStateDto): Observable<InsurerStateValue>;
  deleteInsurerState(data: { ids: string[] }): Observable<{}>;
}

@Injectable()
export class InsurerStateService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async CreateInsurerState(dto: CreateInsurerStateDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerState(dto));
  }

  async GetInsurerState(id: string) {
    return await firstValueFrom(this.grpcService.GetInsurerState({ id }));
  }

  async listInsurerState(
    pagination: {
      page: number;
      limit: number;
      searchTerm?: string;
      isActive?: boolean;
      iCountryId?: string;
    },
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    dropdown: boolean = false
  ): Promise<{
    items: InsurerStateValue[];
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

    const res: any = await firstValueFrom(this.grpcService.ListInsurerStates(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }

  async updateInsurerState(dto: UpdateInsurerStateDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateInsurerState(dto));
  }

  async deleteInsurerState(dto: DeleteInsurerStateDto) {
    return await firstValueFrom(
      this.grpcService.deleteInsurerState({ ids: dto.ids })
    );
  }
}