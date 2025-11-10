import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerStateDto, DeleteInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerStateValue } from './interface/insurer-state.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerState(data: CreateInsurerStateDto,meta?: Record<string, any>): Observable<InsurerStateValue>;
  GetInsurerState(data: { id: string,meta?: Record<string, any> }): Observable<InsurerStateValue>;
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
  updateInsurerState(data: { id: string,meta?: Record<string, any> } & UpdateInsurerStateDto): Observable<InsurerStateValue>;
  deleteInsurerState(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class InsurerStateService {
  private grpcService: IMotorInsuranceServiceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }

  async CreateInsurerState(dto: CreateInsurerStateDto,meta?: Record<string, any>) {
    const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.CreateInsurerState(payload));
  }

  async GetInsurerState(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.GetInsurerState({ id ,meta}));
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

  async updateInsurerState(id: string, dto: UpdateInsurerStateDto ,meta?: Record<string, any> ) {
    return await firstValueFrom(this.grpcService.updateInsurerState({ ...dto, id,meta }));
  }

  async deleteInsurerState(dto: DeleteInsurerStateDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteInsurerState({ ids: dto.ids,meta })
    );
  }
}