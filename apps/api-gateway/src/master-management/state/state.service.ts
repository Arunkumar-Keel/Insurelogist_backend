import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto } from './dto/state.dto';
import { StateValue } from '../interfaces/motor-general-state.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IMasterManagementServiceGrpc {
  createGeneralState(data: CreateGeneralStateDto,meta?: Record<string, any>): Observable<StateValue>;
  getGeneralState(data: { id: string ,meta?: Record<string, any>}): Observable<StateValue>;
  listGeneralState(data: { page: number; limit: number }): Observable<{
    items: StateValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralState(data: { id: string,meta?: Record<string, any> } & UpdateGeneralStateDto): Observable<StateValue>;
  deleteGeneralState(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  stateSearch(data: SearchGeneralStateDto): Observable<{ items: SearchGeneralStateDto[]; total: number }>;

}

@Injectable()
export class StateService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createGeneralState(dto: CreateGeneralStateDto, meta?: Record<string, any>): Promise<StateValue> {
  const payload = { ...dto, meta };  
  return await firstValueFrom(this.grpcService.createGeneralState(payload));
}



  async getState(id: string,meta?: Record<string, any>): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.getGeneralState({ id ,meta}));
  }
 
  async listState(
    pagination: {
      page: number;
      limit: number;
      searchTerm?: string;
      active?: boolean;
      countryId?: string;
    },
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    dropdown: boolean = false
  ): Promise<{
    items: any[];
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

    const res: any = await firstValueFrom(this.grpcService.listGeneralState(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }


  async updateState(id: string, dto: UpdateGeneralStateDto,meta?: Record<string, any>): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.updateGeneralState({ ...dto, id,meta }));
  }

  async deleteState(dto: DeleteDto,meta?: Record<string, any>) {
    await firstValueFrom(this.grpcService.deleteGeneralState({ ids: dto.ids,meta }));
  }

  async stateSearch(searchDto: SearchGeneralStateDto) {
    return await firstValueFrom(this.grpcService.stateSearch(searchDto));
  }
}