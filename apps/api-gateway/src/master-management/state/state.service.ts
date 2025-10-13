import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto, DeleteStateDto } from './dto/state.dto';
import { StateValue } from '../interfaces/motor-general-state.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
  createGeneralState(data: CreateGeneralStateDto): Observable<StateValue>;
  getGeneralState(data: { id: string }): Observable<StateValue>;
  listGeneralState(data: { page: number; limit: number }): Observable<{
    items: StateValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralState(data: { id: string } & UpdateGeneralStateDto): Observable<StateValue>;
  deleteGeneralState(data: { ids: string[] }): Observable<{}>;
  stateSearch(data: SearchGeneralStateDto): Observable<{ items: SearchGeneralStateDto[]; total: number }>;
  GetStateIplId(data: { iplStateId: string }): Observable<StateValue>;

}

@Injectable()
export class StateService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createGeneralState(dto: CreateGeneralStateDto): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.createGeneralState(dto));
  }



  async getState(id: string): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.getGeneralState({ id }));
  }
  async getStateIplId(iplStateId: string) {
    return await firstValueFrom(this.grpcService.GetStateIplId({ iplStateId }));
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


  async updateState(id: string, dto: UpdateGeneralStateDto): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.updateGeneralState({ ...dto, id }));
  }

  async deleteState(dto: DeleteStateDto) {
    await firstValueFrom(this.grpcService.deleteGeneralState({ ids: dto.ids }));
  }

  async stateSearch(searchDto: SearchGeneralStateDto) {
    return await firstValueFrom(this.grpcService.stateSearch(searchDto));
  }
}